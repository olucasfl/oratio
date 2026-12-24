import { useEffect } from "react"

/*
 Mantém a tela acesa enquanto `active` for verdadeiro (Screen Wake Lock API).
 - O navegador solta a trava sozinho quando a aba vai para segundo plano: ao
   voltar (`visibilitychange`), pedimos de novo.
 - Libera no desmonte (ao sair da tela).
 - Sem suporte ou pedido recusado (economia de bateria etc.): silêncio. Quem usa
   não precisa tratar nada, e nada é mostrado ao usuário.
 No iPhone: Safari 16.4+; app instalado na tela inicial só a partir do iOS 18.4.
*/
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return

    let sentinel: WakeLockSentinel | null = null
    let cancelled = false

    async function acquire() {
      try {
        const s = await navigator.wakeLock.request("screen")
        if (cancelled) {
          void s.release().catch(() => {})
          return
        }
        sentinel = s
      } catch {
        // recusado ou indisponível: segue sem trava
      }
    }

    function onVisibility() {
      if (document.visibilityState === "visible" && (!sentinel || sentinel.released)) {
        void acquire()
      }
    }

    void acquire()
    document.addEventListener("visibilitychange", onVisibility)

    return () => {
      cancelled = true
      document.removeEventListener("visibilitychange", onVisibility)
      void sentinel?.release().catch(() => {})
      sentinel = null
    }
  }, [active])
}
