import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { InstallNoticeView } from './install-app-notice';

const noop = () => undefined;
const render = (kind: 'install' | 'ios-hint' | 'none', installing = false) =>
  renderToStaticMarkup(createElement(InstallNoticeView, { kind, installing, onInstall: noop, onDismiss: noop }));

describe('InstallNoticeView (docs/design/pwa-instalacao.md)', () => {
  it('não renderiza nada quando não há aviso', () => {
    expect(render('none')).toBe('');
  });
  it('Android/Chrome: título, apoio e botões Agora não e Instalar, sem X', () => {
    const html = render('install');
    expect(html).toContain('aria-label="Instalar aplicativo"');
    expect(html).toContain('Instalar o In House Bank');
    expect(html).toContain('Abre direto da tela inicial, em tela cheia.');
    expect(html).toContain('>Agora não<');
    expect(html).toContain('>Instalar<');
    expect(html).not.toContain('Fechar dica de instalação');
    expect(html).toContain('alt=""');
    expect(html).not.toContain('aria-live');
  });
  it('Android: Agora não vem antes de Instalar (Instalar à direita)', () => {
    const html = render('install');
    expect(html.indexOf('Agora não')).toBeLessThan(html.indexOf('>Instalar<'));
  });
  it('Android: enquanto o diálogo abre, Instalar fica desabilitado como "Abrindo…"', () => {
    const html = render('install', true);
    expect(html).toContain('Abrindo…');
    expect(html).toContain('disabled');
    expect(html).not.toContain('>Instalar<');
  });
  it('iPhone: dica só com fechar, sem botões Instalar nem Agora não', () => {
    const html = render('ios-hint');
    expect(html).toContain('Instale na tela inicial');
    expect(html).toContain('Compartilhar');
    expect(html).toContain('&quot;Adicionar à Tela de Início&quot;');
    expect(html).toContain('aria-label="Fechar dica de instalação"');
    expect(html).not.toContain('>Instalar<');
    expect(html).not.toContain('Agora não');
  });
});
