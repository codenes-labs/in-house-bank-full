/*
 * Service worker do In House Bank (PWA, etapa 1).
 *
 * Objetivo: abrir o app (shell) sem internet. NUNCA guarda dados da conta.
 * Regras de segurança (testadas em src/pwa/service-worker.spec.ts):
 *  - só trata GET da mesma origem, sem cabeçalho Authorization;
 *  - /api/* passa direto para a rede (não é interceptado, nada é cacheado);
 *  - respostas com erro ou com Cache-Control no-store/private não são guardadas;
 *  - navegação: rede primeiro; sem rede, cai no index.html guardado (o app mostra o
 *    alerta "Tentar de novo" quando /api/bank falha, sem gravar nada).
 *  - NUNCA entrega nem guarda resposta redirecionada (redirected, opaqueredirect ou 3xx):
 *    o navegador recusa (ERR_FAILED) uma navegação respondida com resposta redirecionada, e a
 *    Cloudflare responde 307 em /index.html. Por isso o shell é buscado em "/" (200 direto) e
 *    qualquer resposta redirecionada é reconstruída (cleanResponse) e não vai para o cache.
 *  - o cache de assets só recebe resposta ok que NÃO seja text/html (o fallback de SPA devolve
 *    index.html com 200 para /assets/inexistente.js) e guarda no máximo MAX_ASSET_ENTRIES.
 * Atualização: skipWaiting + claim. O shell é rede primeiro (sempre a versão nova quando
 * online) e os assets têm hash no nome, então a versão velha nunca "gruda".
 */
const SHELL_CACHE = 'ihb-shell-v2';
const ASSET_CACHE = 'ihb-assets-v2';
const MAX_ASSET_ENTRIES = 60;
const SHELL_KEY = '/';
const CACHE_PREFIX = 'ihb-';

function isRedirect(response) {
  return Boolean(
    response && (response.redirected || response.type === 'opaqueredirect' || (response.status >= 300 && response.status < 400)),
  );
}

/** Resposta que veio de redirecionamento vira uma nova, sem o sinal "redirected" (aceita em navegação). */
function cleanResponse(response) {
  if (!response || !response.redirected) {
    return response;
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

function isCacheable(response) {
  if (!response || !response.ok || isRedirect(response)) {
    return false;
  }
  const control = (response.headers.get('cache-control') || '').toLowerCase();
  return !control.includes('no-store') && !control.includes('private');
}

function shouldHandle(request) {
  if (request.method !== 'GET') {
    return false;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return false;
  }
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    return false;
  }
  if (url.pathname === '/sw.js') {
    return false;
  }
  if (request.headers.get('authorization')) {
    return false;
  }
  return true;
}

function isHtml(response) {
  return (response.headers.get('content-type') || '').toLowerCase().includes('text/html');
}

async function trimAssets(cache) {
  const requests = await cache.keys();
  const excess = requests.length - MAX_ASSET_ENTRIES;
  for (let index = 0; index < excess; index += 1) {
    await cache.delete(requests[index]);
  }
}

async function remember(cacheName, key, response) {
  if (!isCacheable(response)) {
    return;
  }
  if (cacheName === ASSET_CACHE && isHtml(response)) {
    return;
  }
  const cache = await self.caches.open(cacheName);
  await cache.put(key, response.clone());
  if (cacheName === ASSET_CACHE) {
    await trimAssets(cache);
  }
}

async function networkFirstShell() {
  try {
    const response = await self.fetch(SHELL_KEY);
    if (isRedirect(response) && !response.redirected) {
      throw new Error('shell redirecionado');
    }
    await remember(SHELL_CACHE, SHELL_KEY, response);
    return cleanResponse(response);
  } catch (cause) {
    const cache = await self.caches.open(SHELL_CACHE);
    const cached = await cache.match(SHELL_KEY);
    if (cached) {
      return cached;
    }
    throw cause;
  }
}

async function cacheFirstAsset(request) {
  const cache = await self.caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) {
    return cached;
  }
  const response = await self.fetch(request);
  await remember(ASSET_CACHE, request, response);
  return cleanResponse(response);
}

async function networkFirstStatic(request) {
  try {
    const response = await self.fetch(request);
    await remember(ASSET_CACHE, request, response);
    return cleanResponse(response);
  } catch (cause) {
    const cache = await self.caches.open(ASSET_CACHE);
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }
    throw cause;
  }
}

function assetPathsFrom(html) {
  const found = new Set();
  const pattern = /\/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g;
  let match = pattern.exec(html);
  while (match) {
    found.add(match[0]);
    match = pattern.exec(html);
  }
  return [...found];
}

async function precache() {
  const response = await self.fetch(SHELL_KEY);
  if (!isCacheable(response)) {
    return;
  }
  const html = await response.clone().text();
  await remember(SHELL_CACHE, SHELL_KEY, response);
  const assets = await self.caches.open(ASSET_CACHE);
  for (const path of assetPathsFrom(html)) {
    try {
      const asset = await self.fetch(path);
      if (isCacheable(asset) && !isHtml(asset)) {
        await assets.put(path, asset);
      }
    } catch {
      // Sem rede ou arquivo fora do ar: o cache de execução completa depois.
    }
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    precache()
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = [SHELL_CACHE, ASSET_CACHE];
      for (const name of await self.caches.keys()) {
        if (name.startsWith(CACHE_PREFIX) && !keep.includes(name)) {
          await self.caches.delete(name);
        }
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (!shouldHandle(request)) {
    return;
  }
  const url = new URL(request.url);
  if (request.mode === 'navigate') {
    event.respondWith(networkFirstShell());
    return;
  }
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirstAsset(request));
    return;
  }
  if (
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/favicon.svg' ||
    url.pathname === '/favicon.ico' ||
    url.pathname === '/favicon-32.png'
  ) {
    event.respondWith(networkFirstStatic(request));
  }
});
