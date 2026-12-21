import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const bankState = vi.hoisted(() => ({ ready: false, error: null as string | null }));

vi.mock('./bank-context', () => ({
  useBank: () => bankState,
}));

import { BankLoadGate } from './bank-load-gate';
import { isBankLoadExemptPath } from './bank-load-exempt';

function render(path: string): string {
  return renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: [path] },
      createElement(BankLoadGate, null, createElement('p', null, 'CONTEUDO-DA-PAGINA')),
    ),
  );
}

/**
 * Regressão: telas montavam o formulário com o snapshot ainda vazio (useState/defaultValue só leem na
 * 1ª renderização), então o que estava salvo no banco aparecia em branco (ex.: Ajustes, /parcelamentos/novo).
 * O portão vale para todas as rotas logadas, menos Usuário e Gerais, que não dependem do carregamento.
 */
describe('BankLoadGate: nenhuma tela logada monta antes de carregar os dados da conta', () => {
  beforeEach(() => {
    bankState.ready = false;
    bankState.error = null;
  });

  it.each(['/parcelamentos/novo', '/caixinhas', '/financeiro/saldo-livre', '/inicio', '/configuracoes/assistente'])(
    'enquanto carrega (%s): esqueleto, sem conteúdo',
    (path) => {
      const html = render(path);
      expect(html).toContain('aria-busy="true"');
      expect(html).not.toContain('CONTEUDO-DA-PAGINA');
    },
  );

  it.each(['/parcelamentos/novo', '/caixinhas', '/configuracoes/financeiro'])(
    'com falha ao carregar (%s): aviso com Tentar de novo, sem conteúdo',
    (path) => {
      bankState.ready = true;
      bankState.error = 'Não foi possível falar com o banco.';
      const html = render(path);
      expect(html).toContain('role="alert"');
      expect(html).toContain('Não foi possível carregar os dados.');
      expect(html).toContain('Tentar de novo');
      expect(html).not.toContain('CONTEUDO-DA-PAGINA');
    },
  );

  it('com os dados carregados, mostra a página', () => {
    bankState.ready = true;
    const html = render('/parcelamentos/novo');
    expect(html).toContain('CONTEUDO-DA-PAGINA');
    expect(html).not.toContain('aria-busy');
  });

  it.each(['/configuracoes', '/configuracoes/usuario', '/configuracoes/gerais'])(
    'Usuário, Gerais e o hub continuam abertos mesmo se o carregamento falhar (%s)',
    (path) => {
      expect(isBankLoadExemptPath(path)).toBe(true);
      bankState.ready = true;
      bankState.error = 'falha';
      expect(render(path)).toContain('CONTEUDO-DA-PAGINA');
      bankState.ready = false;
      bankState.error = null;
      expect(render(path)).toContain('CONTEUDO-DA-PAGINA');
    },
  );

  it('rotas que leem o snapshot não são isentas', () => {
    for (const path of ['/configuracoes/conta', '/configuracoes/backup', '/configuracoes/gerais-x', '/inicio']) {
      expect(isBankLoadExemptPath(path)).toBe(false);
    }
  });
});
