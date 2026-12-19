import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"

const navigate = vi.fn()
vi.mock("react-router-dom", async (orig) => ({ ...(await orig<typeof import("react-router-dom")>()), useNavigate: () => navigate }))
vi.mock("../../services/prayersService", () => ({
  getPrayerCategories: vi.fn().mockResolvedValue([{ name: "Orações Básicas", slug: "basicas" }]),
  getPrayersByCategory: vi.fn().mockResolvedValue([{ id: "p1", title: "Ave Maria" }, { id: "p2", title: "Pai Nosso" }]),
}))

import SearchFab from "./SearchSheet"
import { __resetPrayersCache } from "../GlobalSearch/searchIndex"

function setup() {
  render(<MemoryRouter><SearchFab /></MemoryRouter>)
  fireEvent.click(screen.getByRole("button", { name: "Buscar no Oratio" }))
  return screen.getByRole("dialog", { name: "Buscar no Oratio" })
}

describe("SearchSheet (lupa do celular)", () => {
  beforeEach(() => { navigate.mockClear(); __resetPrayersCache() })

  it("a lupa abre a folha sem focar o campo (o teclado só sobe ao tocar nele)", () => {
    setup()
    expect(screen.getByRole("searchbox")).toBeInTheDocument()
    expect(document.activeElement).not.toBe(screen.getByRole("searchbox"))
  })

  it("antes de digitar mostra sugestões específicas: terços, orações e livros (sem atalhos de páginas)", async () => {
    setup()
    expect(screen.getByText("Terços")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Mistérios Gozosos/ })).toBeInTheDocument()
    expect(screen.getByText("Livros da Bíblia")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Salmos" })).toBeInTheDocument()
    expect(screen.queryByText("Ir para")).toBeNull()
    expect(screen.queryByRole("button", { name: /Liturgia do dia/ })).toBeNull()
    expect(await screen.findByRole("button", { name: /Ave Maria/ })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Pai Nosso/ })).toBeInTheDocument()
  })

  it("digitando acha por nome, sem acento, e navega fechando a folha", async () => {
    setup()
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "confissao" } })
    fireEvent.click(await screen.findByRole("button", { name: /Confissão/ }))
    expect(navigate).toHaveBeenCalledWith("/oratio/confissao")
    expect(screen.queryByRole("dialog")).toBeNull() // fechada = aria-hidden
  })

  it("Enter abre o primeiro resultado", async () => {
    setup()
    const input = screen.getByRole("searchbox")
    fireEvent.change(input, { target: { value: "ave" } })
    await waitFor(() => expect(screen.getByRole("button", { name: /Ave Maria/ })).toBeInTheDocument())
    fireEvent.keyDown(input, { key: "Enter" })
    expect(navigate).toHaveBeenCalledWith("/oratio/prayer/p1")
  })

  it("sem resultado mostra mensagem; Cancelar e Esc fecham", () => {
    setup()
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzzzqq" } })
    expect(screen.getByText(/Nada encontrado/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }))
    expect(screen.queryByRole("dialog")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Buscar no Oratio" }))
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    fireEvent.keyDown(window, { key: "Escape" })
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("o botão de limpar esvazia o campo", () => {
    setup()
    const input = screen.getByRole("searchbox") as HTMLInputElement
    fireEvent.change(input, { target: { value: "ave" } })
    fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }))
    expect(input.value).toBe("")
  })
})
