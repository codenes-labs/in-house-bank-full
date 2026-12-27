import { describe, expect, it } from 'vitest';
import { loadSession, planSessionState } from './session-load';

interface TestUser {
  id: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const load = (fetchSession: () => Promise<Response>) => loadSession<TestUser>(fetchSession);

describe('loadSession: classifica a resposta de /api/auth/session', () => {
  it('rede fora (fetch rejeitado) = indisponível, não deslogado', async () => {
    expect(await load(() => Promise.reject(new TypeError('Failed to fetch')))).toEqual({ kind: 'unavailable' });
  });
  it.each([500, 502, 503, 504])('erro %i do servidor = indisponível', async (status) => {
    expect(await load(async () => new Response('x', { status }))).toEqual({ kind: 'unavailable' });
  });
  it.each([401, 403])('%i = deslogado de verdade', async (status) => {
    expect(await load(async () => json({ error: 'x' }, status))).toEqual({ kind: 'signed-out', configured: true });
  });
  it('200 com usuário = sessão', async () => {
    expect(await load(async () => json({ configured: true, user: { id: 'u1' } }))).toEqual({
      kind: 'session',
      configured: true,
      user: { id: 'u1' },
    });
  });
  it('200 sem usuário = deslogado; respeita configured:false', async () => {
    expect(await load(async () => json({ configured: true, user: null }))).toEqual({ kind: 'signed-out', configured: true });
    expect(await load(async () => json({ configured: false, user: null }))).toEqual({
      kind: 'signed-out',
      configured: false,
    });
  });
  it('conta inativa = deslogado', async () => {
    expect(await load(async () => json({ accountInactive: true, user: { id: 'u1' } }))).toEqual({
      kind: 'signed-out',
      configured: true,
    });
  });
  it('resposta que não é JSON ou rota ausente = API não configurada (comportamento antigo)', async () => {
    expect(await load(async () => new Response('<html>', { status: 200 }))).toEqual({ kind: 'unconfigured' });
    expect(await load(async () => new Response('nope', { status: 404 }))).toEqual({ kind: 'unconfigured' });
  });
});

describe('planSessionState: o que fazer com cada resultado', () => {
  it('abertura fria offline com token: mantém token, não loga, não diz "API não configurada"', () => {
    expect(planSessionState({ kind: 'unavailable' }, true)).toEqual({
      user: null,
      configured: true,
      clearToken: false,
      unavailable: true,
    });
  });
  it('rede fora sem token: nada a manter, vai para o login normal', () => {
    expect(planSessionState({ kind: 'unavailable' }, false)).toEqual({
      user: null,
      configured: true,
      clearToken: false,
      unavailable: false,
    });
  });
  it('401/403 apaga o token', () => {
    expect(planSessionState({ kind: 'signed-out', configured: true }, true)).toEqual({
      user: null,
      configured: true,
      clearToken: true,
      unavailable: false,
    });
  });
  it('sessão válida define o usuário e limpa o aviso de indisponível', () => {
    expect(planSessionState({ kind: 'session', configured: true, user: { id: 'u1' } }, true)).toEqual({
      user: { id: 'u1' },
      configured: true,
      clearToken: false,
      unavailable: false,
    });
  });
  it('API não configurada apaga o token como antes', () => {
    expect(planSessionState({ kind: 'unconfigured' }, true)).toEqual({
      user: null,
      configured: false,
      clearToken: true,
      unavailable: false,
    });
  });
});
