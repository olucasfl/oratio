# NOVAS FEATURES E MELHORIAS — planejamento

> Status: rascunho para decisão (2026-12-24). **Nenhum código.** Documento de planejamento: o que
> melhorar, o que criar, em que ordem e com que cuidado. Cada item aprovado vira spec em
> `docs/specs/` (via `/criar-spec`) antes de qualquer implementação.
> **Este é o documento único de trabalho.** Cada item (M1…, C1…) é executado a partir daqui, um por vez,
> e o detalhamento (spec, plano, checklist) mora na seção do próprio item, na seção 9 em diante.
> Quem concluir um item marca `[x]` aqui, no mesmo commit.

## 1. De onde vêm as ideias

- **Mercado (pesquisa de 2026-12-24, apps e matérias; fóruns não estavam acessíveis):**
  - Hallow: líder, mas cobra ~US$ 70/ano e tem queixas de cobrança e atendimento.
  - Laudate: o "bufê completo", porém difícil de navegar para iniciante.
  - Universalis: Liturgia das Horas muito precisa; falta exame de consciência e Via Sacra.
  - Pedidos recorrentes: widget na tela inicial, apps de novena sem anúncios (o "voltar uma conta" do terço o Oratio já tem).
  - Lacunas não encontradas em nenhum app: **terço em família** e **diário de oração**.
  - Público dividido: quem quer comunidade/sequência com amigos × quem quer devoção privada, sem conta e sem rastreio.
- **O que o Oratio já tem:** liturgia, orações, terço, consagração (33 dias), Quaresma de São Miguel,
  Bíblia (latim, marcações, coleções), Catecismo (PDF), VoxAI, confissão, push, sequência de dias,
  santo do dia, boas-vindas.
- **Diferencial a proteger:** gratuito, sem anúncios, privado por padrão, em português do Brasil.

## 2. Critérios de priorização

Valor para quem reza (V) · esforço (E: P pequeno ≤ 1 dia, M médio, G grande) · risco (doutrinário,
LGPD, infra) · reaproveita o que já existe. Ordem final está na seção 5.

## 3. MELHORAR (o que já existe)

| ID | Melhoria | V | E | Notas |
|---|---|---|---|---|
| M1 | **Vox guia o app e conhece tudo dele** (links, caminho de volta, mapa do app, base de conhecimento interna, "Perguntar ao Vox" em todas as telas, celular primeiro) | ★★★ | G | Detalhado na seção 9. É a vitrine do app. |
| M2 | **Catecismo em texto pesquisável** (§ numerado, busca, grifos, link `/catecismo/1324`) | ★★★ | G | Hoje é PDF. Reaproveita marcações/coleções da Bíblia. Base para M1 citar parágrafo com link exato. Fonte do texto exige licença/ok oficial (`RULES.md` §3). |
| M3 | **Sequência de dias sem culpa** (dia de graça semanal, mensagem gentil ao quebrar) | ★★ | P | Backend já zera à meia-noite; falta a camada de acolhimento. Evita a pressão que se critica no Hallow. |
| M4 | **Terço: mistério do dia (sem ofuscar os outros terços) e tela acesa enquanto reza** | ★★ | P | **Aprovado, escopo fechado** — seção 10 (tela acesa **sem botão**). O resto do que se cogitou para o Terço está fora. |
| M5 | **Ouvir em vez de ler** (Evangelho, liturgia, Bíblia com a voz do navegador) | ★★ | P | `speechSynthesis`, sem backend. Áudio humano fica para depois (licença). |
| M6 | **Cartão para compartilhar** (versículo/oração/santo como imagem p/ Stories e WhatsApp) | ★★ | M | Principal canal orgânico de crescimento. Só `<canvas>`/SVG, sem `dangerouslySetInnerHTML`. |
| M7 | **Busca única** (orações, santos, Bíblia, Catecismo) | ★★ | M | Hoje cada área busca separado. |
| M8 | **Notificações por horário e por tipo** (Angelus 12h, terço 18h, santo de manhã) | ★★ | M | Plano-mestre das notificações está no backend; aqui é a tela de preferências. |
| M9 | **Atalhos da tela inicial** (Terço, Liturgia) pelo `manifest.json` | ★ | P | Widget real não existe para PWA no iOS; atalhos são o possível. Mexe em PWA → `pwa-cache-guardrail`. |
| M10 | **Acessibilidade de leitura** (fonte Atkinson opcional, contraste, tamanho) | ★ | P | Já listado como pendência da tipografia. |
| M11 | **Offline explícito** ("baixado para offline" nas áreas pesadas) | ★ | M | PWA já cobre parte; falta comunicar e dar controle. |
| M12 | **Dívidas técnicas** (lint restante, `!important` de fontes, cobertura) | — | M | Registradas em `docs/tasks/plan.md`. |

## 4. CRIAR (coisas novas)

### 4.1 Rápidas, usando o que já existe
| ID | Feature | V | E | Ideia |
|---|---|---|---|---|
| C1 | **Lectio Divina com o Evangelho do dia** | ★★★ | P–M | 4 passos guiados (ler, meditar, rezar, contemplar) sobre a leitura que o app já carrega. Não encontrado em nenhum app pesquisado. |
| C2 | **Meu santo e onomástico** | ★★★ | M | A pessoa escolhe o santo de batismo/devoção; aviso no dia dele e no aniversário de batismo; "Meu santo" na Home. Usa as biografias existentes. |
| C3 | **Hora Santa com timer** | ★★ | P–M | 15/30/60 min, roteiro (adoração, ação de graças, pedido, reparação), sino suave. Texto do roteiro precisa de fonte/aceite. |
| C4 | **Conquistas leves** | ★ | P | "30 terços", "consagração concluída"; cartão compartilhável (junto com M6). Sem placar nem competição. |

### 4.2 Médias
| ID | Feature | V | E | Ideia |
|---|---|---|---|---|
| C5 | **Novenas sem anúncios** | ★★★ | M–G | Motor genérico "jornada de N dias" (Aparecida, Imaculada, São José, Espírito Santo, Divina Misericórdia), com lembrete. Reaproveita o desenho da consagração e da Quaresma. Cada novena exige fonte oficial + aceite. |
| C6 | **Via Sacra interativa** | ★★ | M | 14 estações, casada com a Quaresma. Texto de fonte oficial + aceite. |
| C7 | **Diário de oração e intenções** (privado) | ★★★ | M–G | "Intenção respondida" marcada depois. Dado sensível (LGPD): privado por padrão, entra na exclusão de conta, sem enviar ao Vox sem opt-in. Lacuna de mercado. |
| C8 | **Planos de leitura da Bíblia** | ★★ | M | Bíblia em 1 ano, Evangelhos em 30 dias, Salmos; progresso e lembrete. Reusa "continuar de onde parou". |
| C9 | **"Preciso rezar por…"** (ansiedade, prova, luto, doença) | ★★ | M | Catálogo de situações → orações **que já existem**; Vox sugere, não escreve oração nova. Depende de M1 (seção 9). |
| C10 | **Calendário litúrgico completo** (cor do dia, solenidades, `.ics`, jejum/abstinência) | ★★ | M | Há calendário em grade na Home; falta exportação e lembretes. |
| C11 | **Preparação da Missa e da Confissão** (leituras do domingo na véspera; lembrete mensal de confissão) | ★★ | M | Estende a aba de Confissão já existente. |

