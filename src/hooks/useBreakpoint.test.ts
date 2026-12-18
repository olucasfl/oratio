import { renderHook, act } from "@testing-library/react"
import { describe, it, expect, afterEach } from "vitest"

import { useBreakpoint } from "./useBreakpoint"

const original = window.matchMedia
let width = 390
const listeners = new Set<() => void>()

function install() {
  window.matchMedia = ((q: string) => {
    const min = Number(/min-width:(\d+)px/.exec(q)?.[1] ?? 0)
    return {
      get matches() { return width >= min },
      media: q,
      addEventListener: (_: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    } as unknown as MediaQueryList
  }) as typeof window.matchMedia
}

afterEach(() => { window.matchMedia = original; listeners.clear() })

describe("useBreakpoint", () => {
  it.each([
    [390, "mobile"], [699, "mobile"], [700, "tablet"], [1099, "tablet"], [1100, "desktop"], [1440, "desktop"],
  ])("largura %i → %s", (w, expected) => {
    width = w
    install()
    const { result } = renderHook(() => useBreakpoint())
    expect(result.current).toBe(expected)
  })

  it("acompanha a mudança de faixa", () => {
    width = 390
    install()
    const { result } = renderHook(() => useBreakpoint())
    expect(result.current).toBe("mobile")
    act(() => { width = 1200; listeners.forEach((fn) => fn()) })
    expect(result.current).toBe("desktop")
  })
})
