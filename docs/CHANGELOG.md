# Changelog

Marcos do produto In House Bank. Atualize **neste arquivo** e em `src/domain/docs/product-changelog.ts` no mesmo trabalho (SPEC-11).

## [Unreleased]

### Adicionado

- **App instalável (PWA, etapa 1, SPEC-25):** o In House Bank pode ser instalado pelo navegador (Android/Chrome e iPhone/Safari) e abre o app já carregado sem internet. Manifest e ícones, service worker que guarda só o app (nunca `/api` nem dados da conta) e aviso discreto "Instalar app" (no iPhone, a dica Compartilhar > Adicionar à Tela de Início), dispensável por 30 dias. Sem internet, os dados seguem exigindo conexão (alerta "Tentar de novo"). Cloudflare serve `sw.js` e o manifest com o tipo certo e sem cache longo. Abrir o app sem internet com a conta já entrada não desloga mais: aparece "Sem conexão" com "Tentar de novo" e, ao voltar a rede, segue logado. Ainda sem modo local (etapa 2). **Sair sem rede:** "Sair" sempre apaga o login deste aparelho (aviso ao servidor em melhor esforço, tempo limite de 3 s), mesmo sem internet ou com erro 5xx.
- **Relatório Divisões** (`/relatorios/divisoes`, menu Relatórios depois de Saldo livre e card no hub do celular): o Registro de divisões saiu do Assistente financeiro e virou relatório, no padrão dos outros extratos: filtro **Período** (mesmo seletor, datas e padrão dos outros relatórios, pela data de aplicação; sem filtro por Objetivo), botão **Baixar extrato** (PDF `extrato-divisoes-{de}_{ate}.pdf`), resumo do período (divisões, total, Saldo livre × caixinhas) e lista por mês (só o nome do mês no título, sem valor, como nos outros extratos; nota quando há registro antigo sem detalhe fora dos percentuais); quando há mais de uma divisão no mês, cada uma mostra a data e "Nª divisão do mês". No assistente, o bloco "Já aplicado" e o botão "Ver no extrato" viraram uma linha de status no passo 4 ("Esta renda já foi dividida em…", botão "Aplicar de novo"), o link "Objetivo personalizado: criar em Ajustes" saiu do passo 3 e "Ver relatório de divisões" aparece no passo 4 e na tela de sucesso.
- **Assistente financeiro** refeito: faixa azul no topo com renda e objetivos em cartões grandes, passo 3 em cartões por fatia com selo "Saldo livre · Fixo", "Definido" ou "Sem caixinha", resumo (passo 4) com bloco azul de Total e botão Aplicar dentro, Registro de divisões em linha do tempo com chips por destino (levam ao Saldo livre ou à caixinha) e conteúdo centralizado até 1280px em telas grandes. No celular, a barra fixa de Aplicar só some quando o botão do resumo está bem à vista. A tela de sucesso agora mostra o Registro.
- **Assistente financeiro**: novo **Registro de divisões** na própria tela (mês, data, renda, objetivo e o que foi para o Saldo livre e para cada caixinha; 5 mais recentes e Ver todas). O resumo virou o passo 4 ("Revise e aplique"), fica parado na lateral em vez de acompanhar a rolagem, o mês da renda é sempre o mês atual e o link "Ajustar destinos" saiu (o passo 3 já escolhe a caixinha). O nome da caixinha não é mais cortado.
- **Assistente financeiro** redesenhado: passos numerados (renda em destaque, mês com setas, objetivos em cartões com mini-barra, destino de cada parte), resumo fixo com barra, motivo do bloqueio e botão Aplicar, e botão fixo no rodapé no celular. Corrige o objetivo inicial, recarrega os dados se a aplicação falhar no meio (e trava nova tentativa para não duplicar), Esc fecha o painel de confirmação e a soma usa vírgula. Na página inicial, o texto do simulador agora diz que o assistente já está na conta.
- **Assistente financeiro** (SPEC-24, `/assistente`, em Patrimônio): informe renda líquida, mês e objetivo (Equilibrado 50/30/20, Foco em caixinhas 50/20/30, Contas altas 60/20/20 ou um personalizado); ao confirmar, Contas e Essenciais entra no Saldo livre e cada outra fatia vira aporte na caixinha configurada, com data e descrição. Avisa se a renda já foi aplicada no mês. Destinos e objetivo personalizado em Ajustes (`/configuracoes/assistente`), por usuário (`settings.income_assistant`). O app não movimenta dinheiro real.
- Extrato de **Saldo livre** (SPEC-10): filtro **Tipo** (Todos, Entradas, Saídas) e cards Total que entrou, Total que saiu e Saldo líquido do período (sempre completos na tela; o filtro realça o card), no mesmo padrão da Caixinha.
- Extrato de **Caixinha** (SPEC-10): filtro **Tipo** (Todos, Aportes, Resgates), seletor de **Caixinha** (aparece com 2 ou mais) e cards Total que entrou, Total que saiu e Saldo líquido do período (sempre completos na tela; o filtro realça o card).
- Extrato de **Parcelamento** (SPEC-16): filtro de status (Todos, Pendentes, Quitados, Atrasados; atrasados no topo em Pendentes) e total de parcelamentos registrados no período.
- Ativar/inativar cadastro de empresa e demo no holding (SPEC-20); login bloqueado com orientação de contato.
- Extrato de **Parcelamento** (SPEC-16): resumo do período, histórico por mês e **Baixar extrato** (PDF), alinhado a Caixinha/Saldo livre.
- Cadastro em `/cadastro` (SPEC-15): ligado por padrão no dev local; produção desligada até `AUTH_SIGN_UP_ENABLED=true` no Worker.
- Holding (SPEC-17, SPEC-18): admin lista contas, permissões de acesso e cadastra empresas (`/holding/empresas`, `/holding/empresas/novo`); `GET`/`POST`/`PATCH` em `/api/holding/companies`.

