import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { MemoryRouter, Routes, Route } from "react-router-dom"
import { describe, it, expect, vi, beforeEach } from "vitest"

const navigateMock = vi.fn()

vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useNavigate: () => navigateMock,
}))

vi.mock("../../services/rosaryService", () => ({
  getRosary: vi.fn(),
  finishRosary: vi.fn(),
  startRosary: vi.fn(),
  getRosarySession: vi.fn(),
  updateRosaryStep: vi.fn(),
}))

vi.mock("../../utils/auth", () => ({ isLoggedIn: vi.fn() }))

vi.mock("../../components/GuestGateModal/GuestGateModal", () => ({
  default: ({ open }: { open: boolean }) => (open ? <div>guest-gate</div> : null),
}))

import {
  getRosary, finishRosary, startRosary, getRosarySession, updateRosaryStep,
} from "../../services/rosaryService"
import { isLoggedIn } from "../../utils/auth"
import RosaryPage from "./RosaryPage"

const m = {
  get: getRosary as unknown as ReturnType<typeof vi.fn>,
  finish: finishRosary as unknown as ReturnType<typeof vi.fn>,
  start: startRosary as unknown as ReturnType<typeof vi.fn>,
  session: getRosarySession as unknown as ReturnType<typeof vi.fn>,
  update: updateRosaryStep as unknown as ReturnType<typeof vi.fn>,
  loggedIn: isLoggedIn as unknown as ReturnType<typeof vi.fn>,
}

const STEPS = [
  { type: "mystery", title: "Primeiro Mistério", text: "A Anunciação" },
  { type: "prayer", title: "Pai Nosso 1/1", text: "Pai nosso que estais no céu" },
  { type: "prayer", title: "Salve Rainha", text: "Salve, Rainha" },
]

function renderPage(path = "/oratio/rosary/gozosos") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/oratio/rosary/:type" element={<RosaryPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ shouldAdvanceTime: true })
  m.get.mockResolvedValue(STEPS)
  m.session.mockResolvedValue(null)
  m.start.mockResolvedValue({ currentStep: 0, elapsedSeconds: 0 })
  m.finish.mockResolvedValue(undefined)
  m.update.mockResolvedValue(undefined)
  m.loggedIn.mockReturnValue(true)
})

