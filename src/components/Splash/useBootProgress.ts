import { useCallback, useEffect, useRef, useState } from "react"

/*
 Progresso REAL do boot, em passos com peso. O splash só sai quando todos
 terminam — ou quando o teto de segurança estoura (nunca prende a pessoa).

   boot   (0.30)  startApp(): versão do cache, preload de conta, correção de rota
   fonts  (0.15)  document.fonts.ready (Cinzel & cia. — evita o texto "pulando")
   emblem (0.10)  emblema do splash decodificado
   view   (0.45)  a primeira tela JÁ montou de verdade: chunk lazy resolvido,
                  LegalTermsGate liberado (GET /users/me) — é o <BootReady/>
*/
export type BootStep = "boot" | "fonts" | "emblem" | "view"

const WEIGHT: Record<BootStep, number> = { boot: 0.3, fonts: 0.15, emblem: 0.1, view: 0.45 }
const SAFETY_MS = 10000

function withTimeout<T>(p: Promise<T>, ms: number): Promise<void> {
  return Promise.race([p.then(() => undefined, () => undefined), new Promise<void>((r) => setTimeout(r, ms))])
}

export default function useBootProgress() {
  const [done, setDone] = useState<Record<BootStep, boolean>>({ boot: false, fonts: false, emblem: false, view: false })
  const [forced, setForced] = useState(false)
  const alive = useRef(true)

  const mark = useCallback((step: BootStep) => {
    if (!alive.current) return
    setDone((d) => (d[step] ? d : { ...d, [step]: true }))
  }, [])

  useEffect(() => {
    alive.current = true
    const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts
    void withTimeout(fonts ? fonts.ready : Promise.resolve(), 3000).then(() => mark("fonts"))

    const img = new Image()
    img.src = "/icon-noBack-512.png"
    void withTimeout(img.decode ? img.decode() : Promise.resolve(), 3000).then(() => mark("emblem"))

    const t = setTimeout(() => setForced(true), SAFETY_MS)
    return () => { alive.current = false; clearTimeout(t) }
  }, [mark])

  const steps = Object.keys(WEIGHT) as BootStep[]
  const real = steps.reduce((sum, s) => sum + (done[s] ? WEIGHT[s] : 0), 0)
  const ready = forced || steps.every((s) => done[s])
  return { progress: ready ? 1 : Math.min(real, 0.97), ready, mark }
}
