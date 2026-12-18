import { renderHook, act, waitFor } from "@testing-library/react"
import { describe, it, expect, beforeEach, vi } from "vitest"

/*
 O hook fala com o backend pelo `liturgiaService`, que por sua vez usa o `api`
 compartilhado (e portanto `VITE_API_URL`). Antes ele chamava a URL de produção
 com `fetch` cru; por isso este teste mockava `fetch` global. Agora mocka o
 service, que é a convenção do projeto — nenhum teste bate rede.
*/
vi.mock("../services/liturgiaService", () => ({
  getLiturgia: vi.fn(),
  getLiturgiaFull: vi.fn(),
}))

import { useLiturgy, resetSessionOffsetOutsideLiturgy } from "./useLiturgy"
import { getLiturgia } from "../services/liturgiaService"

const mockedGetLiturgia = getLiturgia as unknown as ReturnType<typeof vi.fn>
const CACHE_KEY = "last_liturgy"

function today() {
  return new Date().toLocaleDateString("pt-BR")
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  mockedGetLiturgia.mockReset()
})

describe("useLiturgy — dia escolhido persiste na sessão", () => {

  it("remontar o hook mantém o dia escolhido (sair e voltar à Home)", async () => {
    mockedGetLiturgia.mockResolvedValue({ liturgia: "X" })

    const first = renderHook(() => useLiturgy())
    await waitFor(() => expect(first.result.current.loadingLiturgy).toBe(false))
    act(() => first.result.current.setDateOffset(3))
    first.unmount()

    const second = renderHook(() => useLiturgy())
    expect(second.result.current.dateOffset).toBe(3)
    await waitFor(() => expect(second.result.current.loadingLiturgy).toBe(false))
  })

  it("voltar para hoje limpa a escolha", async () => {
    mockedGetLiturgia.mockResolvedValue({ liturgia: "X" })

    const first = renderHook(() => useLiturgy())
    act(() => first.result.current.setDateOffset(2))
    act(() => first.result.current.setDateOffset(0))
    first.unmount()

    const second = renderHook(() => useLiturgy())
    expect(second.result.current.dateOffset).toBe(0)
    await waitFor(() => expect(second.result.current.loadingLiturgy).toBe(false))
  })

  it("sair para fora da liturgia zera; dentro dela mantém", async () => {
    mockedGetLiturgia.mockResolvedValue({ liturgia: "X" })
    const first = renderHook(() => useLiturgy())
    act(() => first.result.current.setDateOffset(3))
    first.unmount()

    resetSessionOffsetOutsideLiturgy("/oratio/santo-do-dia")
    resetSessionOffsetOutsideLiturgy("/oratio/liturgia-completa")
    expect(renderHook(() => useLiturgy()).result.current.dateOffset).toBe(3)

    resetSessionOffsetOutsideLiturgy("/oratio/rosary")
    const again = renderHook(() => useLiturgy())
    expect(again.result.current.dateOffset).toBe(0)
    await waitFor(() => expect(again.result.current.loadingLiturgy).toBe(false))
  })

  it("escolha de outro dia (virou a meia-noite) é descartada", async () => {
    mockedGetLiturgia.mockResolvedValue({ liturgia: "X" })
    sessionStorage.setItem("liturgy_offset_session", JSON.stringify({ day: "01/01/2000", offset: 4 }))

    const { result } = renderHook(() => useLiturgy())
    expect(result.current.dateOffset).toBe(0)
    await waitFor(() => expect(result.current.loadingLiturgy).toBe(false))
  })

})

