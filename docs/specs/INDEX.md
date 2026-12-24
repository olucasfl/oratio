# Índice de specs — Oratio Web

Mapa único de `spec ↔ plano ↔ checklist ↔ status`. **Este arquivo é a fonte da verdade sobre o
que existe**; não confie em adivinhar nome de arquivo. Quem fecha uma fase atualiza esta tabela
no mesmo commit — e `/docs-sync` confere se ela bate com a realidade.

| Feature | Spec | Plano | Checklist | Backend pareado | Status |
|---|---|---|---|---|---|
| Cobertura de testes + lint | `specs/cobertura-testes.md` | `tasks/plan.md` | (no próprio plano) | n/a | ⚠️ **parcial** — cobertura ✅, lint ❌ (47 problemas / 26 erros, medido 2026-09-08) |
| Bíblia de Estudo | — *(não precisa: já entregue)* | `tasks/biblia-plan.md` | `tasks/biblia-todo.md` | `oratio-api/docs/tasks/biblia-*.md` | ✅ **em produção** (F1–F9 na `main`) |
| Perfis de resposta do VoxAI | — *(não precisa: já entregue)* | `tasks/vox-profiles.md` (ponteiro) | `tasks/vox-profiles-todo.md` | `oratio-api/docs/tasks/vox-profiles-plan.md` (mestre) | ✅ **em produção** (F1–F4 na `main`; backend idem) |
| Reformulação das notificações | — | `tasks/notifications.md` (ponteiro) | — | `oratio-api/docs/tasks/notifications-*.md` (mestre) | ✅ concluída |
| Biografias do Santo do Dia | — | `tasks/santos-plan.md` | `tasks/santos-todo.md` | n/a | ✅ concluída (20/out–13/dez) |
| Entrar com Google | `specs/login-google.md` (ponteiro) | `tasks/login-google-todo.md` | — | `oratio-api/docs/specs/login-google.md` (mestre) | 🚧 **Fases A–E na `develop`** (Fase D CSP mergeada `946cfac`; Fase E 2026-09-09: `loginWithGoogle` não persiste, `/register` bloqueia conta existente, toast de auto-ligação, `disabled` no botão, exclusão de conta só-Google, aviso "Defina uma senha" no Perfil). **✅ BUG-E1 corrigido** (balão "Defina uma senha" via `<Portal/>`, commit `23b0d78`, na `develop` pelo merge `4401808`) **e verificado nas 3 configurações no Checkpoint E (2026-09-10, os 7 cenários OK).** **Sem bloqueio de código pra `main`** — env vars no Render + Vercel **feitas** (2026-09-14); falta: publicar o app OAuth (depois da `main` no ar) + verificação pós-deploy da CSP + smoke iPhone PWA. |
| Boas-vindas (guia de primeira entrada) | `specs/boas-vindas.md` (ponteiro) | — *(sem plano: mudança pequena)* | — | `oratio-api/docs/specs/boas-vindas.md` (mestre) | 🚧 **na `develop` dos dois repos** (2026-09-10) — **`main` não tem nada**. Guia de 3 páginas na 1ª entrada (senha e Google), 1x só. Rota `/oratio/boas-vindas` tela cheia (fora de bottom nav), `WelcomeGuide` (3 páginas, progresso, sem pular/sair) — **animado desde 2026-09-10**: texto que se digita (`useTypewriter.ts`, espelha o Vox), transição real entre páginas, ícone com movimento próprio, tocar completa o texto e arrastar avança; `prefers-reduced-motion` = texto inteiro e instantâneo, camada da página que sai nem monta. **Cada tela é um capítulo (2026-09-10):** título + 1 linha de introdução + lista de 3–4 recursos (ícone `lucide` + nome + meia linha), tudo do app e com rota — Oração diária / Caminhos / Estudo e conversa; a lista é `<ul>/<li>` inteira no DOM desde o início, com cópia `.srOnly`; cabe em 375×667 sem rolar. `WelcomeGate` no shell redireciona por `showWelcome` do `GET /users/me` — **reavalia a cada troca de rota** (2026-09-10: cadastro por senha caía na Home porque o efeito só rodava no boot), o `checked` ref só é marcado depois dos termos aceitos (2026-09-14: o consentimento tem precedência — enquanto `legalTermsAccepted !== true` o `WelcomeGate` não redireciona nem se gasta). `welcomeService.markWelcomeSeen` → `POST /users/me/welcome-seen`. Sem `localStorage`, sem rota nova de auth. 11 testes (3 `WelcomeGate` + 8 `WelcomeGuide`, com os itens de cada capítulo). **Backend na `develop` do `oratio-api`** (`welcomeSeenAt` + `showWelcome` + rota idempotente). Coluna + backfill **aplicados em produção** (2026-09-14, `oratio-api/prisma/db-scripts/2026-09-10-boas-vindas.sql`). Falta o teste manual na tela + promoção pra `main`. |
| Admin: método de entrada | `specs/admin-provedor.md` (ponteiro) | — *(sem plano: mudança pequena)* | — | `oratio-api/docs/specs/admin-provedor.md` (mestre) | 🚧 **na `develop` dos dois repos** (2026-09-10) — **`main` não tem nada**. Ver/filtrar cada usuário no painel admin por Oratio (e-mail+senha) × Google × ambos, **só leitura**. `adminService`: `AdminFilters.provider` + `hasPassword`/`authProviders` em `AdminUser`. `AdminFilterSheet`: grupo de chips "Entrada" (Todos / Só Oratio / Só Google / Ambos). `AdminPanel`: `filterProvider` no mesmo desenho de `filterRole` (contagem, summary, limpar); ícones `Mail`/`Chrome` na listagem e no modal + `AlertTriangle` pra conta sem método (anomalia). **Backend** (`oratio-api` develop): `select` + `where` novos em `getAllUsers`/`getUserDetail`, hash descartado. Sem schema, sem `db push`, sem rota/dependência nova. Falta teste manual no painel + promoção pra `main`. |
| Prova de identidade (reautenticação p/ operações sensíveis) | `specs/prova-identidade.md` (ponteiro) | — *(sem plano: mudança pequena)* | — | `oratio-api/docs/specs/prova-identidade.md` (mestre) | 🚧 **na `develop`** (2026-09-10) — spawned do teste da Fase E. O app tratava a senha como prova única → (1) não dava pra excluir conta com o Google se você tem senha (LGPD), (2) não havia "esqueci minha senha atual" dentro do app. **Frontend:** `DeleteAccountModal` em 3 modos (só senha / só Google / os dois com link "Não lembro minha senha" → botão Google) + `hasGoogle` no `profileService`/`Profile`; link "Não lembro minha senha atual" no `ChangePasswordModal` → `forgotPassword(email)` + confirmação deixando claro que o reset se conclui pelo e-mail, fora do app (rota pública reusada, **sem rota nova**). **Backend** (`oratio-api` develop): `assertFreshProof` + `hasGoogle` no `GET /users/me` + 2 testes. Sem schema, sem `db push`. Falta: teste manual na tela + promoção pra `main`. |
| Consentimento de privacidade (LGPD) | `specs/consentimento-privacidade.md` | — | `tasks/consentimento-legal-todo.md` | `oratio-api/docs/specs/consentimento-privacidade.md` (mestre) | 🚧 **na `develop` dos dois repos** (merge `ba706e0`, 2026-09-11) — **`main` não tem nada**. Colunas aplicadas em produção sem backfill (2026-09-14). Política §8 corrigida em-place na versão `2026-09-11` (retenção real dos registros de acesso, `ad12c93`, 2026-09-14). Falta: `/review-pr` (item 6 do checklist, nunca rodado) + QA na tela + promoção pra `main`. Desenho original: Mecanismo de consentimento a **dois** documentos (Termos de Uso + Política de Privacidade, aceitos juntos): 4 portas (cadastro por senha, cadastro por Google, login por Google, já logado — `LegalTermsGate`), tela reusável `LegalConsentGate` (duas caixas independentes, ambas desmarcadas por padrão, ambas obrigatórias — modelo Google, sem pré-marcação), rotas novas `/termos-de-uso` e `/politica-de-privacidade` (públicas) e `/oratio/consentimento` (protegida), reúso do `DeleteAccountModal`. **Texto já existe e já foi aprovado** — `docs/legal/2026-09-11-{termos-de-uso,politica-de-privacidade}.md`, não é mais placeholder. Correção desta revisão: o app não guarda "intenções de oração" (`Prayer`/`GeneralPrayer` são catálogo sem `userId`) — o dado sensível real é `Message.content`, `BibleMark.note`, `QuaresmaMichaelPenance.content`, registros de prática devocional e a própria existência da conta. Backend: `User.legalTermsAcceptedAt`/`legalTermsVersion` (renomeado de `privacy*`, um par cobre os dois documentos), `CreateUserDto.legalTermsAccepted` obrigatório, `POST /users/me/legal-terms-accepted`. **Bloqueada por** `oratio-api/docs/specs/vox-protocolo-crise.md` (ver "Dívidas conhecidas") antes de publicar os Termos. |
| Calendário da liturgia + contas do Terço | `specs/liturgia-calendario-contas-terco.md` | — *(mudança pequena)* | — | n/a | 🚧 **implementada na branch `feat/liturgia-calendario-terco-contas`** (2026-12-16, a partir da `main`) — falta QA na tela + review + PR. Calendário em folha com mês em grade na Home (qualquer data, 2000–2100), erros "sem liturgia" × "falha de rede" tratados, e contas do Terço clicáveis. |
| Novo design ("Missal iluminado") | `specs/novo-design.md` | `tasks/novo-design-plan.md` | `tasks/novo-design-todo.md` | n/a (só frontend) | 🚧 **em implementação** — branch `feat/novo-design-abas`; Fases 0–7 feitas, falta QA (Fase 8); Pote removido |
| Latim nas orações (PT ⇄ LA) | `specs/latim.md` | `tasks/latim-plan.md` | (no próprio plano) | possivelmente (Decisão 1) | 📝 **rascunho** (2026-12-18) — inventário feito; Fase 0 (auditoria do português) aberta; **nenhum latim escrito** (só de fonte oficial, 2 fontes, "aceito"). |
| Bíblia em latim (Vulgata Clementina ⇄ Figueiredo/Ave-Maria) | `specs/biblia-latim.md` | — | — | n/a | ✅ **implementada** na branch `feat/biblia-latim` (2026-12-19, "aceito" do Lucas): seletor PT/LA no capítulo + folha "Ver em latim" (comparar 3 versões). |
| Novas features e melhorias (planejamento) | — | `tasks/novas-features-e-melhorias.md` | (na seção 9 do próprio plano) | `oratio-api/docs/specs/vox-guia.md` (a criar, Fase 3 do Vox) | 📝 **planejamento** (2026-12-24) — documento único com melhorias e features novas, em ondas; cada item é detalhado e executado a partir dele. Primeiro detalhado: M1 Vox, o guia do app (links, barra de volta, mapa do app). Nenhum código ainda. |

