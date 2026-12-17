import { useEffect, useState } from "react"

/**
 * Faixas do novo design (docs/specs/novo-design.md): celular < 700,
 * tablet 700–1099, desktop ≥ 1100. Muda só ao cruzar uma faixa (usa
 * matchMedia, não escuta cada pixel de resize).
 */
export type Breakpoint = "mobile" | "tablet" | "desktop"

const TABLET_MIN = 700
const DESKTOP_MIN = 1100

function current(): Breakpoint {
  if (typeof window === "undefined" || !window.matchMedia) return "mobile"
  if (window.matchMedia(`(min-width:${DESKTOP_MIN}px)`).matches) return "desktop"
  if (window.matchMedia(`(min-width:${TABLET_MIN}px)`).matches) return "tablet"
  return "mobile"
}

export function useBreakpoint(): Breakpoint {
  const [bp, setBp] = useState<Breakpoint>(current)

  useEffect(() => {
    if (!window.matchMedia) return
    const queries = [
      window.matchMedia(`(min-width:${TABLET_MIN}px)`),
      window.matchMedia(`(min-width:${DESKTOP_MIN}px)`),
    ]
    const update = () => setBp(current())
    queries.forEach((q) => q.addEventListener("change", update))
    update()
    return () => queries.forEach((q) => q.removeEventListener("change", update))
  }, [])

  return bp
}
