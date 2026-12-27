# Estado atual do projeto

Última atualização: 2026-11-15 (SPEC-09 alinhada: Postgres no compose dev; observabilidade em `docs/observabilidade.md`).

Referência rápida para agentes e implementadores. Detalhes de domínio seguem em `docs/principios.md`, `docs/arquitetura.md` e `docs/banco.md`.

## Produto

App web para controlar empréstimos e compras parceladas com dinheiro próprio. **Não movimenta dinheiro** e não é meio de pagamento.

Stack: React, Vite, TypeScript, Tailwind, Vitest, Neon Postgres, JWT, PDF no cliente (`pdf-lib`). Produção no Cloudflare Worker com API e estáticos no mesmo domínio.

## Governança

- Specs em `docs/specs` (SPEC-01 a SPEC-14; ver `docs/auditoria-seguranca-2026-11.md` para segurança).
- **Regra ativa:** toda alteração de código que muda comportamento ou UI deve atualizar a spec relacionada no mesmo PR/trabalho.
- Este arquivo resume o estado **atual** da UI e decisões recentes; specs continuam sendo a fonte de critérios de aceite.

## Menu logado (hoje)

Barra inferior (3 itens): Início, Patrimônio (`/patrimonio` hub), Relatórios (`/relatorios` com abas Extrato e Resumo). Lateral `lg+`: grupos em `logged-shell-nav.ts` (Patrimônio: Financeiro, Caixinhas, Parcelamentos, Assistente financeiro; um item Relatórios). Só para `admin@codenes.com.br`: grupo **Holding** com **Cadastro de empresas** (`/holding/empresas`, lista + `/holding/empresas/novo`).

Rotas privadas principais: `/inicio`, `/patrimonio`, `/financeiro`, `/financeiro/saldo-livre`, `/caixinhas`, `/parcelamentos`, `/relatorios/parcelamento`, `/relatorios/extrato?tipo=…`, `/relatorios/resumo`, `/configuracoes`, `/holding/empresas` (admin web).

Rotas públicas extras: `/` (landing), `/lista-espera`, `/ferramentas/organizador`, `/ferramentas/gerar-carne` (rodapé **Ferramentas**), `/gerador-carne` (redireciona), `/docs` (hub técnico: stack, arquitetura, Neon, CI/CD, deploy, apresentação/vídeo; cabeçalho sticky; rodapé institucional com **Início**), `/docs/api` (Swagger), `/termos`, `/privacidade` com textos completos. Rodapé na landing e nas rotas públicas. Banner de cookies (SPEC-22). `GET /api/openapi.json` (SPEC-11). Não aparecem no menu logado.

## Parcelamentos — lista (`/parcelamentos`)

- Lista: em mobile/tablet, um badge de status por parcelamento (à direita do nome); desktop mantém colunas Pagador, Referência, Status, Retorno, Pagas.
- Filtros: busca, vencimento, status, ordenação.

## Parcelamentos — detalhe (`/parcelamentos/:planId`)

- Cabeçalho: pagador, status do plano, referência, retorno, WhatsApp.
- Ações no topo: **Editar**, **Reimprimir**, **Excluir** (checkboxes ocultos por padrão).
- Modo de seleção: 1º toque em **Reimprimir** ou **Excluir** mostra checkboxes; barra do topo mantém Editar/Reimprimir/Excluir primeiro e **Selecionar todas** + **Cancelar** numa segunda linha. 2º toque no mesmo botão confirma (Excluir vira **Confirmar exclusão** no modo exclusão).
- **Reimprimir:** no modo de reimpressão, gera PDF das marcadas (`selectInstallmentsForReprint`).
- **Excluir:** no modo exclusão, todas marcadas → plano inteiro; parte → só selecionadas; nenhuma → aviso.
- Cada parcela: fluxo de marcar paga (valor creditado no **saldo livre**), Pix, WhatsApp e ajustar valor/vencimento inalterados.
- Sem botões Reimprimir / Excluir parcela nem select “Ações” por parcela (área “Ajustar parcela” só valor e vencimento).

## Outras telas (resumo)

