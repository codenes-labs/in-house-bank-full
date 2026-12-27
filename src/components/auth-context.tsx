import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isAccessTokenExpired } from '../lib/access-token-expiry';
import { useSessionGuard } from '../lib/use-session-guard';
import { AUTH_ACCOUNT_INACTIVE_EVENT } from '../lib/auth-account-inactive';
import { authRequestInit, readAccessToken, writeAccessToken } from '../lib/auth-token';
import { signOutBestEffort } from '../lib/sign-out';
import { loadSession, planSessionState, type SessionLoadResult } from '../lib/session-load';

export interface AuthSession {
  user: {
    id: string;
    email: string;
    mustChangePassword: boolean;
    isDemo: boolean;
    holdingDelegate?: boolean;
    menuAccess?: import('../domain/holding/company-menu-access').CompanyMenuAccess;
  };
}

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  /** Há token guardado, mas a API não respondeu (sem rede): sem sessão carregada, sem deslogar. */
  unavailable: boolean;
  retrySession: () => Promise<void>;
  session: AuthSession | null;
  signIn: (
    email: string,
    password: string,
    options?: { totpCode?: string; turnstileToken?: string | null },
  ) => Promise<string | null>;
  signUp: (
    email: string,
    password: string,
    options?: { turnstileToken?: string | null },
  ) => Promise<string | null>;
  recoverPassword: (
    email: string,
    newPassword: string,
    options?: { turnstileToken?: string | null },
  ) => Promise<string | null>;
  updatePassword: (password: string, currentPassword?: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  const expireSession = useCallback(() => {
    writeAccessToken(null);
    setSession(null);
  }, []);

  useSessionGuard(Boolean(session), expireSession);

  useEffect(() => {
    const token = readAccessToken();
    if (token && isAccessTokenExpired(token)) {
      expireSession();
    }
  }, [expireSession]);

  const applyResult = useCallback(
    (result: SessionLoadResult<AuthSession['user']>) => {
      const plan = planSessionState(result, Boolean(readAccessToken()));
      setConfigured(plan.configured);
      setUnavailable(plan.unavailable);
      if (plan.clearToken) {
        expireSession();
      } else if (plan.user) {
        setSession({ user: plan.user });
      }
    },
    [expireSession],
  );

  const fetchSessionResult = useCallback(
    () => loadSession<AuthSession['user']>(() => fetch('/api/auth/session', authRequestInit())),
    [],
  );

  const refreshSession = useCallback(async () => {
    if (!readAccessToken()) {
      return;
    }
    const result = await fetchSessionResult();
    if (result.kind === 'unavailable') {
      // Rede fora: mantém a sessão atual; a próxima checagem trata inatividade.
      return;
    }
    applyResult(result);
  }, [applyResult, fetchSessionResult]);

  /** "Tentar de novo" depois de abrir sem rede: busca a sessão outra vez, sem novo login. */
  const retrySession = useCallback(async () => {
    const result = await fetchSessionResult();
    applyResult(result);
  }, [applyResult, fetchSessionResult]);

  useEffect(() => {
    let active = true;
    void fetchSessionResult().then((result) => {
      if (!active) {
        return;
      }
      applyResult(result);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [applyResult, fetchSessionResult]);

  useEffect(() => {
    if (!unavailable) {
      return;
    }
    const onOnline = () => {
      void retrySession();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [unavailable, retrySession]);

  useEffect(() => {
    const onInactive = () => expireSession();
    window.addEventListener(AUTH_ACCOUNT_INACTIVE_EVENT, onInactive);
    return () => window.removeEventListener(AUTH_ACCOUNT_INACTIVE_EVENT, onInactive);
  }, [expireSession]);

  useEffect(() => {
    if (!session) {
      return;
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refreshSession();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    const intervalId = window.setInterval(() => {
      void refreshSession();
    }, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(intervalId);
    };
  }, [session, refreshSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured,
      loading,
      unavailable: unavailable && session === null,
      retrySession,
      session,
      async signIn(email, password, options) {
        return authenticate('/api/auth/sign-in', { email, password, ...options }, setSession);
      },
      async signUp(email, password, options) {
        return authenticate(
          '/api/auth/sign-up',
          { email, password, turnstileToken: options?.turnstileToken },
          setSession,
        );
      },
      async recoverPassword(email, newPassword, options) {
        const response = await fetch('/api/auth/recover', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            email,
            newPassword,
            turnstileToken: options?.turnstileToken ?? undefined,
          }),
        });
        const body = (await response.json()) as { error?: string };
        if (!response.ok) {
          return body.error ?? 'Não foi possível redefinir a senha.';
        }
        return null;
      },
      async updatePassword(password, currentPassword) {
        const response = await fetch('/api/auth/password', authRequestInit({
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            newPassword: password,
            ...(currentPassword ? { currentPassword } : {}),
          }),
        }));
        const body = (await response.json()) as {
          error?: string;
          user?: AuthSession['user'];
          accessToken?: string;
        };
        if (!response.ok || !body.user || !body.accessToken) {
          return body.error ?? 'Não foi possível salvar a senha.';
        }
        writeAccessToken(body.accessToken);
        setSession({ user: body.user });
        return null;
      },
      async signOut() {
        await signOutBestEffort({
          request: () => fetch('/api/auth/sign-out', authRequestInit({ method: 'POST' })),
          clear: expireSession,
        });
        setUnavailable(false);
      },
    }),
    [configured, expireSession, loading, retrySession, session, unavailable],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export type AuthSignInPayload = {
  email: string;
  password: string;
  totpCode?: string;
  turnstileToken?: string | null;
};

async function authenticate(
  path: string,
  payload: AuthSignInPayload,
  setSession: (session: AuthSession | null) => void,
): Promise<string | null> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: payload.email,
      password: payload.password,
      totpCode: payload.totpCode,
      turnstileToken: payload.turnstileToken ?? undefined,
    }),
  });
  const body = (await response.json()) as {
    error?: string;
    user?: AuthSession['user'];
    accessToken?: string;
    retryAfterSeconds?: number;
    requiresTotp?: boolean;
  };
  if (response.status === 401 && body.requiresTotp) {
    return body.error ?? 'Informe o código do autenticador.';
  }
  if (!response.ok || !body.user || !body.accessToken) {
    return body.error ?? 'Não foi possível entrar.';
  }
  writeAccessToken(body.accessToken);
  setSession({ user: body.user });
  return null;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return value;
}
