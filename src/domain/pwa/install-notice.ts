/** Regras do aviso "Instalar app" (PWA). Sem React, sem DOM: a tela só lê o resultado. */

export type InstallPlatform = 'ios-safari' | 'other';
export type InstallNoticeKind = 'install' | 'ios-hint' | 'none';

export const INSTALL_NOTICE_DISMISS_MS = 30 * 24 * 60 * 60 * 1000;

export interface InstallNoticeInput {
  standalone: boolean;
  platform: InstallPlatform;
  /** O navegador (Chrome/Edge no Android e desktop) liberou `beforeinstallprompt`. */
  installPromptAvailable: boolean;
  dismissedAtMs: number | null;
  nowMs: number;
}

export function detectInstallPlatform(userAgent: string, maxTouchPoints: number): InstallPlatform {
  const iPhoneLike = /iPhone|iPad|iPod/.test(userAgent);
  const iPadAsMac = /Macintosh/.test(userAgent) && maxTouchPoints > 1;
  if (!iPhoneLike && !iPadAsMac) {
    return 'other';
  }
  if (/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(userAgent)) {
    return 'other';
  }
  return /Safari\//.test(userAgent) ? 'ios-safari' : 'other';
}

export function parseDismissedAt(raw: string | null): number | null {
  if (raw === null || !/^\d+$/.test(raw)) {
    return null;
  }
  return Number(raw);
}

function wasDismissedRecently(dismissedAtMs: number | null, nowMs: number): boolean {
  if (dismissedAtMs === null) {
    return false;
  }
  const elapsed = nowMs - dismissedAtMs;
  return elapsed >= 0 && elapsed < INSTALL_NOTICE_DISMISS_MS;
}

export function decideInstallNotice(input: InstallNoticeInput): InstallNoticeKind {
  if (input.standalone || wasDismissedRecently(input.dismissedAtMs, input.nowMs)) {
    return 'none';
  }
  if (input.platform === 'ios-safari') {
    return 'ios-hint';
  }
  return input.installPromptAvailable ? 'install' : 'none';
}
