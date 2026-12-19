# Spec: Bíblia em latim (Vulgata Clementina) — ver o versículo em latim e voltar

> Status: **implementada** (2026-12-19) — textos conferidos e **aceitos por Lucas** (amostras Gn 1,1 ·
> Jo 1,1 · Sl 22,1 · Mt 6,9 · Lc 1,28). Fontes: scrollmapper/bible_databases `VulgClementine.json`
> (domínio público; 2ª fonte `VulgHetzenauer.json`, estrutura idêntica) e `revinsoftware/biblia-figueiredo`
> (CC BY 4.0). Gerador: `scripts/gerar-biblia-latim.mjs`.
> Plano: dispensado (entrega única) · Backend pareado: n/a (só frontend)

## Objetivo

Na Bíblia de Estudo, a pessoa seleciona um versículo e vê, ao lado, **o mesmo versículo em
latim** (Vulgata Clementina); lendo em latim, vê **o português fiel a esse latim**. Nada é
gerado por IA nem traduzido por nós: os dois lados vêm de textos publicados.

## Regras que não se negociam (herdadas de `RULES.md` §3)

- Texto bíblico **nunca é escrito nem "corrigido" de memória**. Cada texto entra por script a
  partir da fonte, com URL, commit/versão e data de consulta registrados.
- **Duas fontes** por texto, cruzadas por amostra; divergência = o trecho fica fora e o motivo
  é registrado.
- **Aceite humano** ("aceito") do Lucas, com amostras na tela, **antes** de entrar em `src/data/**`.
  Registrar o "aceito" na mensagem do commit.
- Mudança no `bibliaAveMaria.json` **não faz parte** desta feature (é texto publicado).

## Fontes

| Papel | Texto | Fonte | Licença |
|---|---|---|---|
| Latim | Vulgata Clementina | `scrollmapper/bible_databases` → `formats/json/VulgClementine.json` (derivado do *Clementine Vulgate Project*, vulsearch) | domínio público |
| Português **fiel ao latim** | Bíblia Figueiredo (Pe. António Pereira de Figueiredo, traduzida **da Vulgata**), edição Toma e Lê | `revinsoftware/biblia-figueiredo` → `json/biblia.json` | CC BY 4.0 (exige crédito) |
| Português atual (já no app) | Ave-Maria | `src/data/bibliaAveMaria.json` | — |
| 2ª fonte de conferência do latim | Vulgata Clementina (ed. Hetzenauer) — `VulgHetzenauer.json`, **e/ou** o texto da vulsearch | idem / vulsearch | domínio público |

Medido em 2026-12-19: Clementina × Figueiredo têm a mesma numeração em **1.326 de 1.334 capítulos**
(73 livros). Os 8 capítulos que diferem (por 1 versículo) são: Gênesis 5, João 11, 2 Coríntios 1,
3 João 1 e Salmos 15, 42, 125 e 135 — ver Decisão 2. Livros extras da Clementina
(Oração de Manassés, III/IV Esdras, Salmo adicional, Laodicenses) **ficam de fora** (não são do
cânon de 73 livros do app).

A Ave-Maria **não** é traduzida da Vulgata (parte dos originais): a numeração dela difere em ~50
dos 73 livros (ex.: Joel 4 cap. × 3; Malaquias 3 × 4). Os Salmos seguem a numeração da Vulgata
nas duas (Sl 22 = *Dominus regit me*), então a ligação por capítulo funciona nos Salmos.

## Stack

Padrão da casa (React 19 + Vite + CSS Modules + Vitest), **mais**:
- Os dados do latim e do Figueiredo ficam em **arquivos JSON separados, carregados sob demanda**
  (`import()` dinâmico) só quando a pessoa abre o latim — o app já embarca ~5 MB da Ave-Maria e
  `BibliaHome`/`BibliaBook` ficam de fora do preload por isso (`ARCHITECTURE.md` §3). Formato
  compacto (`[livro][capítulo][versículo] = texto`), ~4 MB cada em bruto, ~1,3 MB comprimido.
- Um script de **geração** em `scripts/` (offline, não roda no app) baixa as fontes, valida e
  grava os JSON compactos + um arquivo de crédito. Sem dependência nova no `package.json`.

## Comportamento esperado

1. **Português → latim (versículo):** na leitura (`BibliaChapter`), ao selecionar um versículo
   (já existe: toque seleciona), o dock/`VerseActionSheet` ganha **"Ver em latim"**. Abre uma folha
   com o versículo em latim (`lang="la"`), a referência na numeração da Vulgata e o português
   fiel (Figueiredo) logo abaixo, rotulado "Figueiredo, da Vulgata".
