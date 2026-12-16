/*
Troca de versão do PWA — quem decide é a pessoa.

COMO ERA: o `install` do sw.js chamava `skipWaiting()` sozinho e o main.tsx
recarregava a página em todo `controllerchange`. O `confirm()` era cosmético:
mesmo cancelando, a página recarregava e quem estava no meio de um formulário
perdia o que digitou.

COMO É: a versão nova instala e FICA em `waiting`. Este módulo avisa a UI
(<UpdateBanner/>), e só quando a pessoa toca em "Atualizar" manda o
`SKIP_WAITING` e recarrega. `localStorage` não é tocado, então ninguém é
deslogado.

Um PWA instalado quase nunca faz um load completo: o sistema o suspende e o
reabre. Por isso, além do que o navegador já faz, procuramos versão nova ao
voltar pra frente (`visibilitychange`) e de hora em hora.
*/

type Listener = (ready: boolean) => void

let registration: ServiceWorkerRegistration | null = null
let listener: Listener | null = null
let applying = false
/* Outra aba aplicou a atualização: esta continua com o JS antigo sob o SW novo. */
let replacedElsewhere = false

/* Há versão nova instalada, esperando pra entrar? */
function isUpdateReady(reg: ServiceWorkerRegistration): boolean {
  if (replacedElsewhere) return true

  /*
  `reg.active` junto de `reg.waiting` distingue "versão nova esperando" de
  "primeira instalação": numa instalação limpa não há worker ativo, o novo
  assume direto e `waiting` nunca fica preenchido. Usamos `reg.active` e não
  `navigator.serviceWorker.controller` porque o `controller` também é nulo
  numa recarga forçada ou no primeiro load depois do registro — casos em que
  existe versão esperando e o aviso não apareceria.
  */
  return Boolean(reg.waiting && reg.active)
}

function notify() {
  if (registration && listener) listener(isUpdateReady(registration))
}

/* A UI se inscreve aqui. Devolve a função de cancelar a inscrição. */
export function onUpdateReady(fn: Listener): () => void {
  listener = fn
  notify()
  return () => {
    if (listener === fn) listener = null
  }
}

/*
Aplica a versão nova: manda o worker em espera assumir e recarrega no lugar
(mesma URL, mesma sessão). É o ÚNICO ponto que recarrega por causa de
atualização — o `controllerchange` do primeiro install não recarrega mais.
*/
export function applyUpdate(): void {
  if (applying) return
  applying = true

  const waiting = registration?.waiting

  if (!waiting) {
    window.location.reload()
    return
  }

  /*
  Se o `controllerchange` não vier (worker travado, navegador exótico), recarrega
  mesmo assim — sem isso o botão ficaria girando pra sempre.
  */
  const fallback = window.setTimeout(() => window.location.reload(), 3000)

  navigator.serviceWorker.addEventListener(
    "controllerchange",
    () => {
      window.clearTimeout(fallback)
      window.location.reload()
    },
    { once: true }
  )

  waiting.postMessage({ type: "SKIP_WAITING" })
}

function start() {
  /*
  Várias abas abertas: o SKIP_WAITING de uma aba troca o worker de TODAS. As
  outras ficam com o JS antigo sob o SW novo (o cache velho já foi apagado), e
  um chunk lazy de hash antigo daria 404. Aqui elas passam a mostrar o mesmo
  banner — o botão recarrega direto — sem recarregar à força no meio do uso.
  Só vale se já havia worker controlando: na primeira instalação o `claim()`
  também dispara `controllerchange` e não há nada pra atualizar.
  */
  const hadController = Boolean(navigator.serviceWorker.controller)

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || applying) return
    replacedElsewhere = true
    notify()
  })

  /*
  `updateViaCache: "none"`: o navegador NÃO pode servir o /sw.js do cache HTTP
  ao procurar versão nova. Sem isso, um Cache-Control generoso na hospedagem
  faz o `update()` reler a cópia velha e concluir que nada mudou.
  */
  navigator.serviceWorker
    .register("/sw.js", { updateViaCache: "none" })
    .then((reg) => {
      registration = reg
      notify()

      reg.addEventListener("updatefound", () => {
        const incoming = reg.installing
        if (!incoming) return
        incoming.addEventListener("statechange", () => {
          if (incoming.state === "installed") notify()
        })
      })

      /* Worker que já esperava quando o app abriu: nenhum evento vai cair por ele. */
      reg.waiting?.addEventListener("statechange", notify)

      /*
      `notify()` depois do `update()`, e não só no `updatefound`: o evento só
      dispara quando um worker COMEÇA a instalar agora. Se a versão nova instalou
      numa sessão anterior e ficou em `waiting`, nenhum evento cai mais.
      */
      const check = () => {
        reg.update().then(notify).catch(() => {})
      }

      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") check()
      })

      window.setInterval(check, 60 * 60 * 1000)
    })
    .catch((error) => {
      /* Sem service worker o app funciona — perde offline e push, não a tela. */
      console.error("Erro ao registrar Service Worker:", error)
    })
}

/* Registra o worker e passa a vigiar versões novas. */
export function watchForUpdates(): void {
  if (!("serviceWorker" in navigator)) return

  if (document.readyState === "complete") start()
  else window.addEventListener("load", start, { once: true })
}

/* Só pra testes: zera o estado do módulo entre um caso e outro. */
export function __resetForTests(): void {
  registration = null
  listener = null
  applying = false
  replacedElsewhere = false
}
