# Checklist: novo design do Oratio

> Plano: `docs/tasks/novo-design-plan.md` · Spec: `docs/specs/novo-design.md`
> Regras: um commit por tarefa, com o porquê; marcar `[x]` aqui **no mesmo commit**. Nunca na `main`/`develop`.
> Loop por tarefa: `npx vitest run <arquivo>` → `npx vitest run` → `npx tsc -b --noEmit` → `npx eslint <arquivos>` → `npm run test:cov` → `npm run build`.

## Fase 0 — Preparação
- [x] 0.1 Decisões da §6 respondidas (2026-12-17); spec segue "rascunho" até o fim da Fase 1
- [x] 0.2 `git cherry-pick 894b272` (logos em `public/brand/`, `scripts/brand/`, `docs/brand/`)
- [x] 0.3 Linha de base (main @ 5a0db59): testes 1056 ok · 16 falhas já existentes, todas em `src/pages/Pote/*` (jogo depois removido) · eslint 47 (26 erros/21 avisos) · build ok, maior chunk `bibliaService` 5,44 MB, `index` 268 kB, `Home` 78 kB
- [ ] 0.4 Capturas "antes" (Playwright, 390/820/1440) das telas: Login, Consentimento, Boas-vindas, Home, Menu, Perfil

## Fase 1 — Fundação
- [x] 1.1 Tokens novos em `variables.css` (cores, raios, espaçamento, movimento)
- [x] 1.2 `motion.css` (keyframes unificados + movimento reduzido global) importado em `main.tsx`
- [x] 1.3 Fontes: Cormorant 700 + itálico no `index.html` (conferir que o host não muda; CSP intacta)
- [x] 1.4 `useBreakpoint` + teste
- [x] 1.5 Conjunto de ícones duotone atrás da API atual do `Icon` + teste de fallback
- [x] 1.6 `<Logo/>` + teste da variante `auto`
- [x] 1.7 `AppShell` (barra de baixo / trilho / menu lateral) como rota de layout + testes por modo
- [x] 1.8 Migrar páginas para o shell, **uma por commit** (remover `BottomNavbar`/`MenuDrawer` locais):
  - [x] Home · [x] Prayers · [x] PrayersCategories · [x] CategoryPrayers · [x] RosaryHome · [x] RosaryPage (imersiva: sem barra, de propósito)
  - [x] ConsecrationHome · [x] ConsecrationDay (imersiva) · [x] ConsecrationFinal · [x] Quaresma · [x] QuaresmaDia (imersiva)
  - [x] Confissão · [x] Catecismo (erro do PDF com ErrorState + tentar de novo) · [x] Vox (layout próprio com histórico) · [x] Profile · [x] LiturgiaFull · [x] Biblia (casca) · [x] demais (nenhuma página importa mais BottomNavbar/MenuDrawer) (`grep -rl "<BottomNavbar" src/pages`)

## Fase 2 — Transições, carregamento e erros
- [x] 2.1 `PageTransition` (fade por rota; View Transitions API fica para depois, sem dependência)
- [x] 2.2 `Suspense` com esqueleto por rota; remover `.oratio-loading`
- [~] 2.3 Kit de esqueletos (`SkeletonCard/Text/Liturgy/List`)
- [ ] 2.4 `RosaryBeadsLoader`, `VoxTyping`, spinner de botão
- [x] 2.5 `ErrorState` (rede, servidor, sessão, não encontrado, vazio) + testes
- [~] 2.6 Erro por bloco na Home: liturgia já tem erro + tentar de novo; santo/frase/continue refeitos na Fase 4.8
- [ ] 2.7 Erro por bloco: Perfil, Orações, Consagração, Vox, Admin
- [x] 2.8 Entrada animada: modais (Confirm, Alert, GuestGate, Prompt); FlashToast, OfflineBanner e UpdateBanner já tinham
- [x] 2.9 Formulários: Login com erro `role=alert` e botão travado ao enviar; Register já usa AlertModal e trava o envio (modais de conta ficam para a Fase 6)
- [x] 2.10 Redirecionamentos sem piscar: AdminRoute com esqueleto; sessão que expira vai a `/login?expirou=1` com aviso no Login
- [x] 2.11 Tela "Página não encontrada" (se aprovada) e `ErrorBoundary` re-estilizado
- [ ] **Checkpoint 2:** rede cortada + API falhando → nenhuma tela em branco ou presa em spinner

## Fase 3 — Porta de entrada
- [x] 3.1 Splash: já usa o PNG oficial, animação e barra de carregamento; mantida (sem mudança necessária)
- [x] 3.2 Login (celular + PC dividido) · [x] 3.3 Register · [x] 3.4 Consentimento (celular: folha creme; PC: cartão central)
- [x] 3.5 Boas-vindas — 6 páginas do canvas (textos do canvas, aprovados pelo Lucas em 2026-12-17; sem Pote e sem Quaresma, que estão fora do app; segue só para frente, sem "Pular")
- [x] 3.6 Verificar e-mail (BrandScreen) · [x] 3.7 Termos de Uso · [x] 3.8 Política de Privacidade (cabeçalho vinho, tipografia do canvas; conferidos 390/1280)

## Fase 4 — Home
- [x] 4.1 Cabeçalho, saudação e sequência · [x] 4.2 Frase do dia no alto
- [x] 4.3 Cartão único liturgia + santo na cor do dia (abas, data, "Missa completa" → `/oratio/liturgia-completa`)
- [x] 4.4 Continue (anel da consagração) · [x] 4.5 Bento de atalhos (6 e 12 colunas) com todas as áreas
- [x] 4.6 Layout tablet · [x] 4.7 Layout PC · [x] 4.8 Esqueleto e erro por bloco (liturgia com 'Tentar de novo'; demais blocos somem sem quebrar a tela — conferido com API 500)
- [x] 4.9 Visitante: `GuestGateModal` nas ações com identidade (mesmos casos de hoje)

