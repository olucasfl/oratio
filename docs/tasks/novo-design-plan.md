# Plano: novo design do Oratio

> Spec: `docs/specs/novo-design.md` · Checklist: `docs/tasks/novo-design-todo.md`
> Branch: `feat/novo-design` (a partir da `origin/main`, que contém toda a `develop` e mais os PRs #9 e #10)
> Referência visual: canvas v2 — https://claude.ai/artifact/L5fshzJpUSBDFi7TLQayuM
> Logos prontas: commit `894b272` da branch `claude/blissful-curie-gfmpia` (`public/brand/`, `docs/brand/LOGOS.md`)

## 1. De onde partimos (medido em 2026-12-17)

| Fato | Consequência para o plano |
|---|---|
| 83 arquivos `*.module.css`, cada página com o seu estilo; sem biblioteca de componentes | O redesenho é feito **por tokens + componentes compartilhados novos**; trocar CSS de 83 arquivos à mão sem isso gera 83 versões do mesmo botão |
| 17 páginas importam `<BottomNavbar/>` e `<MenuDrawer/>` sozinhas (não há layout comum) | Primeira obra grande: **`AppShell` como rota de layout**, e remover os 17 imports. Sem isso, PC e tablet (menu lateral) são impossíveis |
| `Suspense fallback={<div className="oratio-loading"/>}` — tela em branco ao trocar de página | Trocar por esqueleto por rota + transição |
| 149 `@keyframes` espalhados; `prefers-reduced-motion` tratado em só 10 arquivos | Biblioteca única de movimento + regra global de movimento reduzido |
| Breakpoints soltos: 768 (15×), 480 (12×), 600, 360, 1024… | Três breakpoints oficiais (700/1100) em tokens + hook `useBreakpoint`; migrar os antigos aos poucos |
| `ErrorBoundary` por rota (reinicia ao trocar de URL), `FlashToast`, `OfflineBanner`, `UpdateBanner`, `PullToRefresh`, `AlertModal`, `ConfirmModal` já existem | **Reaproveitar e re-estilizar**, não reescrever. O comportamento (boot, guards, gates) não muda |
| `LegalTermsGate` envolve o app; `WelcomeGate`; `AdminRoute` devolve `null` enquanto carrega; rota `*` → `/login` | Pontos onde há piscadas; viram transições/esqueletos (Fase 2) |
| Fontes: Cinzel 400/600/700, Cormorant 400/500/600 (sem itálico, sem 700) | Ajustar o `<link>` das fontes na Fase 1 |
| `zoom: var(--oratio-font-scale)` no `global.css` | Testar todo layout novo com a escala de fonte no máximo |
| `liturgy.cor` já existe na API | A cor do cartão da liturgia vem do dado real (hoje já usada pelo `LiturgyCard`) |
| 1 Material Symbols (lista fechada de ícones em `index.html`) | Substituído por conjunto duotone próprio; remover do `index.html` só no fim (Fase 7) |

## 2. Arquitetura alvo

```
src/
  styles/
    variables.css      + tokens novos (ver §3). Os atuais continuam: nada some de uma vez.
    motion.css         NOVO — keyframes, easing, durações, regra global de movimento reduzido
  components/
    AppShell/          NOVO — layout: barra de baixo (<700) | trilho (700–1099) | menu lateral (≥1100)
    Logo/              NOVO — <Logo variant="symbol|wordmark|horizontal|vertical" tone="auto|gold|wine|mono"/>
    Icon/              existente → novo conjunto duotone (mesma API `name`, `size`)
    PageTransition/    NOVO — entrada/saída de rota (View Transitions + fallback CSS)
    Skeleton/          existente → kit: SkeletonCard, SkeletonText, SkeletonLiturgy, SkeletonList
    Loaders/           NOVO — RosaryBeadsLoader, VoxTyping, Spinner pequeno de botão
    ErrorState/        NOVO — variantes: network, server, auth, notFound, empty; `onRetry`
    ErrorBoundary/     existente — re-estilizado
    BottomNavbar/ MenuDrawer/   existentes → viram partes do AppShell (menu dos 3 tracinhos em tela cheia)
  hooks/
    useBreakpoint.ts   NOVO — 'mobile' | 'tablet' | 'desktop' (matchMedia, sem layout shift no 1º render)
    useAsyncBlock.ts   NOVO (opcional) — { status: loading|error|ready, retry } p/ blocos da Home
```

Regra: **nenhuma página escolhe cor, raio ou duração na mão** — usa os tokens. `ARCHITECTURE.md` §6/§8
passa a dizer que páginas autenticadas **não** renderizam `BottomNavbar` (vem do shell).

## 3. Tokens (Fase 1) — tradução do guia do canvas

- Cores: as atuais + `--oratio-gold`, `--oratio-gold-light`, `--oratio-ivory`, `--oratio-sand`, `--oratio-night`
  (Vox), `--oratio-hero` (cor litúrgica, definida por `data-liturgical` / inline).
- Raios 8/12/16/24/32/full · espaçamento de 8 px · alvo mínimo de toque 44 px.
- Movimento: `--ease-out: cubic-bezier(.16,1,.3,1)`, durações 150/250/400/800 ms, atraso em cascata 60–100 ms.
- Elevação por tom e linha fina; sombras só nos elementos flutuantes (menu, modais, barra de baixo).
- Tipografia: títulos Cormorant 600/700, rótulos Cinzel 11–12 px com espaçamento, texto mínimo 18 px.

## 4. Fases

Cada fase termina com **os checks do loop** (`vitest`, `tsc -b`, `eslint` nos arquivos tocados,
`test:cov`, `build`), um commit por tarefa, e um **checkpoint** que o Lucas pode ver rodando.

### Fase 0 — Preparação (S)
1. Spec aprovada (resolver os ⚠️ da §6).
2. Trazer as logos: `git cherry-pick 894b272` (arquivos novos, sem conflito).
3. Linha de base: `npm test`, `npm run test:cov`, `npx eslint .`, `npm run build`, tamanho dos chunks. Registrar
   os números no `novo-design-todo.md` para provar que nada piorou.
4. Capturas de tela "antes" das telas principais com Playwright (3 tamanhos) em `docs/design/antes/`
   (ou fora do repo, se preferir não versionar imagens).
**Checkpoint:** baseline registrada.

### Fase 1 — Fundação (L) — nada visível muda ainda
1. Tokens novos em `variables.css`; `motion.css` com keyframes unificados e a regra global de movimento reduzido.
2. Fontes: `index.html` com Cormorant 700 + itálicos (mesmo host → CSP intacta; confirmar antes de commitar).
3. `useBreakpoint` + testes.
4. Conjunto de ícones duotone (mapa `name → svg`), mantendo a API do `Icon` atual; ícones ausentes caem no
   Material Symbols até a Fase 7.
5. `<Logo/>` lendo de `/brand/...`; teste de que a variante `auto` usa o SVG adaptativo.
6. **`AppShell`** como rota de layout em `App.tsx` (guest e logado), com os três modos. Migrar as 17 páginas
   removendo `<BottomNavbar/>`/`<MenuDrawer/>` locais, **uma página por commit**, com `PullToRefresh`/`OfflineBanner`/
   `InstallAppNudge`/`FlashToast`/`UpdateBanner` mantidos no mesmo lugar da árvore.
**Checkpoint:** app idêntico no celular, mas já com barra de baixo vinda do shell; no PC aparece o menu lateral.

### Fase 2 — Transições, carregamento e erros (L) — "tudo tratado"
1. `PageTransition`: `viewTransition` do React Router 7 nos `navigate`/`Link` principais + fallback CSS
   (entrada de 250 ms). Direção: avançar entra da direita/baixo; voltar o inverso. Sem animar rotas que o
   `PullToRefresh` recarrega.
2. Substituir o `fallback` do `Suspense` por esqueleto por rota (mapa rota → esqueleto) e remover `oratio-loading`.
3. Kit de esqueletos e loaders (`RosaryBeadsLoader`, `VoxTyping`) e uso nos lugares que hoje mostram texto
   "Carregando…" ou nada (Home, Liturgia, Orações, Terço, Consagração, Vox, Bíblia/Catecismo, Perfil, Admin).
4. `ErrorState` e política de erro **por bloco**: Home (liturgia, santo, frase, Continue), Perfil, listas. Cada bloco
   com `retry`. Mapeamento: rede (sem resposta) · 401 final · 403 · 404 · 5xx · vazio.
5. Entradas e saídas animadas para `FlashToast`, `OfflineBanner`, `UpdateBanner`, `AlertModal`/`ConfirmModal`,
   `GuestGateModal`, folhas (`AddToCollectionSheet`, `VerseActionSheet`, `AdminFilterSheet`).
6. Formulários: erro de campo inline com `aria-live`, botão com spinner pequeno e estado "enviando", sem
   duplo envio (Login, Register, modais de conta).
7. Redirecionamentos sem piscar: login→home (esqueleto da Home no 1º quadro), `LegalTermsGate`/`WelcomeGate`
   (já bloqueiam o render; garantir que a tela de espera é o esqueleto e não branco), `AdminRoute` (esqueleto no
   lugar de `null`), 401 final → `/login?expirou=1` com aviso, **404** (⚠️ decisão).
8. `ErrorBoundary` re-estilizado (marca, mensagem humana, "Voltar ao início" via `navigate`, "Copiar detalhes").
**Checkpoint:** com a rede cortada e com a API falhando, nenhuma tela fica em branco nem trava num spinner.

### Fase 3 — Porta de entrada (M)
Abertura (Splash) animada e igual ao primeiro quadro da imagem de abertura do iOS (princípio do Weekly:
"a animação só soma") · Entrar · Cadastrar · Consentimento (`LegalConsent`, caixas desmarcadas, botão desabilitado
até marcar as duas — comportamento atual preservado) · Boas-vindas (`WelcomeGuide`, 6 páginas) · Verificar e-mail ·
Termos e Política. PC: Entrar em tela dividida; Consentimento em cartão central.
⚠️ Boas-vindas: o texto do canvas é rascunho do que o app oferece; **o Lucas aprova o texto** antes do commit.

### Fase 4 — Home (L)
Saudação + sequência · **Frase do dia no alto** · cartão único liturgia+santo na cor do dia (abas 1ª/2ª/Salmo/
Evangelho, linha "Missa completa" → `/oratio/liturgia-completa`, seletor de data já existente) · Continue (anel
da consagração) · bento 6 colunas (celular/tablet) e 12 (PC) com **todas** as áreas · "Ver tudo". Tablet: liturgia e
santo lado a lado. PC: coluna direita com Continue e atalho do Vox. Todos os blocos independentes (esqueleto + erro por bloco).
Reaproveitar `LiturgyCard`, `SaintOfDayCard`, `FraseDiaria`, `QuaresmaCard`, `LiturgyReadingButtons` — troca de apresentação,
mesma lógica (inclui calendário e `?offset=` do PR #10).

### Fase 5 — Menu e Perfil (M)
Menu dos 3 tracinhos em tela cheia (celular), painel no tablet, lateral fixa no PC; grupos Oração diária · Caminhos ·
Estudo e conversa · Comunidade · Conta; busca **só nos itens do menu** (filtro local, sem backend). Perfil: cartão de
sequência com a semana, atalhos de Consagração e Pote, linhas de conta; PC em duas colunas. Itens de admin só para admin (como hoje).

### Fase 6 — Demais telas: casca, tokens, esqueleto e erro (L)
Orações, Terço/Rosário (usa o loader de contas), Consagração (3 telas), Quaresma, Confissão, Catecismo, Santo do dia,
Liturgia completa, Vox (digitando, erro de envio com "reenviar"), Pote, Admin, Bíblia (**só casca**). Ordem: mais usadas
primeiro (Orações → Terço → Liturgia completa → Consagração → Vox → o resto). Uma tela por commit.
Telas que contêm texto devocional **não têm o texto alterado** (`RULES.md` §3, `doutrina-guardrail`).

### Fase 6c — Administração remodelada (pedido do Lucas, 2026-12-17)
- Mesmo desenho do app (tokens, animações, esqueletos, `ErrorState`), mas organizado para quem administra:
  - **Celular:** abas fixas no topo com ícone e contagem; cada aba entra com animação.
  - **PC/tablet:** trilho lateral com as 5 seções (Visão geral · Usuários · Gráficos · Sistema · Notificações), conteúdo em grade de cartões e tabela de usuários com filtros fixos.
  - Indicadores da Visão geral como cartões clicáveis (levam ao gráfico), com esqueleto e erro por bloco com "Tentar de novo".
- Passo 1: só visual (CSS e a barra de abas), sem mexer na lógica. Passo 2: quebrar `AdminPanel.tsx` (1309 linhas) em um componente por aba, cada um com seu teste. Passo 3: layout PC.
- Só frontend: usa os mesmos endpoints `/admin/*` de hoje; nada novo no back. Testes sempre com `./api` mockado e dados sintéticos; nunca chamar a API de produção.

### Fase 7 — Logos e PWA (S, mas arriscada) — **só com aprovação explícita**
Favicon (SVG adaptativo + PNG), `apple-touch-icon`, ícones do `manifest.json` (incl. maskable), `theme-color` claro/escuro,
imagens de abertura do iOS claro/escuro (script no padrão `gen-assets.mjs` do Weekly), troca do Material Symbols pelo novo
conjunto de ícones no `index.html`. Obrigatório: `/bump-version` (`APP_VERSION` + `CACHE_NAME` juntos) e
`pwa-cache-guardrail`. Não mexer em `vercel.json`.

### Fase 8 — Qualidade e fechamento (M)
- Matriz de tamanhos: 320, 360, 390, 430, 600, 768, 820, 1024, 1280, 1440, 1920 e paisagem; escala de fonte no máximo.
- Acessibilidade: foco visível, contraste AA (o `scripts/check-contrast.mjs` do Weekly serve de modelo), alvos de 44 px,
  `aria-live` nos erros, leitor de tela nas telas de entrada, movimento reduzido.
- Desempenho: tamanho dos chunks igual ou menor que a linha de base; nenhuma animação em propriedade que force layout
  (usar `transform`/`opacity`); teste com CPU 4× mais lenta e rede 3G.
- Testes: cobertura continua ≥ 80/70; erros novos de lint = 0.
- Playwright: fluxos da spec + capturas "depois" nos 3 tamanhos.
- `/review-pr` por fase, `/qa-verify` ao final, `/docs-sync` (ARCHITECTURE §3/§6/§8, INDEX, CLAUDE.md).

## 5. Como entregar (sem risco de produção)

- Uma fase = um PR para a `develop`. Nada vai direto para a `main`; **o merge e o deploy são do Lucas**
  (`RULES.md` §1/§6). O agente não mexe em Vercel/Render.
- Fases 1 e 2 são invisíveis para o usuário e podem ir antes; as telas redesenhadas (3–6) entram atrás de uma
  variável `VITE_NEW_DESIGN` **apenas se** o Lucas quiser publicar por partes. Sem a variável, o merge troca o app todo.
  ⚠️ decisão do Lucas (veja §6).
- Um commit por tarefa concluída, com o porquê; a tarefa é marcada `[x]` no `novo-design-todo.md` no mesmo commit.

## 6. Decisões do Lucas (respondidas em 2026-12-17)

1. **Rota inexistente logado:** tela "Página não encontrada" **com redirecionamento** (botão "Ir para o início" + contagem regressiva que leva a `/oratio/home`). Deslogado continua indo a `/login`.
2. **Entrega por partes**, um commit por tarefa na `feat/novo-design`. Sem variável de ambiente nova.
3. **Texto das Boas-vindas:** aprovado como rascunho de texto de produto (nada doutrinário).
4. **Logos:** usar o `public/icon-noBack-512.png` oficial como base de ícones, abertura e logo (uso local no repositório; não vai para o serviço de artefatos).
5. **Modo escuro do app: DENTRO do escopo** (nova Fase 6b). `prefers-color-scheme` + override `data-theme`; chave nova no `localStorage` sem "oratio", "stage_" ou "consecration" no nome.
6. **Perfil:** usar só `profile.spiritualProgress?.prayerStreak`, que já existe. Sem pontos por dia da semana (a API não devolve) — não inventar dado.

**Fato registrado:** `origin/develop` está 10 commits atrás de `origin/main` (não tem nada que a `main` não tenha); por isso a branch nasceu da `main`.

### Fase 6b — Modo escuro (M)
- Tokens escuros em `tokens.css` (`@media (prefers-color-scheme: dark)` + `[data-theme="dark"|"light"]`).
- Hook `useTheme` (auto/claro/escuro), chave `ui_theme`; decidir `KEEP_ON_LOGOUT` (mantém) e conferir o varredor de `APP_VERSION`.
- `theme-color` dinâmico; revisar contraste (AA) de cada tela; seletor no Perfil → Configurações.

## 7. Riscos e como evitá-los

| Risco | Evitar com |
|---|---|
| Remover `BottomNavbar` de 17 páginas quebra testes e esconde a barra em alguma tela | Uma página por commit; teste do shell por rota; lista de rotas com/sem barra no `todo` |
| Barra/menu lateral cobrindo conteúdo com `zoom` de fonte | Testar escala máxima em todo layout novo |
| Transição de rota brigando com `PullToRefresh` e `ScrollToTop` | Testes manuais + teste do hook de transição; desligar a transição em refresh |
| Esqueleto diferente do conteúdo real → "pulo" de layout | Dimensões do esqueleto copiadas do componente real; medir CLS no Lighthouse |
| Mexer em PWA/cache e congelar usuários numa versão antiga | Fase 7 isolada, com `/bump-version` e aprovação |
| Texto devocional alterado sem querer num redesenho | `doutrina-guardrail`; diff de `src/data/**` precisa estar vazio em todo PR |
| Bundle maior por fontes/ícones/animação | Linha de base da Fase 0; SVG inline só nos ícones usados; sem biblioteca de animação |
| Redesenho que muda comportamento de visitante/consentimento | Critérios BDD de visitante e dos gates na spec, testados em cada fase |

## 8. Tamanho aproximado

P = ≤ 1 dia · M = 2–3 dias · G = ~1 semana de trabalho focado: Fase 0 P · 1 G · 2 G · 3 M · 4 G · 5 M · 6 G · 7 P · 8 M.
(Sem estimativa em datas: depende de quantas fases você quer revisar entre uma e outra.)
