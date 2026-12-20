# SPEC-24 Assistente financeiro (divisão da renda do mês)

Status: implementada (sem commit). Design: `docs/design/assistente-financeiro.md`.

O nome exibido vem de uma constante única, `ASSISTANT_NAV_LABEL` (`src/domain/navigation/assistant-nav-label.ts`).

## Objetivo

Informar a renda líquida do mês e um objetivo; ao confirmar, o app distribui o valor: a fatia **Contas e Essenciais** vira entrada no **Saldo livre** e cada outra fatia vira **aporte** na caixinha configurada. O app não movimenta dinheiro real.

## Regras

- Objetivos prontos (fonte: `SALARY_SPLIT_STRATEGIES`): Equilibrado 50/30/20, Foco em caixinhas 50/20/30, Contas altas 60/20/20 (Contas e Essenciais / Lazer e Livre / Caixinhas).
- Objetivo personalizado (um por usuário): nome (1–30), Contas e Essenciais com percentual editável (sempre Saldo livre), 1 a 4 outras fatias (nome 1–24, únicas, percentual > 0, caixinha obrigatória). A soma deve ser exatamente 100%.
- Valores em centavos inteiros: cada fatia comum arredonda para baixo; a sobra fica em Contas e Essenciais; a soma é igual à renda.
- Cada fatia comum precisa de caixinha. Sem caixinha, ou caixinha excluída, ou limite excedido: o botão Aplicar fica bloqueado.
- Lançamentos usam as regras existentes (`applyCashBoxMovement`, `saveFreeBalanceDeposit`), com data de hoje e descrição `Renda de MM/AAAA, <fatia>`.
- Idempotência: a divisão confirmada é registrada (mês, renda, objetivo, data, nome do objetivo e o que foi para cada destino; últimas 36). O mês da renda é sempre o mês atual (somente leitura), então a idempotência por mês usa o mês de hoje. Mesma renda no mesmo mês mostra, no passo 4, a linha "Esta renda já foi dividida em DD/MM/AAAA." e o botão vira "Aplicar de novo", que só reaplica com confirmação explícita ("Aplicar mesmo assim"). Renda diferente no mês mostra o aviso "Já existe uma divisão de R$ X neste mês. Esta seria outra." Prioridade da linha de status: erro/limite, caixinha faltando, já aplicado, outra renda no mês, pronto.
- Destinos e objetivo personalizado são por usuário, em `settings.income_assistant` (jsonb, RLS da tabela `settings`).

## Telas

- `/assistente` (Patrimônio): passos 1 renda (com o mês atual em texto), 2 objetivo, 3 destino de cada parte e 4 "Revise e aplique" (resumo na lateral no desktop, sem acompanhar a rolagem; no celular vem depois do passo 3). No celular, a barra fixa de rodapé com total e Aplicar só aparece quando o passo 4 não está na tela. Abaixo dos passos, o **Registro de divisões** (5 mais recentes, "Ver todas", estado vazio, link para o extrato). Sem seletor de mês e sem link "Ajustar destinos"; objetivo personalizado é criado em Ajustes (link discreto no passo 3). Confirmar em painel e resumo de sucesso. Visual conforme `docs/design/assistente-financeiro.md` (Revisão 3, remake): faixa azul no topo com renda e objetivos em cartões grandes, passo 3 em cartões por fatia (selo "Saldo livre · Fixo" / "Definido" / "Sem caixinha"), passo 4 com bloco azul de Total na coluna da direita, Registro em linha do tempo com chips por destino (cada chip leva ao Saldo livre ou à caixinha), conteúdo com largura máxima de 1280px só nesta página. A tela de sucesso mostra o Registro.
- `/configuracoes/assistente`: destinos por objetivo e editor do objetivo personalizado.

## Critérios verificáveis

