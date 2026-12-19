import { renderHook, act, waitFor } from "@testing-library/react"
import { describe, it, expect } from "vitest"

import useBootProgress from "./useBootProgress"

describe("useBootProgress", () => {
  it("só fica pronto com todos os passos, inclusive a primeira tela", async () => {
    const { result } = renderHook(() => useBootProgress())
    expect(result.current.ready).toBe(false)
    act(() => result.current.mark("boot"))
    await waitFor(() => expect(result.current.progress).toBeGreaterThan(0.25))
    expect(result.current.ready).toBe(false)
    act(() => result.current.mark("fonts"))
    act(() => result.current.mark("emblem"))
    expect(result.current.ready).toBe(false)
    expect(result.current.progress).toBeLessThan(1)
    act(() => result.current.mark("view"))
    expect(result.current.ready).toBe(true)
    expect(result.current.progress).toBe(1)
  })
})
