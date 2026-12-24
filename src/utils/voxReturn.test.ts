import { describe, it, expect, beforeEach, vi } from "vitest"
import { getVoxReturn, setVoxReturn, clearVoxReturn, takeVoxReturn, VOX_RETURN_KEY, VOX_RETURN_EVENT } from "./voxReturn"

beforeEach(() => sessionStorage.clear())

describe("voxReturn", () => {
  it("guarda e lê conversa + mensagem (sessionStorage, não localStorage)", () => {
    setVoxReturn({ conversationId: "c1", messageId: "m9", title: "Dúvida" })
    expect(getVoxReturn()).toMatchObject({ conversationId: "c1", messageId: "m9", title: "Dúvida" })
    expect(sessionStorage.getItem(VOX_RETURN_KEY)).toBeTruthy()
    expect(localStorage.getItem(VOX_RETURN_KEY)).toBeNull()
  })

  it("avisa quem escuta quando muda", () => {
    const fn = vi.fn()
    window.addEventListener(VOX_RETURN_EVENT, fn)
    setVoxReturn({ conversationId: "c1" })
    clearVoxReturn()
    window.removeEventListener(VOX_RETURN_EVENT, fn)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it("take lê e apaga", () => {
    setVoxReturn({ conversationId: "c1", messageId: "m1" })
    expect(takeVoxReturn()?.conversationId).toBe("c1")
    expect(getVoxReturn()).toBeNull()
    expect(takeVoxReturn()).toBeNull()
  })

  it("valor corrompido ou sem conversa é ignorado", () => {
    sessionStorage.setItem(VOX_RETURN_KEY, "{lixo")
    expect(getVoxReturn()).toBeNull()
    sessionStorage.setItem(VOX_RETURN_KEY, JSON.stringify({ messageId: "m" }))
    expect(getVoxReturn()).toBeNull()
  })
})
