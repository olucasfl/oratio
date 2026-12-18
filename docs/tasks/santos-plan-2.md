# Plano — Biografias do Santo do Dia: 14/dez → 28/fev (77 dias)

> Continuação de `docs/tasks/santos-plan.md` (20/out→13/dez, concluído). **Mesmo protocolo,
> mesmas regras.** Este arquivo só traz o recorte novo, os lotes e os bloqueios conhecidos.
> Checklist executável: `docs/tasks/santos-todo-2.md`.

## Estado de partida (medido em 2026-12-17)

- 77 dias no recorte; **2 já têm biografia** (25/dez Natal, 01/jan Maria Mãe de Deus) → **75 biografias a fazer**.
- Cobertura atual do ano: 160/365 dias. Com este plano, fecha-se **14/dez → 28/fev** e a cobertura
  contínua passa a ir de 17/jul até 28/fev.
- De 1/mar a 16/jul fica para um plano seguinte.

## Regras que valem aqui (não negociáveis)

1. **Só história oficial**, vinda do cruzamento de **≥2 fontes independentes**; só entra o fato que
   **coincide**. Datas, locais, ordem religiosa, anos e Papas de beatificação/canonização: conferir
   número por número. Divergência relevante → **parar e perguntar**.
2. Nada de memória, nada de "completar" detalhe. Fonte não achada → o dia fica **sem bio** e o motivo
   é registrado (SKIP). Qualidade verificada vale mais que 77 dias preenchidos.
3. **A celebração do dia vem do calendário oficial** (Romano Geral + Próprio do Brasil, Missal 3ª ed.
   via gcatholic e CNBB; Martirológio Romano para os dias feriais). Se o índice
   `saintsOfTheDay.ts` divergir, **corrige-se o índice** (nome, `match`, `opcional`).
4. **Aceite humano antes do commit** (`RULES.md` §3): cada lote é apresentado ao Lucas com as fontes
   por fato; o commit só sai após "aceito", e a mensagem registra "aceito".
5. Um commit por lote (5 dias), com o `santos-todo-2.md` marcado no mesmo commit. Branch de
   trabalho: `feat/novo-design-abas` (ou a que o Lucas indicar). Nunca `main`/`develop`.
6. Festas móveis e festas do Senhor (Natal, Sagrada Família, Batismo do Senhor, Epifania,
   Apresentação…) **não são biografia**: se existir texto, vai em `SAINT_BIOS` como festa já
   existente (ver `natal`) ou em `MOVABLE_FEASTS`; não se cria entrada fixa para data móvel.

## Bloqueio atual — rede da sessão (precisa de decisão do Lucas)

Na sessão de 2026-12-17 a pesquisa travou: **só `pt.wikipedia.org` responde**. Os demais domínios
do protocolo falham com DNS (fora da lista permitida): `vaticannews.va`, `vatican.va`,
`newadvent.org`, `en.wikipedia.org`, `it.wikipedia.org`, `gcatholic.org` e os sites católicos
brasileiros. Com uma fonte só, **não dá para cruzar** — então nenhuma bio é escrita enquanto isso
não for liberado. Hosts pedidos (exatos, sem curinga):

`www.vaticannews.va` · `www.vatican.va` · `www.newadvent.org` · `en.wikipedia.org` ·
`it.wikipedia.org` · `gcatholic.org` · `www.cancaonova.com` · `www.acidigital.com` ·
`www.a12.com` · `www.paulus.com.br` · `osaopaulo.org.br` · `www.franciscanos.org.br` ·
`www.cnbb.org.br`

Também: na `pt.wikipedia.org` vários títulos devolvem 404 (ex.: o artigo de Santa Adelaide). Usar
`https://pt.wikipedia.org/w/api.php?action=opensearch&search=<nome>` para achar o título real.

## Lotes (16 lotes de 5 dias; o último tem 2)

Cada lote: Protocolo por dia (celebração oficial → comparar índice → ≥2 fontes → bio →
verificar) → apresentar ao Lucas → "aceito" → commit.

