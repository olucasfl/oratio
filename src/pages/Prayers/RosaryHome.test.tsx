import { render, screen, fireEvent } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

const navigateMock = vi.fn()

vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useNavigate: () => navigateMock,
}))

vi.mock("../../services/rosaryService", () => ({ getRosaryProgress: vi.fn() }))
vi.mock("../../components/BottomNavbar/BottomNavbar", () => ({ default: () => null }))
vi.mock("../../components/ShareReadingButton/ShareReadingButton", () => ({ default: () => <div>share</div> }))
vi.mock("../../utils/rosaryList", () => ({
  ROSARIES: [
    { slug: "gozosos", name: "Mistérios Gozosos" },
    { slug: "dolorosos", name: "Mistérios Dolorosos" },
    { slug: "sete-dores", name: "Terço das 7 Dores de Maria" },
  ],
}))

import { getRosaryProgress } from "../../services/rosaryService"
import RosaryHome from "./RosaryHome"

const getRosaryProgressMock = getRosaryProgress as unknown as ReturnType<typeof vi.fn>

function renderPage() {
  return render(<MemoryRouter><RosaryHome /></MemoryRouter>)
}

afterEach(() => { vi.useRealTimers() })

beforeEach(() => {
  vi.clearAllMocks()
  getRosaryProgressMock.mockResolvedValue([])
})

describe("RosaryHome", () => {

  it("lists the rosaries from the catalogue", async () => {
    renderPage()
    expect(screen.getByText("Mistérios Gozosos")).toBeInTheDocument()
    expect(screen.getByText("Mistérios Dolorosos")).toBeInTheDocument()
  })

  it("filters the list by search", () => {
    renderPage()
    fireEvent.change(screen.getByPlaceholderText("Pesquisar terço..."), { target: { value: "doloroso" } })
    expect(screen.getByText("Mistérios Dolorosos")).toBeInTheDocument()
    expect(screen.queryByText("Mistérios Gozosos")).not.toBeInTheDocument()
  })

  it("shows an empty state when nothing matches", () => {
    renderPage()
    fireEvent.change(screen.getByPlaceholderText("Pesquisar terço..."), { target: { value: "zzz" } })
    expect(screen.getByText("Nenhum terço encontrado.")).toBeInTheDocument()
  })

  it("opens a rosary on click", () => {
    renderPage()
    fireEvent.click(screen.getByText("Mistérios Gozosos"))
    expect(navigateMock).toHaveBeenCalledWith("/oratio/rosary/gozosos")
  })

  it("shows a resume badge when there is saved progress", async () => {
    getRosaryProgressMock.mockResolvedValue([{ type: "gozosos", currentStep: 4, totalSteps: 20 }])
    renderPage()
    expect(await screen.findByText(/Continuar/)).toHaveTextContent("5/20")
  })

  describe("atalho do dia", () => {

    function setDay(iso: string) {
      vi.useFakeTimers({ toFake: ["Date"] })
      vi.setSystemTime(new Date(`${iso}T12:00:00`))
    }

    it("não esconde nem reordena os terços: todos seguem na lista e só o de hoje tem o selo", () => {
      setDay("2026-12-22")
      renderPage()
      expect(screen.getByText("Mistérios Gozosos")).toBeInTheDocument()
      expect(screen.getByText("Terço das 7 Dores de Maria")).toBeInTheDocument()
      expect(screen.getAllByText("Hoje", { selector: "em" })).toHaveLength(1)
    })

    it("não há mais faixa de sugestão: só o selo Hoje no terço do dia", () => {
      setDay("2026-12-22") // terça: Dolorosos
      renderPage()
      expect(screen.queryByRole("region", { name: "Terço sugerido para hoje" })).not.toBeInTheDocument()
      expect(screen.queryByRole("button", { name: "Rezar o de hoje" })).not.toBeInTheDocument()
      const selo = screen.getByText("Hoje", { selector: "em" })
      expect(selo.closest("strong")).toHaveTextContent("Mistérios Dolorosos")
    })

    it("terço sem dia fixo (Sete Dores) nunca ganha o selo", () => {
      setDay("2026-12-25") // sexta: Dolorosos
      renderPage()
      expect(screen.getByText("Terço das 7 Dores de Maria").closest("strong")).not.toHaveTextContent("Hoje")
    })

  })

})