### Alterado

- Página inicial: o card do Simulador de Assistente não tem mais o link "Entrar na conta".
- PDF do extrato de **Saldo livre** (SPEC-10): novo visual no padrão da Caixinha e do Parcelamento (azul, coluna Tipo com selo, totais, paginação sem cortar linhas, rodapé com "Página n de N", valores sem R$); nome `extrato-saldo-livre-{tipo}-{de}_{ate}.pdf`. PDFs de Saldo livre e Caixinha não falham mais com emoji ou texto não latino (trocados por `?`); nome da caixinha no arquivo limitado a 40 caracteres. Na lista do extrato, em tela estreita, o nome do movimento quebra de linha em vez de ser cortado.
- PDF do extrato de **Caixinha** (SPEC-10): novo visual no padrão do Parcelamento (cabeçalho azul-claro, coluna Tipo com selo, totais, paginação sem cortar linhas, rodapé com "Página n de N", valores sem R$). Nome do arquivo: `extrato-caixinha-{tipo}-{caixinha}-{de}_{ate}.pdf`. PDF de Saldo livre inalterado.
- PDF do extrato de **Parcelamento** (SPEC-16): o nome do arquivo agora inclui o filtro de status, no padrão `extrato-parcelamento-{status}-{de}_{ate}.pdf` (todos, pendentes, quitados, atrasados). No histórico em tela estreita (celular), nome do cliente, referência e vencimento aparecem inteiros: valor e selo ficam à direita, um sobre o outro.
- PDF do extrato de **Parcelamento** (SPEC-16): totais (Todos: total + recebido/pendente/em atraso; filtro: só o total do grupo), coluna Status com selo colorido, valores sem `+`, azul da marca no lugar do verde, cabeçalho sem sobreposição e paginação sem cortar linhas. Outros extratos inalterados.
- Extrato de **Parcelamento** (SPEC-16): os cards de resumo da tela ficam sempre completos (Total do período em destaque, Recebido, Pendente, Em atraso e Parcelamentos registrados), iguais em qualquer filtro e batendo com o PDF de Todos; o filtro de status muda só a lista e o PDF, e o card do status escolhido ganha realce. Visual mais limpo (cards de mesma altura, indicadores de cor, títulos de mês discretos). PDF sem o texto "(não movimenta dinheiro real)" no rodapé.
- Extrato de Parcelamento agora em `/relatorios/parcelamento` (a URL antiga redireciona).

