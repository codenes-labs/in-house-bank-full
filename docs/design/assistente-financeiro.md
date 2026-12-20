# Design: Assistente Financeiro (dentro do app)

Autora: Pipa (UI). Para: Zeca (implementação). Sem código de produção aqui; só estrutura, medidas, tokens e textos.
Base visual: simulador da landing (`src/components/landing/salary-assistant-simulator.tsx`) e cards dos relatórios recentes (`cash-box-extrato-summary.tsx`, `free-balance-page.tsx`). Não alterar nada do resto da UI.

## 1. Decisões rápidas
- **Rota nova** `/assistente` (tela) e `/configuracoes/assistente` (ajustes). Nomes de rota ficam; o **rótulo** é uma constante só, ex.: `ASSISTANT_NAV_LABEL = 'Assistente financeiro'` (sugestão: `src/domain/navigation/logged-shell-nav.ts`). Todo texto de menu, título de página, hub de Patrimônio, hub de Configurações e `menu-access-catalog.ts` usa essa constante. Trocar o nome depois = 1 linha.
- **Lugar no menu (por enquanto):**
  - Desktop: grupo "Patrimônio" ganha 4º item `{ to: '/assistente', label: ASSISTANT_NAV_LABEL }`, depois de Parcelamentos.
  - Mobile (375px): a barra inferior continua com 3 abas. O item aparece como 4º card em `patrimonio-page.tsx` (ícone `Wand2` ou `Sparkles` do lucide, `text-primary`), descrição: "Divida sua renda do mês entre saldo livre e caixinhas."
  - Incluir `/assistente` em `PATRIMONIO_ROUTE_PREFIXES` e em `MENU_ACCESS_ROUTE_DEFINITIONS` (category `patrimonio`).
  - Configurações: novo card no hub (`settings-hub-page.tsx`), ícone `SlidersHorizontal`, título = `ASSISTANT_NAV_LABEL`, descrição "Caixinha de cada fatia e objetivo personalizado."
- **Princípio do app:** não movimenta dinheiro real. Aviso fixo na tela (ver 2.7).
- Sem biblioteca nova, sem token novo, sem cor nova.

## 2. Tela do assistente (`/assistente`)

### 2.1 Estrutura
Mesmo esqueleto de `free-balance-page.tsx`: `div.grid.gap-4`, link de volta "Patrimônio" (`text-sm font-semibold text-primary`), `h1` text-3xl font-semibold, subtítulo `text-sm text-muted-foreground`.

Desktop (≥1024px, 1905px): duas colunas dentro de `max-w` do shell existente, `grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-4 items-start`. Esquerda: Card "Sua renda" (sticky `lg:sticky lg:top-4`). Direita: Card "Prévia" + Card "Aplicação do mês".
Mobile (375px): uma coluna, mesma ordem. Sem sticky.

```
DESKTOP 1905px (conteúdo no container do shell)
< Patrimônio
Assistente financeiro
Divida sua renda do mês entre saldo livre e caixinhas.
┌────────────────────────┐ ┌───────────────────────────────────────────┐
│ Sua renda do mês       │ │ Prévia da divisão        Total R$ 4.500,00 │
│                        │ │ ┌──────────┐┌──────────┐┌──────────┐      │
│ Renda líquida mensal   │ │ │●Essenc.50%││●Lazer 30%││●Turbo 20%│ cards│
│ [R$ 4.500,00        ]  │ │ │R$2.250,00││R$1.350,00││R$ 900,00 │      │
│                        │ │ │→ Saldo   ││→ Lazer   ││→ Turbo   │      │
│ Mês de referência      │ │ │  livre   ││  [caixinha]│ [caixinha]│     │
│ [ 12/2026 ▾ ]          │ │ └──────────┘└──────────┘└──────────┘      │
│                        │ │ barra empilhada 100% (50|30|20)           │
│ Objetivo do mês        │ │ ───────────────────────────────────────── │
│ ( ) Equilibrado 50/30/20│ │ Destino de cada fatia (lista)             │
│ ( ) Foco em caixinha.. │ │  ● Contas e Essenciais  R$2.250  Saldo livre│
│ ( ) Contas altas 60/20/20│ │  ● Lazer e Livre        R$1.350  Caixinha Lazer│
│ ( ) Personalizado: Meu │ │  ● Caixinhas            R$  900  ⚠ Sem caixinha│
│ Ajustar destinos →     │ │ ┌ aviso: faltam caixinhas (se houver) ───┐│
│                        │ │ [ Aplicar no mês ]                         │
└────────────────────────┘ └───────────────────────────────────────────┘
```

```
MOBILE 375px
< Patrimônio
Assistente financeiro
Divida sua renda do mês...
┌──────────────────────────┐
│ Sua renda do mês         │
│ Renda líquida mensal     │
│ [R$ 4.500,00          ]  │
│ Mês de referência        │
│ [12/2026            ▾]   │
│ Objetivo do mês          │
│ [Equilibrado (50/30/20)▾]│
│ Ajustar destinos →       │
└──────────────────────────┘
┌──────────────────────────┐
│ Prévia da divisão        │
│ Total R$ 4.500,00        │
│ ▓▓▓▓▓▓▓▓▓▒▒▒▒▒░░░░ (barra)│
│ ┌──────────────────────┐ │
│ │ ● Contas e Essenciais│ │
│ │   50%     R$ 2.250,00│ │
│ │ ▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░ │ │
│ │ → Saldo livre (fixo) │ │
│ └──────────────────────┘ │
│ ┌ ● Lazer e Livre ... ┐  │
│ │ → Caixinha Lazer     │ │
│ ┌ ● Caixinhas ...     ┐  │
│ │ ⚠ Sem caixinha       │ │
│ │ [Escolher caixinha]  │ │
└──────────────────────────┘
[   Aplicar no mês   ] (w-full, min-h-12)
```

### 2.2 Card "Sua renda do mês" (`Card`, `grid gap-4`)
- `h2` "Sua renda do mês" (`font-semibold`).
- **Renda líquida mensal**: `Field` + `MaskedMoneyInput` (R$ com máscara, igual ao Saldo livre; prefixo "R$" do simulador não é necessário porque a máscara já formata). `min-h-12`, `inputMode="decimal"`. Rótulo `text-sm font-medium`. Vazia no primeiro acesso; placeholder `0,00`.
- **Mês de referência**: `MonthInput` (já existe), padrão = mês atual (`effectiveTodayForPresentation`). Define a data e a descrição dos aportes (ver 2.6).
- **Objetivo do mês**: 
  - ≥640px: grupo de 4 opções como **radio em cards** (`role="radiogroup"`, cada opção `rounded-xl border p-3 min-h-12`; selecionada: `border-primary bg-brand-soft ring-2 ring-ring/25`; texto `text-sm font-semibold` + `text-xs text-muted-foreground` com "50% · 30% · 20%"). 
  - <640px: `SelectInput` como no simulador (poupa altura).
  - Opções, nesta ordem: Equilibrado (50/30/20), Foco em caixinha (50/20/30), Contas altas (60/20/20), Personalizado: «nome do objetivo» (só aparece se o usuário já criou um; senão a opção "Personalizado" leva a Configurações, ver 2.5).
  - Fonte de verdade das porcentagens: `SALARY_SPLIT_STRATEGIES` (mesma da landing). Ordem exibida: Essenciais, Lazer, Caixinhas.
- Link `Ajustar destinos` (`text-sm font-semibold text-primary`, ícone `ChevronRight` 16px) → `/configuracoes/assistente`.
- Último objetivo e último mês usado ficam lembrados no aparelho (opcional; padrão Equilibrado).

### 2.3 Card "Prévia da divisão"
Reaproveita o padrão `SplitRow` do simulador, **agora com destino**.
- Cabeçalho: `h2` "Prévia da divisão" + à direita "Total R$ 0,00" (`text-sm text-muted-foreground`, valor `tabular-nums font-semibold text-foreground`).
- **Barra empilhada** (altura 12px, `rounded-full overflow-hidden bg-muted`, segmentos com largura = %, `role="img"` e `aria-label` "Divisão: Contas e Essenciais 50%, Lazer 30%, Caixinhas 20%"). Cores dos segmentos (mesma ordem de fatias, ligadas por posição):
  1. `bg-primary` (Essenciais)
  2. `bg-brand`
  3. `bg-status-paid`
  4. `bg-accent`
  5. `bg-status-pending`
  Nunca só cor: cada fatia tem rótulo e % em texto.
- **Cards por fatia** (um por fatia; `rounded-xl border border-border bg-card p-4 shadow-[var(--shadow-card)]`):
  - Linha 1: ponto 8px colorido + nome (`text-sm font-semibold`) + `(50%)` (`text-xs text-muted-foreground`), à direita valor `text-lg font-semibold tabular-nums whitespace-nowrap` (em 375px `text-base`).
  - Linha 2: barra de 8px com o % (igual `SplitRow`, `role="progressbar"` com aria-label).
  - Linha 3 **Destino** (separador `border-t border-border pt-3`): ícone 16px (`Wallet` para Saldo livre; `PiggyBank` para caixinha) + texto `text-sm`:
    - Essenciais: "Vai para: **Saldo livre**" + selo `StatusPill tone="neutral"` "Fixo".
    - Demais configuradas: "Vai para: **Caixinha Lazer**" (nome truncado `truncate`, `title` com nome inteiro).
    - Sem caixinha: ver 2.4.
  - Grid: desktop `grid-cols-3` (ou `grid-cols-2 xl:grid-cols-3` quando há 4–5 fatias, no personalizado); tablet `sm:grid-cols-2`; mobile `grid-cols-1`.
