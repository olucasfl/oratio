import { readFileSync } from "node:fs"
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react"
import { MemoryRouter, Routes, Route } from "react-router-dom"
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

const navigateMock = vi.fn()

vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useNavigate: () => navigateMock,
}))

vi.mock("../../services/bibliaService", () => ({ getChapter: vi.fn(), getBook: vi.fn(() => ({ capitulos: Array.from({ length: 50 }) })) }))
vi.mock("../../services/readingProgressService", () => ({ saveReadingProgress: vi.fn() }))
vi.mock("../../hooks/useReadingPrefs", () => ({
  useReadingPrefs: () => ({
    prefs: { fontSize: 19, spacing: "normal", font: "serif", theme: "claro", width: "normal" },
    update: updateMock,
    lineHeight: 2,
    fontFamily: "var(--oratio-font-text)",
  }),
  FONT_MIN: 15,
  FONT_MAX: 30,
  FONT_STEP: 2,
}))
vi.mock("../../components/BottomNavbar/BottomNavbar", () => ({ default: () => null }))
vi.mock("../../components/ShareReadingButton/ShareReadingButton", () => ({ default: () => <div>share</div> }))
vi.mock("../../utils/auth", () => ({ isLoggedIn: () => isLoggedInReturn }))
vi.mock("../../services/bibleMarksService", () => ({
  getChapterMarks: (...a: unknown[]) => getChapterMarksMock(...a),
  upsertMark: (...a: unknown[]) => upsertMarkMock(...a),
  isDeleted: (r: { deleted?: boolean }) => r?.deleted === true,
  HIGHLIGHT_COLORS: ["amber", "green", "blue", "pink", "purple"],
}))

import { getChapter } from "../../services/bibliaService"
import { saveReadingProgress } from "../../services/readingProgressService"
import BibliaChapter from "./BibliaChapter"
import { __resetLatimCache } from "../../services/bibliaLatimService"

const getChapterMock = getChapter as unknown as ReturnType<typeof vi.fn>
const saveReadingProgressMock = saveReadingProgress as unknown as ReturnType<typeof vi.fn>
const updateMock = vi.fn()
const getChapterMarksMock = vi.fn().mockResolvedValue([])
const upsertMarkMock = vi.fn()
let isLoggedInReturn = true

function renderPage(path = "/oratio/biblia/Gênesis/1") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/oratio/biblia/:book/:chapter" element={<BibliaChapter />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  isLoggedInReturn = true
  getChapterMarksMock.mockResolvedValue([])
  upsertMarkMock.mockResolvedValue({ id: "m1", verse: 2, highlighted: true, highlightColor: "green", favorite: false, note: null })
  getChapterMock.mockReturnValue({
    versiculos: [
      { versiculo: 1, texto: "No princípio criou Deus os céus e a terra." },
      { versiculo: 2, texto: "A terra era sem forma e vazia." },
    ],
  })
})