2. **Capítulo inteiro:** no cabeçalho do capítulo, um seletor **PT | LA** troca a leitura do
   capítulo inteiro. No modo **LA** o texto é a Clementina e a numeração é a da Vulgata; um
   botão "Ver em português" em cada versículo mostra o Figueiredo (fiel) e, se existir
   correspondente, a Ave-Maria.
3. **Latim → português:** no modo LA, selecionar um versículo mostra o Figueiredo (fiel ao
   latim). A Ave-Maria só aparece como **segunda leitura** e rotulada ("Ave-Maria — numeração
   própria").
4. **Frase específica:** a pessoa pode **selecionar o trecho de texto** (seleção nativa) e
   copiar/compartilhar; o app **não** traduz frase solta (não existe alinhamento palavra a
   palavra publicado — ver Fora de escopo). A unidade de ligação é o **versículo**.
5. **Ligação Ave-Maria ↔ Vulgata** (numeração diferente): se o capítulo tem a **mesma contagem
   de versículos** nos dois, liga verso a verso. Se **não**, mostra o **capítulo inteiro** em
   latim com o aviso "A numeração deste capítulo é diferente da Bíblia em português" — nunca
   adivinha o versículo.
6. Visitante (deslogado): funciona igual (é leitura). Marcações/notas continuam exigindo conta
   (`GuestGateModal`), como hoje.
7. Offline: depois do 1º carregamento do latim, funciona offline pelo cache do service worker
   (ver Notas de ambiente). Antes disso, offline: a folha mostra "Latim indisponível sem
   conexão" e mantém o português.
8. Erro ao carregar o chunk do latim: toast curto + continua em português; "Tentar de novo".
9. Compartilhar: o texto do share-sheet sai **no idioma exibido**, com a referência na
   numeração correspondente.
10. Crédito: tela/rodapé "Sobre" mostra o crédito exigido pela CC BY 4.0 do Figueiredo.

## Requisitos de saída

- **Dado de latim** (`biblia-latim.json`, lazy): `{ versao, fonte, consultadoEm, livros: [{ osis, nome, capitulos: string[][] }] }`
  — 73 livros, 35.817 versículos (conferir o total ao gerar).
- **Dado do Figueiredo** (`biblia-figueiredo.json`, lazy): mesma forma; 35.811 versículos.
- **Mapa de livros** `osis ↔ nome (Ave-Maria)`: único, versionado, com teste que cobre os 73.
- Serviço `bibliaLatimService.ts`: `getVerseLatim(osis, cap, v)`, `getChapterLatim(...)`,
  `getVerseFiel(...)`, `hasSameNumbering(osis, cap)`. Retorna `null` quando não existe
  (nunca string vazia).
- Folha "Ver em latim": campos na ordem — referência (Vulgata), texto latino, rótulo
  "Português fiel ao latim (Figueiredo)", texto, [se numeração igual] rótulo "Ave-Maria", texto.
- Seletor PT|LA: `role="tablist"`/`aria-selected`, texto latino com `lang="la"`.

## Critérios de aceite (BDD)

- [ ] **Dado** um versículo selecionado no capítulo, **quando** toco em "Ver em latim",
  **então** vejo o texto latino do mesmo versículo e, abaixo, o português do Figueiredo.
- [ ] **Dado** João 1,1, **quando** abro o latim, **então** vejo "In principio erat Verbum, et
  Verbum erat apud Deum, et Deus erat Verbum." e "No princípio era o Verbo, e o Verbo estava com
  Deus, e o Verbo era Deus." (amostras de aceite).
- [ ] **Dado** o capítulo no modo **LA**, **quando** seleciono um versículo, **então** vejo o
  português do Figueiredo; a Ave-Maria só aparece rotulada e só se a numeração do capítulo for igual.
- [ ] **Dado** um capítulo de numeração diferente entre Ave-Maria e Vulgata (ex.: Joel 4),
  **quando** abro o latim, **então** vejo o capítulo inteiro em latim com o aviso de numeração
  e **nenhum** versículo é ligado "no chute".
- [ ] **Dado** o Salmo 22, **quando** abro o latim, **então** vejo "Dominus regit me…" (numeração
  da Vulgata, igual à da Ave-Maria).
- [ ] **Dado** que ainda não abri o latim, **quando** o app inicia e abro a Bíblia, **então** o
  chunk do latim **não** foi baixado (só baixa ao pedir).
- [ ] **Dado** offline e latim nunca carregado, **quando** peço o latim, **então** vejo
  "Latim indisponível sem conexão" e o português segue lendo.
- [ ] **Dado** falha ao carregar o latim, **quando** toco em "Tentar de novo" com a rede de
  volta, **então** o latim aparece.
- [ ] **Dado** visitante deslogado, **quando** uso o latim, **então** funciona sem pedir conta;
  **quando** tento grifar, **então** aparece o `GuestGateModal` (como hoje).
- [ ] **Dado** o modo LA, **quando** compartilho um versículo, **então** o texto compartilhado
  está em latim e traz a referência.
- [ ] **Dado** os JSON gerados, **então** um teste confere 73 livros, nº de capítulos e de
  versículos esperados e que **nenhum** versículo está vazio.
- [ ] **Dado** o crédito do Figueiredo, **então** ele aparece na tela "Sobre"/rodapé exatamente
  como a licença pede.

## Plano de testes

- **Unitário:** `bibliaLatimService.test.ts` (consultas, `null` onde falta, `hasSameNumbering`
  para Joel/Malaquias/Gênesis 5/Salmos); teste de integridade dos JSON gerados (contagens,
  sem vazios, `lang`); `BibliaChapter` (seletor PT|LA, "Ver em latim", aviso de numeração);
  chunk carregado sob demanda (mock de `import()`); crédito visível.
- **Verificação das fontes (processo, antes do commit dos dados):** script compara a
  Clementina com a 2ª fonte e lista divergências; amostras (Pai Nosso Mt 6, Ave Maria Lc 1,
  Jo 1, Sl 22/50, Gn 1) vão para **aceite do Lucas**.
- **E2E (Playwright), opcional:** abrir Bíblia → versículo → latim → voltar.
- **Manual (PWA):** offline depois do 1º carregamento; tamanho do chunk; iPhone.

Loop de verificação: `npx vitest run <arquivo>` → `npx vitest run` → `npx tsc -b --noEmit` →
`npx eslint <arquivos tocados>` → `npm run test:cov` → `npm run build` → commit.

## Fora de escopo

- **Tradução frase a frase / palavra a palavra** entre PT e LA: não existe alinhamento
  publicado; gerar com IA viola `RULES.md` §3. A unidade é o versículo.
- Traduzir a Ave-Maria para o latim ou o latim para a Ave-Maria por IA.
- Nova Vulgata (Vaticano) — outra recensão (a "tradicional" é a Clementina).
- Latim nas **orações**/Terço (feito à parte em `specs/latim.md`).
- Marcações/notas/coleções sobre o texto em latim (continuam só no português).
- Livros extras da Clementina fora do cânon de 73.
- Processo de dev: bump de `APP_VERSION`, atualização de `ARCHITECTURE.md`/`INDEX.md`.

## Notas de ambiente

- **Chave nova de `localStorage`** (se a preferência PT|LA for lembrada, p.ex.
  `biblia_idioma`): **Perguntar antes** — decidir `KEEP_ON_LOGOUT` e se sobrevive ao bump de
  `APP_VERSION` (`RULES.md` §4). Proposta: **sobrevive ao logout** (é preferência de leitura,
  como `bibliaLeituraPrefs`) e **não** entra na limpeza de versão.
- **Service worker:** os 2 JSON lazy precisam entrar no cache de runtime do `public/sw.js`;
  mexer em `CACHE_NAME` é **Perguntar antes** (usar `/bump-version`). `pwa-cache-guardrail`
  é preflight obrigatório.
- Sem rota nova (o latim é um modo da tela de capítulo) → sem decisão de rota pública.
- Sem mudança em `vercel.json`/CSP (JSON no mesmo domínio).
- Sem dependência nova; `package.json` intocado.
- **Doutrina:** `doutrina-guardrail` é preflight obrigatório antes de tocar em `src/data/**`.

## Decisões (Lucas, 2026-12-19) e como ficou

1. Versículo primeiro, capítulo depois → **feito os dois**: botão "Ver em latim" (folha com Latim /
   Fiel ao latim / Ave-Maria = *comparar*) e, no capítulo, o seletor **Português | Latim**.
2. Numeração divergente → mostra o capítulo inteiro da Vulgata com aviso (só Gn 5 e Is 45 divergem
   entre Clementina e Figueiredo, após aparar 8 versículos-fantasma vazios da fonte). Capítulo que
   nem existe na Vulgata (ex.: Joel 4) → mensagem explicativa.
3. Escolha lembrada → chaves `bibliaLatimAba` (aba da folha) e `bibliaLatimModo` (PT/LA), ambas em
   `KEEP_ON_LOGOUT`.
4. 2ª fonte → Hetzenauer (estrutura) + amostras aceitas.
5. Crédito → uma única linha no rodapé da folha do latim.

## Achados

- 1.330 versículos (3,7%) do Figueiredo vêm `conferido:false`: a folha mostra "Texto em conferência".
- A ligação Ave-Maria ↔ Vulgata é por contagem igual de versículos do capítulo (não por texto).
- Os JSON (~9 MB) ficam em `public/latim/` e **não entram no bundle**: baixam sob demanda e o SW os
  guarda em runtime (`/latim/`); `CACHE_NAME` não mudou.
