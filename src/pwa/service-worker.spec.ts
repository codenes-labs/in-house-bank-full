import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';

/** Roda o `public/sw.js` real num sandbox, com Cache Storage e fetch falsos. */

const ORIGIN = 'https://app.test';
const SW_SOURCE = readFileSync(join(process.cwd(), 'public/sw.js'), 'utf8');

type Handler = (event: Record<string, unknown>) => void;

class FakeCache {
  readonly store = new Map<string, Response>();
  async put(request: { url: string } | string, response: Response) {
    this.store.set(keyOf(request), response);
  }
  async match(request: { url: string } | string) {
    const found = this.store.get(keyOf(request));
    return found ? found.clone() : undefined;
  }
  async keys() {
    return [...this.store.keys()].map((url) => ({ url: `${ORIGIN}${url}` }));
  }
  async delete(request: { url: string } | string) {
    return this.store.delete(keyOf(request));
  }
  async addAll(urls: string[]) {
    for (const url of urls) {
      await this.put(url, await fakeFetch(url));
    }
  }
}

function keyOf(request: { url: string } | string): string {
  const raw = typeof request === 'string' ? request : request.url;
  const url = new URL(raw, ORIGIN);
  return url.pathname + url.search;
}

let caches: Map<string, FakeCache>;
let network: Map<string, () => Response>;
let online: boolean;
let fetched: string[];
let handlers: Record<string, Handler>;

async function fakeFetch(input: { url: string } | string): Promise<Response> {
  const key = keyOf(input);
  fetched.push(key);
  if (!online) {
    throw new TypeError('offline');
  }
  const make = network.get(new URL(key, ORIGIN).pathname);
  return make ? make() : new Response('not found', { status: 404 });
}

function loadWorker() {
  handlers = {};
  const self = {
    addEventListener: (type: string, handler: Handler) => {
      handlers[type] = handler;
    },
    skipWaiting: async () => undefined,
    clients: { claim: async () => undefined },
    location: { origin: ORIGIN },
    caches: {
      open: async (name: string) => {
        if (!caches.has(name)) caches.set(name, new FakeCache());
        return caches.get(name);
      },
      keys: async () => [...caches.keys()],
      delete: async (name: string) => caches.delete(name),
    },
    fetch: fakeFetch,
  };
  vm.runInNewContext(SW_SOURCE, { self, URL, Response, Headers, Promise, console });
}

interface FetchResult {
  handled: boolean;
  response?: Promise<Response>;
}

function dispatchFetch(
  path: string,
  init: { method?: string; mode?: string; headers?: Record<string, string>; origin?: string } = {},
): FetchResult {
  const request = {
    method: init.method ?? 'GET',
    mode: init.mode ?? 'cors',
    url: `${init.origin ?? ORIGIN}${path}`,
    headers: new Headers(init.headers),
  };
  const result: FetchResult = { handled: false };
  handlers.fetch({
    request,
    respondWith(promise: Promise<Response>) {
      result.handled = true;
      result.response = promise;
    },
    waitUntil() {},
  });
  return result;
}

function allCachedKeys(): string[] {
  return [...caches.values()].flatMap((cache) => [...cache.store.keys()]);
}

function html(body = '<html>shell</html>') {
  return () => new Response(body, { headers: { 'content-type': 'text/html' } });
}

beforeEach(() => {
  caches = new Map();
  online = true;
  fetched = [];
  network = new Map<string, () => Response>([
    ['/index.html', html()],
    ['/', html()],
    ['/inicio', html()],
    ['/assets/index-abc.js', () => new Response('js', { headers: { 'content-type': 'text/javascript' } })],
    ['/assets/index-abc.css', () => new Response('css', { headers: { 'content-type': 'text/css' } })],
    ['/api/bank', () => new Response('{"secret":1}', { headers: { 'content-type': 'application/json' } })],
  ]);
  loadWorker();
});

describe('service worker: nunca cacheia API nem dados da conta', () => {
  it.each(['/api/bank', '/api/auth/sign-in', '/api/bank/settings', '/api'])('não intercepta %s', (path) => {
    const result = dispatchFetch(path);
    expect(result.handled).toBe(false);
    expect(allCachedKeys()).toEqual([]);
  });

  it('não intercepta navegação para /api', () => {
    expect(dispatchFetch('/api/bank', { mode: 'navigate' }).handled).toBe(false);
  });

  it.each(['POST', 'PUT', 'DELETE', 'PATCH'])('não intercepta %s', (method) => {
    expect(dispatchFetch('/assets/index-abc.js', { method }).handled).toBe(false);
  });

  it('não intercepta pedidos autenticados nem de outra origem', () => {
    expect(dispatchFetch('/assets/index-abc.js', { headers: { authorization: 'Bearer x' } }).handled).toBe(false);
    expect(dispatchFetch('/css2?family=Inter', { origin: 'https://fonts.googleapis.com' }).handled).toBe(false);
  });

  it('não intercepta o próprio sw.js', () => {
    expect(dispatchFetch('/sw.js').handled).toBe(false);
  });

  it('não guarda resposta com no-store nem resposta com erro', async () => {
    network.set('/assets/index-abc.js', () => new Response('js', { headers: { 'cache-control': 'no-store' } }));
    await dispatchFetch('/assets/index-abc.js').response;
    network.set('/assets/index-abc.css', () => new Response('x', { status: 500 }));
    await dispatchFetch('/assets/index-abc.css').response;
    expect(allCachedKeys()).toEqual([]);
  });
});