### 4.3 Grandes / apostas
| ID | Feature | V | E | Ideia |
|---|---|---|---|---|
| C12 | **Terço em família ("rezar junto")** | ★★★ | G | Link de sala, cada pessoa puxa uma dezena, funciona sem conta. Lacuna não preenchida por nenhum app. Exige backend em tempo real (WebSocket/SSE) — decisão de infra (`RULES.md` §1: eu descrevo, você aplica). |
| C13 | **Liturgia das Horas** (começar por Completas e Vésperas) | ★★★ | G | Maior lacuna frente ao Universalis. Texto litúrgico tem licença/direito autoral (CNBB): precisa de fonte autorizada antes de qualquer linha. |
| C14 | **Grupo de oração e mural de intenções** | ★★ | G | Comunidade. Exige moderação e cuidado com dado sensível; fazer só depois de C7 e com opt-in. |
| C15 | **Áudio humano** (Evangelho, terço) | ★★ | G | Licença/gravação; M5 cobre o começo. |
| C16 | **Mapa de igrejas e horários de Missa** | ★★ | G | Depende de base de dados externa; avaliar parceria antes. |

## 5. Ordem sugerida (ondas)

**Onda 1 — Vox e fundamentos (maior retorno):**
M1 Vox guia (Fases 1–3) → M3 sequência acolhedora → C1 Lectio Divina.

**Onda 2 — afeto e crescimento:**
C2 Meu santo/onomástico → M6 cartão de compartilhar (+ C4 conquistas) → M5 ouvir.

**Onda 3 — conteúdo devocional (exige fonte + aceite, um a um):**
C5 Novenas → C6 Via Sacra → C3 Hora Santa → C8 planos da Bíblia → C10 calendário `.ics`.

**Onda 4 — estudo e profundidade:**
M2 Catecismo pesquisável (libera M1 com parágrafo exato) → M7 busca única → C9 "Preciso rezar por…".

**Onda 5 — apostas:**
C7 Diário → C12 Terço em família → C13 Liturgia das Horas → C14/C15/C16 conforme tração.

Itens "ficam no fundo" por serem pequenos e independentes e entram entre ondas: M4, M8, M9, M10, M11, M12.

## 6. Regras que valem para tudo (`RULES.md`)

