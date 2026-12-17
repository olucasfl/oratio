# Spec: Novo design do Oratio ("Missal iluminado")

> Status: **rascunho** — aguardando o "sim" do Lucas nas suposições marcadas ⚠️
> Plano: `docs/tasks/novo-design-plan.md` · Checklist: `docs/tasks/novo-design-todo.md`
> Backend pareado: n/a (só frontend; nenhuma rota, DTO ou header muda)
> Referência visual: canvas "Oratio — design v2 (celular, tablet e PC)" — https://claude.ai/artifact/L5fshzJpUSBDFi7TLQayuM

## Objetivo

Trocar a aparência e a organização do app inteiro por um design único, responsivo (celular, tablet,
PC), com transições, carregamentos animados e tratamento de erro em todos os lugares onde hoje a
tela pisca, fica em branco ou falha em silêncio — sem mudar o que o app faz.

## Stack

Padrão da casa (React 19 + Vite + CSS Modules + React Router 7). **Sem dependência nova**: as
transições usam a View Transitions API (já suportada pelo React Router 7 via `viewTransition`) com
fallback em CSS puro. Qualquer pacote novo passa por "Perguntar antes" (`RULES.md` §7).

## Decisões de design (vêm do canvas aprovado)

- Cores **atuais** do Oratio (vinho `#b0181a`/`#5c0c0e`, ouro `#c39a35`, pergaminho `#f5eede`, azul-noite
  do Vox). Fontes atuais: Cinzel (rótulos, marca, números) e Cormorant Garamond (títulos e texto).
- Ouro é enfeite, nunca fundo de botão. **Um botão principal por tela.** Profundidade por tom e linha fina.
- Liturgia de hoje e Santo do dia **no mesmo cartão**, na cor litúrgica do dia (já vem de `liturgy.cor`).
- **Frase do dia fica no alto da Home**, logo abaixo da saudação (como é hoje).
- **Missa completa** é uma linha dentro do cartão da liturgia, abaixo da leitura escolhida; abre
  `/oratio/liturgia-completa`. As abas continuam 1ª leitura · 2ª leitura · Salmo · Evangelho.
- Bento de atalhos com tudo o que o app tem; tela cheia dos 3 tracinhos mostra **todas** as áreas.
- Breakpoints: celular < 700 px · tablet 700–1099 px · PC ≥ 1100 px.
  - Celular: uma coluna, barra de baixo + menu dos 3 tracinhos.
  - Tablet: trilho de ícones à esquerda, liturgia e santo lado a lado.
  - PC: menu lateral completo sempre visível, duas colunas na Home.

## Comportamento esperado

- Trocar de página → saída e entrada animadas (≤ 300 ms); nunca um quadro em branco entre as telas.
- Qualquer carregamento > 150 ms mostra esqueleto no formato do conteúdo (liturgia, cartões, listas,
  texto); terço/Bíblia/Catecismo mostram a animação de contas; Vox mostra "escrevendo…".
- Qualquer falha de rede ou de servidor mostra um estado de erro **no lugar do bloco que falhou**
  (não uma tela inteira), com a causa em linguagem simples e um botão "Tentar de novo".
- Offline: o `OfflineBanner` entra e sai com transição; blocos já em cache continuam visíveis; o que
  não está em cache mostra o estado "sem conexão".
- Visitante deslogado: mesmas telas, ações com identidade continuam abrindo `GuestGateModal`.
- Redirecionamentos (login → home, consentimento, boas-vindas, 401 → login, rota inexistente) acontecem
  sem piscar a tela errada primeiro.
- Quem pede "movimento reduzido" no aparelho não vê animação nenhuma, mas vê todo o conteúdo final.

## Requisitos de saída

Telas cobertas pelo redesenho completo (têm quadro no canvas): Abertura, Boas-vindas, Entrar, Cadastrar,
Consentimento, Home, Menu, Perfil, Estados de carregamento/erro. Em celular, tablet e PC quando aplicável.

Telas que recebem **casca nova, tokens, esqueleto e estados de erro**, mas **não** redesenho de conteúdo:
Orações, Terço/Rosário, Consagração, Quaresma, Confissão, Catecismo, Santo do dia, Liturgia completa, Vox,
Pote, Admin, Verificar e-mail, Termos, Política. **Leitura da Bíblia fica fora** (pedido do Lucas): só
herda a casca, os tokens e os estados de erro.

## Critérios de aceite (testáveis, em BDD)

- [ ] **Dado** um celular de 390 px, **quando** abro `/oratio/home`, **então** vejo, de cima para baixo:
  barra do topo, saudação, Frase do dia, cartão da liturgia com o santo e a linha "Missa completa", cartão
  Continue, bento de atalhos e a barra de baixo.
- [ ] **Dado** a Home aberta, **quando** toco em "Missa completa", **então** vou para `/oratio/liturgia-completa`.
- [ ] **Dado** uma janela de 1280 px, **quando** abro a Home, **então** o menu completo está visível à esquerda
  e não existe barra de baixo; **dado** 800 px, vejo o trilho de ícones; **dado** 390 px, vejo a barra de baixo.