- Linha "Resto de centavos": se houver, `text-xs text-muted-foreground` "R$ 0,01 de arredondamento foi somado a Contas e Essenciais." (a soma dos aportes sempre bate com a renda).
- Valores: calculados em centavos; resto vai para Essenciais. Mostrar `money()`.
- Estado **sem renda** (renda vazia/0): cards mostram `R$ 0,00` em `text-muted-foreground`, botão desabilitado, dica abaixo do campo: "Informe sua renda líquida para ver a divisão."

### 2.4 Aviso "faltou caixinha configurada"
- Por fatia sem caixinha (cartão): destino mostra selo `StatusPill tone="pending"` "Sem caixinha" + botão `Button variant="soft"` `min-h-10` "Escolher caixinha" que abre `SelectInput` inline (lista de caixinhas ativas) + checkbox "Lembrar para este objetivo" (marcado por padrão; salva o mapeamento). Quem escolher na hora já preenche o destino e some o aviso.
- Faixa de aviso acima do botão (role="alert" só ao tentar aplicar; senão `role="status"`): `rounded-xl border border-status-pending/40 bg-warning-soft p-3 text-sm`, ícone `AlertTriangle` 20px `text-status-pending`:
  "Falta escolher a caixinha de **Lazer e Livre**. Escolha acima ou configure em Ajustes."  Link "Configurar" → `/configuracoes/assistente`.
- Botão "Aplicar no mês" fica `disabled` enquanto houver fatia sem destino (`aria-describedby` apontando para a faixa).
- **Usuário sem nenhuma caixinha** (estado vazio): ver 2.8.

### 2.5 Objetivo "Personalizado" sem cadastro
Se ainda não existe objetivo personalizado, a opção aparece desabilitada com texto auxiliar "Crie em Ajustes" e link `/configuracoes/assistente#personalizado`.

### 2.6 Aplicação (confirmar) e data/descrição dos aportes
- Botão primário `Button` "Aplicar no mês" (`w-full sm:w-auto`, ícone `CheckCircle2`). Desabilitado: sem renda, renda 0, fatia sem caixinha, carregando.
- Antes de lançar, abre `overlay-panel` (já existe) de confirmação, mesmo padrão dos painéis de caixinha:
  - Título "Confirmar aplicação de 12/2026"
  - Lista de linhas "Saldo livre · +R$ 2.250,00", "Caixinha Lazer · +R$ 1.350,00", "Caixinha Turbo · +R$ 900,00", total "Total R$ 4.500,00".
  - Texto `text-xs text-muted-foreground`: "O app não movimenta dinheiro real. Isso só registra a divisão no seu controle."
  - Botões: "Confirmar" (primário) e "Cancelar" (`CancelActionButton`). Foco inicial em "Cancelar"? Não: foco no título; Esc fecha.
- Data do aporte: data de hoje (`effectiveTodayForPresentation`). Mês de referência só vai na descrição.
- Descrição (texto sugerido, uma por aporte):
  - Saldo livre: `Assistente · Renda 12/2026 · Contas e Essenciais`
  - Caixinha: `Assistente · Renda 12/2026 · Lazer e Livre`
  Mesma descrição aparece no extrato/histórico existente (sem mudar esses componentes).
- Carregando: botão com `Loader2 animate-spin` + "Aplicando…", `aria-busy`; campos desabilitados; sem fechar o painel.

### 2.7 Estados da tela
| Estado | Visual |
|---|---|
| Padrão | renda vazia, Equilibrado, mês atual, cards em `R$ 0,00`, botão desabilitado |
| Preenchido | cards com valores e destinos, botão ativo |
| Carregando dados (caixinhas/mapeamentos) | skeleton nos cards: 3 blocos `h-28 rounded-xl bg-muted animate-pulse` (sem animação com `prefers-reduced-motion`); campos desabilitados |
| Erro ao carregar | `Card` com borda `border-destructive/40 bg-danger-soft`, ícone `AlertCircle`, "Não foi possível carregar suas caixinhas." + botão soft "Tentar de novo" |
| Erro de campo | texto sob o campo `text-sm text-destructive` (padrão `Field`): "Informe uma renda maior que zero." |
| Falta caixinha | ver 2.4 |
| Sem caixinhas (vazio) | `EmptyState` dentro do card de prévia dos itens que dependem de caixinha: título "Você ainda não tem caixinhas", texto "Crie uma caixinha para receber as fatias de Lazer e Caixinhas.", botão `CreatePrimaryAction` "Criar caixinha" → `/caixinhas`. Essenciais continua funcionando; a prévia ainda aparece. |
| **Já aplicado neste mês** | ver 2.7.1 |
| Erro ao aplicar | faixa `role="alert"` `bg-danger-soft border-destructive/40`: "Não foi possível aplicar. Nada foi lançado. Tente de novo." Aplicação é tudo-ou-nada; se parcial, mostrar quais linhas foram lançadas e orientar a conferir no extrato. |
| Sucesso | ver 2.7.2 |

#### 2.7.1 Já aplicado neste mês
Quando existe aplicação para o mesmo mês de referência:
```
┌─────────────────────────────────────────────┐
│ ✔ Já aplicado em 12/2026         [selo verde]│
│ Em 05/12/2026 você aplicou R$ 4.500,00:     │
│  Saldo livre  R$ 2.250,00                   │
│  Caixinha Lazer R$ 1.350,00                 │
│  Caixinha Turbo R$ 900,00                   │
│ [Ver no extrato]   [Aplicar de novo…]       │
└─────────────────────────────────────────────┘
```
- Faixa `bg-success-soft border-status-paid/40`, ícone `CheckCircle2` `text-status-paid`, título `font-semibold`.
- "Ver no extrato" → `/relatorios/extrato` (link). "Aplicar de novo…" = `variant="ghost"` (texto "Aplicar de novo") exige o painel de confirmação com aviso extra: "Já existe uma aplicação de 12/2026. Aplicar de novo vai somar outros R$ 4.500,00 aos saldos." e botão "Aplicar mesmo assim" (`variant="danger"`). Padrão: botão principal "Aplicar no mês" é substituído por "Aplicar de novo" (ghost) enquanto a faixa existir.
- Trocar o mês de referência troca o estado automaticamente.

#### 2.7.2 Sucesso
Substitui o card de prévia por um card de resumo (após fechar painel). `aria-live="polite"`, foco move para o título.
```
┌ ✔ Divisão aplicada em 12/2026 ──────────────┐
│ R$ 4.500,00 lançados em 3 destinos           │
│ Saldo livre       +R$ 2.250,00  ver →        │
│ Caixinha Lazer    +R$ 1.350,00  ver →        │
│ Caixinha Turbo    +R$   900,00  ver →        │
│ [Ver extrato do Saldo livre] [Nova divisão]  │
└──────────────────────────────────────────────┘
```
- Cada linha: nome + valor `tabular-nums`, link do destino (`/financeiro/saldo-livre` ou `/caixinhas/:id`). Ícone verde `CheckCircle2` 24px. Mobile: linhas empilhadas, botões `w-full`.
- "Nova divisão" volta ao estado padrão (limpa renda).
- Aviso final `text-xs text-muted-foreground`: "O app não movimenta dinheiro real."

## 3. Configurações (`/configuracoes/assistente`)
Usa `SettingsPageHeader` (título = `ASSISTANT_NAV_LABEL`, descrição "Escolha a caixinha de cada fatia e crie um objetivo personalizado."), `SettingsAlerts` e o mesmo grid de cards. Link "Voltar" igual às demais páginas de Configurações.

### 3.1 Wireframe desktop
```
Assistente financeiro
Escolha a caixinha de cada fatia e crie um objetivo personalizado.
┌ Destinos por objetivo ────────────────────────────────────────────┐
│ Contas e Essenciais sempre vão para o Saldo livre (não editável). │
│ ┌ Equilibrado (50/30/20) ──────────┐ ┌ Foco em caixinha (50/20/30)┐│
│ │ ● Essenciais 50%  → Saldo livre 🔒│ │ ...                        ││
│ │ ● Lazer e Livre 30%  [Caixinha ▾]│ │                            ││
│ │ ● Caixinhas 20%      [Caixinha ▾]│ │                            ││
│ └──────────────────────────────────┘ └────────────────────────────┘│
│ ┌ Contas altas (60/20/20) ─────────┐                              │
│ └──────────────────────────────────┘                              │
│                                          [ Salvar destinos ]       │
└────────────────────────────────────────────────────────────────────┘
┌ Objetivo personalizado ────────────────────────────────────────────┐
│ Nome do objetivo [ Meu plano                                  ]    │
│ Fatia             %          Caixinha destino                      │
│ ● Contas e Essenciais [ 40 ]  → Saldo livre 🔒 (fixo)              │
│ ● [Lazer         ]   [ 20 ]   [Caixinha Lazer ▾]        [lixeira]  │
│ ● [Reserva       ]   [ 25 ]   [Caixinha Turbo ▾]        [lixeira]  │
│ ● [Viagem        ]   [ 15 ]   [Selecione ▾]             [lixeira]  │
│ [+ Adicionar fatia]  (máx. 5 fatias no total)                      │
│ Soma: 100%  ✔  barra 100% verde                                    │
│ [ Excluir objetivo ]                      [ Salvar objetivo ]      │
└────────────────────────────────────────────────────────────────────┘
```
Container: `grid gap-4`; destinos em `grid gap-3 lg:grid-cols-2 xl:grid-cols-3` (1905px: 3 colunas).