describe("useLiturgy", () => {

  it("fetches on mount and caches the result for today", async () => {
    mockedGetLiturgia.mockResolvedValue({ liturgia: "X" })

    const { result } = renderHook(() => useLiturgy())
    expect(result.current.loadingLiturgy).toBe(true)

    await waitFor(() => expect(result.current.loadingLiturgy).toBe(false))

    expect(result.current.liturgy).toEqual({ liturgia: "X" })
    // sem argumentos = liturgia de hoje; o backend resolve a data
    expect(mockedGetLiturgia).toHaveBeenCalledWith()

    const cached = JSON.parse(localStorage.getItem(CACHE_KEY)!)
    expect(cached).toEqual({ date: today(), data: { liturgia: "X" } })
  })

  it("shows the cached liturgy immediately while a fresh fetch is in flight, then replaces it once it resolves", async () => {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ date: today(), data: { liturgia: "cache" } }))
    let resolveFetch!: (v: unknown) => void
    mockedGetLiturgia.mockReturnValue(new Promise((r) => { resolveFetch = r }))

    const { result } = renderHook(() => useLiturgy())

    expect(result.current.liturgy).toEqual({ liturgia: "cache" })

    resolveFetch({ liturgia: "fresco" })
    await waitFor(() => expect(result.current.liturgy).toEqual({ liturgia: "fresco" }))
  })

  it("ignores a cache entry from a different day", () => {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ date: "01/01/2000", data: { liturgia: "velho" } }))
    mockedGetLiturgia.mockReturnValue(new Promise(() => {}))

    const { result } = renderHook(() => useLiturgy())

    expect(result.current.liturgy).toBeNull()
  })

  it("removes a corrupted cache entry instead of crashing", () => {
    localStorage.setItem(CACHE_KEY, "not-json{{{")
    mockedGetLiturgia.mockReturnValue(new Promise(() => {}))

    expect(() => renderHook(() => useLiturgy())).not.toThrow()
    expect(localStorage.getItem(CACHE_KEY)).toBeNull()
  })

  it("sets a friendly error message when the request fails", async () => {
    mockedGetLiturgia.mockRejectedValue(new Error("network down"))

    const { result } = renderHook(() => useLiturgy())

    await waitFor(() => expect(result.current.loadingLiturgy).toBe(false))
    expect(result.current.liturgyError).toBe("Não foi possível carregar a liturgia agora.")
  })

  it("does not cache the result when browsing a non-today offset, and passes day/month/year", async () => {
    mockedGetLiturgia.mockResolvedValue({ liturgia: "ontem" })

    const { result } = renderHook(() => useLiturgy(-1))

    await waitFor(() => expect(result.current.loadingLiturgy).toBe(false))

    const [dia, mes, ano] = mockedGetLiturgia.mock.calls[0]
    expect(dia).toMatch(/^\d{2}$/)
    expect(mes).toMatch(/^\d{2}$/)
    expect(String(ano)).toMatch(/^\d{4}$/)
    expect(localStorage.getItem(CACHE_KEY)).toBeNull()
  })

  it("labels the offset as Hoje/Ontem/Amanhã, falling back to the formatted date otherwise", async () => {
    mockedGetLiturgia.mockResolvedValue({})

    const { result } = renderHook(() => useLiturgy())
    await waitFor(() => expect(result.current.loadingLiturgy).toBe(false))
    expect(result.current.displayDateLabel).toBe("Hoje")

    await act(async () => { result.current.setDateOffset(-1) })
    expect(result.current.displayDateLabel).toBe("Ontem")

    await act(async () => { result.current.setDateOffset(1) })
    expect(result.current.displayDateLabel).toBe("Amanhã")

    await act(async () => { result.current.setDateOffset(5) })
    expect(result.current.displayDateLabel).not.toMatch(/^(Hoje|Ontem|Amanhã)$/)
  })

  describe("dia sem liturgia e falhas", () => {

    it("trata 404 como 'não existe liturgia nesse dia' (empty), com a data na mensagem", async () => {
      mockedGetLiturgia.mockRejectedValue({ response: { status: 404 } })

      const { result } = renderHook(() => useLiturgy(5))

      await waitFor(() => expect(result.current.loadingLiturgy).toBe(false))

      expect(result.current.liturgyErrorKind).toBe("empty")
      expect(result.current.liturgyError).toBe(
        `Não encontramos a liturgia de ${result.current.displayDateLabel}.`
      )
      expect(result.current.liturgy).toBeNull()
    })

    it("trata resposta 200 vazia ({}) como dia sem liturgia, e não guarda no cache", async () => {
      mockedGetLiturgia.mockResolvedValue({})

      const { result } = renderHook(() => useLiturgy())

      await waitFor(() => expect(result.current.loadingLiturgy).toBe(false))

      expect(result.current.liturgyErrorKind).toBe("empty")
      expect(result.current.liturgy).toBeNull()
      expect(localStorage.getItem(CACHE_KEY)).toBeNull()
    })

    it("aceita dia só com leituras (sem nome da celebração) como válido", async () => {
      mockedGetLiturgia.mockResolvedValue({
        leituras: { evangelho: [{ referencia: "Jo 1,1" }] },
      })

      const { result } = renderHook(() => useLiturgy())

      await waitFor(() => expect(result.current.loadingLiturgy).toBe(false))

      expect(result.current.liturgyErrorKind).toBeNull()
      expect(result.current.liturgy).not.toBeNull()
    })

    it("trata erro de rede e 500 como 'failed' (vale tentar de novo), não como dia vazio", async () => {
      mockedGetLiturgia.mockRejectedValueOnce({ response: { status: 500 } })

      const { result } = renderHook(() => useLiturgy())
      await waitFor(() => expect(result.current.loadingLiturgy).toBe(false))
      expect(result.current.liturgyErrorKind).toBe("failed")

      mockedGetLiturgia.mockResolvedValueOnce({ liturgia: "ok" })
      await act(async () => { await result.current.reloadLiturgy() })

      expect(result.current.liturgyErrorKind).toBeNull()
      expect(result.current.liturgyError).toBeNull()
      expect(result.current.liturgy).toEqual({ liturgia: "ok" })
    })

    it("avisa que está sem internet quando o navegador está offline", async () => {
      const spy = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false)
      mockedGetLiturgia.mockRejectedValue(new Error("Network Error"))

      const { result } = renderHook(() => useLiturgy())
      await waitFor(() => expect(result.current.loadingLiturgy).toBe(false))

      expect(result.current.liturgyErrorKind).toBe("failed")
      expect(result.current.liturgyError).toMatch(/sem internet/)
      spy.mockRestore()
    })

    it("a resposta lenta do dia antigo não sobrescreve a do dia escolhido depois", async () => {
      let resolveSlow!: (v: unknown) => void
      mockedGetLiturgia.mockReturnValueOnce(new Promise((r) => { resolveSlow = r }))
      mockedGetLiturgia.mockResolvedValueOnce({ liturgia: "dia novo" })

      const { result } = renderHook(() => useLiturgy(1))

      act(() => result.current.setDateOffset(30))
      await waitFor(() => expect(result.current.liturgy).toEqual({ liturgia: "dia novo" }))

      await act(async () => { resolveSlow({ liturgia: "dia velho" }) })

      expect(result.current.liturgy).toEqual({ liturgia: "dia novo" })
    })

    it("voltando pra hoje sem cache e com a rede falhando, não deixa a liturgia de amanhã na tela", async () => {
      mockedGetLiturgia.mockResolvedValueOnce({ liturgia: "amanhã" })

      const { result } = renderHook(() => useLiturgy(1))
      await waitFor(() => expect(result.current.liturgy).toEqual({ liturgia: "amanhã" }))

      mockedGetLiturgia.mockRejectedValueOnce(new Error("rede"))
      act(() => result.current.setDateOffset(0))

      await waitFor(() => expect(result.current.liturgyErrorKind).toBe("failed"))
      expect(result.current.liturgy).toBeNull()
    })

  })

})