## Dívidas conhecidas (medidas em 2026-09-04)

Não são specs; são gaps reais que a auditoria encontrou e que precisam de dono.

- **Fase Lint em aberto.** `npx eslint .` → 47 problemas (26 erros / 21 avisos), medido em
  2026-09-08 (baseline da spec: 148 = 128/20). O backlog recuou bastante, mas "0 erros" ainda não
  foi atingido. `tasks/plan.md` L2–L11 registram o que falta.
- ~~**Serviços da Bíblia sem cobertura.**~~ ✅ Resolvido em 2026-09-04: os dois foram a **100%**
  (29 testes novos). Ver `tasks/plan.md`, Tarefa 1-bis.
- ~~**`CollectionDetail.test.tsx` sem asserção de visitante.**~~ ✅ Resolvido em 2026-09-04. A
  tela redireciona visitante para `/oratio/biblia` em vez de abrir o `GuestGateModal` — o teste
  agora prova o redirect **e** que a coleção nunca é pedida ao backend antes dele.
- ~~**`useLiturgy.ts` com URL de produção hardcodada.**~~ ✅ Resolvido em 2026-09-04: passa pelo
  `liturgiaService` → `api.ts` → `VITE_API_URL`. Dev local deixa de bater em produção.
- **Protocolo de crise do Vox — instrução feita, comportamento não provado.** Os Termos de Uso
  (`docs/legal/2026-09-11-termos-de-uso.md` §4) prometem que o Vox encaminha quem está em
  crise/ideação suicida para CVV 188/`cvv.org.br`/SAMU 192. O bloco `## Crise aguda` já está em
  `VOX_IDENTITY` na `develop` do `oratio-api` (`fc6f2e9`, texto aceito por Lucas); os 6 critérios
  de `oratio-api/docs/specs/vox-protocolo-crise.md` seguem abertos até uma chamada real ao modelo.