- [ ] **Dado** a Home aberta, **quando** a liturgia ainda não chegou, **então** aparece o esqueleto no formato
  do cartão (não um espaço vazio) e, ao chegar, o conteúdo entra com transição.
- [ ] **Dado** que `GET` da liturgia falha (rede ou 5xx), **quando** a Home carrega, **então** só o cartão da
  liturgia mostra o erro com "Tentar de novo"; o resto da Home continua usável; ao tocar, refaz a chamada.
- [ ] **Dado** o aparelho offline, **quando** navego para uma tela sem cache, **então** vejo "sem conexão" no
  corpo da tela e o `OfflineBanner` já visível; ao voltar a rede, o banner sai e a tela recarrega sozinha.
- [ ] **Dado** um erro de renderização numa página, **quando** ela quebra, **então** vejo o `ErrorBoundary`
  novo (com a marca) e "Voltar ao início" navega sem recarregar o app.
- [ ] **Dado** uma rota inexistente e um usuário logado, **quando** abro a URL, **então** vejo a tela "Página
  não encontrada" com atalho para Home. ⚠️ Hoje `*` redireciona para `/login`; mudar isso é uma decisão.
- [ ] **Dado** um token expirado, **quando** uma chamada devolve 401 e o refresh falha, **então** vou para
  `/login` com um aviso "sua sessão acabou", sem piscar a Home.
- [ ] **Dado** `prefers-reduced-motion: reduce`, **quando** navego pelo app, **então** nenhuma animação roda e
  nenhum conteúdo fica escondido ou em opacidade 0.
- [ ] **Dado** um visitante deslogado, **quando** toco em uma ação que exige conta (ex.: Pote, Consagração),
  **então** abre o `GuestGateModal`, igual a hoje.
- [ ] **Dado** qualquer tela nos tamanhos 320, 390, 768, 1024 e 1440 px, **quando** abro, **então** não há
  rolagem horizontal, nenhum texto cortado e todo alvo de toque tem ≥ 44 px.
- [ ] **Dado** o `LegalTermsGate` ou o `WelcomeGate` redirecionando, **quando** faço login, **então** a tela
  de destino é a primeira a aparecer (sem Home piscando antes).

## Plano de testes

- **Unitário (Vitest + RTL):** cada componente novo (`AppShell`, `Logo`, `Skeleton*`, `ErrorState`,
  `useBreakpoint`, `PageTransition`) e os estados de erro/carregamento das Homes e do Perfil. `./api` sempre
  mockado (regra do projeto).
- **E2E (Playwright, só local):** fluxo visitante → login → consentimento → boas-vindas → Home; Home nos 3
  tamanhos com captura de tela; offline simulado; falha simulada da liturgia.
- **Manual:** iPhone/Android instalados como PWA (tema claro e escuro do aparelho, abertura), tablet real,
  PC com janela redimensionada, leitor de tela rápido (VoiceOver), rede lenta (throttling).

Loop por tarefa: `npx vitest run <arquivo>` → `npx vitest run` → `npx tsc -b --noEmit` →
`npx eslint <arquivos tocados>` → `npm run test:cov` → `npm run build` → commit.

## Fora de escopo

- Leitura da Bíblia (conteúdo e layout) · modo escuro do app · textos devocionais novos (todo texto de
  oração/santo/Bíblia continua o que está em `src/data/**`; os textos do quadro são marcadores).
- Mudança de backend, de rotas existentes (exceto a 404, ⚠️), de regras de visitante ou de consentimento.
- Passos de processo (não são critério de aceite): bump de `APP_VERSION`/`CACHE_NAME`, atualização de
  `ARCHITECTURE.md`, `/review-pr`.

## Notas de ambiente

- **Fontes:** o `index.html` carrega Cormorant só nos pesos 400/500/600; o design usa 700 e itálico.
  Mudar o `<link>` das fontes toca no CSP do `vercel.json` só se mudar de host (não muda) — ainda assim é
  "Perguntar antes" se mexer no bloco `headers`.
- **PWA (Fase 7):** favicon, ícones, `theme-color`, imagens de abertura do iOS e `manifest.json` mexem em
  `APP_VERSION`/`CACHE_NAME` → usar `/bump-version` e `pwa-cache-guardrail`, **com aprovação explícita**.
- **localStorage:** nenhuma chave nova prevista. Se surgir (ex.: "já vi a abertura"), decidir
  `KEEP_ON_LOGOUT` e o varrimento do `APP_VERSION` antes de escrever.
- **Rotas:** nenhuma rota nova de visitante; `/oratio/liturgia-completa` já existe e continua fora do `ProtectedRoute`.
- **Zoom de fonte:** `global.css` usa `zoom: var(--oratio-font-scale)`; todo layout novo precisa ser
  testado com a escala de fonte no máximo.
