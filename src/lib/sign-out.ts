/** Tempo máximo esperando o servidor ao sair; a saída local não depende dele. */
export const SIGN_OUT_TIMEOUT_MS = 3000;

interface SignOutOptions {
  /** Avisa o servidor (melhor esforço). Deve montar o cabeçalho antes de `clear` apagar o token. */
  request: () => Promise<Response>;
  /** Apaga token e estado de sessão deste aparelho. */
  clear: () => void;
  timeoutMs?: number;
}

/**
 * Sair sempre limpa o aparelho primeiro; o aviso ao servidor é opcional e nunca bloqueia nem falha.
 */
export async function signOutBestEffort({
  request,
  clear,
  timeoutMs = SIGN_OUT_TIMEOUT_MS,
}: SignOutOptions): Promise<void> {
  let pending: Promise<unknown>;
  try {
    pending = request().catch(() => undefined);
  } catch {
    pending = Promise.resolve();
  }
  clear();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, timeoutMs);
  });
  await Promise.race([pending, limit]);
  clearTimeout(timer);
}