- [x] 4.500,00 em Equilibrado = 2.250,00 / 1.350,00 / 900,00 (soma = renda).
- [x] Soma ≠ 100% ou nome vazio: objetivo personalizado não salva.
- [x] Aplicar cria 1 entrada no Saldo livre e 1 aporte por caixinha, com data e descrição.
- [x] Mesma renda no mesmo mês pede confirmação extra.
- [x] Dados de outro usuário nunca são lidos: coluna na tabela `settings` já protegida por RLS; `parseIncomeAssistantConfig` normaliza o que entra e sai.
- [x] Testes: `src/domain/income-assistant/*.spec.ts`.
- [x] Objetivo inicial é o primeiro da lista (`50-30-20`); caixinha lembrada persiste e aparece pré-selecionada (`assistant-flow.spec.ts`).
- [x] Falha no meio da aplicação: dados são recarregados; nova aplicação fica travada com aviso para conferir o extrato (`apply-income-split-writes.spec.ts`, `bank-context-run.spec.ts`).
- [x] Esc fecha o painel de confirmação e devolve o foco ao botão de origem (`OverlayPanel`).
- [x] Soma do objetivo personalizado usa vírgula (`format-split-sum.spec.ts`).
- [x] Mês da renda = mês atual, sem seletor (`income-month.spec.ts`).
- [x] Registro: mais recentes primeiro, 5 visíveis + "Ver todas", linhas por destino guardadas e normalizadas no servidor (`income-history.spec.ts`, `income-assistant-config.spec.ts`). Registros antigos sem linhas mostram aviso.
- [x] Revisão 4: o Registro de divisões saiu de `/assistente` e virou o relatório **Divisões** (`/relatorios/divisoes`, menu Relatórios depois de Saldo livre e card no hub do celular; `ASSISTANT_REPORT_ROUTE`/`ASSISTANT_REPORT_LABEL`). Filtro **Período** (mesmo `DueDateRangePicker` e regra dos outros extratos, pela data de aplicação; padrão: na demo, da primeira à última divisão; fora dela, o mês atual; "Limpar filtro"); sem filtro por Objetivo; botão **Baixar extrato** (PDF `pdf-lib` no padrão dos outros, `extrato-divisoes-{de}_{ate}.pdf`, desabilitado sem divisões no período); cartões Divisões, Total dividido, No Saldo livre e Nas caixinhas refletem o período; lista por mês (só o nome do mês no título, sem valor, como nos outros extratos; nota quando há registro antigo sem detalhe fora dos percentuais); cada divisão mostra destino, valor e barra fina, com link para Saldo livre/caixinha pela mesma regra de `destinationRouteFor`; estados vazio, vazio com filtro, carregando, erro e registro antigo sem detalhe. Funções puras em `income-history.ts` (`filterApplicationsByPeriod`, `groupApplicationsByMonth`, `applicationSplitCents`, `summarizeApplications`) com testes. Mais de uma divisão no mesmo mês mostra a data e "Nª divisão do mês" (a ordem é a de salvamento; o registro guarda só a data, sem hora). O bloco verde "Já aplicado" e o botão "Ver no extrato" saíram do topo da tela; o link "Objetivo personalizado: criar em Ajustes" saiu do passo 3 (o cartão Personalizado do passo 2 permanece); o rodapé do passo 4 e a tela de sucesso levam ao relatório ("Ver relatório de divisões"). Sem filtro por caixinha.
- [x] Remake: selo do destino por fatia, rota do chip por tipo e id guardados na linha do registro (`destinationKind`, `cashBoxId`; uma caixinha chamada "Saldo livre" não leva ao Saldo livre; registro antigo, só com nome, vira link apenas quando o nome é único), barra fixa do celular some só com ao menos 50% do botão Aplicar visível acima da barra de abas (`rootMargin` de -72px) e mostra "Falta caixinha"/"Informe a renda" quando bloqueado (`assistant-flow.spec.ts`). "Ver no extrato" do registro segue indo para `/relatorios/extrato` (não há rota de extrato filtrada por aplicação).
