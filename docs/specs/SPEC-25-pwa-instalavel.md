# SPEC-25 App instalável (PWA, etapa 1)

Status: implementada (sem commit). Ícones de Pipa em `public/icons/`.

## Objetivo

Permitir instalar o In House Bank pelo navegador (Android/Chrome e iPhone/Safari), sem loja, e abrir o app já carregado mesmo sem internet. Os dados continuam só no servidor: não existe modo local nem IndexedDB (isso é a etapa 2). O app não movimenta dinheiro e não é meio de pagamento.

## Regras

- **Manifest** (`public/manifest.webmanifest`): nome "In House Bank", `start_url` `/inicio`, `scope` `/`, `display` `standalone`, `lang` `pt-BR`, tema `#1e3a8a`, ícones 192, 512 e maskable 512. `index.html` liga o manifest, `theme-color`, `apple-touch-icon` e as metas `apple-mobile-web-app-*`.
- **Service worker** (`public/sw.js`, registrado só em produção por `src/pwa/register-service-worker.ts`):
  - Só intercepta GET da mesma origem, sem cabeçalho `Authorization`.
  - **Nunca** intercepta nem guarda `/api/*` nem `/sw.js`. Nada de conta ou resposta autenticada vai para o cache. Respostas não ok, `no-store` ou `private` não são guardadas.
  - Navegação: rede primeiro; sem rede, devolve o shell guardado (cache `ihb-shell-v2`, chave `/`).
  - `/assets/*` (com hash): cache primeiro (`ihb-assets-v2`, no máximo 60 entradas, as mais antigas saem; o nome mudou de v1 para v2 e a ativação apaga o v1). Resposta `text/html` nunca entra nesse cache (o fallback de SPA devolve `index.html` com 200 para `/assets/qualquer.js` inexistente). Ícones, manifest e favicons: rede primeiro com cache de reserva.
  - Instalação guarda o shell (`/`) e os `/assets/*.js|css` citados nele. Ativação apaga só caches `ihb-*` antigos e assume as abas; `skipWaiting` evita ficar preso em versão velha.
  - Abertura fria sem rede com token guardado (`src/lib/session-load.ts`, `auth-context.tsx`, `App.tsx`): rede fora ou erro 5xx em `/api/auth/session` **não** desloga nem apaga o token. A área privada mostra "Sem conexão" com "Tentar de novo" (sem shell, sem dados e sem gravar nada); ao voltar a rede (evento `online` ou o botão) a sessão é recarregada sem novo login. Só 401/403, conta inativa ou resposta sem usuário deslogam e apagam o token. Sem token continua indo para `/entrar`.
  - Já logado e com a sessão carregada, `/api/bank` sem rede falha como hoje: o `BankLoadGate` mostra o alerta com "Tentar de novo" e nada é gravado.
  - **Resposta redirecionada nunca** (hotfix): na Cloudflare, `GET /index.html` responde 307 para `/`, e o navegador falha (ERR_FAILED) quando uma navegação é respondida com resposta redirecionada. O SW busca o shell em `/` (200 direto), nunca em `/index.html`; qualquer resposta `redirected`, `opaqueredirect` ou 3xx não é guardada em cache, e uma resposta que veio de redirecionamento é reconstruída (`new Response`) antes de ser entregue (shell, assets, ícones e manifest). O cache do shell passou a `ihb-shell-v2`; o `activate` apaga o `ihb-shell-v1` (pode ter lixo). Teste: `src/pwa/service-worker.spec.ts` simula o 307 real e o servidor local de verificação também.
  - Sair (`src/lib/sign-out.ts`, `auth-context.tsx`): apaga token e sessão deste aparelho primeiro e avisa o servidor em melhor esforço (tempo limite de 3 s, sem bloquear). Sem rede, fetch rejeitado ou 5xx não impedem a saída: a pessoa vai para `/entrar` e nenhum dado do usuário anterior fica visível.
- **Cloudflare** (`src/server/static-asset-headers.ts`, usado em `worker/index.ts`): `/sw.js` com `text/javascript; charset=utf-8` e `no-cache`; `/manifest.webmanifest` com `application/manifest+json; charset=utf-8` e `no-cache`.
- **Aviso de instalação** (`src/components/install-app-notice.tsx`, visual em `docs/design/pwa-instalacao.md`): cartão no topo da área de conteúdo do `AppShell` (abaixo do cabeçalho, rola junto, não cobre o menu; `max-w-[640px]` no desktop), com ícone, faixa azul lateral e região "Instalar aplicativo". Dispensa lembrada por 30 dias (`localStorage` `in-house-bank.installNoticeDismissedAt`).
  - Android/Chrome: aparece só depois de `beforeinstallprompt`. Título "Instalar o In House Bank", botões "Agora não" e "Instalar" (vira "Abrindo…" desabilitado enquanto o diálogo está aberto). Recusar no diálogo vale como "Agora não"; instalar esconde o cartão.
  - iPhone/Safari: título "Instale na tela inicial", dica Compartilhar > "Adicionar à Tela de Início", só o botão fechar (`aria-label` "Fechar dica de instalação").
  - Cores: metas `theme-color` `#1e3a8a` (claro) e `#070d18` (escuro) via `prefers-color-scheme`; manifest `theme_color` `#1e3a8a` e `background_color` `#f4f7fb`.
  - Não aparece se já está instalado (`display-mode: standalone` ou `navigator.standalone`) nem após `appinstalled`.
  - Decisão pura em `src/domain/pwa/install-notice.ts`.

- **Não implementado:** a regra do desenho "só depois da primeira visita completa" ficou de fora por falta de critério definido (o aviso já só aparece dentro do app logado). Definir o critério antes de implementar.

## Critérios verificáveis

- [x] `public/sw.js` não intercepta `/api/*` nem `/sw.js`, nem pedido com `Authorization`, nem método diferente de GET (`src/pwa/service-worker.spec.ts`, roda o arquivo real em sandbox).
- [x] Resposta `no-store`/`private`/não ok não entra no cache (mesmo spec).
- [x] Resposta HTML no lugar de asset não é guardada; cache de assets limitado a 60 entradas; ativação apaga `ihb-assets-v1` (mesmo spec).
- [x] Rede fora/5xx em `/api/auth/session` com token = indisponível (token mantido); 401/403 = deslogado e token apagado (`src/lib/session-load.spec.ts`).
- [x] Navegação sem rede devolve o `index.html` guardado (mesmo spec).
- [x] Ativação apaga só caches `ihb-*` que não são os atuais (mesmo spec).
- [x] Cabeçalhos de `/sw.js` e do manifest corretos (`static-asset-headers.spec.ts`).
- [x] Decisão do aviso: plataforma, instalado, dispensado há menos de 30 dias, Android só com prompt disponível, iOS com dica (`install-notice.spec.ts`).
- [x] Aviso renderiza botão, dica iOS e botão de dispensar com rótulos em pt-BR (`install-app-notice.spec.ts`).
- [x] Build de produção servido localmente: manifest válido, SW ativo controlando a página, cache com shell/assets/ícones e nada de `/api`; com o servidor parado, a navegação abre o shell do cache.
- [ ] Não verificado: aparelho real iOS/Android, Lighthouse e instalação de fato.
