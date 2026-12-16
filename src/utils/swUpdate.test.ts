import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

import {
  onUpdateReady,
  applyUpdate,
  watchForUpdates,
  __resetForTests,
} from "./swUpdate"

type Handler = (...args: unknown[]) => void

function fakeWorker() {
  const handlers: Record<string, Handler[]> = {}
  return {
    state: "installed",
    postMessage: vi.fn(),
    addEventListener: (type: string, fn: Handler) => {
      ;(handlers[type] ||= []).push(fn)
    },
    emit: (type: string) => (handlers[type] || []).forEach((fn) => fn()),
  }
}

function fakeRegistration(opts: { waiting?: boolean; active?: boolean } = {}) {
  const handlers: Record<string, Handler[]> = {}
  const reg = {
    waiting: opts.waiting ? fakeWorker() : null,
    active: opts.active === false ? null : fakeWorker(),
    installing: null as ReturnType<typeof fakeWorker> | null,
    update: vi.fn().mockResolvedValue(undefined),
    addEventListener: (type: string, fn: Handler) => {
      ;(handlers[type] ||= []).push(fn)
    },
    emit: (type: string) => (handlers[type] || []).forEach((fn) => fn()),
  }
  return reg
}

let swContainer: {
  register: ReturnType<typeof vi.fn>
  addEventListener: ReturnType<typeof vi.fn>
  controller?: unknown
}

const flush = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  __resetForTests()
  swContainer = { register: vi.fn(), addEventListener: vi.fn() }
  Object.defineProperty(navigator, "serviceWorker", {
    value: swContainer,
    configurable: true,
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe("watchForUpdates", () => {

  it("registra o sw.js ignorando o cache HTTP (updateViaCache none)", async () => {
    swContainer.register.mockResolvedValue(fakeRegistration())
    watchForUpdates()
    await flush()
    expect(swContainer.register).toHaveBeenCalledWith("/sw.js", { updateViaCache: "none" })
  })

  it("não faz nada em navegador sem service worker", () => {
    // @ts-expect-error — simula navegador sem suporte
    delete navigator.serviceWorker
    expect(() => watchForUpdates()).not.toThrow()
  })

  it("não derruba o app se o registro falhar", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    swContainer.register.mockRejectedValue(new Error("boom"))
    watchForUpdates()
    await flush()
    expect(spy).toHaveBeenCalled()
  })

})

describe("onUpdateReady", () => {

  it("avisa que há versão nova quando já existe worker em espera ao abrir o app", async () => {
    swContainer.register.mockResolvedValue(fakeRegistration({ waiting: true }))
    const fn = vi.fn()
    onUpdateReady(fn)
    watchForUpdates()
    await flush()
    expect(fn).toHaveBeenLastCalledWith(true)
  })

  it("não avisa na primeira instalação (sem worker ativo)", async () => {
    swContainer.register.mockResolvedValue(
      fakeRegistration({ waiting: true, active: false })
    )
    const fn = vi.fn()
    onUpdateReady(fn)
    watchForUpdates()
    await flush()
    expect(fn).toHaveBeenLastCalledWith(false)
  })

  it("avisa quando um worker novo termina de instalar durante a sessão", async () => {
    const reg = fakeRegistration()
    swContainer.register.mockResolvedValue(reg)
    const fn = vi.fn()
    onUpdateReady(fn)
    watchForUpdates()
    await flush()
    expect(fn).toHaveBeenLastCalledWith(false)

    const incoming = fakeWorker()
    reg.installing = incoming
    reg.waiting = incoming
    reg.emit("updatefound")
    incoming.emit("statechange")

    expect(fn).toHaveBeenLastCalledWith(true)
  })

  it("procura versão nova ao voltar pra frente e avisa se achou", async () => {
    const reg = fakeRegistration()
    swContainer.register.mockResolvedValue(reg)
    const fn = vi.fn()
    onUpdateReady(fn)
    watchForUpdates()
    await flush()

    // a versão nova instalou numa sessão anterior e ficou esperando
    reg.waiting = fakeWorker()
    document.dispatchEvent(new Event("visibilitychange"))
    await flush()

    expect(reg.update).toHaveBeenCalled()
    expect(fn).toHaveBeenLastCalledWith(true)
  })

  it("cancelar a inscrição para de avisar", async () => {
    const reg = fakeRegistration()
    swContainer.register.mockResolvedValue(reg)
    const fn = vi.fn()
    const off = onUpdateReady(fn)
    watchForUpdates()
    await flush()
    off()
    fn.mockClear()

    reg.waiting = fakeWorker()
    document.dispatchEvent(new Event("visibilitychange"))
    await flush()

    expect(fn).not.toHaveBeenCalled()
  })

})

describe("applyUpdate", () => {

  let reload: ReturnType<typeof vi.fn>

  beforeEach(() => {
    reload = vi.fn()
    Object.defineProperty(window, "location", {
      value: { ...window.location, reload },
      configurable: true,
    })
  })

  it("manda SKIP_WAITING ao worker em espera e só recarrega no controllerchange", async () => {
    const reg = fakeRegistration({ waiting: true })
    swContainer.register.mockResolvedValue(reg)
    watchForUpdates()
    await flush()

    applyUpdate()

    expect(reg.waiting!.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" })
    expect(reload).not.toHaveBeenCalled()

    // o último listener é o do applyUpdate (o primeiro é o global de outras abas)
    const [type, handler] = swContainer.addEventListener.mock.calls.at(-1)!
    expect(type).toBe("controllerchange")
    handler()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it("recarrega mesmo se o controllerchange nunca vier (plano B de 3s)", async () => {
    const reg = fakeRegistration({ waiting: true })
    swContainer.register.mockResolvedValue(reg)
    watchForUpdates()
    await flush()

    vi.useFakeTimers()
    applyUpdate()
    vi.advanceTimersByTime(3000)

    expect(reload).toHaveBeenCalledTimes(1)
  })

  it("recarrega direto quando não há worker em espera", () => {
    applyUpdate()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it("ignora o segundo toque enquanto já está atualizando", async () => {
    const reg = fakeRegistration({ waiting: true })
    swContainer.register.mockResolvedValue(reg)
    watchForUpdates()
    await flush()

    applyUpdate()
    applyUpdate()

    expect(reg.waiting!.postMessage).toHaveBeenCalledTimes(1)
  })

})

describe("outra aba aplicou a atualização", () => {

  it("avisa esta aba quando o worker é trocado por outra aba", async () => {
    swContainer.controller = {}
    swContainer.register.mockResolvedValue(fakeRegistration())
    const fn = vi.fn()
    onUpdateReady(fn)
    watchForUpdates()
    await flush()
    expect(fn).toHaveBeenLastCalledWith(false)

    const [type, handler] = swContainer.addEventListener.mock.calls[0]
    expect(type).toBe("controllerchange")
    handler()

    expect(fn).toHaveBeenLastCalledWith(true)
  })

  it("não avisa no controllerchange da primeira instalação (sem controller antes)", async () => {
    swContainer.controller = null
    swContainer.register.mockResolvedValue(fakeRegistration())
    const fn = vi.fn()
    onUpdateReady(fn)
    watchForUpdates()
    await flush()

    const [, handler] = swContainer.addEventListener.mock.calls[0]
    handler()

    expect(fn).toHaveBeenLastCalledWith(false)
  })

})
