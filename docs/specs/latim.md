# Spec: Latim nas orações (PT ⇄ LA)

> Status: **Fase 1 do Terço implementada** (2026-12-18) — latim das 5 orações aceitas (Credo, Pai Nosso, Ave Maria, Glória, Salve Rainha) em `src/data/latim.ts`; botão "Ver em latim" no `RosaryPage`. Faltam: Sinal da Cruz (forma longa sem fonte latina), Fátima (sem latim), biblioteca/ladainhas (precisa da lista de títulos).
> Plano: `docs/tasks/latim-plan.md`
> Backend pareado: pode precisar (ver Decisão 1) — `oratio-api` não é publicável daqui.

## Objetivo

Permitir que a pessoa troque, em cada oração, entre português e latim — inclusive no meio do
Terço — e volte quando quiser. **Só com texto latino oficial, de fonte oficial da Igreja.**
O Lucas não lê latim: não há quem revise de cabeça, então a fonte é a única garantia.

## Regras que não se negociam (herdadas de `RULES.md` §3)

- Texto em latim **nunca é escrito de memória**. Cada oração entra copiada de uma fonte
  oficial, com a **URL e a data de consulta** gravadas junto, e **cruzada com uma 2ª fonte**.
- Divergiu entre as fontes → a oração **fica sem latim** e o motivo é registrado. Sem latim é
  entrega válida; latim aproximado não é.
- Antes de qualquer latim: **auditar o português** (a "forma mais tradicional"). Mudança em
  texto de oração já publicado é **Perguntar antes** (inclusive pontuação) — a auditoria só
  *lista* diferenças e pede decisão.
- Aceite humano ("aceito") registrado no commit, como nas biografias.

## Comportamento esperado

- Cada oração com latim aprovado mostra um seletor **PT | LA**. Sem latim aprovado → sem
  seletor (nada de botão que leva a tela vazia).
- Trocar PT↔LA é instantâneo e não recarrega a página; o texto em latim leva `lang="la"`
  (leitores de tela) e é compartilhável (texto do share-sheet sai no idioma exibido).
- No Terço (e nos demais "terços": Sagrado Coração, Sete Dores, São José, Espírito Santo,
  Misericórdia, São Bento, São Miguel, Lágrimas de Maria, Via Sacra): o seletor fica visível
  em **todos** os passos; a escolha vale para os passos seguintes e pode mudar a qualquer momento.
  Passo sem latim aprovado → mostra o português e avisa "Latim indisponível nesta oração".
- Visitante (deslogado): funciona igual — é leitura. Offline: funciona (texto estático no app).
- Preferência de idioma: ver Decisão 3 (chave nova de armazenamento = Perguntar antes).

## Critérios de aceite (BDD)

- **Dado** uma oração com latim aprovado, **quando** toco em "LA", **então** vejo o texto latino
  e o botão "LA" fica marcado; toco em "PT" e volto ao português sem perder a posição.
- **Dado** o Terço no 3º mistério, **quando** troco para latim, **então** o passo atual e os
  seguintes aparecem em latim, e o progresso (contas, mistério) não muda.
- **Dado** uma oração sem latim aprovado, **então** não há seletor (ou, no Terço, aviso).
- **Dado** cada oração com latim, **então** existe, no arquivo de dados, `fonte` (URL oficial),
  `consultadoEm` e `segundaFonte` — e um teste falha se algum faltar.
- **Dado** o texto latino exibido, **então** é idêntico, caractere a caractere, ao texto da fonte
  registrada (teste de snapshot do arquivo de dados + conferência humana de amostra).

## Fora de escopo

- Traduzir orações para latim por conta própria, ou "completar" lacunas.
- Áudio/pronúncia; latim eclesiástico fonético (pode ser uma fase futura).
- Liturgia diária e Bíblia em latim (Vulgata/Nova Vulgata) — outra spec.

## Decisões em aberto (precisam do Lucas)

1. ✅ **DECIDIDO pelo Lucas (2026-12-18): frontend (opção A).** ~~Onde mora o latim.~~ (A) arquivo estático no frontend (`src/data/latim.ts`), casado com a
   oração por chave estável — rápido, offline, nada de backend; (B) coluna `contentLa` no
   `oratio-api` — mais "certo" para a biblioteca de orações, mas é mudança de backend que eu não
   consigo publicar. Recomendação: **A para o Terço e afins; B só se a biblioteca (que é do
   banco) pedir**.
2. **Biblioteca de orações e Ladainhas.** O texto delas está no banco (tabela `GeneralPrayer`),
   fora do repositório — não consigo auditar sem a lista. Preciso da lista de títulos (ou de um
   export do admin) para a Fase 0.
3. ✅ **DECIDIDO pelo Lucas (2026-12-18): sem lembrar.** Português sempre por padrão; o latim só aparece quando a pessoa clica para traduzir, por oração/passo, e volta ao português ao reabrir. Nenhuma chave de armazenamento nova. ~~Lembrar a escolha?~~ Sim/não. Se sim: `sessionStorage` (some ao fechar o app; sem
   "Perguntar antes") ou `localStorage` (sobrevive; exige decidir `KEEP_ON_LOGOUT`/`APP_VERSION`).

## Cruzamento de fontes — Compêndio do Catecismo (vatican.va), 2026-12-18

Edições PO / ES / IT do Apêndice "Orações comuns" (`vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_{po,sp,it}.html`), comparadas por script (texto normalizado). **Nada abaixo está aprovado nem commitado em `src/`** — aguarda "aceito" do Lucas (RULES §3).

| Oração | PO × ES × IT | Observação |
|---|---|---|
| Glória ao Pai | idênticos | 2 fontes ok |
| Credo (Símbolo dos Apóstolos) | ES = IT idênticos; PO não traz | 2 fontes ok |
| Ave Maria | PO = ES (IT só traz italiano) | 2 fontes ok |
| Pai Nosso | idênticos, exceto `cotidianum` (PO/IT) × `quotidianum` (ES); ES traz "Amen" | variante legítima — Lucas decide a grafia |
| Sinal da Cruz | ES traz "Sancti"; PO **e** IT trazem "Sancii" (erro de transcrição nas duas) | usar "Sancti" só com 2ª fonte independente (ex.: Catecismo em latim) |
| Salve Rainha | ES "post … Eva"; PO "posi … Evae" (erro de transcrição) | falta 2ª fonte limpa |
| Jaculatória de Fátima | nenhum latim oficial encontrado | fica sem latim |

### 2ª rodada de fontes (2026-12-18) — edições EN, DE (`ge`) e RO do mesmo Compêndio

- **Sinal da Cruz:** "Sancti" = ES + EN (2 fontes limpas); "Sancii" só em PO/IT (erro de transcrição).
- **Salve Rainha:** "post hoc exsilium" = EN + DE + RO + ES (PO/IT "posi" = erro). "filii **Evae**" = PO, IT, EN, DE, RO (5); só o ES traz "Eva". Proposta: "Evae".
- **Pai Nosso:** `cotidianum` = PO, IT, EN, RO; `quotidianum` = ES, DE. Mesma palavra ("de cada dia"), só grafia (c × qu). Proposta: `cotidianum` (maioria).
- Catecismo em latim (`catechism_lt`, 110 páginas) não traz essas orações — não serve de fonte.
- Pendente: "aceito" do Lucas (Glória, Credo e Ave Maria já aceitos em 2026-12-18; demais aguardam).