### Corrigido

- **App instalável (PWA):** o app instalado e o site, depois da primeira visita, podiam abrir com "Não é possível acessar esse site" (ERR_FAILED). O service worker respondia a navegação com uma resposta redirecionada (a Cloudflare redireciona `/index.html` para `/`). Agora o shell é buscado em `/`, respostas redirecionadas não são entregues nem guardadas, e o cache antigo é apagado sozinho na atualização (SPEC-25).
- **Todas as telas logadas** (Ajustes, Novo parcelamento, Caixinhas, Saldo livre, Início, relatórios): ao abrir ou recarregar a página direto pela URL, formulários que partem dos dados salvos (Beneficiário, Pix, Instituição e Cidade do carnê; destinos do Assistente financeiro em "Escolher caixinha…") abriam em branco e salvar de novo apagava o que estava salvo. Um portão único no shell logado (`BankLoadGate`) só mostra a tela depois que os dados da conta carregam (esqueleto enquanto carrega; aviso com "Tentar de novo" se falhar). Usuário (senha e 2FA) e Configurações gerais continuam abertos mesmo se o carregamento falhar. Além disso, nenhuma gravação de dados da conta (`run`, `applyIncomeSplit`, tema) acontece antes do carregamento ou depois de uma falha (`guardBankWrites`).
- Extrato de Parcelamento: selo de status e valor alinhados em todas as linhas do histórico.
- Postgres local (`pg-neon-compat`): transação devolve linhas de cada query — corrige `GET /api/bank` 500 após salvar tema/configurações.

### Corrigido

- **Marca IH:** `favicon.svg` volta ao texto centralizado (paths distorciam o ícone no app e na aba).
- **Favicon (prod e localhost):** `favicon.ico` + links no `index.html` — aba sem logo Vite (cache / fallback).

### Desenvolvimento

- Dev Container: **`postAttachCommand`** garante Vite ao conectar; porta **5173** só via publish do compose (sem `forwardPorts` duplicado); `start-dev-server.sh` reinicia Vite zumbi.
- **k6** na imagem dev (`.docker/Dockerfile.dev`); README focado em **Produção** + **Dev Container** (Vite sobe no `postStartCommand`, sem `make dev` duplicado).
- Doc de **rollback em produção** (`/docs/ci-cd`, `/docs/deploy`, README): Cloudflare, `wrangler rollback` e `git revert` na `master`.
- Compose dev com **Postgres** (`postgres:17-bookworm`), `.docker/.env.example` simplificado e driver local `pg` no Vite (`pg-neon-compat.ts`); Worker/prod inalterados (`neon-sql.ts`).
- SPEC-09 atualizada (Postgres no compose dev). Doc [`docs/observabilidade.md`](observabilidade.md) para logs e métricas.
- Compose dev: **Prometheus + Grafana** (só local). [`docs/metricas.md`](metricas.md). `/api/metrics` com exposição Prometheus.

## [0.2.6] — 2026-11-21

Site público: landing, ferramentas, lista de espera, cookies e documentação.

### Adicionado

- Landing `/` com marketing, simulador de divisão de renda e links para ferramentas (SPEC-03).
- Ferramentas sem conta: **Assistente financeiro** (`/ferramentas/organizador`) e **Gerador de parcelas** (`/ferramentas/gerar-carne`); `/gerador-carne` redireciona.
- **Lista de espera** (`/lista-espera`, `POST /api/waitlist`, painel em `/holding/lista-espera` para admin) com cartão de confirmação e e-mail duplicado tratado (SPEC-22).
- Banner de **cookies** (Aceitar / Recusar) e link **Preferências de cookies** no rodapé.
- Política de privacidade reestruturada (12 seções: LGPD, lista de espera, Neon, Cloudflare, Turnstile).

### Alterado

