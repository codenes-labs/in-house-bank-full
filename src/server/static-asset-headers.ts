/**
 * Cabeçalhos dos arquivos do PWA servidos pelo Worker (Cloudflare).
 * `sw.js` nunca fica em cache longo (senão o app prende uma versão velha) e o manifesto
 * precisa do MIME certo para o navegador oferecer a instalação.
 */
export function applyStaticAssetHeaders(pathname: string, headers: Headers): void {
  if (pathname === '/sw.js') {
    headers.set('content-type', 'text/javascript; charset=utf-8');
    headers.set('cache-control', 'no-cache');
    return;
  }
  if (pathname === '/manifest.webmanifest') {
    headers.set('content-type', 'application/manifest+json; charset=utf-8');
    headers.set('cache-control', 'no-cache');
  }
}
