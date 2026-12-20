# SPEC-16 Extrato de parcelamento

Status: concluída.

Extrato em **Relatórios → Parcelamento** (`/relatorios/parcelamento`; a URL antiga `/relatorios/extrato` e `?tipo=INSTALLMENTS` redirecionam para ela), no mesmo padrão visual de período, histórico mensal e PDF dos extratos de Caixinha e Saldo livre. Não altera esses extratos nem o ledger de movimentação da SPEC-10.

## Objetivo

A pessoa filtra um período e vê o resumo do período (total, recebido, pendente e em atraso, com quantidade de parcelas), mais a lista cronológica das parcelas com vencimento, valor, status derivado e vínculo ao carnê (pagador/referência).

## Regras

1. **Período:** igual aos extratos Caixinha/Saldo livre — mês atual por padrão; demo usa o intervalo das datas de vencimento/pagamento fictícias; calendário customizado e **Limpar filtro**.
2. **Inclusão na lista:** parcela entra se `dueDate` está no período **ou** `paidDate` está no período.
3. **Resumo do período (cards):** a tela mostra **sempre** o mesmo conjunto completo, em qualquer filtro de status: **Total do período** (destaque em azul da marca), **Recebido** (indicador verde), **Pendente** (âmbar), **Em atraso** (vermelho) e **Parcelamentos registrados**, cada um com valor e quantidade. Os valores são `summarizeInstallmentExtrato(linhas do período, Todos)`, a mesma conta do PDF com Todos. O filtro de status **não** altera os cards: só realça com anel o card correspondente (Quitados → Recebido; Pendentes → Pendente e Em atraso; Atrasados → Em atraso) e filtra a lista e o PDF. Os cards antigos "Pagas no período", "Recebido no período" (por data de pagamento) e "Em atraso no período" foram removidos por divergirem do PDF.
4. **Lista:** agrupada por mês de vencimento (`dueDate`), mais recente primeiro; dentro do mês, vencimento decrescente. Cada linha: vencimento, valor, status (`Paga`, `Pendente`, `Vencida`), título com ordinal + pagador e referência do plano como “conta”.
5. **PDF:** botão **Baixar extrato** (mesmo componente dos demais); arquivo `extrato-parcelamento-{status}-{de}_{ate}.pdf` (`{status}` = `todos`, `pendentes`, `quitados` ou `atrasados`, conforme o filtro); gerado por `generateInstallmentExtratoPdf` (próprio do parcelamento; Caixinha e Saldo livre seguem em `generateCashBoxExtratoPdf` / `generateFreeBalanceExtratoPdf`). Ver regras 10–13.
6. **Filtro de status** (só nesta tela, padrão **Todos**): Todos, Pendentes, Quitados, Atrasados. Status vem de `deriveInstallmentStatus` (atrasada = sem pagamento e vencimento anterior a hoje). **Pendentes** = pendentes + atrasadas, com um grupo **Atrasados** no topo da lista; **Atrasados** = só atrasadas; **Quitados** = pagas. A lista e o PDF seguem o filtro; os cards de resumo da tela mostram sempre o período inteiro (regra 3).
7. **Parcelamentos registrados:** card (sempre o último) com a contagem de planos cuja data de emissão (`issueDate`) cai no período.
8. **Alinhamento:** no histórico, selo de status e valor ficam em colunas de largura fixa (`tabular-nums`), alinhados em todas as linhas.
9. Domínio em `build-installment-extrato.ts`, `filter-installment-extrato.ts` e `summarize-installment-extrato.ts` (`src/domain/installments`); status só via `deriveInstallmentStatus`.
10. **Totais no PDF** (sobre as linhas listadas, já filtradas; quantidade de parcelas em cada card):
    - **Todos:** **Total do período** + subtotais **Recebido** (pagas), **Pendente** (a vencer) e **Em atraso**; a soma dos subtotais é igual ao total.
    - **Quitados:** só **Total recebido**. **Pendentes:** só **Total pendente (inclui em atraso)**. **Atrasados:** só **Total em atraso**.
    - Os totais somam as parcelas listadas (vencimento ou pagamento no período). No PDF, seguem o filtro (um card rotulado); na tela, os cards são sempre os de Todos e batem com o PDF de Todos.
11. **Linhas do PDF:** colunas Vencimento · Parcela · Cliente (com referência) · **Status** (selo: `Paga` verde, `Pendente` âmbar, `Em atraso` vermelho) · Valor, sem sinal `+`. O status não aparece mais no texto da descrição. Filtro de status e ordem (atrasados no topo em Pendentes) valem também no PDF.
12. **Visual do PDF:** azul da marca (cabeçalho do documento, chips de mês e cabeçalho de tabela); cores semânticas só em status e totais. Cabeçalho sem sobreposição (título e linha “Período · Status”); sem traço verde decorativo; rodapé com “Página n de N”.
13. **Rodapé do PDF:** "In House Bank · extrato para conferência" (sem o trecho "não movimenta dinheiro real"). Valores sem símbolo R$ no PDF, como antes. O PDF da Caixinha passou depois para o mesmo padrão (ver SPEC-10).
14. **Paginação:** linhas nunca são cortadas; mês longo continua na página seguinte com cabeçalho de tabela repetido e chip “(continuação)”.

## Fora de escopo

- Contas a pagar/receber no extrato unificado.
- Edição ou quitação na tela de extrato.

## Aceite

1. `/relatorios/parcelamento` mostra período, filtro de status, cards de resumo completos (regra 3), histórico e **Baixar extrato**.
2. Parcela paga com `paidDate` fora do vencimento aparece quando o pagamento ou o vencimento cai no filtro.
3. Demo lista parcelas fictícias no período padrão ampliado.
4. PDF baixa com nome `extrato-parcelamento-{status}-{de}_{ate}.pdf`, ex.: `extrato-parcelamento-atrasados-2026-12-01_2026-12-31.pdf`.
5. Pendentes lista atrasadas primeiro; Atrasados só atrasadas; Quitados só pagas.
6. Selo e valor alinhados verticalmente em todas as linhas do histórico. Em telas estreitas (375px), valor em cima e selo embaixo, à direita, para nome e referência não ficarem cortados (referência e vencimento em linhas separadas).
7. `/relatorios/extrato` redireciona para `/relatorios/parcelamento`; outros extratos mantêm `/relatorios/extrato?tipo=…`.
8. PDF com Todos traz total do período e subtotais Recebido/Pendente/Em atraso; com Pendentes, Quitados ou Atrasados traz só o total daquele grupo, rotulado.
9. PDF mostra coluna Status com selo colorido por linha, valores sem `+`, cabeçalho sem sobreposição e sem verde decorativo.
10. PDF de Saldo livre permanece igual (o de Caixinha foi redesenhado depois, ver SPEC-10).
11. Os cinco cards da tela são iguais em qualquer filtro e batem com o PDF de Todos; o card do status escolhido ganha anel. Sem rolagem horizontal em 375px.

## Testes

- `build-installment-extrato.spec.ts` — filtro e ordenação.
- `filter-installment-extrato.spec.ts` — filtro de status, ordem dos atrasados, total de planos registrados.
- `summarize-installment-extrato.spec.ts` — totais e subtotais por filtro.
- `generate-installment-extrato-pdf.spec.ts` — PDF válido por filtro, vazio e com várias páginas.
- `logged-shell-nav.spec.ts`, `company-menu-access.spec.ts` — nova rota e compatibilidade com permissão antiga.