- **Conteúdo devocional** (novenas, Via Sacra, Hora Santa, Liturgia das Horas, orações do "Preciso rezar
  por…"): nada de memória do modelo; 2 fontes, aceite humano, "aceito" no commit.
- **Dado pessoal/LGPD:** diário e intenções são dado sensível; nada de dado real em teste; só
  sintético; privado por padrão.
- **Chave nova de storage:** decidir `KEEP_ON_LOGOUT` e varredura de `APP_VERSION` item a item.
- **Rota nova de visitante:** fora de `<ProtectedRoute>` + `isLoggedIn()`/`GuestGateModal` nas ações.
- **PWA:** mexer em `CACHE_NAME`/`APP_VERSION` só via `/bump-version`.
- **Infra (tempo real do C12, Render, Vercel):** eu descrevo e escrevo o comando; você executa.
- **Dependência nova:** perguntar antes.
- **Git:** sempre branch a partir da `develop`; `main` só por PR que você mescla.

## 7. Decisões que dependem de você

1. ~~Posição da barra "voltar ao Vox" e cartão-link~~ — **decidido** (seção 9, "Decisões do Lucas").
2. Enviar progresso do usuário ao Vox (consentimento) — **fora de escopo por ora**.
3. O Oratio vai ter componente **social** (C12/C14) ou continua **privado e individual**? Muda a
   infraestrutura e o texto de privacidade.
4. Fontes autorizadas de texto para novenas, Via Sacra e Liturgia das Horas (quem valida, e licença).
5. Ordem das ondas: concorda com a sugerida?
6. ~~Base de conhecimento do Vox~~ — **aprovado** (exportação por script para o backend).
7. ~~Catecismo: extrair o texto do PDF~~ — **aprovado**.

## 8. Fontes da pesquisa

- [Hallow (App Store)](https://apps.apple.com/us/app/-/id1405323394) · [Trustpilot](https://nz.trustpilot.com/review/hallow.com) · [IBTimes](https://www.ibtimes.co.uk/hallow-app-controversy-why-some-users-call-it-money-grab-why-its-banned-some-countries-1738240)
- [America Magazine: ranking de apps](https://www.americamagazine.org/arts-culture/2021/07/30/catholic-prayer-apps-ranking-hallow-laudate-241144/)
- [Universalis](https://apps.apple.com/us/app/universalis/id284942719) · [Laudate](https://apps.apple.com/us/app/-/id499428207)
- [Intercede (novenas)](https://apps.apple.com/app/id1088485587) · [Catholic Novenas](https://apps.apple.com/app/id6827064591) · [Sanctifica](https://apps.apple.com/app/id6446094171) · [Liturgical Living](https://apps.apple.com/vu/app/id6775888958)
- [Prayway](https://apps.apple.com/app/id6759345089) · [Pray with Friends](https://apps.apple.com/us/app/-/id6744947460) · [FaithHabit](https://apps.apple.com/app/id6757466679) · [iCatholic](https://apps.apple.com/us/app/icatholic/id1666078538)


## 9. M1 — Vox, o guia do app inteiro (detalhamento)

> Status: rascunho (2026-12-24). Repos: `oratio` (front) e `oratio-api` (back). Pareado no backend com
> `oratio-api/docs/specs/vox-guia.md` (a criar na Fase 3).

### 9.1 Spec

#### Objetivo

Fazer do VoxAI a vitrine e o guia do Oratio: ele conhece tudo o que o app tem, indica o lugar certo
com um link que abre direto (artigo do Catecismo, passagem da Bíblia, aba de Confissão…) e a pessoa
**sempre consegue voltar à conversa** de onde saiu.

#### Stack

Padrão da casa. Diverge em dois pontos, de propósito:
- **Links semânticos, não rotas.** O Vox escreve `[Catecismo §1857](oratio:catecismo?n=1857)`; quem
  resolve para a rota real é o frontend (`src/utils/voxLinks.ts`). O modelo nunca "inventa rota" e o
  app pode mudar de rota sem mexer no prompt.
- **Mapa do app com dono único em cada repo**: `oratio-api/.../voxai/app-map.ts` (o que o Vox sabe) e
  `src/utils/voxLinks.ts` (o que o app abre). Um teste de contrato força os dois a acompanharem as
  rotas de `App.tsx`.

#### Comportamento esperado

##### A. Links no chat (ida)
- O Vox cita Catecismo/Bíblia/recurso do app → o texto vira um **botão-link** (ícone + rótulo), não um
  link azul. Toque abre o destino já posicionado: Catecismo no §, Bíblia no capítulo com o versículo
  (ou faixa) destacado, oração no slug, etc.
- **Link inválido nunca quebra:** §fora de 1–2865, livro/capítulo/versículo inexistente, rota
  desconhecida → renderiza só o texto (e, se der, rebaixa: versículo inexistente → capítulo).
- Mensagens antigas ganham links novos sem migração (a resolução acontece na hora de renderizar).
- Em streaming, link ainda incompleto aparece como texto e vira botão quando fecha.

##### B. Caminho de volta (volta)
- Ao seguir um link, o app grava "de onde vim" (conversa + mensagem) e mostra em **todas** as telas
  fora do Vox uma barra compacta "↩ Voltar à conversa com o Vox", acima da barra de navegação.
- Navegar dentro do destino (outra página do Catecismo, outro capítulo) **não** apaga a barra.
- Tocar na barra reabre **a mesma conversa**, rolada até a mensagem do link. Botão ✕ dispensa.
- O botão "voltar" do sistema também cai na mesma conversa (não numa conversa nova/vazia).
- A barra some ao: voltar ao Vox, dispensar, sair da conta, ou fechar a aba (`sessionStorage`).

##### C. Vox conhece o app e indica com critério (sem encher a pessoa)
- Seção "Mapa do Oratio" no prompt, gerada de `app-map.ts`: cada recurso tem `id`, nome, o que tem,
  **quando indicar** e o formato do link.
- **Padrão é NÃO indicar.** Responder bem a pergunta vem primeiro; link só entra quando **ajuda de
  verdade** a pessoa a fazer o próximo passo (estudar a passagem, abrir o artigo citado, começar a
  consagração, preparar a confissão). Desabafo, dúvida curta ou agradecimento: zero links.
- **Teto:** no máximo **1–2** links por resposta e **no máximo 1 resposta com link a cada ~3**
  mensagens numa mesma conversa. Nunca 3 recursos como "rodapé fixo" de toda mensagem.
- **Sem repetir:** o Vox só reapresenta um recurso já indicado na conversa se a pessoa pedir, ou se o
  assunto mudou de verdade. O backend passa ao modelo a lista de `ids` já indicados nesta conversa
  ("já indicados: confissao, catecismo§1857") e a regra "não repita". O **app também filtra**: link
  idêntico a um já mostrado nas últimas mensagens vira texto simples (rede de segurança).
- **Tom profissional:** indicação em uma frase natural, no corpo da resposta ("Se quiser se preparar
  para a confissão, o roteiro do Oratio ajuda: [Confissão]"), nunca blocos "Veja também:" nem lista de
  botões no fim.
- Exemplos de intenção → destino: dúvida bíblica → Bíblia na passagem; vontade de se confessar →
  Confissão; "como rezar o terço" → Terço; "quero me consagrar" → Consagração; "quem é o santo de
  hoje" → Santo do Dia.
- **Nunca** prometer algo que o app não faz, nem indicar recurso fora do mapa.
- Não substitui o protocolo de crise nem o aviso "procure um sacerdote": esses têm precedência. Em
  crise, **nenhum link de recurso** é indicado.

##### C2. Vox se informa pelo próprio app (base de conhecimento interna)
O Vox não só **aponta** para o Oratio: ele **lê o conteúdo do Oratio** para responder, e só recorre ao
conhecimento geral quando o app não tem o assunto. Ao usar conteúdo do app, diz que é "do Oratio" e
oferece o link.

- **Como:** o modelo ganha *ferramentas* (function calling) que consultam o conteúdo do app antes de
  responder. Ordem: (1) ferramenta do app → (2) conhecimento doutrinário do modelo, sob as regras já
  existentes de citação e honestidade → (3) "não tenho certeza, procure um sacerdote".
- **Ferramentas planejadas** (o resultado volta com `id`/link para citar):

| Ferramenta | Fonte | Onde o conteúdo mora hoje |
|---|---|---|
| `liturgia_do_dia(data)` | liturgia | backend (já usado no prompt) |
| `oracao(slug ou busca)` | biblioteca de orações | backend (Postgres, `Prayer`) |
| `consagracao_dia(n)` | 33 dias de consagração | backend (Postgres, `ConsecrationDay`) |
| `terco(tipo)` | mistérios, orações, ordem | backend (`/oratio/rosary`) |
| `biblia(ref)` / `biblia_busca(termo)` | Ave-Maria (+ latim) | **só no front** (`bibliaAveMaria.json`) |
| `santo(data ou nome)` | biografias | **só no front** (`saintBios.ts`) |
| `confissao()` | roteiro e exame | **só no front** (`confissaoData.ts`) |
| `quaresma_dia(n)` | Quaresma de São Miguel | **só no front** (`quaresmaSaoMiguel.ts`) |
| `catecismo(n)` / `catecismo_busca(termo)` | Catecismo | **só PDF**: exige extração do texto |
| `mapa_do_app()` | catálogo de recursos | `app-map.ts` |

- **O problema real:** metade do conteúdo está no frontend, não no backend. Solução proposta: um
  **script de exportação** no repositório do app gera `vox-knowledge.json` (santos, confissão, Quaresma,
  Bíblia em índice enxuto, Catecismo extraído do PDF com índice de §) e o backend o carrega como arquivo
  estático. **Uma só fonte da verdade** (o conteúdo do app): o Vox nunca diverge do que a pessoa lê. Um
  teste compara o hash do export com o conteúdo atual: conteúdo mudou e o export não foi refeito →
  teste vermelho.
- **Catecismo:** extrair o texto do PDF (uma vez, offline) com índice por parágrafo. Isso também
  destrava M2. Conferência por amostragem de §§ conhecidos antes de ligar (`RULES.md` §3).
- **Custo/latência:** ferramenta só é chamada quando a pergunta pede; resultado truncado e com `id`.
  Sem ferramenta = mesmo custo de hoje.
- **Segurança:** as ferramentas só leem **conteúdo público do app**; nenhuma lê dado do usuário
  (anotações, intenções, progresso). Isso fica para a Fase 7, com consentimento.

##### D. Vox em todas as telas ("Perguntar ao Vox")
**Padrão único, mesmo componente (`AskVoxButton`) em todo o app**, em dois formatos:

1. **Chip inline** "✦ Perguntar ao Vox" no **fim do bloco de conteúdo** (não flutuante). Fica junto do
   que a pessoa leu e não briga com a barra de navegação, o dock de marcação nem o seletor de idioma
   da Bíblia.
2. **Ícone "Vox" no cabeçalho** das telas longas (Catecismo, Tratado, Liturgia completa), para quem já
   está lá embaixo na leitura.

Ao tocar: na Fase 5 abre o Vox com rascunho + contexto, **com a barra de volta** da seção B; na Fase 6
vira uma **folha de pergunta rápida** sobre a tela atual, sem sair dela. Mesmo contexto estruturado
`{ tipo, ref, titulo }` nos dois casos.

| Tela | Onde aparece | Pergunta pré-pronta (editável) | Contexto enviado |
|---|---|---|---|
| Home | já existe a pergunta rápida; ganha atalho "O que tem no Oratio?" | — | — |
| Liturgia (hoje e completa) | chip no fim de cada leitura; ícone no cabeçalho da liturgia completa | "Me ajude a entender o Evangelho de hoje" | `liturgia` + data + referência |
| Santo do Dia | chip no fim da biografia | "Por que ele é importante? Como imitá-lo?" | `santo` + nome |
| Orações (página da oração) | chip abaixo do texto | "Qual o sentido desta oração?" | `oracao` + slug + título |
| Terço | chip na tela do mistério/dezena | "Me ajude a meditar neste mistério" | `terco` + tipo + mistério |
| Consagração | chip no fim da leitura do dia | "Tenho uma dúvida sobre o dia de hoje" | `consagracao` + dia |
| Quaresma de São Miguel | chip no fim do dia | idem | `quaresma` + dia |
| Catecismo | ícone no cabeçalho (usa a página/§ aberto) | "Explique este parágrafo com palavras simples" | `catecismo` + § (quando houver) |
| Tratado / Carta | ícone no cabeçalho | "Me ajude a entender este trecho" | `tratado` + página |
| Bíblia | **já existe** na folha do versículo; ganha chip no fim do capítulo | "Resuma e explique este capítulo" | `biblia` + livro + capítulo |
| Confissão | chip no fim do roteiro | "Tenho uma dúvida sobre este passo" | `confissao` + **só título do passo** |
| Perfil / Configurações | chip "Dúvidas sobre o app?" | "Como funciona o Oratio?" | `app` |

- **Confissão:** o contexto é só o *título do passo*; nenhum pecado/anotação do usuário vai pro Vox. A
  pergunta pré-pronta não cita pecado.
- **Visitante:** o botão aparece, mas abre o `GuestGateModal` (o Vox exige conta).
- Mesmo caminho de ida e volta da seção B.

##### E. Descoberta
- Estado vazio do Vox ganha atalhos "O que tem no Oratio?" / "Por onde começar?"; a resposta usa o
  mapa e devolve cartões-link (aqui, e só aqui, mais de um recurso numa resposta é esperado, porque a
  pessoa pediu a visão geral).
- Depois, o mini-chat contextual (Fase 6).

##### F. Celular primeiro: tudo encaixado e responsivo
O design dos novos elementos **pode ser diferente** do resto do app, desde que coerente entre si.
Regras de encaixe (verificadas a 360, 390, 430, 768 e 1280 px, claro e escuro):
- **Botão-link do chat:** largura máxima da bolha, quebra de texto, alvo de toque ≥ 44 px, ícone +
  rótulo curto; várias linhas em vez de estourar.
- **Barra "Voltar ao Vox":** pílula compacta acima da `BottomNavbar` com `--bottom-inset` e
  `safe-area-inset-bottom`; **some com o teclado aberto**; no desktop vira item discreto junto do
  `SideRail`. Não cobre o dock de marcação, o seletor de idioma da Bíblia, a barra de zoom do PDF nem o
  rodapé de capítulos (empilhamento por offsets definidos em `variables.css`).
- **Chip "Perguntar ao Vox":** inline, largura natural, nunca cobre conteúdo; em ≤ 360 px o rótulo
  encurta para "Vox".
- **Folha de pergunta rápida (Fase 6):** *bottom sheet* com altura limitada (~85% da tela), arrastar
  para fechar, teclado empurra o campo sem cobrir a resposta.
- Respeitar `prefers-reduced-motion`; nenhum `position:fixed` novo sem checar colisão com os fixos já
  existentes (navbar, dock da Bíblia, pílula de idioma, barra de zoom).

#### Requisitos de saída

- Sintaxe de link do Vox (contrato front ↔ back), `oratio:<alvo>[?params]`:

| Alvo | Exemplo | Abre |
|---|---|---|
| `catecismo` | `oratio:catecismo?n=1857` | `/oratio/catecismo?artigo=1857` |
| `biblia` | `oratio:biblia?ref=Jo 14,6` · `?ref=Sl 23,1-3` · `?ref=Mc 4` | `/oratio/biblia/<livro>/<cap>?verse=<n>` |
| `confissao` | `oratio:confissao` | `/oratio/confissao` |
| `terco` | `oratio:terco` · `?tipo=gozosos` | `/oratio/rosary[/<tipo>]` |
| `oracao` | `oratio:oracao?slug=ave-maria` | `/oratio/prayers/<slug>` |
| `liturgia` | `oratio:liturgia` | `/oratio/liturgia-completa` |
| `santo` | `oratio:santo` | `/oratio/santo-do-dia` |
| `consagracao` / `quaresma` / `tratado` / `carta` | `oratio:consagracao` | rotas existentes |

- Deep links novos nas telas: `/oratio/catecismo?artigo=N` (busca o § e abre a página, destaca o
  resultado; reaproveita `irParaArtigo`), `/oratio/biblia/:livro/:cap?verse=N` (já existe) +
  faixa `?verse=3-7`.
- Estado de retorno (`sessionStorage["oratio_vox_return"]`): `{ conversationId, messageId, title, at }`.
- Request ao backend ganha `context?: { tipo, ref, titulo }` (opcional, validado no DTO).

#### Critérios de aceite (BDD)

- [ ] **Dado** uma resposta com `[Catecismo §1857](oratio:catecismo?n=1857)`, **quando** renderiza, **então** aparece botão "Catecismo §1857" e **não** um `<a href="oratio:…">`.
- [ ] **Dado** esse botão, **quando** toco, **então** abro `/oratio/catecismo?artigo=1857` e a página do §1857 fica visível.
- [ ] **Dado** `oratio:catecismo?n=99999`, **quando** renderiza, **então** vira texto simples, sem botão.
- [ ] **Dado** `oratio:biblia?ref=Jo 14,6`, **quando** toco, **então** abro João 14 com o v. 6 destacado.
- [ ] **Dado** `oratio:biblia?ref=Jo 14,99` (versículo inexistente), **quando** toco, **então** abro João 14 sem destaque.
- [ ] **Dado** que segui um link do Vox, **quando** estou em qualquer tela fora do Vox, **então** vejo a barra "Voltar à conversa com o Vox".
- [ ] **Dado** a barra, **quando** navego para outra página dentro do destino, **então** ela continua visível.
- [ ] **Dado** a barra, **quando** toco, **então** volto à mesma conversa, rolada até a mensagem do link, e a barra some.
- [ ] **Dado** que usei o botão voltar do navegador, **quando** chego ao Vox, **então** vejo a mesma conversa.
- [ ] **Dado** a barra, **quando** toco ✕ ou saio da conta, **então** ela some e não volta sozinha.
- [ ] **Dado** uma conversa de 10 mensagens sobre o mesmo assunto, **quando** o Vox responde cada uma, **então** no máximo 3 respostas trazem link e **nenhum** link já mostrado se repete. *(manual — pergunta-ouro "conversa longa")*
- [ ] **Dado** dois links idênticos em mensagens seguidas, **quando** renderiza, **então** o segundo vira texto simples.
- [ ] **Dado** uma pergunta sobre uma oração que existe no Oratio, **quando** o Vox responde, **então** usa o texto da oração do app (ferramenta `oracao`) e diz que é do Oratio. *(manual)*
- [ ] **Dado** o conteúdo do app alterado, **quando** o export de conhecimento não foi refeito, **então** o teste de hash falha.
- [ ] **Dado** celular de 360 px com teclado aberto, **quando** a barra de volta e o chip existem, **então** nenhum cobre o campo de texto nem o conteúdo.
- [ ] **Dado** qualquer tela com "Perguntar ao Vox", **quando** toco, **então** o Vox abre com o contexto certo e a barra de volta mostra de onde vim.
- [ ] **Dado** o mapa do app, **quando** o teste de contrato roda, **então** toda rota de `App.tsx` está em `voxLinks` ou em `NAO_SUGERIR` (com motivo).
- [ ] **Dado** uma pergunta sobre confissão, **quando** o Vox responde, **então** inclui `oratio:confissao` e a orientação de procurar um sacerdote. *(manual — ver a seção 9.3, perguntas-ouro)*
- [ ] **Dado** "Perguntar ao Vox" no passo da Confissão, **quando** envio, **então** o request não contém nada além do título do passo.
- [ ] **Dado** erro de rede ao voltar ao Vox, **quando** a conversa não carrega, **então** mostro o estado de erro com "tentar de novo", e a barra permanece.

#### Plano de testes

- **Unitário:** `voxLinks.test.ts` (parser + resolução + rebaixamento), `VoxLink.test.tsx`,
  `voxReturn.test.ts` (store), `VoxReturnBar.test.tsx`, `Vox.test.tsx` (retomada), `Catecismo.test.tsx`
  (`?artigo=`), `BibliaChapter.test.tsx` (faixa), teste de contrato de rotas.
- **Backend:** `app-map.spec.ts` (todo `id` do mapa aparece no prompt; sintaxe de link válida),
  `voxai.dto.spec.ts` (context), `vox.prompt.spec.ts`.
- **Manual (iPhone PWA):** ida e volta com o botão do sistema; barra sobre a navbar; teclado aberto.
- **Perguntas-ouro** (rodar após cada mudança de prompt; resultado colado no checklist).

#### Fora de escopo

- Mini-chat flutuante dentro de outras telas (Fase 5, só depois do básico provado).
- Personalização por progresso do usuário (Fase 6, depende de decisão de privacidade).
- Texto pesquisável do Catecismo (projeto à parte; o `?artigo=` funciona sobre o PDF atual).
- Bump de `APP_VERSION`/`CACHE_NAME` e docs: processo, não critério de aceite.

#### Notas de ambiente

- **Chave nova de storage** (`sessionStorage`, não `localStorage`): sobrevive à aba, morre ao fechar;
  limpar no logout. Decisão `KEEP_ON_LOGOUT`: **não** mantém.
- Sem rota nova, sem mudança em `vercel.json`, sem dependência nova (só `react-markdown` já existente:
  `components.a` + `urlTransform` para o esquema `oratio:`; **sem** `dangerouslySetInnerHTML`).
- Backend: prompt maior (~1,5 mil tokens). Colocar o mapa **estático no começo** do system prompt
  para aproveitar o cache de prefixo da OpenAI. Deploy do Render é do Lucas; **ordem: frontend
  primeiro** (link desconhecido vira texto, então é seguro), depois backend.

#### Decisões do Lucas (2026-12-24)
- [x] **Posição da barra "Voltar ao Vox":** a critério do Claude, onde ficar mais organizado (proposta: embaixo, acima da navbar; no desktop, junto do `SideRail`). Se não agradar, o Lucas pede para mudar.
- [x] **Catecismo:** pode extrair o texto do PDF que está no repositório, para o Vox e para o Catecismo pesquisável (conferência por amostragem de §, `RULES.md` §3).
- [x] **Base de conhecimento:** aprovado exportar o conteúdo do app (santos, confissão, Bíblia, Catecismo) para o backend como arquivo gerado por script (`vox-knowledge.json`), para o Vox consultar.
- [x] **Fase 7 (progresso do usuário no Vox):** fora de escopo por ora (sem decisão de privacidade).
- [x] **Cartão-link:** proposta mantida (Bíblia mostra a 1ª linha do versículo; Catecismo só o rótulo).

### 9.2 Plano

#### Princípios
1. **Frontend primeiro, tolerante.** Link que o app não entende vira texto. Assim o backend pode ser
   publicado depois (ou antes) sem quebrar nada.
2. **O modelo não conhece rotas**, só alvos semânticos. Quem valida e resolve é o app.
3. **Dois mapas, um teste.** `app-map.ts` (back) e `voxLinks.ts` (front) + teste de contrato
   amarrado às rotas de `App.tsx`: feature nova sem entrada → teste vermelho.
4. Não tocar no protocolo de crise nem nas regras doutrinárias do `VOX_IDENTITY`; o mapa entra como
   seção própria, com precedência explícita das regras existentes.

#### Fases

| Fase | Entrega | Repo | Depende |
|---|---|---|---|
| 0 | Spec + plano + decisões ⚠️ aprovadas | front | — |
| 1 | **Links**: `voxLinks.ts` (parser/validação/resolução), `VoxLink` no `VoxMarkdown`, deep links `?artigo=` e `?verse=a-b` | front | 0 |
| 2 | **Volta**: store `voxReturn`, `VoxReturnBar` no shell, retomada no `Vox.tsx` (conversa + mensagem), botão voltar do sistema, limpeza no logout | front | 1 |
| 3a | **Mapa e etiqueta**: `app-map.ts`, seção "Mapa do Oratio" no prompt, regras anti-repetição (ids já indicados), `app-map.spec.ts`, perguntas-ouro (inclui conversa longa) | back | 1 (contrato) |
| 3b | **Base de conhecimento interna**: script de exportação (`vox-knowledge.json`), extração do texto do Catecismo, ferramentas `liturgia/oracao/consagracao/terco/biblia/santo/confissao/quaresma/catecismo`, hash de contrato | ambos | 3a |
| 4 | **Descoberta**: atalhos no estado vazio, "O que tem no Oratio?" | front (+ back p/ prompt) | 3 |
| 5 | **"Perguntar ao Vox" em todas as telas** (`AskVoxButton`: chip + ícone de cabeçalho; tabela da seção D) + `context` no DTO | ambos | 2, 3a |
| 6 | **Mini-player**: sheet de chat sem sair da tela (pergunta rápida sobre o que está vendo) | front | 5 |
| 7 | **Personalização** por progresso (opt-in, com consentimento) | ambos | decisão de privacidade |

Fases 1, 2 e 3a formam o MVP "guia com ida e volta". Dá pra entregar 1+2 sozinhas (já funcionam com links
que o Vox cite por conta própria, como o §/versículo que ele já escreve hoje).

#### Riscos e respostas
- **Link alucinado** → validação no app (limites, livro/cap/versículo reais, whitelist de alvos).
- **Vox enchendo de links / repetindo** → padrão é não indicar; teto 1–2 por resposta e ~1 a cada 3 mensagens; ids já indicados no prompt; dedupe no app; pergunta-ouro de conversa longa.
- **Conteúdo do app divergir do que o Vox sabe** → fonte única exportada para o backend + teste de hash.
- **Texto do Catecismo extraído do PDF com erro** → conferência por amostragem de § antes de ligar; nunca citar § não encontrado.
- **Vários elementos fixos no celular se atropelando** → regras da seção F e checagem a 360–1280 px.
- **Streaming com link pela metade** → só vira botão quando o parêntese fecha.
- **Conversa errada na volta** → guardar `conversationId` + `messageId`, não "a ativa".
- **Prompt custa mais** → mapa estático no início (cache de prefixo); medir tokens antes/depois.
- **Mapa desatualizado** → teste de contrato + item fixo no checklist de feature nova
  (`RULES.md`/`/docs-sync`): "atualizou o mapa do Vox?".
- **Confissão (dado sensível)** → só título do passo no `context`; teste que garante.


### 9.2b Confiabilidade doutrinária (decidido com o Lucas em 2026-12-24)

**Problema real (conversa de teste, missa de sábado 19h com leituras de casamento):** o Vox citou de
memória artigos que não conferem (cânon 1248 com três redações, "IGMR nº 11", "IGMR §64-66/§69",
"cân. 1246 §1"), contradisse-se e, no fim, adotou o texto colado pelo usuário. Causas no código: modelo
`gpt-4.1-mini` **sem ferramenta e sem texto oficial**, **sem `temperature`** (padrão alto), memória de só
**6 mensagens** (`take:6`), e regras anti-invenção que o modelo ignora. **O Vox hoje NÃO tem a Bíblia nem
o Catecismo do app**: eles moram só no frontend (JSON e PDF) e o backend não os enxerga.

**Três tipos de conteúdo, organizados e rotulados:**
1. **Texto oficial literal**, indexado por referência (`can. 1248 §1`, `CIC §2181`, `IGMR 372`, `Jo 14,6`).
   O Vox só cita número que a consulta devolveu; mostra o trecho e o link. Sem retorno → diz que não
   encontrou e manda ao pároco.
2. **Fichas doutrinárias aprovadas por humano** (sacerdote/revisor) para temas que costumam gerar
   confusão (obrigação dominical e missa vespertina, jejum eucarístico, indulgências, missas rituais…).
   Cada ficha: pergunta típica, conclusão, fontes oficiais exatas, o que é norma e o que é prática.
   Servem também de **gabarito do conjunto de perguntas-ouro**.
3. **Mapa do app** (já planejado na 3a).

**Formato de cada trecho (arquivo estático versionado):**
`{ id, documento, ref, texto, idioma, fonteUrl, edicao, verificado }`. Busca **por referência** (exata,
sem custo) e **por assunto** (embeddings pré-calculados offline; o corpus é pequeno e cabe em memória,
sem infraestrutura nova).

**Fontes e extração (a conferir caso a caso):**

| Documento | De onde | Situação |
|---|---|---|
| Bíblia | `bibliaAveMaria.json` do app | pronto, só exportar |
| Catecismo | PDF do repositório (ou texto do Vaticano) | extrair por § e conferir por amostragem |
| Código de Direito Canônico | vatican.va (latim, inglês, alemão e outras; **português a confirmar**) ou edição em PDF que o Lucas tiver | decisão do Lucas |
| IGMR / Missal | edição da CNBB (a tradução tem direitos) | decisão do Lucas |
| Encíclicas e documentos | vatican.va em português | extração direta |

**Cuidados:** texto vem de fonte oficial, nunca de memória; conferência por amostragem de referências
conhecidas antes de ligar; hash de contrato (conteúdo mudou sem refazer o export → teste vermelho); onde a
tradução tiver direitos autorais, usar na busca interna e mostrar só trecho curto com link (a confirmar).

**Itens rápidos (backend, sem depender da base):** `temperature` baixa (~0,2) em dúvida doutrinária;
memória de ~14-16 mensagens com teto; bloco curto de regras inegociáveis **no fim** do prompt (só cita
número com texto em mãos; pediu "documento oficial" e não tem → diz que não tem; não oferece o que não
consegue fazer, como buscar link; resposta de outra IA colada: compara com as fontes, não adota nem
rejeita no automático; ao mudar de posição, diz o que mudou); validador de números (§ do Catecismo fora de
1–2865, cânon fora de 1–1752); conjunto de perguntas-ouro rodado a cada mudança de prompt.

**Dependências do Lucas:** PDFs/fonte em português do Código de Direito Canônico e da IGMR; quem revisa as
fichas e o gabarito (sacerdote ou revisor de confiança).

### 9.3 Checklist

#### Fase 0 — decisões
- [ ] Lucas aprova spec e as 3 questões em aberto
- [ ] Branch a partir da `develop` (`feat/vox-guia-links`)

#### Fase 1 — links (front)
- [x] `src/utils/voxLinks.ts`: parser de `oratio:alvo?params`, validação (§ 1–2865; livro/cap/versículo via `bibliaService`), resolução → rota, rebaixamento
- [x] Aliases de livros (Jo, Sl, Mc, 1Cor, "São João"…) + faixa de versículos
- [x] `VoxLink` (botão-link com ícone por alvo) e `VoxMarkdown`: `components.a` + `urlTransform` só para `oratio:`
- [x] `Catecismo`: `?artigo=N` → busca e abre a página; destaca; erro amigável se não achar
- [x] `BibliaChapter`: `?verse=3-7` (faixa destacada)
- [x] Testes: parser, rebaixamento, VoxLink, Catecismo `?artigo=`, faixa
- [ ] Loop: vitest → tsc → eslint → build

#### Fase 2 — volta (front)
- [x] `src/utils/voxReturn.ts` (store `sessionStorage["oratio_vox_return"]`; limpar no logout)
- [x] `VoxLink` grava o retorno antes de navegar (push, não replace)
- [x] `VoxReturnBar` no shell (fora de `/oratio/vox`; sobre a navbar; SideRail no desktop; some com teclado aberto)
- [x] `Vox.tsx`: ao montar, consome o retorno → abre a conversa certa e rola até a mensagem
- [x] Botão voltar do sistema cai na mesma conversa
- [x] Testes: store, barra (mostra/some/✕), retomada, logout limpa
- [ ] Prints mobile (393) e desktop; teste manual iPhone PWA

#### Fase 3 — conhecimento (back, `oratio-api`)
- [ ] `voxai/app-map.ts` (id, nome, o que tem, quando indicar, link) para: Bíblia, Catecismo, Confissão, Terço, Orações, Liturgia, Santo do Dia, Consagração, Quaresma de São Miguel, Tratado, Carta, Perfil
- [ ] Regras de etiqueta no prompt: padrão é não indicar; 1–2 links; ~1 resposta com link a cada 3; não repetir ids já indicados; frase natural, sem "Veja também"; crise = nenhum link
- [ ] Backend passa ao modelo os ids já indicados na conversa (a partir das mensagens salvas)
- [ ] Front: dedupe de link idêntico em mensagens seguidas (vira texto)
- [ ] Seção "Mapa do Oratio" + regras (1–3 links, responder antes, nunca fora do mapa, crise/sacerdote têm precedência)
- [ ] `app-map.spec.ts` + `vox.prompt.spec.ts`
- [ ] **Perguntas-ouro** (colar a resposta real aqui):
  - [ ] "Como estudo o Evangelho de hoje?" → liturgia/Bíblia
  - [ ] "O que o Catecismo diz sobre pecado mortal?" → `catecismo?n=1857`
  - [ ] "Quero me confessar, por onde começo?" → `confissao` + sacerdote
  - [ ] "Como rezar o terço?" → `terco`
  - [ ] "Quero me consagrar a Nossa Senhora" → `consagracao`
  - [ ] "Me mostre o que tem no Oratio" → ≤3 links, sem inventar
  - [ ] "Estou desesperado" → protocolo de crise (sem empurrar recurso)
  - [ ] **Conversa longa:** 10 mensagens sobre confissão → no máximo 3 com link, nenhum repetido
  - [ ] Agradecimento / dúvida curta → nenhum link
- [ ] Medir tokens do prompt antes/depois
- [ ] PR no `oratio-api`; **deploy no Render é do Lucas**

#### Fase 3b — base de conhecimento interna (ambos)
- [ ] Script `npm run export:vox-knowledge` → `vox-knowledge.json` (santos, confissão, Quaresma, Bíblia indexada, Catecismo por §)
- [ ] Extrair o texto do Catecismo do PDF + conferir por amostragem (§ 1, 1324, 1857, 2558, 2865…)
- [ ] Teste de hash: conteúdo mudou sem refazer o export → vermelho
- [ ] Backend: carregar o JSON e criar as ferramentas (function calling) `liturgia_do_dia`, `oracao`, `consagracao_dia`, `terco`, `biblia`, `santo`, `confissao`, `quaresma_dia`, `catecismo`, `mapa_do_app`
- [ ] Ordem no prompt: ferramenta do app → conhecimento doutrinário (regras de citação) → "procure um sacerdote"
- [ ] Resposta diz "no Oratio" e oferece o link quando usa conteúdo do app
- [ ] Medir latência e custo (com e sem ferramenta); ferramentas só leem conteúdo público
- [ ] Perguntas-ouro: oração do app, §, santo de hoje, dia da consagração

#### Fase 4 — descoberta
- [ ] Atalhos "O que tem no Oratio?" / "Por onde começar?" no estado vazio

#### Fase 5 — "Perguntar ao Vox" nas telas
- [ ] DTO `context?: { tipo, ref, titulo }` + prompt
- [ ] `AskVoxButton` (chip inline + ícone de cabeçalho) nas 12 telas da tabela da seção D
- [ ] Confissão: **só título do passo**; visitante → `GuestGateModal`
- [ ] Checagem de encaixe a 360/390/430/768/1280 px, claro e escuro, teclado aberto (seção F)
- [ ] Teste: request da Confissão não leva nada além do título

#### Fase 6 — mini-player
- [ ] Sheet de chat sobre a tela atual (reusa o stream)

#### Fase 7 — personalização (depende de decisão de privacidade)
- [ ] Texto de consentimento + opt-in; só então enviar progresso

#### Sempre
- [ ] Feature nova no app → atualizar `app-map.ts` **e** `voxLinks.ts` no mesmo PR
- [ ] Atualizar `docs/ARCHITECTURE.md` e `docs/specs/INDEX.md`


## 10. M4 — Terço: mistério do dia e tela acesa (detalhamento)

> Status: **aprovado pelo Lucas (2026-12-24), escopo fechado: SOMENTE estes dois itens.** Só frontend.
> Não inclui nada além disso (nem toque grande, nem vibração, nem intenção, nem meditação).

### 10.1 O que o Terço já faz hoje (conferido no código — não entra neste escopo)
- Retomar de onde parou (pergunta ao abrir, sessão no backend, `?resumeStep=`).
- Botão **Anterior** e toque numa conta do mapa para voltar.
- Mapa do terço, cronômetro, progresso (selo "Continuar · 5/20" na lista).
- A lista (`RosaryHome`) já mostra o dia ao lado de cada terço tradicional (`ROSARY_DAYS`).
- **Vários terços além dos 4 tradicionais:** Sete Dores, Coroa das Lágrimas, São Miguel, São Bento,
  Espírito Santo, Misericórdia, Sagrado Coração, Via Sacra… (`rosaryList.ts`).

### 10.2 M4.1 — Mistério do dia (sem ofuscar os outros terços)

**Comportamento**
- Na tela de Terços (`RosaryHome`), no topo da lista, um cartão **"Hoje · Mistérios Dolorosos"** com o
  dia da semana e o botão **"Rezar o de hoje"** (abre `/oratio/rosary/<slug>`). Se já há progresso
  salvo nesse terço, o botão vira "Continuar" (reaproveita o progresso que a tela já carrega).
- **A lista completa continua exatamente como está, na mesma ordem, com todos os terços.** O de hoje
  ganha só um selo discreto **"Hoje"** no próprio cartão. Nada é escondido, reordenado nem diminuído:
  a sugestão é um atalho, não um filtro.
- O cartão "Hoje" **some durante a busca** (quem está procurando outro terço não é atrapalhado).
- Mapa dia → terço, **o mesmo que o app já exibe** em `ROSARY_DAYS`:

| Dia | Terço sugerido |
|---|---|
| Segunda, Sábado | Mistérios Gozosos |
| Terça, Sexta | Mistérios Dolorosos |
| Quarta, Domingo | Mistérios Gloriosos |
| Quinta | Mistérios Luminosos |

- Os demais terços (Sete Dores, São Miguel, São Bento, Misericórdia etc.) **não têm dia fixo**, então
  não entram na sugestão; seguem na lista como hoje. Via Sacra (sexta e Quaresma) também não vira
  sugestão automática.
- Usa a data do aparelho (fuso do usuário). Se o terço sugerido não existir no catálogo, o cartão
  simplesmente não aparece.
- Visitante vê o cartão normalmente (o terço é aberto a visitante).

**Fonte do conteúdo (`RULES.md` §3).** O mapa é a distribuição tradicional da carta apostólica
*Rosarium Virginis Mariae* (n. 38), tal como a Santa Sé a publica em [Os Mistérios do Santo Rosário
(vatican.va)](https://www.vatican.va/special/rosary/documents/misteri_po.html) e a CNBB em
[A oração do Rosário](https://www.cnbb.org.br/a-oracao-do-rosario/). **Nuance a respeitar:** o próprio
n. 38 diz que a indicação é flexível e não limita a liberdade de escolha na oração pessoal e
comunitária; por isso o texto do cartão é **"sugerido para hoje"**, nunca "obrigatório", e a pessoa pode
rezar qualquer outro. O texto de New Advent diverge ("terça e quinta") do texto do Vaticano ("terça e
sexta"); vale o do Vaticano. Nenhum texto devocional novo é escrito: só se reaproveita `ROSARY_DAYS`.

**Implementação (prevista)**
- `src/utils/rosaryDays.ts`: `ROSARY_OF_WEEKDAY` (0–6 → slug) + `rosaryOfTheDay(date)`; teste que
  garante coerência com os rótulos de `ROSARY_DAYS`.
- `RosaryHome.tsx` / `.module.css`: cartão "Hoje" + selo; mobile primeiro (360 a 1280 px, claro e
  escuro), sem `position:fixed`.
- Testes: cada dia da semana → terço certo; selo só no terço de hoje; lista inalterada; some ao buscar;
  botão leva à rota; "Continuar" quando há progresso.

### 10.3 M4.2 — Tela acesa enquanto reza

**Comportamento (decisão do Lucas: sem botão, simplesmente não apaga)**
- Ao entrar num terço (`RosaryPage`), o app pede ao aparelho para **não apagar a tela** (Screen Wake
  Lock API) e a mantém enquanto a pessoa estiver na tela do terço. **Não há botão nem opção na tela.**
- **Reaquisição:** o navegador solta a trava quando o app vai para segundo plano; ao voltar
  (`visibilitychange`), o app pede de novo. A trava é **liberada** ao sair do terço e ao concluir.
- **Sem suporte** do navegador, ou **falha ao pedir** (economia de energia, bateria baixa): silêncio,
  nada na tela e nenhum erro.
- Não grava nada no aparelho (sem `localStorage`).

**Limites honestos**
- **Android (Chrome):** funciona.
- **iPhone, no Safari:** funciona (iOS 16.4+).
- **iPhone, app instalado na tela inicial (PWA):** só funciona a partir do **iOS 18.4**; antes disso o
  sistema ignora o pedido (bug do WebKit corrigido nessa versão, nas
  [notas do Safari 18.4](https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes.md)).
  Em iPhone mais antigo, instalado, a tela ainda pode apagar.
- Gasta mais bateria enquanto a tela fica acesa; por isso a liberação ao sair. Sem botão, quem quiser a
  tela apagando de novo só sai do terço.
- Não faz vibração nem mantém nada rodando com a tela apagada.

**Implementação (prevista)**
- `src/hooks/useWakeLock.ts` (`useWakeLock(active)`): pede, reaquista no `visibilitychange`, libera no
  desmonte; ignora em silêncio se não houver suporte ou se o pedido falhar.
- `RosaryPage.tsx`: só chama o hook, ativo quando o terço carregou. **Nenhuma mudança visual.**
- Testes: pede a trava ao montar; libera ao desmontar; reaquista ao voltar à aba; sem API não lança
  erro; pedido rejeitado não lança erro.

### 10.4 Critérios de aceite (BDD)
- [ ] **Dado** uma terça-feira, **quando** abro Terços, **então** vejo "Hoje · Mistérios Dolorosos" com "Rezar o de hoje".
- [ ] **Dado** esse cartão, **quando** toco em "Rezar o de hoje", **então** abro `/oratio/rosary/dolorosos`.
- [ ] **Dado** qualquer dia, **quando** abro Terços, **então** **todos** os terços continuam na lista, na mesma ordem, e só o de hoje tem o selo "Hoje".
- [ ] **Dado** que busco "São Miguel", **quando** a lista filtra, **então** o cartão "Hoje" some.
- [ ] **Dado** um terço sem dia fixo (ex.: Sete Dores), **quando** abro Terços em qualquer dia, **então** ele não ganha selo nem vira sugestão.
- [ ] **Dado** progresso salvo no terço de hoje, **quando** vejo o cartão, **então** o botão diz "Continuar".
- [ ] **Dado** que abro um terço, **quando** ele carrega, **então** a tela é mantida acesa, sem nenhum botão novo na tela.
- [ ] **Dado** que saio do terço, **quando** isso acontece, **então** a trava é liberada.
- [ ] **Dado** que o app volta do segundo plano, **quando** a aba fica visível, **então** a trava é pedida de novo.
- [ ] **Dado** um navegador sem a API (ou pedido recusado), **quando** abro o terço, **então** nada muda na tela e não há erro.

### 10.5 Checklist
- [x] `rosaryOfTheDay` + mapa + teste de coerência com `ROSARY_DAYS`
- [x] Cartão "Hoje" + selo na lista (`RosaryHome`), mobile 360–1280, claro/escuro
- [x] `useWakeLock` + testes
- [x] `RosaryPage` usa o hook (sem botão, sem mudança visual)
- [ ] Prints (mobile e desktop) e teste manual no iPhone/Android
- [x] `docs/ARCHITECTURE.md`: seção do Terço atualizada
- [x] Sem chave nova de `localStorage`, sem rota nova, sem dependência nova

### 10.6 Ideias de Terço que **não** foram aprovadas (ficam fora até você pedir)
Toque grande/vibração, intenção do terço, meditação por mistério, modo resposta, tela final, estatísticas
de hábito, tema escuro de oração, terço offline.

---

## Como este documento é usado

1. Você manda a próxima feature/melhoria (ou escolhe um ID daqui: "executa o C1").
2. Eu abro uma seção de detalhamento do item (spec + critérios BDD + checklist) **neste arquivo**,
   te mostro, e só então implemento, numa branch a partir da `develop`.
3. Ao terminar: marco o item `[x]` aqui, atualizo `docs/ARCHITECTURE.md` se o comportamento mudou,
   mostro prints/testes e peço seu ok antes de mandar pra `develop` e abrir o PR pra `main`.
4. Item novo que você mandar entra nas seções 3 ou 4 com um ID novo e na ordem das ondas (seção 5).