describe("BibliaChapter", () => {

  it("shows a not-found message when the chapter is missing", () => {
    getChapterMock.mockReturnValue(undefined)
    renderPage()
    expect(screen.getByText("Capítulo não encontrado")).toBeInTheDocument()
  })

  it("renders the verses and the chapter header", () => {
    renderPage()
    expect(screen.getByText("Capítulo 1")).toBeInTheDocument()
    expect(screen.getByText(/A terra era sem forma/)).toBeInTheDocument()
  })

  it("records reading progress for a valid chapter", async () => {
    renderPage()
    await waitFor(() =>
      expect(saveReadingProgressMock).toHaveBeenCalledWith("BIBLE", "G%C3%AAnesis/1", "Gênesis 1"),
    )
  })

  it("opens the reading panel and adjusts the font size", () => {
    renderPage()
    fireEvent.click(screen.getByRole("button", { name: "Ajustes de leitura" }))
    fireEvent.click(screen.getByRole("button", { name: "Aumentar fonte" }))
    expect(updateMock).toHaveBeenCalledWith({ fontSize: 21 })
  })

  it("highlights the selected verse with a colour from the floating bar", async () => {
    renderPage()
    fireEvent.click(screen.getByText(/A terra era sem forma/))
    fireEvent.click(screen.getByRole("button", { name: "Grifar de verde" }))
    await waitFor(() =>
      expect(upsertMarkMock).toHaveBeenCalledWith(
        expect.objectContaining({
          verse: 2,
          reference: "Gênesis 1,2",
          highlighted: true,
          highlightColor: "green",
        }),
      ),
    )
  })

  it("leitura limpa: sem versículo selecionado não há barra de ações", () => {
    renderPage()
    expect(screen.queryByRole("toolbar", { name: "Ações do versículo" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Grifar de verde" })).not.toBeInTheDocument()
  })

  it("a barra aparece ao tocar num versículo", async () => {
    renderPage()
    fireEvent.click(screen.getByText(/A terra era sem forma/))
    expect(await screen.findByRole("toolbar", { name: "Ações do versículo" })).toBeInTheDocument()
    fireEvent.click(screen.getByText(/A terra era sem forma/))
    expect(screen.getByRole("toolbar", { name: "Ações do versículo" })).toBeInTheDocument()
  })


  describe("modo de leitura (Português · Latim · Fiel ao latim)", () => {
    const arquivos: Record<string, string> = {
      "/latim/vulgata-clementina.v1.json": "public/latim/vulgata-clementina.v1.json",
      "/latim/figueiredo.v1.json": "public/latim/figueiredo.v1.json",
    }
    beforeEach(() => {
      localStorage.clear()
      __resetLatimCache()
      vi.stubGlobal("fetch", vi.fn((url: string) => Promise.resolve(new Response(readFileSync(arquivos[url], "utf8")))))
    })
    afterEach(() => vi.unstubAllGlobals())

    it("começa em português e não baixa o latim", () => {
      renderPage()
      expect(screen.getByRole("tab", { name: "Português" })).toHaveAttribute("aria-selected", "true")
      expect(fetch).not.toHaveBeenCalled()
    })

    it("Latim troca o texto do capítulo e lembra a escolha", async () => {
      renderPage()
      fireEvent.click(screen.getByRole("tab", { name: "Latim" }))
      expect(await screen.findByText(/In principio creavit Deus/)).toBeInTheDocument()
      expect(screen.queryByText(/A terra era sem forma/)).not.toBeInTheDocument()
      expect(localStorage.getItem("bibliaLatimModo")).toBe("la")
    })

    it("a aba 'Fiel ao latim' mostra a tradução da Vulgata", async () => {
      renderPage()
      fireEvent.click(screen.getByRole("tab", { name: "Fiel ao latim" }))
      expect(await screen.findByText(/No princípio criou Deus o céu e a terra/)).toBeInTheDocument()
      expect(localStorage.getItem("bibliaLatimModo")).toBe("fiel")
      expect(screen.getByText(/Vulgata Clementina · Figueiredo/)).toBeInTheDocument()
    })

    it("seletor flutuante: some com a barra do topo à vista e troca o idioma quando ela sai de vista", async () => {
      let callback: IntersectionObserverCallback = () => {}
      vi.stubGlobal("IntersectionObserver", class {
        constructor(cb: IntersectionObserverCallback) { callback = cb }
        observe() {}
        disconnect() {}
        unobserve() {}
      })
      renderPage()
      expect(screen.queryByRole("button", { name: /Trocar/ })).not.toBeInTheDocument()

      // barra do topo rolou pra cima da tela
      act(() => callback([{ isIntersecting: false, boundingClientRect: { bottom: -40 } } as IntersectionObserverEntry], {} as IntersectionObserver))
      fireEvent.click(await screen.findByRole("button", { name: /Idioma de leitura: Português/ }))
      fireEvent.click(screen.getByRole("menuitemradio", { name: "Latim" }))

      expect(await screen.findByText(/In principio creavit Deus/)).toBeInTheDocument()
      expect(localStorage.getItem("bibliaLatimModo")).toBe("la")
      expect(screen.getByRole("button", { name: /Idioma de leitura: Latim/ })).toBeInTheDocument()

      // barra voltou à vista: o flutuante some
      act(() => callback([{ isIntersecting: true, boundingClientRect: { bottom: 100 } } as IntersectionObserverEntry], {} as IntersectionObserver))
      await waitFor(() => expect(screen.queryByRole("button", { name: /Trocar/ })).not.toBeInTheDocument())
    })

    it("não existe mais botão 'Ver em latim' na barra", () => {
      renderPage()
      expect(screen.queryByRole("button", { name: "Ver em latim" })).not.toBeInTheDocument()
    })

    it("capítulo com numeração diferente (Marcos 4): dá pra selecionar e grifar o versículo em latim", async () => {
      getChapterMock.mockReturnValue({ versiculos: [{ versiculo: 1, texto: "Outra vez começou a ensinar..." }] })
      renderPage("/oratio/biblia/São Marcos/4")
      fireEvent.click(screen.getByRole("tab", { name: "Latim" }))
      const v3 = await screen.findByText(/Audite: ecce exiit seminans/)
      fireEvent.click(v3)
      expect(screen.getByRole("status")).toHaveTextContent("1 versículo")
      fireEvent.click(screen.getByRole("button", { name: "Grifar de verde" }))
      await waitFor(() => expect(upsertMarkMock).toHaveBeenCalledTimes(1))
      expect(upsertMarkMock).toHaveBeenCalledWith(expect.objectContaining({
        book: "São Marcos", chapter: 4, verse: 3, reference: "São Marcos 4,3 (Vulgata)",
        text: expect.stringContaining("Audite: ecce exiit seminans"), highlighted: true, highlightColor: "green",
      }))
    })

    it("volta para português", async () => {
      localStorage.setItem("bibliaLatimModo", "la")
      renderPage()
      expect(await screen.findByText(/In principio creavit Deus/)).toBeInTheDocument()
      fireEvent.click(screen.getByRole("tab", { name: "Português" }))
      expect(await screen.findByText(/A terra era sem forma/)).toBeInTheDocument()
    })

    it("falha de rede mostra erro com 'Tentar de novo'", async () => {
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")))
      renderPage()
      fireEvent.click(screen.getByRole("tab", { name: "Latim" }))
      expect(await screen.findByRole("alert")).toHaveTextContent(/Não consegui abrir o latim/)
      expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument()
    })
  })

  describe("barra de ações: fixa com seleção, esmaece parada sem seleção", () => {
    it("sem seleção aparece ao mexer e some depois de 2s parada", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      try {
        renderPage()
        expect(screen.queryByRole("toolbar", { name: "Ações do versículo" })).not.toBeInTheDocument()
        await act(async () => { window.dispatchEvent(new Event("scroll")) })
        expect(screen.getByRole("toolbar", { name: "Ações do versículo" })).toBeInTheDocument()
        await act(async () => { await vi.advanceTimersByTimeAsync(2300) })
        await waitFor(() => expect(screen.queryByRole("toolbar", { name: "Ações do versículo" })).not.toBeInTheDocument(), { timeout: 3000 })
      } finally {
        vi.useRealTimers()
      }
    })

    it("com versículo selecionado a barra permanece, mesmo parada", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      try {
        renderPage()
        fireEvent.click(screen.getByText(/A terra era sem forma/))
        await act(async () => { await vi.advanceTimersByTimeAsync(6000) })
        expect(screen.getByRole("toolbar", { name: "Ações do versículo" })).toBeInTheDocument()
      } finally {
        vi.useRealTimers()
      }
    })

    it("sem versículo, tocar numa ação avisa o que fazer", async () => {
      renderPage()
      window.dispatchEvent(new Event("scroll"))
      fireEvent.click(await screen.findByRole("button", { name: "Favoritar versículo" }))
      expect(await screen.findByText("Toque num versículo para favoritá-lo.")).toBeInTheDocument()
    })
  })

  describe("seleção de vários versículos", () => {
    it("toque seleciona e desseleciona; a barra mostra a contagem", () => {
      renderPage()
      fireEvent.click(screen.getByText(/No princípio criou Deus os céus/))
      expect(screen.getByRole("status")).toHaveTextContent("1 versículo")
      fireEvent.click(screen.getByText(/A terra era sem forma/))
      expect(screen.getByRole("status")).toHaveTextContent("2 versículos")
      fireEvent.click(screen.getByText(/A terra era sem forma/))
      expect(screen.getByRole("status")).toHaveTextContent("1 versículo")
    })

    it("'Capítulo todo' seleciona tudo e 'Limpar' tira a seleção", async () => {
      renderPage()
      fireEvent.click(screen.getByText(/A terra era sem forma/))
      fireEvent.click(screen.getByRole("button", { name: /Capítulo todo/ }))
      expect(screen.getByRole("status")).toHaveTextContent("2 versículos")
      fireEvent.click(screen.getByRole("button", { name: "Limpar seleção" }))
      await waitFor(() => expect(screen.queryByRole("status")).toBeNull())
    })

    it("grifa todos os selecionados de uma vez", async () => {
      renderPage()
      fireEvent.click(screen.getByText(/No princípio criou Deus os céus/))
      fireEvent.click(screen.getByText(/A terra era sem forma/))
      fireEvent.click(screen.getByRole("button", { name: "Grifar de verde" }))
      await waitFor(() => expect(upsertMarkMock).toHaveBeenCalledTimes(2))
      expect(upsertMarkMock).toHaveBeenCalledWith(expect.objectContaining({ verse: 1, highlighted: true, highlightColor: "green" }))
      expect(upsertMarkMock).toHaveBeenCalledWith(expect.objectContaining({ verse: 2, highlighted: true, highlightColor: "green" }))
      // ação concluída: a seleção é solta
      await waitFor(() => expect(screen.queryByRole("status")).toBeNull())
    })

    it("favoritar também solta a seleção", async () => {
      upsertMarkMock.mockResolvedValue({ id: "m1", verse: 2, highlighted: false, favorite: true, note: null })
      renderPage()
      fireEvent.click(screen.getByText(/A terra era sem forma/))
      fireEvent.click(screen.getByRole("button", { name: "Favoritar versículo" }))
      await waitFor(() => expect(upsertMarkMock).toHaveBeenCalled())
      await waitFor(() => expect(screen.queryByRole("status")).toBeNull())
    })

    it("anotação de vários versículos grava uma nota no primeiro, com a referência do trecho", async () => {
      renderPage()
      fireEvent.click(screen.getByText(/No princípio criou Deus os céus/))
      fireEvent.click(screen.getByText(/A terra era sem forma/))
      fireEvent.click(screen.getByRole("button", { name: "Anotar versículos" }))
      const campo = await screen.findByPlaceholderText(/Escreva o que este versículo/)
      fireEvent.change(campo, { target: { value: "Reflexão sobre a criação" } })
      fireEvent.click(screen.getByRole("button", { name: /Salvar/ }))
      await waitFor(() => expect(upsertMarkMock).toHaveBeenCalledTimes(1))
      expect(upsertMarkMock).toHaveBeenCalledWith(expect.objectContaining({
        verse: 1,
        reference: "Gênesis 1,1-2",
        note: "Reflexão sobre a criação",
        text: expect.stringContaining("A terra era sem forma"),
      }))
    })
  })

  it("favorites the selected verse from the floating bar", async () => {
    renderPage()
    fireEvent.click(screen.getByText(/A terra era sem forma/))
    fireEvent.click(screen.getByRole("button", { name: "Favoritar versículo" }))
    await waitFor(() =>
      expect(upsertMarkMock).toHaveBeenCalledWith(
        expect.objectContaining({ verse: 2, favorite: true }),
      ),
    )
  })

  it("gates verse actions for a guest", async () => {
    isLoggedInReturn = false
    renderPage()
    fireEvent.click(screen.getByText(/A terra era sem forma/))
    fireEvent.click(screen.getByRole("button", { name: "Grifar de verde" }))
    expect(await screen.findByText(/Crie uma conta/)).toBeInTheDocument()
    expect(upsertMarkMock).not.toHaveBeenCalled()
  })

  it("goes to the next and previous chapter and adjusts the letter size from the top bar", () => {
    renderPage("/oratio/biblia/Gênesis/2")
    fireEvent.click(screen.getByRole("button", { name: /Próximo/ }))
    expect(navigateMock).toHaveBeenCalledWith("/oratio/biblia/G%C3%AAnesis/3", { replace: true })
    fireEvent.click(screen.getByRole("button", { name: /Anterior/ }))
    expect(navigateMock).toHaveBeenCalledWith("/oratio/biblia/G%C3%AAnesis/1", { replace: true })
    fireEvent.click(screen.getByRole("button", { name: "Aumentar letra" }))
    expect(updateMock).toHaveBeenCalledWith({ fontSize: 21 })
    fireEvent.click(screen.getByRole("button", { name: "Fundo escuro" }))
    expect(updateMock).toHaveBeenCalledWith({ theme: "escuro" })
  })

  it("shows an evident 'Minha Bíblia' link next to Voltar, carrying the book/chapter being read", async () => {
    renderPage()
    fireEvent.click(screen.getByRole("button", { name: /Minha Bíblia/ }))
    expect(navigateMock).toHaveBeenCalledWith(
      "/oratio/biblia/minha",
      { state: { readingBook: "Gênesis", readingChapter: 1 } },
    )
  })

  it("rodapé do capítulo: 'Continuar' leva ao capítulo seguinte e 'Voltar' ao anterior", () => {
    renderPage()
    const nav = screen.getByRole("navigation", { name: "Navegação entre capítulos" })
    expect(nav).toHaveTextContent("Capítulo 1 de 50")
    fireEvent.click(screen.getByRole("button", { name: /Continuar\s*Capítulo 2/ }))
    expect(navigateMock).toHaveBeenCalledWith("/oratio/biblia/G%C3%AAnesis/2", { replace: true })
  })

  it("shows a 'Ver' shortcut to Minha Bíblia right after highlighting a verse", async () => {
    renderPage()
    fireEvent.click(screen.getByText(/A terra era sem forma/))
    fireEvent.click(screen.getByRole("button", { name: "Grifar de verde" }))

    expect(await screen.findByText("Grifo salvo")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Ver" }))
    expect(navigateMock).toHaveBeenCalledWith(
      "/oratio/biblia/minha?tab=grifados&book=G%C3%AAnesis&chapter=1",
      { state: { readingBook: "Gênesis", readingChapter: 1 } },
    )
  })

  it("?verse=1-2 (faixa do link do Vox) rola até o primeiro e destaca todos os versículos da faixa", async () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll
    renderPage("/oratio/biblia/Gênesis/1?verse=1-2")
    await waitFor(() => expect(scroll).toHaveBeenCalledTimes(1))
    const v1 = screen.getByText(/No princípio criou Deus/).closest("[class*='verse']") as HTMLElement
    const v2 = screen.getByText(/A terra era sem forma/).closest("[class*='verse']") as HTMLElement
    expect(v1.className).toMatch(/highlight/)
    expect(v2.className).toMatch(/highlight/)
  })

  it("?verse= com lixo não rola nem quebra", async () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll
    renderPage("/oratio/biblia/Gênesis/1?verse=abc")
    await act(async () => { await new Promise(r => setTimeout(r, 400)) })
    expect(scroll).not.toHaveBeenCalled()
    expect(screen.getByText("Capítulo 1")).toBeInTheDocument()
  })

})
