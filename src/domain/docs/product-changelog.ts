export interface ChangelogSection {
  title: 'Adicionado' | 'Alterado' | 'Corrigido';
  items: readonly string[];
}

export interface ChangelogRelease {
  version: string;
  date: string;
  sections: readonly ChangelogSection[];
}

/** Atualize junto com `docs/CHANGELOG.md` (mesmo conteúdo). */
export const PRODUCT_CHANGELOG: readonly ChangelogRelease[] = [
  {
    version: '0.2.6',
    date: '2026-11-21',
    sections: [
      {
        title: 'Adicionado',
        items: [
          'App instalável (SPEC-25): instale o In House Bank pelo navegador (Android/Chrome ou iPhone/Safari, Compartilhar > Adicionar à Tela de Início) e abra o app mesmo sem internet. Só o app é guardado no aparelho, nunca dados da conta; sem internet os dados continuam exigindo conexão, e abrir sem rede não desloga: aparece "Sem conexão" com "Tentar de novo". "Sair" também funciona sem internet: sempre encerra o login neste aparelho.',
          'Relatório Divisões (Relatórios, depois de Saldo livre): o Registro de divisões saiu do Assistente financeiro e virou relatório no padrão dos outros extratos: filtro Período, botão Baixar extrato (PDF), resumo e lista por mês, com a ordem quando há mais de uma divisão no mês. O título do mês mostra só o nome, sem valor, como nos outros extratos. No assistente, "Já aplicado" virou uma linha de status no passo 4 com o botão "Aplicar de novo", e o link "Objetivo personalizado" saiu do passo 3.',
          'Assistente financeiro refeito: faixa azul com renda e objetivos em cartões, passo 3 em cartões por fatia com selo de destino, resumo com bloco de Total e Aplicar dentro, Registro em linha do tempo com chips por destino, largura máxima de 1280px e barra fixa do celular mais estável.',
          'Assistente financeiro: Registro de divisões na tela (5 mais recentes e Ver todas), resumo como passo 4 sem acompanhar a rolagem, mês da renda sempre o atual e sem o link Ajustar destinos.',
          'Assistente financeiro redesenhado: passos numerados, resumo fixo com barra e botão Aplicar, motivo do bloqueio e botão fixo no celular. Esc fecha a confirmação e falha no meio da aplicação recarrega os dados e evita duplicar.',
          'Assistente financeiro (SPEC-24): divida a renda do mês entre Saldo livre e caixinhas por objetivo (Equilibrado, Foco em caixinhas, Contas altas ou personalizado), com aviso de repetição no mês. Destinos em Ajustes. O app não movimenta dinheiro real.',
          'Extrato de Parcelamento (SPEC-16): filtro de status (Todos, Pendentes, Quitados, Atrasados) e total de parcelamentos registrados no período.',
          'Extrato de Saldo livre (SPEC-10): filtro Tipo (Todos, Entradas, Saídas) e totais de entrada, saída e saldo líquido do período.',
          'Extrato de Caixinha (SPEC-10): filtro Tipo (Todos, Aportes, Resgates), seletor de Caixinha (com 2 ou mais) e totais de entrada, saída e saldo líquido do período.',
          'Landing pública com marketing, simulador de renda e ferramentas sem conta (organizador e gerador de parcelas).',
          'Lista de espera pública e painel admin; banner de cookies; política de privacidade em 12 seções (SPEC-22).',
        ],
      },
      {
        title: 'Alterado',
        items: [
          'Documentação: cabeçalho sticky, rodapé com Início, sumário fixo e menu mobile (SPEC-11).',
          'Rodapé em Ferramentas, Institucional e Legal; confirmação e e-mail duplicado na lista de espera.',
          'Extrato de Parcelamento passa a ter a URL /relatorios/parcelamento; selo de status e valor alinhados no histórico.',
          'Extrato de Parcelamento (SPEC-16): resumo sempre completo (total, recebido, pendente, em atraso e parcelamentos registrados), com visual renovado; o filtro de status muda a lista e o PDF.',
          'PDF do extrato de Parcelamento (SPEC-16): o nome do arquivo inclui o status do filtro (ex.: extrato-parcelamento-atrasados-…). No histórico em tela estreita, nome, referência e vencimento aparecem inteiros.',
          'PDF do extrato de Saldo livre (SPEC-10): novo visual azul no padrão da Caixinha, com coluna Tipo, totais e paginação sem cortar linhas; PDFs de Saldo livre e Caixinha aguentam emoji e texto não latino.',
          'PDF do extrato de Caixinha (SPEC-10): novo visual azul, coluna Tipo com selo, totais, paginação sem cortar linhas e nome do arquivo com tipo e caixinha (ex.: extrato-caixinha-aportes-todas-…).',
          'PDF do extrato de Parcelamento (SPEC-16): totais por status, coluna Status com selo colorido, visual em azul da marca e paginação sem cortar linhas.',
        ],
      },
      {
        title: 'Corrigido',
        items: [
          'App instalável: o app instalado podia abrir com "Não é possível acessar esse site". Corrigido no service worker (não usa mais resposta redirecionada); a atualização chega sozinha, sem reinstalar.',
          'Ao abrir ou recarregar uma tela pela URL (Novo parcelamento, Ajustes, Caixinhas, Saldo livre e outras), campos como Beneficiário, Pix e destinos do Assistente financeiro apareciam em branco mesmo com os dados salvos, e salvar de novo apagava o que estava salvo. Agora a tela só aparece depois que os dados da conta carregam, e nada é gravado enquanto eles não carregarem. Usuário e Configurações gerais continuam acessíveis se o carregamento falhar.',
        ],
      },
    ],
  },
  {
    version: '0.2.5',
    date: '2026-11-17',
    sections: [
      {
        title: 'Adicionado',
        items: [
          'Holding: ativar e inativar cadastro de empresa e demonstração (SPEC-20); login inativo orienta contato.',
        ],
      },
    ],
  },
  {
    version: '0.2.4',
    date: '2026-11-15',
    sections: [
      {
        title: 'Adicionado',
        items: [
          'Extrato de parcelamento em Relatórios (SPEC-16): resumo do período, histórico e PDF Baixar extrato.',
          'Cadastro em /cadastro no dev local (SPEC-15); em produção o cadastro público permanece desativado por padrão.',
          'Holding (SPEC-17): admin cadastra empresas em /holding/empresas (só menu desktop).',
        ],
      },
      {
        title: 'Alterado',
        items: [
          'Holding (SPEC-18): lista com ID cadastro (registration_code), logo, caixinhas e selos Ativo / troca de senha; cadastro em /holding/empresas/novo.',
        ],
      },
      {
        title: 'Corrigido',
        items: [
          'Salvar tema em dev Docker: GET /api/bank deixa de falhar após PUT em settings (transação pg-neon-compat).',
        ],
      },
    ],
  },
  {
    version: '0.2.3',
    date: '2026-11-11',
    sections: [
      {
        title: 'Corrigido',
        items: [
          'Login: captcha invisível espera o token no mesmo clique; o botão mostra Entrando… enquanto isso.',
        ],
      },
      {
        title: 'Adicionado',
        items: [
          'Projeto B (SPEC-09): health integration, métrica api_requests_total, SLO, ADR BankRepository, openapi.yaml e k6 smoke.',
          'CI roda test:coverage com piso mínimo.',
        ],
      },
    ],
  },
  {
    version: '0.2.2',
    date: '2026-11-11',
    sections: [
      {
        title: 'Corrigido',
        items: [
          'Segurança: recover desligado no Worker por padrão; 2FA begin exige senha+código se já ativo; senha atual na troca de senha.',
          'Headers de segurança; validação de import JSON; Docker/entrypoint sem gravar .dev.vars na raiz.',
        ],
      },
    ],
  },
  {
    version: '0.2.1',
    date: '2026-11-10',
    sections: [
      {
        title: 'Adicionado',
        items: [
          'Hub Relatórios com Extrato por tipo (Saldo livre, Caixinha) e Resumo.',
          'Extrato: período, Limpar filtro, histórico por mês e Baixar PDF (caixinha e saldo livre).',
          'PDF do extrato de saldo livre com resumo, saldo por linha e rodapé paginado (html2pdf.js).',
          'Conta demo com snapshot fictício e extrato alinhado às datas de exemplo.',
          'Entrada no saldo livre ao excluir caixinha (nota Resgate da caixinha).',
          'Hub Configurações (SPEC-12): usuário, beneficiário, carnê, financeiro, backup JSON.',
          'Simulador de juros no carnê; Docker de desenvolvimento (.docker/).',
        ],
      },
      {
        title: 'Alterado',
        items: [
          'PDF do carnê e extrato de caixinha com utilitários compartilhados em src/pdf/ e layout atualizado.',
          'Parcelamentos: paginação, vencimento e botões padronizados; Início com próximas parcelas.',
          'Saldo livre: lançamento em linha única; menu mobile com Configurações.',
        ],
      },
      {
        title: 'Corrigido',
        items: [
          'Calendário de vencimento no mobile; demo sem persistência no Neon; tema claro/escuro persistente.',
        ],
      },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-11-07',
    sections: [
      {
        title: 'Adicionado',
        items: [
          'Resgate do saldo livre com histórico (`free_balance_withdrawals`) e linhas no extrato (Saldo livre / Caixinha).',
          'Entrada e saída em `/financeiro/saldo-livre`; crédito automático no saldo livre ao marcar parcela paga.',
          'Documentação pública em `/docs` (stack, Neon, CI/CD, deploy, apresentação) e referência OpenAPI em `/docs/api`.',
          'Termos de uso e política de privacidade completos.',
          'Changelog do produto nesta seção.',
        ],
      },
      {
        title: 'Alterado',
        items: [
          'Financeiro: KPIs clicáveis; cards placeholder de contas a pagar/receber; rendimento estimado mantido na página.',
          'Caixinha: excluir e voltar no topo do detalhe; formulário de lançamento com entrada/saída semântica no saldo livre.',
        ],
      },
    ],
  },
  {
    version: '0.1.0',
    date: '2026-03-20',
    sections: [
      {
        title: 'Adicionado',
        items: [
          'Área de caixinhas (`/caixinhas`), painel financeiro e fluxo de parcelamentos com seleção para reimprimir/excluir.',
          'Contas seed admin e demo; persistência Neon com RLS por `user_id`.',
        ],
      },
    ],
  },
];