| Lote | Datas | Dias (índice atual) e alertas |
|---|---|---|
| 12 | 14/dez a 18/dez | 14 São João da Cruz, presbítero e doutor da Igreja<br>15 Beata Maria Vitória de Fornari Strata<br>16 Santa Adelaide<br>17 Santa Olímpia<br>18 Nossa Senhora do Ó (Expectativa do Parto) |
| 13 | 19/dez a 23/dez | 19 Beato Urbano V, Papa<br>20 São Domingos de Silos<br>21 São Pedro Canísio, presbítero e doutor da Igreja<br>22 Santa Francisca Xavier Cabrini<br>23 São João Câncio, presbítero |
| 14 | 24/dez a 28/dez | 24 São Charbel, presbítero — **suspeito**: São Charbel é 24/jul; 24/dez é a Vigília do Natal — conferir antes de escrever<br>25 Natal do Senhor *(já tem — só reconferir)*<br>26 Santo Estêvão, primeiro mártir<br>27 São João, Apóstolo e Evangelista<br>28 Santos Inocentes, mártires |
| 15 | 29/dez a 02/jan | 29 São Tomás Becket, bispo e mártir<br>30 Sexto Dia da Oitava do Natal — não é santo (Oitava do Natal) — provável SKIP; conferir o santo do dia no calendário<br>31 São Silvestre I, Papa<br>01 Santa Maria, Mãe de Deus *(já tem — só reconferir)*<br>02 Santos Basílio Magno e Gregório Nazianzeno |
| 16 | 03/jan a 07/jan | 03 Santíssimo Nome de Jesus — conferir se é celebração do dia ou só facultativa<br>04 Santa Ângela de Foligno<br>05 São João Neumann<br>06 Santa Rafaela Maria do Sagrado Coração de Jesus — em 2027 a Epifania pode cair neste dia; resolver via MOVABLE_FEASTS, não por entrada fixa<br>07 Beata Lindalva Justo de Oliveira — conferir data da Beata Lindalva no calendário BR |
| 17 | 08/jan a 12/jan | 08 São Severino<br>09 Santo André Corsini<br>10 Frei Gonçalo de Amarante<br>11 Santo Hígino, Papa<br>12 São Bernardo de Corleone |
| 18 | 13/jan a 17/jan | 13 Santo Hilário de Poitiers<br>14 Santa Isabel Ana Bayley Seton<br>15 Santo Amaro, Abade<br>16 Santo Honorato<br>17 Santo Antão, Abade |
| 19 | 18/jan a 22/jan | 18 Santa Margarida da Hungria<br>19 São Canuto<br>20 São Sebastião, mártir<br>21 Santa Inês, virgem e mártir<br>22 São Vicente Pallotti |
| 20 | 23/jan a 27/jan | 23 Santo Ildefonso de Toledo<br>24 São Francisco de Sales<br>25 Conversão de São Paulo, Apóstolo — Festa (Conversão de S. Paulo) — conferir texto de festa<br>26 Santos Timóteo e Tito, bispos<br>27 Santa Ângela Merici |
| 21 | 28/jan a 01/fev | 28 São Tomás de Aquino, presbítero e doutor da Igreja<br>29 São Sulpício Severo<br>30 Santa Jacinta Mariscotti<br>31 São João Bosco, presbítero<br>01 Beata Ludovica Albertoni — conferir Beata Ludovica Albertoni (a data tradicional é 31/jan) |
| 22 | 02/fev a 06/fev | 02 Apresentação do Senhor — Festa do Senhor (Apresentação) — conferir se já há texto de festa; não é biografia<br>03 São Brás de Sebaste, bispo e mártir<br>04 São João de Brito, presbítero e mártir<br>05 Santa Águeda, virgem e mártir<br>06 São Paulo Miki e companheiros, mártires |
| 23 | 07/fev a 11/fev | 07 Beato Pio IX, Papa<br>08 Santa Josefina Bakhita, virgem<br>09 Santa Apolônia, virgem e mártir<br>10 Santa Escolástica, virgem<br>11 Nossa Senhora de Lourdes |
| 24 | 12/fev a 16/fev | 12 Santa Eulália de Barcelona, virgem e mártir<br>13 São Martiniano — conferir quem é celebrado<br>14 Santos Cirilo, monge, e Metódio, bispo<br>15 Santo Onésimo, discípulo de São Paulo<br>16 Santa Juliana, virgem e mártir |
| 25 | 17/fev a 21/fev | 17 Sete Santos Fundadores da Ordem dos Servos de Maria<br>18 Beato João de Fiesole (Fra Angélico)<br>19 São Conrado Confalonieri<br>20 São Francisco e Santa Jacinta Marto, pastorinhos de Fátima<br>21 São Pedro Damião, bispo e doutor da Igreja |
| 26 | 22/fev a 26/fev | 22 Cátedra de São Pedro, Apóstolo — Festa (Cátedra de S. Pedro) — conferir texto de festa<br>23 São Policarpo, bispo e mártir<br>24 São Sérgio, monge eremita — conferir quem é celebrado<br>25 Santos Luís Versiglia e Calisto Caravario, mártires<br>26 Santo Alexandre do Egito |
| 27 | 27/fev a 28/fev | 27 São Gabriel da Virgem Dolorosa<br>28 São Romão, Abade |

## Ordem de execução e critério de pronto

- Ordem do calendário (14/dez → 28/fev). Se o Lucas quiser outra prioridade (ex.: Advento/Natal
  primeiro — Lotes 12 a 14), basta dizer; a ordem dos lotes não depende uma da outra.
- **Pronto de um lote:** 5 dias com bio verificada (ou SKIP justificado), índice corrigido onde
  preciso, `npx vitest run src/utils/saintOfDay` + `npx tsc -b --noEmit` + `npm run build` verdes,
  texto aceito pelo Lucas, 1 commit.
- **Pronto do plano:** 14/dez→28/fev sem lacuna não justificada; `santos-todo-2.md` todo marcado;
  linha em `CLAUDE.md` (tabela de planos) e `docs/specs/INDEX.md` atualizadas.

## Estimativa honesta

~15 lotes de pesquisa cruzada. O gargalo não é escrever, é conferir fonte por fonte; por isso a
entrega é em lotes revisáveis, não tudo de uma vez.

## Parar e perguntar se

- a correção do índice trocar o santo do dia (não só grafia);
- fontes oficiais se contradisserem em ponto relevante;
- só houver uma fonte para um dia (registrar SKIP e avisar no resumo do lote);
- a pesquisa precisar de um domínio ainda bloqueado.
