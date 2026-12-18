import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"

const navigate = vi.fn()
vi.mock("react-router-dom", async (orig) => ({ ...(await orig<typeof import("react-router-dom")>()), useNavigate: () => navigate }))
vi.mock("../../services/prayersService", () => ({
  getPrayerCategories: vi.fn().mockResolvedValue([{ name: "Marianas", slug: "marianas" }]),
  getPrayersByCategory: vi.fn().mockResolvedValue([{ id: "p1", title: "Ave Maria" }]),
}))

import GlobalSearch, { __resetPrayersCache } from "./GlobalSearch"

function setup() {
  render(<MemoryRouter><GlobalSearch/></MemoryRouter>)
  return screen.getByRole("combobox")
}

describe("GlobalSearch", () => {
  beforeEach(() => { navigate.mockClear(); __resetPrayersCache() })

  it("acha páginas sem acento e navega", () => {
    const input = setup()
    fireEvent.change(input, { target: { value: "confissao" } })
    fireEvent.mouseDown(screen.getByRole("option", { name: /Confissão/ }))
    expect(navigate).toHaveBeenCalledWith("/oratio/confissao")
  })

  it("acha orações (carregadas no foco) e abre pelo Enter", async () => {
    const input = setup()
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: "ave" } })
    await waitFor(() => expect(screen.getByRole("option", { name: /Ave Maria/ })).toBeTruthy())
    fireEvent.keyDown(input, { key: "Enter" })
    expect(navigate).toHaveBeenCalledWith("/oratio/prayer/p1")
  })

  it("acha livros da Bíblia", () => {
    const input = setup()
    fireEvent.change(input, { target: { value: "genesis" } })
    fireEvent.mouseDown(screen.getByRole("option", { name: /Gênesis/ }))
    expect(navigate).toHaveBeenCalledWith("/oratio/biblia/Gênesis")
  })

  it("mostra vazio e fecha com Esc", () => {
    const input = setup()
    fireEvent.change(input, { target: { value: "zzzzqq" } })
    expect(screen.getByText(/Nada encontrado/)).toBeTruthy()
    fireEvent.keyDown(input, { key: "Escape" })
    expect(screen.queryByText(/Nada encontrado/)).toBeNull()
  })

  it("versão compacta (celular): sem atalho de teclado e com placeholder curto", () => {
    render(<MemoryRouter><GlobalSearch compact/></MemoryRouter>)
    const input = screen.getByRole("combobox")
    expect(input.getAttribute("placeholder")).toBe("Buscar…")
    expect(screen.queryByText("Ctrl K")).toBeNull()
    fireEvent.change(input, { target: { value: "confissao" } })
    fireEvent.mouseDown(screen.getByRole("option", { name: /Confissão/ }))
    expect(navigate).toHaveBeenCalledWith("/oratio/confissao")
  })
})