- ~~**`ARCHITECTURE.md` deste repo ainda cita `guestAllowedPrefixes`**~~ ✅ Resolvido em
  2026-09-14 (`/docs-sync`): §3 e §7 descrevem o roteamento declarativo real (rota fora de
  `<ProtectedRoute>` + `isLoggedIn()`/`GuestGateModal`); o `ac-reviewer` também parou de pedir a
  lista.
- **Dívidas que a Política de Privacidade declarava como fato** (achado ao escrever
  `consentimento-privacidade.md`, 2026-09-11) — detalhe no `oratio-api/docs/specs/INDEX.md`:
  - ~~Remover `RefreshSession.location`~~ ✅ 2026-09-14: a Política §8 passou a declarar a
    localização aproximada e a finalidade dela; a coluna fica.
  - ~~Job de limpeza de sessões expiradas~~ ✅ 2026-09-14: resolvido reescrevendo a frase da §8
    (registros de acesso ficam enquanto a conta existir), não criando job.
  - Exclusão de contas sem acesso por 24 meses, com aviso por e-mail antes — nada disso existe.
    **Aberta**; não bloqueia o lançamento.
- **Aviso "Defina uma senha" volta a cada login** (achado do `/review-pr` da subida, 2026-09-14,
  registrado como dívida por decisão de Lucas). `set_password_hint_last` (`Profile.tsx`) não está
  no `KEEP_ON_LOGOUT` de `api.ts`, então o intervalo de 7 dias recomeça a cada logout de conta
  só-Google. Corrigir exige decidir a chave contra o `KEEP_ON_LOGOUT` (`RULES.md` §4).

