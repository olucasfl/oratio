import { renderHook, act } from "@testing-library/react"
import { describe, it, expect, vi, afterEach } from "vitest"
import { useWakeLock } from "./useWakeLock"

function mockWakeLock(request?: () => Promise<unknown>) {
  const sentinel = { released: false, release: vi.fn(() => { sentinel.released = true; return Promise.resolve() }) }
  const req = vi.fn(request ?? (() => Promise.resolve(sentinel)))
  Object.defineProperty(navigator, "wakeLock", { value: { request: req }, configurable: true })
  return { req, sentinel }
}

afterEach(() => {
  // @ts-expect-error limpeza do mock
  delete navigator.wakeLock
  vi.restoreAllMocks()
})

describe("useWakeLock", () => {
  it("pede a trava de tela ao montar e libera ao desmontar", async () => {
    const { req, sentinel } = mockWakeLock()
    const { unmount } = renderHook(() => useWakeLock(true))
    await act(async () => {})
    expect(req).toHaveBeenCalledWith("screen")
    unmount()
    expect(sentinel.release).toHaveBeenCalled()
  })

  it("não pede nada quando inativo", async () => {
    const { req } = mockWakeLock()
    renderHook(() => useWakeLock(false))
    await act(async () => {})
    expect(req).not.toHaveBeenCalled()
  })

  it("pede de novo quando a aba volta a ficar visível depois de a trava ser solta", async () => {
    const { req, sentinel } = mockWakeLock()
    renderHook(() => useWakeLock(true))
    await act(async () => {})
    sentinel.released = true // o navegador soltou ao ir pra segundo plano
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")) })
    expect(req).toHaveBeenCalledTimes(2)
  })

  it("sem suporte do navegador: não lança erro", () => {
    expect(() => renderHook(() => useWakeLock(true))).not.toThrow()
  })

  it("pedido recusado: não lança erro", async () => {
    mockWakeLock(() => Promise.reject(new Error("NotAllowedError")))
    expect(() => renderHook(() => useWakeLock(true))).not.toThrow()
    await act(async () => {})
  })
})