describe("RosaryPage", () => {

  it("shows a skeleton while the rosary content loads", () => {
    m.get.mockReturnValue(new Promise(() => {}))
    renderPage()
    expect(screen.getByText("Voltar")).toBeInTheDocument()
    expect(screen.queryByText("Progresso")).not.toBeInTheDocument()
  })

  it("renders the first step for a guest without touching session endpoints", async () => {
    m.loggedIn.mockReturnValue(false)
    renderPage()
    expect(await screen.findByText("Primeiro Mistério")).toBeInTheDocument()
    expect(m.session).not.toHaveBeenCalled()
    expect(m.start).not.toHaveBeenCalled()
  })

  it("starts a session when a logged-in user has none", async () => {
    renderPage()
    await screen.findByText("Primeiro Mistério")
    expect(m.start).toHaveBeenCalledWith("gozosos")
  })

  it("offers to resume when the saved session is mid-rosary", async () => {
    m.session.mockResolvedValue({ currentStep: 2, elapsedSeconds: 30 })
    renderPage()
    expect(await screen.findByText("Retomar terço?")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Continuar de onde parei" }))
    await waitFor(() => expect(screen.getByText("3 / 3")).toBeInTheDocument())
  })

  it("restarts the session from zero when the user chooses to", async () => {
    m.session.mockResolvedValue({ currentStep: 2, elapsedSeconds: 30 })
    renderPage()
    await screen.findByText("Retomar terço?")
    fireEvent.click(screen.getByRole("button", { name: "Começar do zero" }))
    await waitFor(() => expect(m.start).toHaveBeenCalledWith("gozosos", true))
  })

  it("mostra o texto em português por padrão e só troca para latim ao clicar", async () => {
    renderPage()
    await screen.findByText("A Anunciação")
    fireEvent.click(screen.getByRole("button", { name: /Próximo/ }))
    // passo "Pai Nosso 1/1": português primeiro
    expect(await screen.findByText("Pai nosso que estais no céu")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Ver em latim" }))
    expect(screen.getByText(/Pater noster, qui es in caelis/)).toHaveAttribute("lang", "la")
    expect(screen.queryByText("Pai nosso que estais no céu")).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Ver em português" }))
    expect(screen.getByText("Pai nosso que estais no céu")).toBeInTheDocument()
  })

  it("volta ao português ao mudar de passo e não oferece latim onde não há", async () => {
    renderPage()
    await screen.findByText("A Anunciação")
    // mistério: sem botão de latim
    expect(screen.queryByRole("button", { name: "Ver em latim" })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: /Próximo/ }))
    fireEvent.click(await screen.findByRole("button", { name: "Ver em latim" }))
    fireEvent.click(screen.getByRole("button", { name: /Próximo/ }))
    // Salve Rainha: novo passo abre em português
    expect(await screen.findByText("Salve, Rainha")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Ver em latim" })).toBeInTheDocument()
  })

  it("moves between steps with the Próximo / Anterior buttons", async () => {
    renderPage()
    await screen.findByText("Primeiro Mistério")
    expect(screen.getByText("1 / 3")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Próximo/ }))
    expect(await screen.findByText("Pai Nosso")).toBeInTheDocument()
    expect(screen.getByText("2 / 3")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Anterior/ }))
    expect(await screen.findByText("Primeiro Mistério")).toBeInTheDocument()
  })

  it("finishes the rosary and shows the completion overlay", async () => {
    renderPage()
    await screen.findByText("Primeiro Mistério")
    fireEvent.click(screen.getByRole("button", { name: /Próximo/ }))
    await screen.findByText("2 / 3")
    fireEvent.click(screen.getByRole("button", { name: /Próximo/ }))
    await screen.findByText("3 / 3")

    fireEvent.click(screen.getByRole("button", { name: /Concluir/ }))
    await waitFor(() => expect(m.finish).toHaveBeenCalledWith("gozosos"))
    expect(await screen.findByText("Terço concluído")).toBeInTheDocument()
  })

  it("shows the guest gate instead of finishing when not logged in", async () => {
    m.loggedIn.mockReturnValue(false)
    renderPage()
    await screen.findByText("Primeiro Mistério")
    fireEvent.click(screen.getByRole("button", { name: /Próximo/ }))
    await screen.findByText("2 / 3")
    fireEvent.click(screen.getByRole("button", { name: /Próximo/ }))
    await screen.findByText("3 / 3")

    fireEvent.click(screen.getByRole("button", { name: /Concluir/ }))
    expect(await screen.findByText("guest-gate")).toBeInTheDocument()
    expect(m.finish).not.toHaveBeenCalled()
  })

  it("shows a fallback when the rosary content is empty", async () => {
    m.get.mockResolvedValue([])
    renderPage()
    expect(await screen.findByText(/Não foi possível/)).toBeInTheDocument()
  })

  it("lets the person retry after a failed load", async () => {
    m.loggedIn.mockReturnValue(false)
    m.get.mockRejectedValueOnce(new Error("rede"))
    renderPage()
    expect(await screen.findByRole("alert")).toHaveTextContent(/Não foi possível/)
    m.get.mockResolvedValue([{ type: "prayer", title: "Sinal da Cruz", text: "Em nome do Pai" }])
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }))
    expect(await screen.findByText("Em nome do Pai")).toBeInTheDocument()
  })

  describe("contas de uma oração repetida (Ave Maria 1/10…)", () => {

    const AVES = [
      { type: "mystery", title: "Primeiro Mistério", text: "A Anunciação" },
      ...Array.from({ length: 10 }, (_, i) => ({
        type: "prayer", title: `Ave Maria ${i + 1}/10`, text: `Ave Maria número ${i + 1}`,
      })),
      { type: "prayer", title: "Salve Rainha", text: "Salve, Rainha" },
    ]

    beforeEach(() => { m.get.mockResolvedValue(AVES) })

    async function goToFirstAve() {
      renderPage()
      await screen.findByText("Primeiro Mistério")
      fireEvent.click(screen.getByRole("button", { name: /Próximo/ }))
      await screen.findByText("Ave Maria número 1")
    }

    it("pula direto para a conta tocada, sem apertar Próximo uma por uma", async () => {
      await goToFirstAve()

      fireEvent.click(screen.getByRole("button", { name: "Ave Maria 10 de 10" }))

      expect(await screen.findByText("Ave Maria número 10")).toBeInTheDocument()
      expect(screen.getByText("11 / 12")).toBeInTheDocument()
    })

    it("pula para uma conta do meio e também volta para uma anterior", async () => {
      await goToFirstAve()

      fireEvent.click(screen.getByRole("button", { name: "Ave Maria 5 de 10" }))
      expect(await screen.findByText("Ave Maria número 5")).toBeInTheDocument()

      fireEvent.click(screen.getByRole("button", { name: "Ave Maria 2 de 10" }))
      expect(await screen.findByText("Ave Maria número 2")).toBeInTheDocument()
    })

    it("marca a conta atual com aria-current e preenche as anteriores", async () => {
      await goToFirstAve()
      fireEvent.click(screen.getByRole("button", { name: "Ave Maria 7 de 10" }))
      await screen.findByText("Ave Maria número 7")

      expect(screen.getByRole("button", { name: "Ave Maria 7 de 10" }))
        .toHaveAttribute("aria-current", "step")
      expect(screen.getByRole("button", { name: "Ave Maria 6 de 10" }))
        .not.toHaveAttribute("aria-current")
    })

    it("grava o passo novo na sessão quando a pessoa está logada", async () => {
      await goToFirstAve()
      m.update.mockClear()

      fireEvent.click(screen.getByRole("button", { name: "Ave Maria 10 de 10" }))
      await screen.findByText("Ave Maria número 10")

      await waitFor(() => expect(m.update).toHaveBeenCalledWith("gozosos", 10, expect.any(Number)))
    })

    it("visitante também pula, mas nada é gravado", async () => {
      m.loggedIn.mockReturnValue(false)
      await goToFirstAve()

      fireEvent.click(screen.getByRole("button", { name: "Ave Maria 4 de 10" }))

      expect(await screen.findByText("Ave Maria número 4")).toBeInTheDocument()
      expect(m.update).not.toHaveBeenCalled()
    })

  })

})