- Documentação `/docs`: cabeçalho sticky, rodapé com **Início**, sumário fixo no desktop, menu mobile em tela cheia (SPEC-11).
- Rodapé público em três colunas: **Ferramentas**, **Institucional**, **Legal**.
- `/entrar` e landing apontam para lista de espera com cadastro público fechado.

## [0.2.3] — 2026-11-11

### Corrigido

- Login: o captcha invisível não pede um segundo clique. O envio espera o token e o botão mostra **Entrando…**.

### Projeto B (SPEC-09)

- Integração HTTP: `health.integration.spec.ts` (health + metrics sem Neon).
- Log JSON por `/api/*`, `GET /api/metrics`, `docs/slo.md`.
- Coverage com piso no CI (`test:coverage`).
- ADR `docs/adr/0001-bank-repository.md`, `docs/openapi.yaml`, smoke `perf/health-smoke.js`.

## [0.2.2] — 2026-11-11

### Segurança

- Recuperação por e-mail desligada no Worker por padrão (SPEC-14); CI exige Turnstile no deploy.
- 2FA: `totp/begin` não desativa TOTP sem senha e código quando já ativo.
- Troca de senha exige senha atual (exceto primeiro acesso); headers de segurança na API e nos assets.
- Import de backup validado; Docker ignora `.env`/`.dev.vars`; entrypoint usa `--env-file` temporário.
- Relatório: `docs/auditoria-seguranca-2026-11.md`.

## [0.2.1] — 2026-11-10

Versão de consolidação dos commits locais após **0.2.0** (extrato, relatórios, PDFs, configurações e demo).

### Adicionado

- Hub **Relatórios** com **Extrato** por tipo (Saldo livre, Caixinha, demais em desenvolvimento) e **Resumo**.
- Extrato de Saldo livre e Caixinha: filtro de **período**, **Limpar filtro**, histórico por mês na tela e **Baixar extrato** em PDF.
- PDF do extrato de **saldo livre** (HTML + `html2pdf.js`): cards de resumo, saldo após cada movimentação, rodapé com paginação.
- Conta **demo**: snapshot fictício de caixinhas e saldo livre; extrato demo com período das movimentações de exemplo.
- **Entrada no saldo livre** ao excluir caixinha, com nota `Resgate da caixinha {nome}` no histórico e no extrato.
- Hub **Configurações** (SPEC-12): Usuário, Beneficiário, Parcelamentos, Financeiro, Gerais, Backup (JSON, logotipo, textos do carnê e WhatsApp).
- **Simulador de juros** no carnê (valor, taxa e quantidade de parcelas).
- Ambiente **Docker** de desenvolvimento (compose na pasta `.docker/`).

### Alterado

- PDF do **carnê** e extrato de **caixinha** (`pdf-lib`): utilitários em `src/pdf/`, cabeçalho azul-marinho e extrato caixinha agrupado por mês.
- **Parcelamentos**: paginação, ordenação por vencimento e botões de ação padronizados.
- **Início**: próximas parcelas por vencimento; tabela no desktop.
- **Saldo livre**: lançamento em uma linha (entrada e saída).
- Menu mobile: atalho **Configurações** e ícones na navegação.

### Corrigido

- Calendário de vencimento nos filtros fecha corretamente no celular.
- Conta demo não grava mutações no Neon (sessão de demonstração isolada).
- Preferência de **tema** claro/escuro persiste após recarregar a página.

## [0.2.0] — 2026-11-07

### Adicionado

- Resgate do saldo livre com histórico (`free_balance_withdrawals`) e linhas no extrato (Saldo livre / Caixinha).
- Entrada e saída em `/financeiro/saldo-livre`; crédito automático no saldo livre ao marcar parcela paga.
- Documentação pública em `/docs` e referência OpenAPI em `/docs/api`.
- Termos de uso e política de privacidade.
- Página de changelog em `/docs/changelog`.

### Alterado

- Financeiro: KPIs clicáveis; placeholders de contas a pagar/receber.
- Caixinha: excluir e voltar no topo do detalhe.

## [0.1.0] — 2026-03-20

### Adicionado

- Caixinhas, financeiro e parcelamentos com reimpressão/exclusão em lote.
- Neon + RLS; contas seed admin e demo.
