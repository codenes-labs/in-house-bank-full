import { describe, expect, it } from 'vitest';
import { applyStaticAssetHeaders } from './static-asset-headers';

function headersFor(pathname: string, initial: Record<string, string> = {}): Headers {
  const headers = new Headers(initial);
  applyStaticAssetHeaders(pathname, headers);
  return headers;
}

describe('applyStaticAssetHeaders', () => {
  it('serve o service worker sem cache longo e com MIME de JavaScript', () => {
    const headers = headersFor('/sw.js', { 'cache-control': 'public, max-age=31536000' });
    expect(headers.get('cache-control')).toBe('no-cache');
    expect(headers.get('content-type')).toBe('text/javascript; charset=utf-8');
  });

  it('serve o manifesto com MIME de manifesto e revalidando', () => {
    const headers = headersFor('/manifest.webmanifest');
    expect(headers.get('content-type')).toBe('application/manifest+json; charset=utf-8');
    expect(headers.get('cache-control')).toBe('no-cache');
  });

  it('não mexe nas outras rotas', () => {
    const headers = headersFor('/assets/index-abc.js', { 'content-type': 'text/javascript', 'cache-control': 'max-age=60' });
    expect(headers.get('cache-control')).toBe('max-age=60');
    expect(headers.get('content-type')).toBe('text/javascript');
  });
});
