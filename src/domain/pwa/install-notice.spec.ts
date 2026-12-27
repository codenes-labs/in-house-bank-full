import { describe, expect, it } from 'vitest';
import {
  INSTALL_NOTICE_DISMISS_MS,
  decideInstallNotice,
  detectInstallPlatform,
  parseDismissedAt,
  type InstallNoticeInput,
} from './install-notice';

const NOW = Date.UTC(2026, 11, 27, 12, 0, 0);

function input(overrides: Partial<InstallNoticeInput> = {}): InstallNoticeInput {
  return { standalone: false, platform: 'other', installPromptAvailable: false, dismissedAtMs: null, nowMs: NOW, ...overrides };
}

describe('decideInstallNotice', () => {
  it('mostra "install" no Chrome/Android só quando o navegador liberou a instalação', () => {
    expect(decideInstallNotice(input({ installPromptAvailable: true }))).toBe('install');
    expect(decideInstallNotice(input({ installPromptAvailable: false }))).toBe('none');
  });

  it('mostra a dica de Compartilhar no iPhone/Safari', () => {
    expect(decideInstallNotice(input({ platform: 'ios-safari' }))).toBe('ios-hint');
  });

  it('não mostra nada se o app já está instalado (standalone)', () => {
    expect(decideInstallNotice(input({ standalone: true, installPromptAvailable: true }))).toBe('none');
    expect(decideInstallNotice(input({ standalone: true, platform: 'ios-safari' }))).toBe('none');
  });

  it('lembra a dispensa por 30 dias e volta depois', () => {
    const recent = NOW - 1000;
    const old = NOW - INSTALL_NOTICE_DISMISS_MS - 1;
    expect(decideInstallNotice(input({ installPromptAvailable: true, dismissedAtMs: recent }))).toBe('none');
    expect(decideInstallNotice(input({ platform: 'ios-safari', dismissedAtMs: recent }))).toBe('none');
    expect(decideInstallNotice(input({ installPromptAvailable: true, dismissedAtMs: old }))).toBe('install');
  });
});

describe('detectInstallPlatform', () => {
  const safariIphone =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
  it('reconhece Safari no iPhone', () => {
    expect(detectInstallPlatform(safariIphone, 5)).toBe('ios-safari');
  });
  it('reconhece Safari no iPad que se apresenta como Mac', () => {
    const ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15';
    expect(detectInstallPlatform(ua, 5)).toBe('ios-safari');
    expect(detectInstallPlatform(ua, 0)).toBe('other');
  });
  it('outros navegadores do iPhone e Android não são ios-safari', () => {
    const chromeIos = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/123.0 Mobile/15E148 Safari/604.1';
    const android = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0 Mobile Safari/537.36';
    expect(detectInstallPlatform(chromeIos, 5)).toBe('other');
    expect(detectInstallPlatform(android, 5)).toBe('other');
  });
});

describe('parseDismissedAt', () => {
  it('lê número válido e ignora lixo', () => {
    expect(parseDismissedAt('1766836800000')).toBe(1766836800000);
    expect(parseDismissedAt(null)).toBeNull();
    expect(parseDismissedAt('abc')).toBeNull();
    expect(parseDismissedAt('-5')).toBeNull();
  });
});
