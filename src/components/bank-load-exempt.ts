/** Telas que não leem o snapshot do banco (senha/2FA e aparência do dispositivo) seguem abertas se o carregamento falhar. */
const EXEMPT_PATHS: readonly string[] = ['/configuracoes', '/configuracoes/usuario', '/configuracoes/gerais'];

export function isBankLoadExemptPath(pathname: string): boolean {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return EXEMPT_PATHS.includes(normalized);
}
