import { useCallback, useEffect, useRef } from "react"

export const PDF_ZOOM_MIN = 0.4
export const PDF_ZOOM_MAX = 4

const clamp = (z: number) => Math.min(PDF_ZOOM_MAX, Math.max(PDF_ZOOM_MIN, Math.round(z * 100) / 100))

/**
 * Resolução segura p/ o canvas. Navegadores móveis (iOS à frente) limitam o canvas a
 * ~16 milhões de pixels; passando disso a página some ou sai borrada. Em zoom alto
 * reduz o devicePixelRatio só o bastante pra ficar abaixo do limite.
 */
export function safePdfDpr(pageWidth: number | undefined): number {
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1
  if (!pageWidth) return dpr
  const MAX_PIXELS = 12_000_000
  const alturaEstimada = pageWidth * 1.5          // folha em pé (A4/carta ≈ 1,41–1,29)
  const maxDpr = Math.sqrt(MAX_PIXELS / (pageWidth * alturaEstimada))
  return Math.max(1, Math.min(dpr, maxDpr))
}

/**
 * Zoom do visualizador de PDF: botões, pinça com dois dedos (com prévia ao vivo) e
 * toque duplo. O zoom é sempre feito re-renderizando a página na largura nova — nunca
 * esticando o canvas — e mantém o ponto que estava no centro da tela.
 */
export function usePdfZoom(
  viewerRef: React.RefObject<HTMLDivElement | null>,
  zoom: number,
  setZoom: (z: number) => void,
) {
  const zoomRef = useRef(zoom)
  useEffect(() => { zoomRef.current = zoom }, [zoom])
  /* centro da tela, em fração do conteúdo, capturado antes de trocar o zoom */
  const pendente = useRef<{ fx: number; fy: number } | null>(null)

  const capturarCentro = useCallback(() => {
    const el = viewerRef.current
    if (!el || !el.scrollWidth || !el.scrollHeight) return
    pendente.current = {
      fx: (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth,
      fy: (el.scrollTop + el.clientHeight / 2) / el.scrollHeight,
    }
  }, [viewerRef])

  const zoomTo = useCallback((z: number) => {
    const alvo = clamp(z)
    if (alvo === zoomRef.current) return
    capturarCentro()
    setZoom(alvo)
  }, [capturarCentro, setZoom])

  const zoomBy = useCallback((delta: number) => zoomTo(zoomRef.current + delta), [zoomTo])

  /** chame no onRenderSuccess da <Page>: a altura nova já existe, então dá pra recentrar */
  const onRendered = useCallback(() => {
    const el = viewerRef.current
    const p = pendente.current
    if (!el || !p) return
    pendente.current = null
    el.scrollLeft = Math.max(0, p.fx * el.scrollWidth - el.clientWidth / 2)
    el.scrollTop = Math.max(0, p.fy * el.scrollHeight - el.clientHeight / 2)
  }, [viewerRef])

  useEffect(() => {
    const el = viewerRef.current
    if (!el) return

    let dist0 = 0
    let escala = 1
    let alvoEl: HTMLElement | null = null
    let ultimoToque = 0
    let origem: { x: number; y: number } | null = null

    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    const alvo = () => (el.firstElementChild as HTMLElement | null)

    const start = (e: TouchEvent) => {
      origem = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
      if (e.touches.length === 2) {
        dist0 = dist(e.touches)
        escala = 1
        alvoEl = alvo()
        if (alvoEl) {
          // prévia ao vivo ancorada no centro da tela
          const cx = el.scrollLeft + el.clientWidth / 2 - alvoEl.offsetLeft
          const cy = el.scrollTop + el.clientHeight / 2 - alvoEl.offsetTop
          alvoEl.style.transformOrigin = `${cx}px ${cy}px`
          alvoEl.style.willChange = "transform"
        }
      }
    }
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !dist0) return
      e.preventDefault()
      const z = zoomRef.current
      escala = clamp(z * (dist(e.touches) / dist0)) / z
      if (alvoEl) alvoEl.style.transform = `scale(${escala})`
    }
    const end = (e: TouchEvent) => {
      if (dist0 && e.touches.length < 2) {
        const final = escala
        dist0 = 0
        escala = 1
        if (alvoEl) { alvoEl.style.transform = ""; alvoEl.style.willChange = ""; alvoEl = null }
        if (Math.abs(final - 1) > 0.03) zoomTo(zoomRef.current * final)
        return
      }
      // toque duplo (um dedo): alterna 100% ↔ 200%
      const t = e.changedTouches[0]
      const foiArraste = !origem || !t || Math.hypot(t.clientX - origem.x, t.clientY - origem.y) > 10
      if (e.touches.length === 0 && e.changedTouches.length === 1 && !foiArraste) {
        const agora = Date.now()
        if (agora - ultimoToque < 280) {
          zoomTo(zoomRef.current >= 1.75 ? 1 : 2)
          ultimoToque = 0
        } else ultimoToque = agora
      }
    }

    el.addEventListener("touchstart", start, { passive: true })
    el.addEventListener("touchmove", move, { passive: false })
    el.addEventListener("touchend", end, { passive: true })
    el.addEventListener("touchcancel", end, { passive: true })
    return () => {
      el.removeEventListener("touchstart", start)
      el.removeEventListener("touchmove", move)
      el.removeEventListener("touchend", end)
      el.removeEventListener("touchcancel", end)
    }
  }, [viewerRef, zoomTo])

  return { zoomTo, zoomBy, onRendered }
}