### 3.2 Wireframe 375px
```
Assistente financeiro
Escolha a caixinha...
┌ Equilibrado (50/30/20) ─┐
│ ● Essenciais 50%         │
│   → Saldo livre  🔒 Fixo │
│ ● Lazer e Livre 30%      │
│   Caixinha destino       │
│   [Caixinha Lazer     ▾] │
│ ● Caixinhas 20%          │
│   [Selecione...       ▾] │
└──────────────────────────┘
(... outros objetivos, mesma forma)
[   Salvar destinos   ]

┌ Objetivo personalizado ──┐
│ Nome do objetivo         │
│ [Meu plano            ]  │
│ ┌ Contas e Essenciais ┐  │
│ │ Percentual [ 40 ] %  │ │
│ │ → Saldo livre 🔒     │ │
│ ┌ Fatia 2              ┐ │
│ │ Nome [Lazer        ]│  │
│ │ Percentual [ 20 ] %  │ │
│ │ Caixinha [Lazer   ▾] │ │
│ │ [Remover]            │ │
│ [+ Adicionar fatia]      │
│ Soma 100% ✔              │
│ [Salvar objetivo]        │
└──────────────────────────┘
```
Em 375px cada fatia vira um sub-card (`rounded-xl border bg-muted/30 p-3 grid gap-3`); em ≥768px vira linha de tabela em grid `grid-cols-[1fr_96px_1fr_44px]`.

### 3.3 Campos e regras
- **Destinos por objetivo** (3 pré-definidos): cada card mostra Essenciais fixo (ícone `Lock` 16px + "Saldo livre · Fixo", fundo `bg-muted/30`, sem campo) e um `SelectInput` por fatia não essencial. Opção vazia "Selecione uma caixinha". Lista de opções: caixinhas ativas do usuário (nome). Se a caixinha mapeada foi excluída/arquivada: o select volta ao vazio e mostra `text-sm text-status-pending` "A caixinha escolhida não existe mais. Escolha outra."
- Salvar: botão `SaveActionButton`. Pode salvar com campos vazios (aparece "Sem caixinha" no assistente); aviso suave `text-xs` "Fatias sem caixinha bloqueiam a aplicação no assistente."
- **Objetivo personalizado** (1 por usuário, simples):
  - Nome: `TextInput`, 1–30 caracteres, obrigatório. Erro: "Dê um nome ao objetivo."
  - Essenciais: nome fixo "Contas e Essenciais", % editável (`MaskedMoneyInput` não; usar `TextInput type="number" inputMode="numeric" min=0 max=100 step=1`, 96px de largura em ≥768px), destino fixo Saldo livre.
  - Demais fatias: 1 a 4 (total máx. 5 incluindo Essenciais). Nome 1–24 caracteres obrigatório e **sem repetir**; % inteiro 1–100; caixinha obrigatória para salvar (diferente dos pré-definidos, aqui precisa estar completo). Mesma caixinha em duas fatias é permitido (os aportes são separados).
  - `+ Adicionar fatia` (`Button variant="soft"`, `Plus`), desabilitado com 5 fatias.
  - Remover fatia: `DeleteActionButton` layout compacto, `size-11` (44px) só ícone com `aria-label="Remover fatia Lazer"`. Mínimo 1 fatia além de Essenciais: o botão fica desabilitado quando só há uma.
  - Excluir objetivo: `DeleteActionButton` pede confirmação em `overlay-panel` "Excluir o objetivo Meu plano? Os aportes já lançados não são alterados."
- **Validação da soma 100% (visível o tempo todo)**: bloco abaixo da lista, `rounded-xl border p-3`, `aria-live="polite"`:
  - Soma = 100: `bg-success-soft border-status-paid/40`, ícone `CheckCircle2`, "Soma: 100%".
  - Soma < 100: `bg-warning-soft border-status-pending/40`, `AlertTriangle`, "Soma: 85%. Faltam 15% para fechar 100%."
  - Soma > 100: `bg-danger-soft border-destructive/40`, `AlertCircle`, "Soma: 110%. Reduza 10% para fechar 100%."
  - Barra de 8px abaixo: preenchimento limitado a 100%, cor conforme o estado. Botão "Salvar objetivo" fica `disabled` enquanto soma ≠ 100 ou houver erro de campo (`aria-describedby` no bloco).
  - Erros de campo aparecem sob o campo, ao sair do campo (blur) e ao tentar salvar.
- Estados da página: carregando (skeleton 3 cards `h-40`), erro de carga ("Não foi possível carregar seus ajustes." + Tentar de novo), sem caixinhas (aviso `bg-warning-soft` no topo "Você ainda não tem caixinhas. Crie uma para escolher os destinos." + `CreatePrimaryAction` "Criar caixinha"; selects desabilitados), salvo (`SettingsAlerts` notice "Destinos salvos." / "Objetivo salvo."), erro ao salvar (`SettingsAlerts` error "Não foi possível salvar. Tente de novo.").
- Objetivo personalizado vazio (primeiro acesso): `EmptyState` título "Nenhum objetivo personalizado", texto "Crie um objetivo com suas próprias fatias e porcentagens." e botão primário "Criar objetivo personalizado" que abre o formulário já com Essenciais 50% e uma fatia 50% sugerida.

## 4. Tokens e classes a reaproveitar (nada novo)
- Cores: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `bg-muted`, `bg-muted/30`, `border-border`, `bg-primary text-primary-foreground`, `text-primary`, `bg-brand`, `bg-brand-soft`, `bg-success-soft`/`text-status-paid`, `bg-warning-soft`/`text-status-pending`, `bg-danger-soft`/`text-destructive`, `text-accent`, `ring-ring`.
- Sombra: `shadow-[var(--shadow-card)]`. Raio: `rounded-xl` cards, `rounded-lg` botões, `rounded-full` barras/selos.
- Tipografia: h1 `text-3xl font-semibold`; h2 `font-semibold`; corpo `text-sm`; valores `tabular-nums`; auxiliar `text-xs` (mínimo 12px; não usar `text-[11px]` do simulador).
- Espaço: gap 16px entre cards (`gap-4`), padding card 16px (`p-4`), campos `gap-1`/`gap-3`.
- Utilitários: `press`, `field-control`.
- **Componentes existentes:** `Card`, `Field`, `TextInput`, `SelectInput`, `MonthInput`, `MaskedMoneyInput`, `Button` (primary/soft/ghost/danger), `StatusPill`, `EmptyState`, `money()`, `cx`, `overlay-panel`, `SaveActionButton`, `CancelActionButton`, `DeleteActionButton`, `CreatePrimaryAction`, `SettingsPageHeader`, `SettingsAlerts`, padrão `SplitRow` do simulador (extrair para componente compartilhado `SalarySplitRow` sem mudar a landing), padrão de card de resumo de `cash-box-extrato-summary.tsx`.
- **Componentes novos (compostos só de existentes):** `AssistantSlicePreviewCard` (fatia + barra + destino), `AssistantStackedBar`, `AssistantAppliedBanner`, `AssistantSuccessSummary`, `SplitSumValidator` (bloco da soma 100%), `CustomGoalEditor`.
- Ícones lucide: `Wand2` (menu), `Wallet`, `PiggyBank`, `Lock`, `CheckCircle2`, `AlertTriangle`, `AlertCircle`, `Loader2`, `Plus`, `ChevronRight`.

