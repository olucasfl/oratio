import { renderHook, act } from "@testing-library/react"
import { useState, useRef } from "react"
import { describe, it, expect } from "vitest"
import { usePdfZoom, safePdfDpr, PDF_ZOOM_MAX, PDF_ZOOM_MIN } from "./usePdfZoom"

function setup() {
  return renderHook(() => {
    const ref = useRef<HTMLDivElement | null>(document.createElement("div"))
    const [zoom, setZoom] = useState(1)
    return { zoom, ...usePdfZoom(ref, zoom, setZoom) }
  })
}

describe("usePdfZoom", () => {
  it("zoomBy soma o passo e respeita os limites", () => {
    const { result } = setup()
    act(() => result.current.zoomBy(0.25))
    expect(result.current.zoom).toBe(1.25)
    act(() => result.current.zoomTo(99))
    expect(result.current.zoom).toBe(PDF_ZOOM_MAX)
    act(() => result.current.zoomTo(0.01))
    expect(result.current.zoom).toBe(PDF_ZOOM_MIN)
  })

  it("zoomTo(1) volta ao 100%", () => {
    const { result } = setup()
    act(() => result.current.zoomTo(2.5))
    act(() => result.current.zoomTo(1))
    expect(result.current.zoom).toBe(1)
  })
})

describe("safePdfDpr", () => {
  it("em zoom baixo mantém o devicePixelRatio do aparelho", () => {
    Object.defineProperty(window, "devicePixelRatio", { value: 3, configurable: true })
    expect(safePdfDpr(360)).toBe(3)
  })
  it("em zoom alto reduz a resolução pra não estourar o limite do canvas (nunca abaixo de 1)", () => {
    Object.defineProperty(window, "devicePixelRatio", { value: 3, configurable: true })
    const d = safePdfDpr(1500)
    expect(d).toBeLessThan(3)
    expect(d).toBeGreaterThanOrEqual(1)
    expect(1500 * d * 1500 * 1.5 * d).toBeLessThanOrEqual(12_000_001)
  })
})