describe('service worker: cache de assets', () => {
  const htmlFallback = () => new Response('<html>shell</html>', { headers: { 'content-type': 'text/html; charset=utf-8' } });

  it('não guarda HTML (fallback de SPA) como se fosse asset inexistente', async () => {
    network.set('/assets/inexistente-123.js', htmlFallback);
    const response = await dispatchFetch('/assets/inexistente-123.js').response;
    expect(await response!.text()).toContain('shell');
    expect(allCachedKeys()).not.toContain('/assets/inexistente-123.js');
  });

  it('não guarda asset de outro tipo com erro 404', async () => {
    await dispatchFetch('/assets/nao-existe.css').response;
    expect(allCachedKeys()).toEqual([]);
  });

  it('o precache também ignora HTML no lugar de asset', async () => {
    network.set('/index.html', html('<script src="/assets/index-abc.js"></script>'));
    network.set('/assets/index-abc.js', htmlFallback);
    let installed: Promise<unknown> = Promise.resolve();
    handlers.install({ waitUntil: (promise: Promise<unknown>) => (installed = promise) });
    await installed;
    expect(allCachedKeys()).not.toContain('/assets/index-abc.js');
  });

  it('limita o cache de assets: mantém os mais recentes', async () => {
    for (let index = 0; index < 75; index += 1) {
      network.set(`/assets/chunk-${index}.js`, () => new Response('js', { headers: { 'content-type': 'text/javascript' } }));
      await dispatchFetch(`/assets/chunk-${index}.js`).response;
    }
    const assets = [...caches.entries()].find(([name]) => name.startsWith('ihb-assets-'))![1];
    expect(assets.store.size).toBeLessThanOrEqual(60);
    expect(assets.store.has('/assets/chunk-74.js')).toBe(true);
    expect(assets.store.has('/assets/chunk-0.js')).toBe(false);
  });

  it('activate apaga o cache de assets de versão anterior (ihb-assets-v1)', async () => {
    const old = new FakeCache();
    await old.put('/assets/velho.js', new Response('js'));
    caches.set('ihb-assets-v1', old);
    let activated: Promise<unknown> = Promise.resolve();
    handlers.activate({ waitUntil: (promise: Promise<unknown>) => (activated = promise) });
    await activated;
    expect(caches.has('ihb-assets-v1')).toBe(false);
  });
});

describe('service worker: shell offline', () => {
  it('navegação online vem da rede e guarda o shell', async () => {
    const result = dispatchFetch('/inicio', { mode: 'navigate' });
    expect(result.handled).toBe(true);
    expect(await (await result.response)!.text()).toContain('shell');
    expect(allCachedKeys()).toContain('/index.html');
  });

  it('navegação offline cai no shell guardado, em qualquer rota', async () => {
    await dispatchFetch('/inicio', { mode: 'navigate' }).response;
    online = false;
    const response = await dispatchFetch('/caixinhas', { mode: 'navigate' }).response;
    expect(await response!.text()).toContain('shell');
  });

  it('navegação offline sem shell guardado falha (não inventa resposta)', async () => {
    online = false;
    await expect(dispatchFetch('/inicio', { mode: 'navigate' }).response).rejects.toThrow();
  });

  it('assets com hash: cache primeiro, rede só na primeira vez', async () => {
    await dispatchFetch('/assets/index-abc.js').response;
    fetched = [];
    online = false;
    const response = await dispatchFetch('/assets/index-abc.js').response;
    expect(await response!.text()).toBe('js');
    expect(fetched).toEqual([]);
  });

  it('install guarda o shell e os assets citados no index.html, e nada de /api', async () => {
    network.set(
      '/index.html',
      html('<script src="/assets/index-abc.js"></script><link href="/assets/index-abc.css" rel="stylesheet"><a href="/api/bank">'),
    );
    let installed: Promise<unknown> = Promise.resolve();
    handlers.install({ waitUntil: (promise: Promise<unknown>) => (installed = promise) });
    await installed;
    const keys = allCachedKeys();
    expect(keys).toEqual(expect.arrayContaining(['/index.html', '/assets/index-abc.js', '/assets/index-abc.css']));
    expect(keys.some((key) => key.startsWith('/api'))).toBe(false);
  });

  it('activate remove só caches antigos do app', async () => {
    caches.set('ihb-shell-v0', new FakeCache());
    caches.set('outro-app', new FakeCache());
    await dispatchFetch('/inicio', { mode: 'navigate' }).response;
    let activated: Promise<unknown> = Promise.resolve();
    handlers.activate({ waitUntil: (promise: Promise<unknown>) => (activated = promise) });
    await activated;
    expect(caches.has('ihb-shell-v0')).toBe(false);
    expect(caches.has('outro-app')).toBe(true);
    expect([...caches.keys()].some((name) => name.startsWith('ihb-shell-'))).toBe(true);
  });
});
