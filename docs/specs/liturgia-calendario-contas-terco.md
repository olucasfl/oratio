# Spec: Calendário da liturgia + contas clicáveis do Terço

> Status: implementada (aguardando QA na tela e review)
> Plano: — *(duas mudanças pequenas, sem plano)* · Checklist: —
> Backend pareado: n/a (usa `GET /liturgia?dia&mes&ano` que já existe; nada muda no `oratio-api`)

## Objetivo

Quem abre a Home passa a escolher a liturgia de **qualquer data** num calendário (hoje só dava para
andar de dia em dia), com mensagens claras quando o dia não tem liturgia ou a rede falha; e quem
reza o Terço pula direto para a Ave-Maria que já rezou tocando na conta, sem apertar "Próximo" a
cada uma.

## Stack

Padrão da casa. Sem dependência nova, sem rota nova, sem chave nova de `localStorage`.

## Comportamento esperado

**Calendário**
- Tocar no rótulo do dia (calendário + "Hoje") no card de liturgia → abre uma folha com o mês do
  dia mostrado, hoje destacado e o dia atual marcado.
- Tocar num dia → fecha a folha e mostra a liturgia daquele dia (o card, as leituras e o santo do
  dia passam a ser os dele).
- Setas de mês e de ano; "Ir para hoje". Anos de 2000 a 2100.
- As setas ◀ ▶ do card continuam, sem o limite de +2 dias — travam só nos extremos do calendário
  (01/01/2000 e 31/12/2100). O `?offset=N` da URL só vale se for inteiro e cair nesse intervalo.
- O selo do card acompanha o dia ("de hoje" / "de ontem" / "de amanhã" / "do dia").
- Visitante: igual (leitura, sem identidade).
- Esc, botão X e toque fora fecham a folha.

**Erros**
- Dia sem liturgia (404/400/422 ou resposta sem celebração nem leituras) → "Não encontramos a
  liturgia de dd/mm/aaaa." + botão "Escolher outro dia" (e o atalho "Voltar para hoje" já existente).
- Sem rede / timeout / 5xx → "Não foi possível carregar a liturgia agora." + "Tentar de novo";
  se o navegador está offline: "Você está sem internet. Conecte-se e tente de novo."
- Trocar de dia rápido: vale sempre a última escolha.

**Terço**
- Numa oração repetida, tocar na conta N vai ao passo N (para frente ou para trás), grava o
  progresso (logado) e anima na direção certa.

## Critérios de aceite (BDD)

- [ ] **Dado** a Home em "Hoje", **quando** toco no rótulo do dia e escolho 25 do mês, **então** o
      card mostra a liturgia daquele dia e o rótulo muda para a data.
- [ ] **Dado** o calendário aberto, **quando** navego mês/ano e escolho uma data passada, **então**
      o offset enviado é exatamente a diferença em dias de calendário.
- [ ] **Dado** o calendário aberto, **quando** toco em "Ir para hoje", **então** volto para hoje e
      a folha fecha.
- [ ] **Dado** um dia sem liturgia, **quando** o backend responde 404 (ou vazio), **então** vejo
      "Não encontramos a liturgia de …" com "Escolher outro dia", e **não** vejo "Tentar de novo".
- [ ] **Dado** falha de rede, **quando** a liturgia não carrega, **então** vejo "Tentar de novo" e
      ele recarrega o mesmo dia.
- [ ] **Dado** uma escolha de dia seguida de outra antes da primeira responder, **quando** a
      primeira responde por último, **então** a tela mostra a segunda.
- [ ] **Dado** "Ave Maria 1/10", **quando** toco na conta 10, **então** vejo "Ave Maria 10/10" sem
      passar pelas intermediárias, e o passo é gravado (logado).
- [ ] **Dado** "Ave Maria 7/10", **quando** toco na conta 2, **então** volto para a 2.
- [ ] **Dado** visitante no Terço, **quando** toco numa conta, **então** pulo e nada é gravado.

## Plano de testes

- **Unitário (Vitest + RTL):** `liturgyDate.test.ts` (offset, virada de ano, bissexto, grade do
  mês), `LiturgyDatePicker.test.tsx`, `useLiturgy.test.ts` (vazio, 404, 5xx, offline, corrida,
  volta pra hoje), `LiturgyCard.test.tsx`, `RosaryPage.test.tsx` (contas).
- **Manual (celular):** abrir o calendário no iPhone PWA e no Android; escolher uma data bem
  distante (ver se o backend responde "vazio" ou erro); modo avião; tocar nas contas do Terço com o
  polegar (área de toque).

## Fora de escopo

- Calendário na página de liturgia completa (`/oratio/liturgia`) e no Santo do Dia.
- Marcar no calendário a cor litúrgica ou as solenidades de cada dia.
- Contas clicáveis fora do Terço.

## Notas de ambiente

- Sem `APP_VERSION`. `CACHE_NAME` sobe **no release** (muda JS), como sempre — não neste commit.
- Sem chave nova de `localStorage`; `vercel.json` intocado.

## Dívidas registradas (achadas no `/review-pr`, fora deste PR)

- **O link compartilhado de uma leitura leva um offset RELATIVO** (`?leitura=…&offset=-40`,
  `LiturgyReadingButtons.tsx`): aberto em outro dia, mostra outro dia. Já era assim com ±1; o
  calendário torna offsets grandes comuns. Correção: o link levar a data (`dia/mes/ano`) e a Home
  converter em offset. Mexe no formato de um link já distribuído — decidir antes.
- **O "dia" é o do fuso do aparelho**; "Hoje" (offset 0) quem decide é o backend. Perto da meia-noite
  ou em outro fuso os dois podem divergir. Mesmo padrão que já existia.
- **App aberto atravessando a meia-noite**: o offset deixa de apontar pro mesmo dia (`today` é
  calculado uma vez). Recarregar resolve.
- **Folha do calendário — a11y**: o foco não volta pro botão que a abriu ao fechar; sem trap de
  foco; botões de mês/ano com 36px (o ideal é 44px).
- **`?leitura=` com `?offset=` e cache de hoje**: pode abrir o modal com a leitura de hoje antes de
  o dia certo carregar (não confirmado rodando o app).

## Questões em aberto

- [ ] Até que datas o `oratio-api` tem liturgia? O calendário vai de 2000 a 2100 e o app trata o
      "vazio", mas o limite real não foi verificado (não consultei produção).
