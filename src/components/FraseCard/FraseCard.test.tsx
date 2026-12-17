import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { describe, it, expect, vi, beforeEach } from "vitest"

const resgatar = vi.fn()
const state = { frase: { id: 1, texto: "Texto de exemplo", autor: "Autor de Teste", origem: "", referencia: "", categoria: "" } as null | Record<string, unknown>, resgatada: false }
vi.mock("../../hooks/useFraseDiaria", () => ({ useFraseDiaria: () => ({ ...state, resgatar }) }))
const isLoggedIn = vi.fn()
vi.mock("../../utils/auth", () => ({ isLoggedIn: () => isLoggedIn() }))
vi.mock("../GuestGateModal/GuestGateModal", () => ({ default: ({ open }: { open: boolean }) => (open ? <div>gate</div> : null) }))

import FraseCard from "./FraseCard"

describe("FraseCard", () => {
  beforeEach(() => { resgatar.mockClear(); state.resgatada = false; state.frase = { id: 1, texto: "Texto de exemplo", autor: "Autor de Teste", origem: "", referencia: "", categoria: "" } })

  it("logado: começa fechada, abre ao tocar (resgata uma vez) e fecha de novo", async () => {
    isLoggedIn.mockReturnValue(true)
    render(<FraseCard />)
    expect(screen.queryByText(/Texto de exemplo/)).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Ver a frase do dia" }))
    expect(await screen.findByText(/Texto de exemplo/)).toBeInTheDocument()
    expect(screen.getByText(/Autor de Teste/)).toBeInTheDocument()
    expect(resgatar).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole("button", { name: "Fechar a frase do dia" }))
    await waitFor(() => expect(screen.queryByText(/Texto de exemplo/)).toBeNull())
    fireEvent.click(screen.getByRole("button", { name: "Ver a frase do dia" }))
    expect(await screen.findByText(/Texto de exemplo/)).toBeInTheDocument()
  })

  it("visitante: convida a criar conta e abre o aviso ao tocar", () => {
    isLoggedIn.mockReturnValue(false)
    render(<FraseCard />)
    expect(screen.queryByText(/Texto de exemplo/)).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Ver a frase do dia" }))
    expect(screen.getByText("gate")).toBeInTheDocument()
    expect(resgatar).not.toHaveBeenCalled()
  })

  it("sem frase não renderiza nada", () => {
    isLoggedIn.mockReturnValue(true)
    state.frase = null
    const { container } = render(<FraseCard />)
    expect(container).toBeEmptyDOMElement()
  })
})
