# PWA: ícone, cores e aviso de instalação (Etapa 1)

Só visual. Nenhuma tela existente muda. Textos em pt-BR. Usa só tokens e componentes que já existem.

## 1. Ícones (`public/icons/`)

Marca igual à do favicon atual: azul `#1e3a8a` com "IH" branco. Letras desenhadas como forma (sem depender de fonte). Uma linha fina azul-clara `#93c5fd` embaixo dá identidade.

| Arquivo | Tamanho | Uso |
| --- | --- | --- |
| `icon.svg` | 512 (vetor) | Fonte. Quadrado com cantos arredondados (raio 112). |
| `icon-maskable.svg` | 512 (vetor) | Fonte do maskable. Fundo cheio, sem cantos. |
| `icon-192.png` | 192 | Manifesto, `purpose: "any"` |
| `icon-512.png` | 512 | Manifesto, `purpose: "any"` |
| `icon-maskable-512.png` | 512 | Manifesto, `purpose: "maskable"` |
| `apple-touch-icon.png` | 180 | iPhone. Fundo cheio (o iOS arredonda sozinho). |

- Maskable: letras e linha ficam dentro do círculo central de 80% (zona segura). Testado só no desenho, não em aparelho.
- Favicon: já existe em `public/` (`favicon.svg`, `favicon.ico`, `favicon-32.png`). Não mexi.
- `public/apple-touch-icon.png` (raiz) é o antigo. Zeca pode apontar o `<link rel="apple-touch-icon">` para `/icons/apple-touch-icon.png` e apagar o antigo.

Trecho para o manifesto:

```json
"icons": [
  { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
  { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
  { "src": "/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
]
```

## 2. Cores

Vêm de `src/index.css`. Não criei cor nova.

| Uso | Claro | Escuro |
| --- | --- | --- |
| `theme_color` (barra do sistema) | `#1e3a8a` (primary) | `#070d18` (background escuro) |
| `background_color` (tela de abertura) | `#f4f7fb` (background) | `#070d18` |

- O manifesto aceita **uma** cor de cada. Use no manifesto: `theme_color: "#1e3a8a"`, `background_color: "#f4f7fb"`.
- No `index.html`, para o escuro seguir o aparelho:
  ```html
  <meta name="theme-color" content="#1e3a8a" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#070d18" media="(prefers-color-scheme: dark)" />
  ```
- O tema do app é escolhido pelo usuário (classe `theme-dark`), que pode diferir do aparelho. Opcional: ao trocar o tema, atualizar a meta `theme-color` para `#1e3a8a` (claro) ou `#070d18` (escuro).
- Contraste: branco sobre `#1e3a8a` ≈ 10:1 (AA e AAA).

## 3. Aviso "Instalar app"

### Quando aparece
- **Android/Chrome:** só depois do evento `beforeinstallprompt` e se o app não estiver instalado. O botão chama `prompt()`.
- **iPhone/Safari:** não há evento. Mostrar a dica só se for iOS, Safari, e não estiver em modo instalado (`navigator.standalone` falso).
- Nunca na landing nem no login. Só dentro do app logado, depois da primeira visita completa (não na primeira tela).
- Dispensar com "Agora não" esconde por 30 dias (guardar a data no `localStorage`). Instalar esconde para sempre.

### Posição
- **375px (celular):** faixa no topo do conteúdo, abaixo do cabeçalho, acima da navegação inferior. Não é fixa: rola junto. Largura total com margem de 16px.
- **Desktop (1905px):** mesmo cartão no topo da área de conteúdo, `max-w-[640px]`, alinhado à esquerda do conteúdo. Não cobre o menu lateral.
- Uma por vez. Não empurra o conteúdo mais que ~72px de altura no celular.

### Desenho (Android/Chrome)

```
┌──────────────────────────────────────────────┐
│ [IH]  Instalar o In House Bank               │
│       Abre direto da tela inicial, em tela   │
│       cheia.                                 │
│                       [Agora não] [Instalar] │
└──────────────────────────────────────────────┘
```

- Cartão: `Card` com `bg-card`, `border border-border`, `rounded-2xl`, `p-4`, `shadow-[var(--shadow-card)]`. Faixa lateral esquerda de 4px em `bg-brand`.
- Ícone: `icon-192.png` em 40x40, `rounded-xl`, `alt=""` (decorativo).
- Título: `text-sm font-semibold text-foreground`.
- Apoio: `text-sm text-muted-foreground`. Máx. 2 linhas no celular.
- Botões: "Instalar" = `Button` primary. "Agora não" = `Button` ghost. Altura mínima 44px. No celular os dois ficam lado a lado, "Instalar" à direita.

### Desenho (iPhone/Safari)

```
┌──────────────────────────────────────────────┐
│ [IH]  Instale na tela inicial            [×] │
│       Toque em Compartilhar [⬆] e depois em  │
│       "Adicionar à Tela de Início".          │
└──────────────────────────────────────────────┘
```

- Mesmo cartão. Sem botão "Instalar" (o iOS não permite). Só fechar `×`, com área de toque 44x44 e `aria-label="Fechar dica de instalação"`.
- Ícone Compartilhar: SVG inline do quadrado com seta para cima, 16px, `aria-hidden`, cor `text-brand`. O texto já diz "Compartilhar", então o ícone é só apoio.
- Texto "Adicionar à Tela de Início" entre aspas, em `font-medium text-foreground`.
- Em tela de 375px quebra em 3 linhas, sem cortar.

### Estados

| Estado | Comportamento |
| --- | --- |
| Padrão | Cartão visível, conforme acima. |
| Carregando (Android, após clicar) | "Instalar" desabilitado com texto "Abrindo…" enquanto o navegador mostra o diálogo. |
| Sucesso | Evento `appinstalled`: cartão some. Sem mensagem extra, o ícone novo na tela inicial já confirma. |
| Recusou no diálogo | Cartão some e vale o "Agora não" (30 dias). |
| Erro / sem suporte | Não mostrar nada. Sem mensagem de erro. |
| Vazio | Não existe. |
| Já instalado (`display-mode: standalone`) | Nunca mostrar. |

### Textos

| Onde | Texto |
| --- | --- |
| Título Android | Instalar o In House Bank |
| Apoio Android | Abre direto da tela inicial, em tela cheia. |
| Botão principal | Instalar |
| Botão secundário | Agora não |
| Título iPhone | Instale na tela inicial |
| Apoio iPhone | Toque em Compartilhar e depois em "Adicionar à Tela de Início". |
| Fechar (aria) | Fechar dica de instalação |

Sem promessa de funcionar sem internet até o Zeca confirmar o service worker. Se confirmar, acrescentar "e sem internet" ao apoio Android.

### Acessibilidade
- `role="region"` com `aria-label="Instalar aplicativo"`. Sem `aria-live` (não interrompe leitor de tela).
- Foco visível com `ring-ring`. Ordem de Tab: Instalar, Agora não (Android) ou Fechar (iPhone).
- Contraste: `text-foreground` e `text-muted-foreground` sobre `bg-card` passam AA nos dois temas (já usados no app). `Button` primary segue o padrão existente.
- Sem animação. Se houver entrada suave, respeitar `prefers-reduced-motion`.
- Alvos de toque de 44px.

### Para o Zeca
- Componente novo `InstallPrompt` (composição de `Card` e `Button`, sem token novo), montado uma vez no layout logado, acima do conteúdo.
- Lógica (evento, iOS, 30 dias) fica em hook próprio; o visual é só o que está acima.
- Não verificado por mim: contraste na tela real, 375px em aparelho, comportamento no Safari real.