## 5. Acessibilidade (WCAG AA)
- Contraste ≥4,5:1 em texto normal, ≥3:1 em barras e ícones: os tokens acima já cumprem nos temas claro e escuro (`text-muted-foreground` sobre `bg-card`: #475569/#fff ≈ 7,5:1; escuro #94a3b8/#111827 ≈ 6,6:1). Texto de aviso usa `text-foreground` sobre `bg-*-soft`, ícone traz a cor; para `text-status-*` sobre `*-soft` já está validado nos StatusPill.
- Cor nunca é a única informação: toda fatia tem nome + %; toda validação tem ícone + texto.
- Alvos ≥44px (`min-h-12` nos botões e campos; ícone de remover `size-11`).
- Foco visível `ring-ring` em todos os controles; ordem lógica: renda, mês, objetivo, ajustar destinos, prévia, aplicar. `Esc` fecha o painel e devolve o foco ao botão que o abriu.
- Radio group de objetivos: setas navegam; `aria-checked`. Barras com `role="progressbar"` ou `role="img"` e `aria-label` falado.
- Mensagens dinâmicas (`aria-live="polite"`: soma, sucesso, já aplicado; `role="alert"`: erro ao aplicar).
- `prefers-reduced-motion`: sem transição de largura nem pulse.
- Texto escalável até 200% sem cortar: valores com `whitespace-nowrap` só em cards largos; em 375px permitir quebra do nome e manter o valor em linha própria quando faltar espaço (`flex-wrap`).

## 6. Textos pt-BR (resumo)
- Menu/hub: `ASSISTANT_NAV_LABEL` ("Assistente financeiro" por enquanto).
- Prévia: "Contas e Essenciais", "Lazer e Livre", "Caixinhas". Para Foco em caixinha o rótulo da 3ª fatia segue igual; para personalizado, nomes do usuário.
- Botões: "Aplicar no mês", "Confirmar", "Cancelar", "Escolher caixinha", "Aplicar de novo", "Aplicar mesmo assim", "Salvar destinos", "Salvar objetivo", "Adicionar fatia", "Remover", "Excluir objetivo", "Nova divisão", "Tentar de novo".
- Rodapé fixo da tela: "O app não movimenta dinheiro real. Os valores só registram a divisão no seu controle."

## 7. Responsivo (resumo)
| Faixa | Tela do assistente | Configurações |
|---|---|---|
| 320–639 (375px) | 1 coluna; objetivo em `SelectInput`; cards de fatia empilhados; botão largo total | cards de objetivo em 1 coluna; fatia personalizada vira sub-card empilhado |
| 640–1023 | objetivo em radio-cards 2×2; fatias `grid-cols-2` | destinos 1–2 colunas; fatia em linha de grid |
| 1024–1279 | 2 colunas 5fr/7fr; fatias 3 colunas | destinos 2 colunas |
| ≥1280 (1905px) | igual 1024, container do shell; fatias até 3 colunas (5 fatias: 3+2) | destinos 3 colunas |

## 8. Checklist para o Zeca conferir após implementar
1. 375px e 1905px, tema claro e escuro, sem rolagem horizontal.
2. Todos os estados da seção 2.7 e 3.3 existem.
3. Rótulo do menu vem de uma constante só.
4. Landing e demais telas sem diferença visual.
5. Foco por teclado e leitor de tela nos radios, na soma e no painel de confirmação.

---

# Revisão 2 (SUBSTITUÍDA pela Revisão 3 no fim deste documento): melhoria visual e de UX da tela `/assistente`

Escopo: só `src/pages/assistant-page.tsx` e `src/components/assistant/`. Sem token novo, sem mexer em outras telas. Implementar só depois do relatório do Tuco (arquivos congelados).

## R2.1 Problemas vistos na tela atual (1905px, estado inicial)
1. **Coluna direita vazia**: só sobra um botão "Aplicar no mês" desabilitado solto no topo e uma nota. A tela parece quebrada e não mostra o que o assistente faz.
2. **Sem prévia antes da renda**: o usuário só entende a divisão depois de digitar. Fica sem contexto.
3. **Objetivo escondido num select**: as porcentagens e o que cada objetivo significa não aparecem.
4. **Hierarquia fraca**: a renda (campo mais importante) tem o mesmo peso dos demais; o título e o card não têm um "porquê" visual.
5. **Botão principal longe do formulário**: o CTA fica na outra coluna, sem relação com os campos.
6. **Mês em formato nativo** ("março de 2026") sem ligação com o texto dos aportes; sem pista de quando a renda cai.
7. Prévia preenchida: cada fatia usa select + texto longo; a tela fica comprida e repetitiva.

## R2.2 Nova estrutura (desktop ≥1024px)
Uma única coluna principal em passos numerados, com **resumo fixo à direita**. O CTA mora no resumo.

```
< Patrimônio
Assistente financeiro
Divida sua renda do mês entre saldo livre e caixinhas.

┌ 1  Quanto você recebeu? ──────────────┐  ┌ Resumo do mês ──────────────────┐
│ Renda líquida                         │  │ (vazio) ilustração leve:        │
│ ┌──────────────────────────────────┐  │  │  barra 50|30|20 em cinza/azul   │
│ │ R$  4.500,00        (text-3xl)   │  │  │  "Digite sua renda para ver     │
│ └──────────────────────────────────┘  │  │   quanto vai para cada destino" │
│ Mês da renda   [ ‹  dezembro 2026 › ] │  │                                 │
├ 2  Qual o objetivo do mês? ───────────┤  │ (preenchido)                    │
│ ┌────────────┐┌────────────┐          │  │ Total        R$ 4.500,00        │
│ │◉Equilibrado││○Foco caixi.│          │  │ ▓▓▓▓▓▓▓▓▒▒▒▒░░░  barra          │
│ │ 50·30·20   ││ 50·20·30   │          │  │ ● Essenciais  R$ 2.250,00 → Saldo│
│ ├────────────┤├────────────┤          │  │ ● Lazer       R$ 1.350,00 → Lazer│
│ │○Contas altas││○Personaliz.│          │  │ ● Caixinhas   R$   900,00 → Turbo│
│ │ 60·20·20   ││ crie em... │          │  │ ──────────────────────────────  │
│ └────────────┘└────────────┘          │  │ [ Aplicar no mês ] (w-full)     │
├ 3  Para onde vai cada parte? ─────────┤  │ O app não movimenta dinheiro    │
│ ● Contas e Essenciais  R$2.250  🔒 Saldo livre │ real.                          │
│ ● Lazer e Livre   R$1.350  [Caixinha ▾]│  └─────────────────────────────────┘
│ ● Caixinhas       R$  900  [Caixinha ▾]│   (sticky lg:top-4)
│ ☑ Lembrar a caixinha para este objetivo│
│ Ajustar destinos →                    │
└───────────────────────────────────────┘
```
Grid: `grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]`. Esquerda: 3 `Card` (ou 1 `Card` com 3 seções separadas por `border-t`). Direita: `Card` "Resumo do mês" `lg:sticky lg:top-4`.

## R2.3 Detalhes de cada bloco
**Passo (cabeçalho de seção):** círculo 28px `bg-brand-soft text-primary font-semibold` com o número + `h2 font-semibold`. Esconde se `prefers-reduced-motion` não importa. Passo 3 só aparece com renda > 0; antes mostra o texto "Os destinos aparecem depois que você informar a renda." em `text-sm text-muted-foreground`.

**Renda (campo herói):** `TextInput` `min-h-14 text-2xl font-semibold tabular-nums`, prefixo "R$" fixo à esquerda (`pl-12`, padrão do simulador da landing), `inputMode="numeric"`, `autoFocus` no desktop. Ajuda abaixo: "Valor que entra na sua conta no mês, depois dos descontos." Erro: "Informe uma renda maior que zero." (só após blur com valor 0).

**Mês:** substituir o campo nativo por seletor compacto `‹ dezembro de 2026 ›` (dois botões `size-11` com `ChevronLeft/Right`, texto central `font-semibold`); `aria-live="polite"`. Sem novo componente de data: continua guardando `YYYY-MM`. Ajuda: "Aparece na descrição dos aportes." Se preferir manter `MonthInput`, ao menos `min-h-12` e a ajuda.

**Objetivo em cards (radiogroup):** grid `grid-cols-2` (≥640px) / `grid-cols-1` (375px). Card `rounded-xl border p-3 min-h-16 text-left`:
- padrão `border-border bg-card`, hover `border-primary/30`;
- selecionado `border-primary bg-brand-soft ring-2 ring-ring/25` + ícone `CheckCircle2` 20px no canto;
- conteúdo: nome `text-sm font-semibold`, abaixo mini-barra 6px empilhada com as 3 cores e `text-xs text-muted-foreground` "50% · 30% · 20%".
- "Personalizado" sem cadastro: `opacity-100` com texto "Crie em Ajustes" e é um link (`/configuracoes/assistente#personalizado`), não desabilitado.
- Teclado: `role="radiogroup"`, setas trocam, foco visível `ring-ring`. Em 375px pode virar `SelectInput` (como hoje) para economizar altura; decisão: manter cards também em 375px, 1 por linha, `min-h-14`, para mostrar as porcentagens.

**Destinos por fatia (passo 3):** linha por fatia, sem card dentro de card:
- Desktop `grid-cols-[1fr_auto_minmax(220px,1fr)]` (nome+%, valor, destino). Essenciais: texto "🔒 Saldo livre" + `StatusPill neutral` "Fixo". Demais: `SelectInput` `min-h-11` com placeholder "Escolher caixinha…".
- 375px: nome e valor na 1ª linha, destino abaixo largura total.
- Fatia sem caixinha: borda esquerda `border-l-4 border-status-pending` na linha + `StatusPill pending` "Sem caixinha" ao lado do nome (ícone + texto, não só cor).
- Remover o texto repetido de arredondamento: virar `text-xs` só quando houver sobra de centavos.

**Resumo à direita (sempre visível):**
- *Vazio:* barra de exemplo em `bg-muted` (3 segmentos em `bg-muted-foreground/20`, 12px), título "Veja a divisão aqui", texto "Digite sua renda e escolha o objetivo. Nada é lançado até você confirmar." Botão "Aplicar no mês" desabilitado com `aria-describedby` do texto de ajuda; abaixo, motivo do bloqueio em `text-sm`: "Informe a renda para continuar."
- *Preenchido:* Total grande (`text-3xl font-semibold tabular-nums`), barra empilhada (já existe `AssistantStackedBar`, subir para `h-4`), legenda com ponto colorido + nome + valor + "→ destino" (linhas `text-sm`). 
- *Bloqueado por falta de caixinha:* motivo em linha `text-status-pending` com `AlertTriangle`: "Escolha a caixinha de Lazer e Livre." (link âncora que foca o select).
- *Já aplicado:* faixa `bg-success-soft` no topo do resumo (já existe, mover para cá) e o botão principal vira "Aplicar de novo" (`variant="ghost"`).
- Botão: `Button` primário `w-full min-h-12`, ícone `CheckCircle2`.
- Nota "O app não movimenta dinheiro real" em `text-xs text-muted-foreground`.

## R2.4 Mobile 375px
```
< Patrimônio
Assistente financeiro
Divida sua renda...
┌ 1 Quanto você recebeu? ┐
│ R$ [ 4.500,00        ] │
│ ‹  dezembro de 2026  › │
└────────────────────────┘
┌ 2 Objetivo do mês ─────┐
│ ◉ Equilibrado 50·30·20 │
│ ○ Foco em caixinha ... │
│ ○ Contas altas ...     │
│ ○ Personalizado ...    │
└────────────────────────┘
┌ 3 Para onde vai ───────┐
│ ● Essenciais  R$2.250  │
│   🔒 Saldo livre Fixo  │
│ ● Lazer      R$1.350   │
│   [Escolher caixinha ▾]│
│ ...                    │
└────────────────────────┘
┌ Resumo ────────────────┐
│ Total R$ 4.500,00      │
│ ▓▓▓▓▓▒▒▒░░ barra       │
└────────────────────────┘
[ Aplicar no mês ]  ← barra fixa no rodapé
```
No mobile o resumo vem depois dos passos e o botão "Aplicar no mês" fica **fixo no rodapé da tela** (`sticky bottom-0 bg-background/95 border-t p-3`, respeitando a barra inferior do app: `bottom` = altura da nav, ~64px) com o total ao lado ("R$ 4.500,00 · Aplicar"). Evita rolar até o fim.

## R2.5 Estados (revisados)
| Estado | Visual |
|---|---|
| Inicial (sem renda) | resumo com barra-exemplo cinza e texto guia; passo 3 com texto de espera; botão desabilitado com motivo escrito |
| Digitando | resumo atualiza em tempo real (sem animação com reduced-motion) |
| Preenchido, falta caixinha | linhas com borda âmbar e selo "Sem caixinha"; motivo no resumo com link |
| Pronto | botão ativo; resumo mostra "Pronto para aplicar" com ícone verde |
| Já aplicado | faixa verde no resumo + "Ver no extrato" + "Aplicar de novo" |
| Sem caixinhas | passo 3 com `EmptyState` e `CreatePrimaryAction` "Criar caixinha" |
| Carregando | skeleton `animate-pulse` nos 3 passos e no resumo |
| Erro de carga / de aplicação | faixa `bg-danger-soft` `role="alert"` com ação "Tentar de novo" |
| Sucesso | tela de resumo atual, com ícone verde 24px e links por destino (já existe) |

## R2.6 Tokens e componentes (todos existentes)
`Card`, `Field`, `TextInput`, `SelectInput`, `Button`, `StatusPill`, `EmptyState`, `CreatePrimaryAction`, `OverlayPanel`, `AssistantStackedBar`, `sliceColorClass`, `money()`, `cx`; cores `bg-brand-soft`, `border-primary`, `ring-ring`, `bg-success-soft`, `bg-warning-soft`, `bg-danger-soft`, `text-status-*`, `bg-muted`. Ícones lucide: `CheckCircle2`, `AlertTriangle`, `ChevronLeft`, `ChevronRight`, `Lock`, `PiggyBank`, `Wallet`.
Componentes novos (só composição): `AssistantStepHeader` (número + título), `AssistantGoalPicker` (radiogroup de cards), `AssistantMonthStepper`, `AssistantSummaryCard` (resumo + CTA), `AssistantSliceRow` (linha de destino).

## R2.7 Acessibilidade e checagem
- Contraste AA nos mesmos tokens; cor nunca sozinha (selo e ícone junto da borda âmbar).
- Alvos ≥44px (botões do mês `size-11`, selects `min-h-11`).
- Ordem de foco: renda, mês, objetivo, destinos, aplicar. `aria-live="polite"` no resumo e no motivo do bloqueio.
- Conferir 375px e 1905px, claro e escuro, sem rolagem horizontal; botão fixo do mobile não cobre o último campo (padding-bottom da página ≥ altura da barra).

---

# Revisão 3 (remake) — tela `/assistente` (substitui a Revisão 2)

Escopo: só `/assistente`. Sem token novo, sem mexer em outras telas, Ajustes do assistente nem na landing. Visual dos relatórios recentes (cards, azul da marca, AA claro e escuro).

## R3.1 Diagnóstico do print atual
1. Três cards brancos iguais empilhados: sem foco nem começo claro; a coluna direita fica vazia até o fim.
2. Passo 3 em linhas de tabela espremidas: nome e % quebram, valor, selo e select flutuam sem alinhamento.
3. "Lembrar" e "Objetivo personalizado" soltos no fim do card, sem peso.
4. Registro com blocos de texto sem hierarquia.
5. Em 1905px o conteúdo ocupa uma faixa estreita no meio.

## R3.2 Decisões (fechadas)
- **Hero no topo** (faixa azul suave, largura total) reúne renda + objetivo. É o "porquê" da tela e dá cor.
- **Objetivos viram 4 cards grandes** dentro do hero, cada um com mini-barra empilhada e "50 · 30 · 20".
- **Barra empilhada ao vivo NÃO vai no hero** (já existe no resumo; duplicar confunde). No hero só a mini-barra de cada objetivo.
- **Passo 3 vira cards por fatia** em grade, com 3 zonas fixas e alinhadas: cabeçalho (nome + % | valor), barra da fatia, bloco "Destino" (rótulo + selo | select). Essenciais é um card largo e fixo.
- **Resumo (passo 4)** na coluna direita, **sem sticky**, alinhado ao topo do passo 3. É o passo final.
- **Registro** abaixo do passo 3, na coluna esquerda, como **timeline compacta**.
- **Mês:** só texto no hero, sempre o atual. **Sem** "Ajustar destinos". Personalizado: link discreto no rodapé do passo 3.
- Largura: o conteúdo da página usa `mx-auto w-full max-w-[1280px]` (só nesta página). Em 1905px sobra margem nas laterais, mas a leitura fica boa e as colunas não esticam.

## R3.3 Estrutura geral

```
1905px  (container max 1280px centrado; menu lateral do app à esquerda)
< Patrimônio
┌─ HERO (Card, bg-brand-soft/60, border-primary/20, p-6) ────────────────────────────┐
│ Assistente financeiro                                      Renda de Março de 2026  │
│ Divida sua renda do mês entre saldo livre e caixinhas.     aparece na descrição…   │
│                                                                                    │
│ 1  Quanto você recebeu?                                                            │
│ R$ [ 3.000,00                      ]  (text-3xl, min-h-16, largura max 360px)      │
│                                                                                    │
│ 2  Qual o objetivo do mês?                                                         │
│ ┌────────────────┐┌────────────────┐┌────────────────┐┌────────────────┐           │
│ │◉ Equilibrado   ││○ Foco caixinha ││○ Contas altas  ││○ Personalizado │ 4 colunas │
│ │ 50 · 30 · 20   ││ 50 · 20 · 30   ││ 60 · 20 · 20   ││ Crie em Ajustes│           │
│ │▓▓▓▓▓▒▒▒░░      ││▓▓▓▓▓▒▒░░░      ││▓▓▓▓▓▓▒▒░░      ││ ░░░░░░░░░      │           │
│ └────────────────┘└────────────────┘└────────────────┘└────────────────┘           │
└────────────────────────────────────────────────────────────────────────────────────┘
┌─ Coluna esquerda (7fr) ─────────────────────┐ ┌─ Coluna direita (5fr) ───────────────┐
│ 3  Para onde vai cada parte?                │ │ 4  Revise e aplique                  │
│ ┌ Contas e Essenciais ─────────── R$1.500 ┐ │ │ Total                                │
│ │ ● 50%   ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░ │ │ │ R$ 3.000,00 (text-3xl)               │
│ │ Destino        🔒 Saldo livre  [Fixo]   │ │ │ ▓▓▓▓▓▓▓▓▒▒▒▒▒░░░░ (h-4)              │
│ └─────────────────────────────────────────┘ │ │ ● Essenciais   → Saldo livre  1.500  │
│ ┌ Lazer e Livre ───── R$ 900 ┐┌ Caixinhas ─ │ │ ● Lazer        → Reserva      900    │
│ │ ● 30%  ▓▓▓▓▓▓░░░░░░░░░░░░ ││ ● 20% ▓▓▓▓░░ │ │ ● Caixinhas    ⚠ Sem caixinha 600    │
│ │ Destino     [⚠ Sem caixinha]│[Sem caixinha]│ │ ─────────────────────────────────── │
│ │ [Escolher caixinha…      ▾]││[Escolher… ▾] │ │ ⚠ Escolha a caixinha de Lazer e Livre│
│ └─────────────────────────────┘└─────────────┘ │ │ [ ✔ Aplicar no mês ]  (w-full)      │
│ ───────────────────────────────────────────  │ │ O app não movimenta dinheiro real.  │
│ ☑ Lembrar caixinha para este objetivo        │ └──────────────────────────────────────┘
│    Objetivo personalizado: criar em Ajustes → │   (rola com a página, NÃO sticky)
│                                             │
│ Registro de divisões                        │
│ ● Março de 2026 ············· R$ 3.000,00   │
│ │ Foco em caixinhas · aplicado em 20/03     │
│ │ [Saldo livre 1.500] [Reserva 600] [900]   │
│ │ Ver no extrato →                          │
│ ● Fevereiro de 2026 …                       │
│ [ Ver todas (6) ]                           │
└─────────────────────────────────────────────┘
```

```
375px  (1 coluna, ordem: hero, passo 3, passo 4, registro; barra fixa no rodapé)
< Patrimônio
┌ HERO ─────────────────────┐
│ Assistente financeiro     │
│ Divida sua renda...       │
│ Renda de Março de 2026    │
│ 1 Quanto você recebeu?    │
│ R$ [ 3.000,00        ]    │
│ 2 Objetivo do mês         │
│ ┌◉ Equilibrado  50·30·20 ┐│
│ │▓▓▓▓▓▒▒▒░░              ││
│ ┌○ Foco em caixinha ...  ┐│  (1 por linha, min-h-14)
│ ┌○ Contas altas ...      ┐│
│ ┌○ Personalizado ...     ┐│
└───────────────────────────┘
┌ 3 Para onde vai cada parte┐
│ ┌ Contas e Essenciais    ┐│
│ │ ● 50%       R$ 1.500,00││
│ │ ▓▓▓▓▓▓▓▓▓▓░░░░░░       ││
│ │ Destino 🔒Saldo livre Fixo││
│ ┌ Lazer e Livre          ┐│
│ │ ● 30%         R$ 900,00││
│ │ ▓▓▓▓▓░░░░░░░           ││
│ │ Destino [⚠ Sem caixinha]││
│ │ [Escolher caixinha… ▾] ││
│ ☑ Lembrar caixinha ...    │
│ Objetivo personalizado → │
└───────────────────────────┘
┌ 4 Revise e aplique ───────┐
│ Total R$ 3.000,00         │
│ ▓▓▓▓▓▒▒▒░░ ...legenda     │
│ [ Aplicar no mês ]        │
└───────────────────────────┘
┌ Registro de divisões ─────┐
│ timeline (1 coluna)       │
└───────────────────────────┘
[ R$ 3.000,00 · Aplicar ]  ← barra fixa (acima da nav), só quando o card 4 está fora da tela
```

## R3.4 Componentes, medidas e comportamento

### Hero (`AssistantHero`)
- `Card` com `className="border-primary/20 bg-brand-soft/60 p-5 sm:p-6"`. No escuro `bg-brand-soft` já é `#1e293b` (ok, AA).
- Linha superior: `h1 text-3xl font-semibold` + subtítulo `text-sm text-muted-foreground`; à direita (≥768px) / abaixo (mobile) texto `text-sm`: "Renda de **Março de 2026**" e `text-xs text-muted-foreground` "Aparece na descrição dos aportes." Sem controle.
- Passos 1 e 2 como `AssistantStepHeader` (círculo 28px `bg-primary text-primary-foreground`, no hero fica mais forte que o `bg-brand-soft` atual).
- Renda: prefixo "R$" fixo, `TextInput` `min-h-16 text-3xl font-semibold tabular-nums pl-14`, `max-w-sm`, `autoFocus` só ≥1024px. Fundo `bg-card` para contrastar com o hero. Ajuda `text-sm`: "Valor que cai na conta depois dos descontos." Erro sob o campo.
- Objetivos (`AssistantGoalPicker`, já existe; ajustar): `role="radiogroup"`; grade `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3`. Cada opção `min-h-24 rounded-xl border bg-card p-4 text-left`:
  - nome `font-semibold`, abaixo `text-sm text-muted-foreground tabular-nums` "50 · 30 · 20";
  - mini-barra 8px com as cores das fatias (`sliceColorClass`);
  - selecionado: `border-primary ring-2 ring-ring/25` + `CheckCircle2` 20px `text-primary` no canto superior direito; não selecionado: ícone `Circle` vazio `text-muted-foreground`;
  - hover `border-primary/40`, transição só de cor (`transition-colors`, sem movimento);
  - foco: `focus-visible:ring-2 ring-ring`.
  - Personalizado sem cadastro: card com mini-barra tracejada `border-dashed`, texto "Crie em Ajustes" e é link (`Link` para `/configuracoes/assistente#personalizado`), não desabilitado.
  - Objetivo personalizado existente: nome do objetivo (truncate) + "Personalizado" em `text-xs`.

### Passo 3 (`Card`, título com `AssistantStepHeader n=3`)
- Descrição curta sob o título: `text-sm text-muted-foreground` "Essenciais ficam no Saldo livre. Escolha a caixinha das outras partes."
- Grade: `grid gap-3 sm:grid-cols-2`. Essenciais: `sm:col-span-2`.
- **Card de fatia** (`AssistantSliceRow`, refeito como card): `rounded-xl border border-border bg-card p-4 grid gap-3 content-start`.
  - Zona A (cabeçalho): `flex items-start justify-between gap-3`. Esquerda: ponto 12px colorido + nome (`font-semibold`, permite quebrar, `min-w-0`) e abaixo `text-sm text-muted-foreground` "30% da renda". Direita: valor `text-xl font-semibold tabular-nums whitespace-nowrap`.
  - Zona B: barra 8px (`role="progressbar"`, aria-label "Lazer e Livre: 30%"), cor da fatia.
  - Zona C "Destino": linha `flex items-center justify-between gap-2`: rótulo `text-sm font-medium` "Destino" e à direita o **selo** (sempre presente, mesmo lugar):
    - Essenciais: `StatusPill neutral` com ícone Lock "Saldo livre · Fixo".
    - Caixinha escolhida: `StatusPill paid` "Definido".
    - Falta caixinha: `StatusPill pending` com `AlertTriangle` "Sem caixinha".
    Abaixo do rótulo, só para não essenciais: `SelectInput` largura total `min-h-11`, opção vazia "Escolher caixinha…"; nome da caixinha nunca cortado (`text-ellipsis` desligado; se muito longo, select aceita 2 linhas? não: select nativo; largura do card ~370px já cabe "Reserva de emergência").
  - Falta caixinha: card com `border-status-pending/50` e faixa lateral `border-l-4 border-l-status-pending` (selo + faixa, cor não é a única pista).
  - Card Essenciais: mesmo esqueleto, zona C numa linha só: "Destino" e à direita "🔒 Saldo livre · Fixo"; sem select. Fundo `bg-muted/30`.
- **Rodapé do passo** (`border-t border-border pt-4`): linha 1 `label` com `input type="checkbox" size-5` "Lembrar caixinha para este objetivo" + `text-xs text-muted-foreground` "Na próxima vez, as caixinhas já vêm escolhidas." (a caixa fica ao lado do texto, alinhada `min-h-11`). Linha 2 à direita (mobile: abaixo): `Link` "Objetivo personalizado: criar em Ajustes" `text-sm font-semibold text-primary` + `ChevronRight`. Sem sublinhado fixo; sublinha no hover/foco.
- Passo 3 só mostra as fatias depois de haver renda > 0. Sem renda: card com `text-sm` "Informe sua renda para escolher as caixinhas." e os cards de fatia em skeleton estático `bg-muted/40` (sem pulse) mostrando os nomes e "R$ 0,00" para a pessoa entender o que vem.

### Passo 4 (`AssistantSummaryCard`)
- Posição: coluna direita, `self-start`, **sem** `sticky`. Alinhado ao topo do passo 3 (mesma linha da grade).
- `Card p-5` com topo `bg-primary text-primary-foreground rounded-lg p-4` em bloco "Total": rótulo `text-sm opacity-90`, valor `text-3xl font-semibold tabular-nums`. (mesmo padrão do card "Líquido" dos relatórios.)
- Barra empilhada `h-4` (`AssistantStackedBar`).
- Legenda: `ul grid gap-2`, linha `grid grid-cols-[auto_1fr_auto] gap-2 text-sm`: ponto, "Nome → destino" (quebra ok), valor `tabular-nums`. Destino faltando: texto "Sem caixinha" `text-status-pending font-semibold` com ícone.
- Linha de status (`aria-live="polite"`), uma só, por prioridade: faltando caixinha → `AlertTriangle` + "Escolha a caixinha de Lazer e Livre." (link foca o select); limite excedido → erro `role="alert"`; já aplicado → faixa verde; pronto → `CheckCircle2` verde "Tudo pronto para aplicar."
- CTA `Button` primário `w-full min-h-12` "Aplicar no mês" (ícone `CheckCircle2`). Desabilitado: texto abaixo explica por quê (já na linha de status).
- Aviso fixo `text-xs text-muted-foreground`: "O app não movimenta dinheiro real. Os valores só registram a divisão no seu controle."
- Sem renda (vazio): topo mostra "R$ 0,00", barra `bg-muted` tracejada de exemplo, linha de status "Informe sua renda para continuar.", botão desabilitado.

### Registro de divisões (`AssistantHistory`, timeline)
- `Card` com cabeçalho: `h2 font-semibold` "Registro de divisões" + contador `text-xs text-muted-foreground` "6 no total".
- Lista `ol` com linha vertical (`border-l-2 border-border ml-2 pl-5 space-y-4`), cada item com ponto 12px `bg-primary ring-4 ring-background` posicionado na linha.
- Item: linha 1 `flex justify-between`: mês (`font-semibold`) e renda (`font-semibold tabular-nums`). Linha 2 `text-sm text-muted-foreground`: "Foco em caixinha (50/20/30) · aplicado em 20/03/2026". Linha 3: **chips** por destino (`rounded-lg bg-muted px-2.5 py-1 text-xs`) "Saldo livre R$ 1.500,00", "Reserva de emergência R$ 600,00", `flex flex-wrap gap-2`. Linha 4: link "Ver no extrato →" `text-sm font-semibold text-primary`.
- Mais recente: ponto cheio `bg-primary`; demais: `bg-muted-foreground`.
- 5 itens + botão `Button variant="soft"` "Ver todas (N)" / "Mostrar menos" (`min-h-11`, centro).
- Registro antigo sem detalhe: chips substituídos por `text-sm italic text-muted-foreground` "Detalhes não guardados neste registro antigo."
- Vazio: `EmptyState`-style interno (`border-dashed`), ícone `History` 24px, título "Nenhuma divisão ainda", texto "Quando você aplicar a primeira divisão, ela aparece aqui."
- Nomes de usuário (fatia, objetivo, caixinha): sempre texto, `truncate` com `title`, nunca HTML.

### Barra fixa mobile (`AssistantMobileActionBar`)
- Só em `<lg`, só quando o card do passo 4 está fora da tela (`IntersectionObserver` com `rootMargin` de 80px para não piscar quando só uns 10px aparecem).
- `fixed inset-x-0 bottom-[altura da nav] border-t bg-background/95 p-3 backdrop-blur`; esquerda "Total" `text-xs` + valor `font-semibold`; direita botão `min-h-12` "Aplicar" (mesma regra de habilitado; se bloqueado, texto curto "Falta caixinha" no lugar do botão com `scrollIntoView` do passo 4 ao tocar).
- A página ganha `pb-28` no mobile para o último card não ficar atrás da barra.

## R3.5 Estados
| Estado | Hero | Passo 3 | Passo 4 |
|---|---|---|---|
| Vazio (sem renda) | campo vazio, objetivo padrão Equilibrado | placeholders em cinza com R$ 0,00 e frase guia | R$ 0,00, barra tracejada, "Informe sua renda…", botão desabilitado |
| Digitando | valor aparece formatado | cards com valores ao vivo (sem animação com reduced-motion) | total e barra ao vivo |
| Sem caixinha (parcial) | igual | cards afetados com faixa âmbar + selo "Sem caixinha" | linha âmbar com o nome da fatia; botão desabilitado |
| Pronto | igual | selos "Definido" | verde "Tudo pronto para aplicar."; botão ativo |
| Já aplicado (mesma renda no mês) | faixa `bg-success-soft` sob os objetivos: "Já aplicado em 03/2026" | normal | botão vira "Aplicar de novo" (`ghost`) e abre confirmação com aviso de duplicidade |
| Outra renda no mesmo mês | — | normal | aviso âmbar discreto "Já existe uma divisão de R$ X neste mês." |
| Sem caixinhas no app | — | `EmptyState` "Você ainda não tem caixinhas" + `CreatePrimaryAction` "Criar caixinha"; Essenciais continua visível | botão desabilitado, status "Crie uma caixinha para continuar." |
| Carregando | campos desabilitados | 3 skeletons `animate-pulse` (sem pulse com reduced-motion) | skeleton |
| Aplicando | tudo desabilitado | — | botão com `Loader2` "Aplicando…" |
| Sucesso | substitui os passos por card de resumo (como hoje, mantido): ícone `CheckCircle2` 24px, lista com valor e destino, botões "Ver Saldo livre", "Nova divisão"; abaixo o Registro já com o item novo | — | — |
| Erro ao aplicar | faixa `bg-danger-soft` `role="alert"` no passo 4 com ação "Tentar de novo"; falha parcial: "X de Y lançamentos feitos. Confira o extrato." (trava já existente) | — | — |
| Erro de carga | `Card` `border-destructive/40 bg-danger-soft` com "Não foi possível carregar suas caixinhas." + "Tentar de novo" | — | — |

## R3.6 Tokens e componentes
- **Tokens (todos existentes):** `bg-brand-soft`, `border-primary/20`, `bg-primary text-primary-foreground`, `bg-card`, `bg-muted`, `bg-muted/30`, `text-muted-foreground`, `border-border`, `ring-ring`, `bg-success-soft`/`text-status-paid`, `bg-warning-soft`/`text-status-pending`, `bg-danger-soft`/`text-status-overdue`, `shadow-[var(--shadow-card)]`, `rounded-xl`, `tabular-nums`. Escala: 12/14/20/24/30 (`text-xs/sm/xl/2xl/3xl`).
- **Existentes:** `Card`, `Button`, `TextInput`, `SelectInput`, `StatusPill`, `EmptyState`, `CreatePrimaryAction`, `OverlayPanel`, `CancelActionButton`, `money()`, `cx`, `AssistantStackedBar`, `sliceColorClass`, `AssistantStepHeader`, `AssistantGoalPicker`, `AssistantSummaryCard`, `AssistantSliceRow`, `AssistantHistory`.
- **Novos (só composição):** `AssistantHero` (faixa + passos 1 e 2), `AssistantMobileActionBar` (já existe a lógica da barra; só extrair), `AssistantHistoryItem` (item da timeline), `AssistantDestinationBadge` (selo do destino das 3 variações).
- Ícones lucide já usados: `Lock`, `CheckCircle2`, `AlertTriangle`, `Loader2`, `ChevronRight`; novos de uso simples: `Circle`, `History`.

## R3.7 Responsivo
| Faixa | Hero | Passo 3 | Colunas |
|---|---|---|---|
| 320–639 (375px) | objetivos 1 por linha; renda `text-2xl` | cards 1 coluna | 1 coluna; ordem hero, 3, 4, registro; barra fixa |
| 640–1023 | objetivos 2×2 | fatias 2 colunas (Essenciais largo) | 1 coluna; barra fixa |
| 1024–1279 | objetivos 4 colunas | 2 colunas | `lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]`; resumo não sticky |
| ≥1280 (1905px) | igual, container `max-w-[1280px]` centrado | 2 colunas | igual |

## R3.8 Acessibilidade
- AA nos tokens existentes; selo + ícone + faixa lateral (nunca só cor); objetivos com ícone de seleção além da borda.
- Alvos ≥44px (`min-h-11` nos selects e checkbox, `min-h-12` nos CTAs, objetivos `min-h-24`).
- Ordem de foco = ordem visual: renda, objetivos (setas navegam no radiogroup), selects, Lembrar, link personalizado, Aplicar, registro.
- `aria-live="polite"` na linha de status do passo 4; `role="alert"` em erros de aplicação e limite.
- `prefers-reduced-motion`: sem transição de largura das barras, sem pulse.
- Contraste do texto sobre `bg-brand-soft/60` do hero: usar `text-foreground` e `text-muted-foreground` (≥4,5:1 nos dois temas); conferir no escuro.

## R3.9 Arquivos de código afetados (para o Zeca)
- `src/pages/assistant-page.tsx` — nova composição: container `max-w-[1280px]`, hero, grade 7/5 com passo 3 + registro à esquerda e passo 4 à direita (sem sticky), ordem no mobile, `pb-28` + barra fixa.
- `src/components/assistant/assistant-hero.tsx` (novo).
- `src/components/assistant/assistant-goal-picker.tsx` — cards maiores, mini-barra, ícone de seleção, variante "Crie em Ajustes".
- `src/components/assistant/assistant-slice-row.tsx` — vira card de 3 zonas, selo no mesmo lugar, Essenciais largo.
- `src/components/assistant/assistant-destination-badge.tsx` (novo).
- `src/components/assistant/assistant-summary-card.tsx` — topo azul "Total", legenda em grid, linha de status única, sem sticky.
- `src/components/assistant/assistant-history.tsx` — timeline, chips, vazio e registro antigo.
- `src/components/assistant/assistant-step-header.tsx` — círculo `bg-primary` (ajuste menor).
- Nenhum arquivo de domínio, servidor, rota, menu ou Ajustes muda. Testes: atualizar só os que dependem de texto/estrutura da página, se existirem; sem lógica nova.

## R3.10 Checagem final do Zeca
1. 375px e 1905px, claro e escuro, sem rolagem horizontal.
2. O resumo rola junto com a página (sem sticky) e fica ao lado do passo 3.
3. Cada card de fatia tem as 3 zonas no mesmo lugar; selo "Sem caixinha" visível além da cor.
4. "Lembrar caixinha" e o link do personalizado ficam no rodapé do passo 3.
5. Registro: 5 + "Ver todas (N)", vazio, antigo sem detalhe, nomes hostis só como texto.
6. Todos os estados da tabela R3.5 conferidos.

---

# Revisão 4 — registro vira relatório e telas mais enxutas (altera a Revisão 3)

Pedido do usuário: gostou do design; quer (a) mover o "Registro de divisões" para um **relatório novo**, (b) tirar o bloco verde "Já aplicado em 03/2026 · Ver no extrato", (c) reavaliar o link "Objetivo personalizado: criar em Ajustes". Todo o resto da Revisão 3 fica como está.

## R4.1 Decisões
| Item | Decisão | Motivo |
|---|---|---|
| Registro de divisões | **Sai de `/assistente`**. Vira o relatório **Divisões** em `/relatorios/divisoes`, no menu Relatórios. | A tela fica mais curta e focada em "fazer a divisão". Histórico, filtro e consulta são papel de relatório, igual Caixinha e Saldo livre. |
| Bloco verde "Já aplicado…" no hero | **Removido**. A informação passa a ser **uma linha de status no passo 4** (já existe a linha de status). | Estava no meio do hero, longe do botão que ele afeta, e repetia o "Ver no extrato". |
| Botão "Ver no extrato" do bloco | **Removido**. O caminho para conferir é o relatório Divisões. | O extrato não filtra por divisão. O relatório mostra exatamente o que foi lançado. |
| "Objetivo personalizado: criar em Ajustes" | **Removido do rodapé do passo 3.** | Não pertence ao passo 3 (é configuração). O card "Personalizado · Crie em Ajustes" no passo 2 já leva a Ajustes quando não existe objetivo, e Ajustes tem o editor. Menos ruído. |
| Acesso ao relatório a partir da tela | **1 link discreto** no rodapé do card do passo 4: "Ver relatório de divisões" (`text-sm font-semibold text-primary` + `ChevronRight`). Mesmo link na tela de sucesso, como botão "Ver relatório de divisões". | Descobrir o histórico sem ocupar espaço. |

## R4.2 `/assistente` revisada

```
1905px (igual à Revisão 3, sem o Registro e sem o bloco verde)
< Patrimônio
┌ HERO ──────────────────────────────────────────────────────────────┐
│ Assistente financeiro                  Renda de Março de 2026      │
│ 1 Quanto você recebeu?   R$ [ 3.000,00 ]                           │
│ 2 Qual o objetivo do mês? [4 cards de objetivo]                    │
│   (nada abaixo dos cards: sem faixa verde)                         │
└────────────────────────────────────────────────────────────────────┘
┌ 3 Para onde vai cada parte? ──────┐ ┌ 4 Revise e aplique ─────────┐
│ [Essenciais]                      │ │ Total R$ 3.000,00           │
│ [Lazer ][Caixinhas]               │ │ ▓▓▓▓▒▒▒░░  legenda          │
│ ─────────────────────────────     │ │ ✔ Já aplicada em 20/03/2026 │ ← status (quando for o caso)
│ ☑ Lembrar caixinha para este      │ │ [ Aplicar de novo ]         │
│   objetivo                        │ │ O app não movimenta dinheiro│
│   Na próxima vez, as caixinhas    │ │ real. …                     │
│   já vêm escolhidas.              │ │ Ver relatório de divisões › │
└───────────────────────────────────┘ └─────────────────────────────┘
(fim da página; sem card de registro)
```
```
375px: hero, passo 3 (termina em "Lembrar caixinha"), passo 4 (com o link do relatório), barra fixa. Fim.
```

### Mudanças por bloco
- **Hero:** remove a faixa verde. Os cards de objetivo e o resto não mudam.
- **Passo 3, rodapé:** só "Lembrar caixinha…" (checkbox + texto de apoio), largura total, `min-h-11`. Sem link à direita.
- **Passo 4 (`AssistantSummaryCard`), linha de status** (uma só, por prioridade, como na Revisão 3):
  1. erro/limite → `role="alert"`;
  2. falta caixinha → âmbar "Escolha a caixinha de …";
  3. **já aplicada** → `CheckCircle2` verde + "Esta renda já foi dividida em 20/03/2026." (`text-sm`, fundo `bg-success-soft rounded-lg p-3`, texto `text-foreground`, ícone `text-status-paid`); botão principal passa a **"Aplicar de novo"** (`ghost`) e abre a confirmação com aviso de duplicidade (como hoje);
  4. outra renda no mês → âmbar discreto "Já existe uma divisão de R$ X neste mês. Esta seria outra.";
  5. pronto → "Tudo pronto para aplicar."
- **Rodapé do card 4:** abaixo do aviso "O app não movimenta dinheiro real…", linha `border-t pt-3`: link "Ver relatório de divisões ›" (`min-h-11 inline-flex items-center`). Aparece sempre (mesmo sem divisões).
- **Tela de sucesso:** o card de resumo ganha botões "Ver Saldo livre", **"Ver relatório de divisões"** (soft) e "Nova divisão". Nenhum registro embutido.
- **Mobile:** barra fixa mantida. Sem mudança de ordem além de o registro sair.

## R4.3 Relatório novo: Divisões (`/relatorios/divisoes`)
Mesmo padrão dos relatórios recentes (`ExtratoPage`/Caixinha/Saldo livre): título, filtros, cards-resumo, lista por mês.

```
1905px
Divisões                                       [ Baixar PDF ] (fase 2, ver R4.7)
Histórico das divisões de renda feitas no Assistente financeiro.

Ano [ 2026 ▾ ]   Objetivo [ Todos ▾ ]            (FilterField, mesma barra dos extratos)

┌ Divisões ──────┐┌ Total dividido ─┐┌ No Saldo livre ─┐┌ Nas caixinhas ──┐
│ 6              ││ R$ 18.000,00    ││ R$ 9.000,00     ││ R$ 9.000,00     │
│ no período     ││ 6 divisões      ││ 50%             ││ 50%             │
└────────────────┘└─────────────────┘└─────────────────┘└─────────────────┘
 (4 cards `grid-cols-2 lg:grid-cols-4`; o 1º destaca como o "Líquido": bg-primary)

Março de 2026                                           R$ 3.000,00  (subtotal do mês)
┌────────────────────────────────────────────────────────────────────────────┐
│ Foco em caixinhas (50/20/30)           Aplicada em 20/03/2026   R$ 3.000,00│
│ Saldo livre ····················································· R$ 1.500,00│
│ Reserva de emergência ··········································· R$   600,00│
│ Viagem 2026 ····················································· R$   900,00│
│ [barra empilhada fina: 50|20|30]                                           │
└────────────────────────────────────────────────────────────────────────────┘
Fevereiro de 2026 …
```
```
375px
Divisões
Histórico das divisões...
Ano [2026 ▾]
Objetivo [Todos ▾]
┌ Divisões 6 ┐┌ Total R$ 18.000 ┐   (2×2)
┌ No Saldo livre ┐┌ Nas caixinhas ┐
Março de 2026        R$ 3.000,00
┌────────────────────────┐
│ Foco em caixinhas      │
│ 50/20/30 · 20/03/2026  │
│ R$ 3.000,00            │
│ Saldo livre   1.500,00 │
│ Reserva em…     600,00 │  (nome quebra linha, não corta)
│ Viagem 2026     900,00 │
│ ▓▓▓▓▓▒▒▒░░░            │
└────────────────────────┘
```

### Regras do relatório
- **Fonte:** `incomeAssistant.applications` já guardadas (até 36). Mais recente primeiro; agrupadas por mês de referência com subtotal.
- **Filtros** (componente `FilterField` existente): Ano (padrão: ano do registro mais recente), Objetivo (Todos + nomes presentes). Sem filtro de caixinha na primeira versão.
- **Cards:** Divisões (contagem), Total dividido, No Saldo livre (R$ e % do total), Nas caixinhas (R$ e %). Valores do filtro aplicado. Mesmo componente visual de `cash-box-extrato-summary.tsx`/`SummaryCard` (primeiro card em `bg-primary text-primary-foreground`).
- **Item da divisão** (`Card p-4`): cabeçalho com objetivo + "50/20/30" e data (`text-sm text-muted-foreground`), total à direita (`font-semibold tabular-nums`); linhas "destino ··· valor" (`text-sm`, nome quebra linha, valor `tabular-nums whitespace-nowrap`); destino é link (`/financeiro/saldo-livre` ou `/caixinhas/:id`) conforme as regras já aprovadas (tipo + id); barra empilhada fina (h-2) com as cores das fatias.
- **Registro antigo sem detalhe:** no lugar das linhas, `text-sm italic text-muted-foreground` "Detalhes não guardados neste registro antigo." Total e data continuam.
- **Nomes de usuário:** só texto (`truncate`/quebra, `title`).
- **Vazio** (nenhuma divisão): `EmptyState` com ícone `History`, título "Nenhuma divisão ainda", texto "Quando você aplicar uma divisão no Assistente financeiro, ela aparece aqui.", botão `CreatePrimaryAction` "Ir para o assistente" → `/assistente`.
- **Vazio com filtro:** "Nenhuma divisão neste filtro." + botão soft "Limpar filtros".
- **Carregando:** skeleton (4 cards `h-24` + 2 itens `h-32`, `animate-pulse`, parado com `prefers-reduced-motion`).
- **Erro de carga:** faixa `bg-danger-soft` `role="alert"` "Não foi possível carregar as divisões." + "Tentar de novo".
- **Acessibilidade:** `h1` + `h2` por mês, lista `ul`; AA nos tokens atuais; alvos ≥44px; chips/links com foco visível.

## R4.4 Menu e navegação (um ponto só)
- Constante `ASSISTANT_REPORT_LABEL = 'Divisões'` e `ASSISTANT_REPORT_ROUTE = '/relatorios/divisoes'`, ao lado de `ASSISTANT_NAV_LABEL` em `src/domain/navigation/assistant-nav-label.ts`.
- Desktop: item novo no grupo **Relatórios**, depois de "Saldo livre" e antes de "Resumo" (ícone consistente com os vizinhos: `PieChart` do lucide).
- Mobile: card novo na página `/relatorios` (hub de relatórios), mesma lista dos demais, descrição "Histórico das divisões de renda do Assistente financeiro."
- Menu de acesso: entrada nova na categoria `relatorios` em `menu-access-catalog.ts`, igual aos demais relatórios.
- Rota dentro do `RelatoriosLayout` (herda o "Voltar aos relatórios" no mobile).

## R4.5 Tokens e componentes
- Nenhum token novo. Reaproveita `Card`, `Button`, `SelectInput`, `FilterField`, `StatusPill`, `EmptyState`, `CreatePrimaryAction`, `AssistantStackedBar`, `sliceColorClass`, `money()`, padrão de cards-resumo dos extratos, `RelatoriosLayout`.
- **Novos (composição):** `IncomeSplitReportPage` (página), `IncomeSplitReportItem` (item da divisão, reaproveita o conteúdo hoje em `AssistantHistoryItem`), `IncomeSplitSummaryCards` (4 cards).
- `AssistantHistory` e o card "Registro de divisões" **saem de `/assistente`**; o item vira a base do relatório.

## R4.6 Arquivos de código afetados (para o Zeca)
- `src/pages/assistant-page.tsx` — remove o card de Registro, o bloco verde "Já aplicado" do hero e o link "Objetivo personalizado" do passo 3; leva o status "já aplicada" para o passo 4; link "Ver relatório de divisões" no card 4 e na tela de sucesso.
- `src/components/assistant/assistant-summary-card.tsx` — status "já aplicada" + rodapé com o link.
- `src/components/assistant/assistant-history.tsx` — vira `IncomeSplitReportItem` e lista agrupada por mês, movido para `src/components/assistant/` (ou `src/components/reports/`, a critério do Zeca; manter o padrão dos extratos).
- `src/pages/income-split-report-page.tsx` (novo) e rota em `src/App.tsx` (`/relatorios/divisoes` dentro de `RelatoriosLayout`).
- `src/pages/relatorios-page.tsx` — card novo no hub.
- `src/domain/navigation/assistant-nav-label.ts`, `logged-shell-nav.ts`, `menu-access-catalog.ts` — item novo em Relatórios.
- Domínio: `income-history.ts` ganha funções de filtro por ano/objetivo, agrupamento por mês e totais (Saldo livre × caixinhas). Servidor, banco e Ajustes **não mudam**. Testes primeiro para as funções novas.
- Docs: SPEC-24 (nova rota e relatório), estado-atual, CHANGELOG, product-changelog.

## R4.7 Fora do escopo agora
- PDF do relatório (se o usuário quiser depois, reaproveitar `generate-ledger-extrato-pdf.ts` no padrão dos outros relatórios).
- Filtro por caixinha e por mês exato.
- "Ver todas": desnecessário, o relatório lista tudo (até 36).

## R4.8 Checagem do Zeca
1. `/assistente` sem Registro, sem faixa verde e sem link de Ajustes no passo 3, em 375px e 1905px, claro e escuro.
2. "Já aplicada" aparece só no passo 4, com o botão "Aplicar de novo" e a confirmação de duplicidade.
3. Relatório Divisões: cards, filtros, agrupamento por mês, vazio, vazio com filtro, registro antigo, nomes hostis como texto, links corretos.
4. Menu Relatórios (desktop) e hub de relatórios (mobile) com o item novo; rótulo vem da constante.
5. Contraste AA nos dois temas.