- **Início:** dashboard (SPEC-08 pendente em parte).
- **Financeiro:** KPIs clicáveis (saldo livre, caixinhas), patrimônio e rendimento estimado; cards **Contas a receber** e **Contas a pagar** só visuais (não clicáveis, SPEC-10). **Saldo livre** → `/financeiro/saldo-livre` (entrada/saída; card **Histórico** por mês, últimos 30 dias). Ao **excluir caixinha**, o saldo vira entrada no saldo livre com nota `Resgate da caixinha {nome}`. Parcela paga credita o saldo livre. Conta **demo:** até 3 caixinhas com movimentos e saldo livre fictício no snapshot (`demo-cash-box-data.ts`); extrato e histórico mostram **todos os meses** das movimentações fictícias (contas reais usam mês atual / 30 dias).
- **Relatórios / Extrato:** **Saldo livre**, **Caixinha** e **Parcelamento** (`tipo=INSTALLMENTS`, SPEC-16) com período, **Limpar filtro**, **Baixar extrato** e card **Histórico** por mês. Parcelamento: cinco cards de resumo sempre completos (Total do período, Recebido, Pendente, Em atraso, Parcelamentos registrados; o filtro de status só realça o card e muda lista e PDF) e linhas com vencimento, valor, status e pagador/referência. PDF parcelamento: `pdf-lib` com gerador próprio `generate-installment-extrato-pdf.ts` (`extrato-parcelamento-{status}-{de}_{ate}.pdf`): totais (Todos: total + recebido/pendente/em atraso; filtro: só o total do grupo), coluna Status com selo, azul da marca. PDF Caixinha (SPEC-10) no mesmo padrão: filtros Tipo (Todos/Aportes/Resgates) e Caixinha (com 2+), cards de entrada/saída/saldo líquido, arquivo `extrato-caixinha-{tipo}-{caixinha}-{de}_{ate}.pdf`; PDF Saldo livre no mesmo padrão: filtro Tipo (Todos/Entradas/Saídas), mesmos 3 cards, arquivo `extrato-saldo-livre-{tipo}-{de}_{ate}.pdf`; PDFs sem falha com emoji/texto não latino. Contas a pagar/receber ainda em desenvolvimento. **Relatórios / Divisões:** histórico das divisões do Assistente financeiro (item do menu Relatórios depois de Saldo livre; card no hub do celular; filtro Período como nos outros extratos, **Baixar extrato** em PDF `extrato-divisoes-{de}_{ate}.pdf` com os mesmos cards do resumo, sem filtro por Objetivo). **Relatórios / Resumo:** gráficos Recharts (SPEC-10 prevê extrato em texto no resumo — não implementado).
- **Configurações:** hub com Usuário, Beneficiário, Parcelamentos, Assistente financeiro, Financeiro, Gerais e Backup (SPEC-12, SPEC-24).
- **Assistente financeiro (`/assistente`, SPEC-24):** renda líquida + mês + objetivo → prévia por fatia → confirmar. Contas e Essenciais entra no Saldo livre; as outras fatias viram aportes nas caixinhas configuradas (descrição `Renda de MM/AAAA, fatia`). Avisa e exige confirmação extra se a mesma renda já foi aplicada no mês. Destinos e objetivo personalizado (soma 100%) em `/configuracoes/assistente`, salvos em `settings.income_assistant`. Nome da tela em `ASSISTANT_NAV_LABEL`. Tela (remake, Revisões 3 e 4) com faixa azul no topo (passos 1 renda e 2 objetivo em cartões), passo 3 em cartões por fatia com selo de destino, passo 4 "Revise e aplique" com bloco azul de Total na lateral sem sticky, status do passo 4 ("Esta renda já foi dividida em…" com botão "Aplicar de novo", ou aviso de outra renda no mês) e link "Ver relatório de divisões" no rodapé; o histórico mora no relatório **Relatórios / Divisões** (`/relatorios/divisoes`: filtro Período e PDF, 4 cartões do período, lista por mês (título só com o nome do mês, sem valor) com "Nª divisão do mês", cada aplicação guarda objetivo e valores por destino com links ao Saldo livre/caixinha), largura máxima 1280px só nesta página e barra fixa no celular enquanto o botão Aplicar não está na tela; falha parcial recarrega os dados e trava reaplicar; Esc fecha o painel. A tela do simulador na página inicial segue sem o link "Entrar na conta" e o texto diz que o assistente já está na conta.

- **App instalável (PWA, SPEC-25):** `public/manifest.webmanifest`, ícones em `public/icons/`, service worker `public/sw.js` (guarda só o shell e `/assets`; nunca `/api` nem respostas autenticadas; navegação offline cai no shell) registrado só em produção (`src/pwa/register-service-worker.ts`). Aviso "Instalar app" no `AppShell` (`beforeinstallprompt` no Android, dica no iPhone, dispensa por 30 dias). `worker/index.ts` serve `sw.js` e o manifest com tipo correto e `no-cache`. Abrir sem rede com token guardado não desloga: a área privada mostra "Sem conexão" + "Tentar de novo" (`src/lib/session-load.ts`); só 401/403 apagam o token. Cache de assets `ihb-assets-v2` (máx. 60, nunca HTML). Dados continuam só no servidor (sem modo local ainda). **Sair sem rede:** "Sair" sempre apaga o login deste aparelho (aviso ao servidor em melhor esforço, tempo limite de 3 s), mesmo sem internet ou com erro 5xx. **Correção (hotfix):** o service worker não responde mais navegação com resposta redirecionada (a Cloudflare redireciona `/index.html` para `/`, o que dava "Não é possível acessar esse site"/ERR_FAILED no app instalado). Shell buscado em `/`, cache `ihb-shell-v2` (o v1 é apagado) e nenhuma resposta 3xx/redirecionada é guardada.

## Contas e seed

Cadastro público fechado. Contas seed: admin e demo (`docs/banco.md`). RLS por `user_id`.

## CI

GitHub Actions: lint (oxlint), `test:coverage` com piso no Vitest. Deploy em `master` para Cloudflare. Docker: dev em `.docker/` (serviços `app` + Postgres `db`, `user: node`, volumes `node_modules` e `postgres_data`); produção local com `compose.prod.yaml` (8787). Observabilidade B: log JSON por `/api/*`, `GET /api/metrics`, `docs/slo.md`, smoke `perf/health-smoke.js`.

## Decisões recentes (UI)

| Data | Decisão |
| --- | --- |
| 2026-03-20 | Lista de parcelamentos: colunas Referência vs Status corrigidas no layout `lg`. |
| 2026-03-20 | Detalhe: checkboxes só após Reimprimir ou Excluir; confirmação no 2º toque; botão **Reimprimir**. |
| 2026-03-20 | Specs devem ser atualizadas junto com cada mudança; estado geral neste arquivo. |
| 2026-11-09 | Ações repetidas (editar, excluir, salvar, cancelar, parcela, etc.) usam `src/components/standard-action-buttons.tsx` (ícones Lucide + variantes `primary` / `soft` / `danger` / `ghost`). |
| 2026-11-09 | Tema escuro/claro logado: toggle na área logada grava `settings.theme` (antes só `localStorage`, sobrescrito ao carregar a conta). |
| 2026-11-11 | Login com Turnstile invisível: um clique espera o token; não mostra “Confirme o captcha” enquanto o desafio ainda corre (SPEC-13). |
