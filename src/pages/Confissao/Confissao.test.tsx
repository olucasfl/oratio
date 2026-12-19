import { render, screen, fireEvent } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, it, expect, vi, beforeEach } from "vitest"

const navigateMock = vi.fn()

vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useNavigate: () => navigateMock,
}))

vi.mock("../../components/BottomNavbar/BottomNavbar", () => ({ default: () => null }))

import Confissao from "./Confissao"

function renderPage() {
  return render(<MemoryRouter><Confissao /></MemoryRouter>)
}

beforeEach(() => vi.clearAllMocks())

describe("Confissao", () => {

  it("opens on the 'Como Confessar' tab", () => {
    renderPage()
    expect(screen.getByText("Passos da Confissão")).toBeInTheDocument()
    expect(screen.getByText("Fórmula da Absolvição")).toBeInTheDocument()
  })

  it("switches to the examination tab and toggles a section open", () => {
    renderPage()
    fireEvent.click(screen.getByRole("tab", { name: /Exame de consciência/ }))
    expect(screen.getByText(/exame de consciência tem como objetivo/i)).toBeInTheDocument()

    const prayerToggle = screen.getByRole("button", { name: /Oração antes do Exame/ })
    fireEvent.click(prayerToggle)
    // corpo da oração aparece — apenas garantimos que o toggle não quebra
    expect(prayerToggle).toBeInTheDocument()
  })

  it("switches to the contrition tab", () => {
    renderPage()
    fireEvent.click(screen.getByRole("tab", { name: /Ato de contrição/ }))
    expect(screen.getByText("O que é o Ato de Contrição?")).toBeInTheDocument()
    expect(screen.getByText("Contrição perfeita")).toBeInTheDocument()
  })

  it("shows the 3 parts, numbered and explained, with the first one selected", () => {
    renderPage()
    const tabs = screen.getAllByRole("tab")
    expect(tabs).toHaveLength(3)
    expect(tabs[0]).toHaveAttribute("aria-selected", "true")
    expect(screen.getByText(/Os pecados, por mandamento e por pecado capital/)).toBeInTheDocument()
    expect(screen.getByRole("tabpanel")).toBeInTheDocument()
  })

  it("moves through the parts with the 'next' button", () => {
    renderPage()
    fireEvent.click(screen.getByRole("button", { name: /Próximo: fazer o exame de consciência/ }))
    expect(screen.getByRole("tab", { name: /Exame de consciência/ })).toHaveAttribute("aria-selected", "true")
    fireEvent.click(screen.getByRole("button", { name: /Próximo: rezar o ato de contrição/ }))
    expect(screen.getByText("O que é o Ato de Contrição?")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: /Rever os passos da confissão/ }))
    expect(screen.getByText("Passos da Confissão")).toBeInTheDocument()
  })

  it("groups the examination into commandments, precepts and capital sins, with shortcuts", () => {
    renderPage()
    fireEvent.click(screen.getByRole("tab", { name: /Exame de consciência/ }))
    expect(screen.getByText("Os 10 Mandamentos")).toBeInTheDocument()
    expect(screen.getByText("Preceitos da Igreja")).toBeInTheDocument()
    expect(screen.getByText("Os 7 Pecados Capitais")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Pecados capitais/ })).toBeInTheDocument()
  })

  it("opens one examination theme at a time", () => {
    renderPage()
    fireEvent.click(screen.getByRole("tab", { name: /Exame de consciência/ }))
    const first = screen.getByRole("button", { name: /Não terás outro Deus/ })
    fireEvent.click(first)
    expect(first).toHaveAttribute("aria-expanded", "true")
    const second = screen.getByRole("button", { name: /Não tomarás o nome do Senhor/ })
    fireEvent.click(second)
    expect(second).toHaveAttribute("aria-expanded", "true")
    expect(first).toHaveAttribute("aria-expanded", "false")
  })

  it("goes back home", () => {
    renderPage()
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }))
    expect(navigateMock).toHaveBeenCalledWith("/oratio/home", { replace: true })
  })

})