## Fase 5 — Menu e Perfil
- [x] 5.1 Menu em tela cheia (celular) · [x] 5.2 Painel (tablet) · [x] 5.3 Lateral fixa (PC) (gaveta única, conferida nos 3 tamanhos; entrada animada) · [ ] 5.4 Busca local no menu
- [x] 5.5 Perfil (celular) · [x] 5.6 Perfil (PC, 2 colunas; só prayerStreak) · [ ] 5.7 Itens de admin só para admin

## Fase 6 — Demais telas (casca, tokens, esqueleto, erro; sem mudar texto devocional)
- [x] Orações · [x] Terço/Rosário (mapa por estrutura de passos) · [x] Liturgia completa (calendário na capa) · [x] Consagração (tema azul-petróleo; falta conferir as 3 telas em tablet) · [x] Vox (layout do Canvas; erro com "Copiar pergunta" e "Refazer resposta" feitos; "curtir" depende de endpoint no backend) · [x] Quaresma
- [x] Confissão · [ ] Catecismo · [x] Santo do dia (foto: corrigido filtro `thumb.wikimedia.org`) · Pote (removido do app em 2026-12-17) · [x] Admin (esqueleto e erro com retry já existentes) · [x] Bíblia (leitura, Minha Bíblia, Estante, 10 categorias)
- [ ] `git diff origin/main -- src/data` vazio em todo PR

## Fase 7 — Logos e PWA (**só com aprovação explícita**)
- [x] 7.1 Favicon SVG + PNG · [x] 7.2 `apple-touch-icon` + ícones do `manifest.json` (any + maskable separados)
- [ ] 7.3 `theme-color` claro/escuro · [ ] 7.4 Imagens de abertura do iOS (claro/escuro) por script
- [ ] 7.5 Remover Material Symbols do `index.html` quando nenhum ícone depender dele
- [x] 7.6 só `CACHE_NAME` v28→v29 (mudaram só assets; `APP_VERSION` ficou em v10 de propósito, para não varrer o `localStorage`) + `pwa-cache-guardrail`

## Fase 8 — Qualidade e fechamento
- [x] 8.1 Matriz de tamanhos (320…1920 + paisagem) com escala de fonte máxima
- [~] 8.2 Acessibilidade (axe wcag2a/aa em 15 rotas × 390/1280: 0 violações exceto 1 contraste residual e `meta-viewport` — o zoom está bloqueado de propósito, ver index.html) (foco, contraste AA, alvos 44 px, leitor de tela, movimento reduzido)
- [~] 8.3 Desempenho (3G + CPU 4×: Home pronta em 6,2 s, CLS 0,04, movimento reduzido sem conteúdo oculto; chunk `index` 427 kB vs 268 kB da linha de base por causa de motion/sonner/react-error-boundary — Home 80 kB ≈ 78 kB) (chunks ≤ linha de base, CPU 4×, rede 3G, CLS)
- [x] 8.4 Cobertura 81,99 linhas / 74,94 branches / 74,81 funções (thresholds passam); lint = 26 erros (mesmos de antes, nenhum novo)
- [x] 8.1b Varredura 320/390/768/1024/1440 px em 17 rotas: sem rolagem horizontal e sem acúmulo de alvos < 36 px (2026-12-17)
- [~] 8.5 Playwright (fluxos conferidos por script local: visitante→login, consentimento, boas-vindas 6 pág→Home, 404, gaveta, offline; sem suíte versionada): fluxos da spec + capturas "depois"
- [~] 8.6 `/review-pr` rodado em 2026-12-17 (achados na conversa); `/qa-verify` e Playwright completo ainda não

## Fase 6b — Modo escuro (decisão 5) — ❌ CANCELADO pelo Lucas (2026-12-17): não fazer
- [ ] Tokens escuros + override `data-theme`
- [ ] `useTheme` + chave `ui_theme` (decidir `KEEP_ON_LOGOUT`/varredura)
- [ ] `theme-color` dinâmico e seletor no Perfil
- [ ] Revisão de contraste AA por tela

## Decisões registradas
- [x] 404 logado com redirecionamento · entrega por partes · Boas-vindas aprovada · logos a partir do PNG oficial · modo escuro incluído · Perfil só com `prayerStreak`

## Fase 6c — Administração remodelada
- [x] 6c.1 Barra de abas nova (ícones, fixa, animada) + entrada animada por aba + tokens nos cartões (CSS: trilho lateral no PC, abas no tablet/celular, entrada animada, 6 indicadores em linha; conferido em 390/820/1440)
- [ ] 6c.2 Esqueleto e `ErrorState` por bloco (Visão geral, Usuários, Gráficos, Sistema)
- [ ] 6c.3 Quebrar `AdminPanel.tsx` em um componente por aba (com testes)
- [ ] 6c.4 Layout PC/tablet: trilho lateral + grade de cartões + tabela de usuários
- [ ] 6c.5 Notificações (`AdminNotifications`) no mesmo padrão

## Aprovações do Lucas (2026-12-17)
CSP do `vercel.json` (`upload.wikimedia.org` em `img-src`, `pt.wikipedia.org` em `connect-src`) **aprovada** — verificar na Vercel depois do deploy (Home logada: foto do santo aparece, console sem "Refused to connect"). Dependências `motion`, `sonner`, `react-error-boundary` **aprovadas**.

## Ajuste pós-merge (2026-12-18)
Login, Cadastro e Consentimento no celular (<768 px): formulário **centralizado**, sem faixa vinho dividindo a tela (decisão do Lucas, testou no iPhone). Painel de marca dividido só em tablet e PC (≥768 px).
