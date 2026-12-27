/**
 * Leitura da sessão (`GET /api/auth/session`) separando "rede fora" de "sessão inválida".
 * Rede fora ou erro 5xx NUNCA desloga nem apaga o token: só 401/403, conta inativa ou
 * resposta sem usuário fazem isso.
 */
export type SessionLoadResult<U> =
  | { kind: 'session'; configured: boolean; user: U }
  | { kind: 'signed-out'; configured: boolean }
  | { kind: 'unconfigured' }
  | { kind: 'unavailable' };

interface SessionBody<U> {
  configured?: boolean;
  user?: U | null;
  accountInactive?: boolean;
}

export async function loadSession<U>(fetchSession: () => Promise<Response>): Promise<SessionLoadResult<U>> {
  let response: Response;
  try {
    response = await fetchSession();
  } catch {
    return { kind: 'unavailable' };
  }
  if (response.status >= 500) {
    return { kind: 'unavailable' };
  }
  if (response.status === 401 || response.status === 403) {
    return { kind: 'signed-out', configured: true };
  }
  if (!response.ok) {
    return { kind: 'unconfigured' };
  }
  let body: SessionBody<U>;
  try {
    body = (await response.json()) as SessionBody<U>;
  } catch {
    return { kind: 'unconfigured' };
  }
  const configured = body.configured !== false;
  if (body.accountInactive || !body.user) {
    return { kind: 'signed-out', configured };
  }
  return { kind: 'session', configured, user: body.user };
}

export interface SessionPlan<U> {
  user: U | null;
  configured: boolean;
  clearToken: boolean;
  /** Token guardado, mas a API está fora do ar: mostrar "Tentar de novo", sem dados. */
  unavailable: boolean;
}

export function planSessionState<U>(result: SessionLoadResult<U>, hasToken: boolean): SessionPlan<U> {
  switch (result.kind) {
    case 'session':
      return { user: result.user, configured: result.configured, clearToken: false, unavailable: false };
    case 'signed-out':
      return { user: null, configured: result.configured, clearToken: true, unavailable: false };
    case 'unconfigured':
      return { user: null, configured: false, clearToken: true, unavailable: false };
    case 'unavailable':
      return { user: null, configured: true, clearToken: false, unavailable: hasToken };
  }
}