## Legenda de status

| Status | Significa |
|---|---|
| 📝 rascunho | spec escrita, ainda não aprovada pelo humano |
| ✅ aprovada | aprovada, implementação não começou |
| 🚧 em andamento | tem plano e checklist abertos em `docs/tasks/` |
| ✅ implementada | todos os critérios de aceite verificados por `/qa-verify` |
| 🗑️ obsoleta | superada por outra spec — diga qual |

## Como usar

- **Feature nova:** `/criar-spec <nome>` → gera `specs/<nome>.md` a partir de `_template.md` e
  adiciona a linha aqui.
- **Implementar:** `/implement-story specs/<nome>.md`.
- **Provar que está pronto:** `/qa-verify specs/<nome>.md` — critério a critério, com evidência.
- **Requisito mudou:** edite **só a spec** e rode `/spec-sync specs/<nome>.md`. O agente compara
  desejado × implementado × testes e reporta a divergência. Não reexplique o contexto em conversa
  nova — a spec é o único lugar onde "o que deveria acontecer" está escrito.

## Por que não há spec para as features existentes

Todas as features desta tabela foram construídas direto no par plano+checklist, sem spec — e
**não vale a pena escrever spec retroativa para elas**. Spec é contrato antes do código: quando o
código já existe e funciona, o que sobra é documentação, e isso o `docs/ARCHITECTURE.md` já faz.
Um terceiro arquivo dizendo o mesmo só cria mais uma coisa para manter em sincronia.

O template e os comandos (`/criar-spec`, `/qa-verify`, `/spec-sync`) valem para a **próxima**
feature — a que ainda não existe. Aí a spec é contrato de verdade, e mudar um requisito vira
editar um arquivo em vez de reexplicar contexto numa conversa nova.
