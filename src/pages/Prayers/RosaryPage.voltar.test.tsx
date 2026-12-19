import { render, screen, fireEvent } from "@testing-library/react"
import { MemoryRouter, Routes, Route } from "react-router-dom"
import { describe, it, expect, vi } from "vitest"

/* react-router de verdade: o que importa é o caminho do histórico.
   Escadinha: terço → lista de terços → categorias → home. O Voltar do terço
   NÃO pode empilhar a lista de novo (senão o Voltar da lista cai no terço). */
vi.mock("../../services/rosaryService", () => ({
  getRosary: vi.fn().mockResolvedValue([{ type: "mystery", title: "Primeiro Mistério", text: "A Anunciação" }]),
  finishRosary: vi.fn(),
  startRosary: vi.fn().mockResolvedValue({ currentStep: 0, elapsedSeconds: 0 }),
  getRosarySession: vi.fn().mockResolvedValue(null),
  updateRosaryStep: vi.fn().mockResolvedValue(undefined),
}))
vi.mock("../../utils/auth", () => ({ isLoggedIn: vi.fn().mockReturnValue(false) }))
vi.mock("../../components/GuestGateModal/GuestGateModal", () => ({ default: () => null }))

import RosaryPage from "./RosaryPage"
import useBackOrHome from "../../hooks/useBackOrHome"

function Lista({ nome, voltarPara }: { nome: string; voltarPara: string }) {
  const back = useBackOrHome(voltarPara)
  return <div><span>{nome}</span><button onClick={back}>voltar-{nome}</button></div>
}

describe("escadinha do Voltar nos terços", () => {
  it("terço → lista → categorias → home, um degrau por vez", async () => {
    render(
      <MemoryRouter initialEntries={["/oratio/home", "/oratio/prayers", "/oratio/rosary", "/oratio/rosary/gozosos"]} initialIndex={3}>
        <Routes>
          <Route path="/oratio/home" element={<div>tela-home</div>} />
          <Route path="/oratio/prayers" element={<Lista nome="categorias" voltarPara="/oratio/home" />} />
          <Route path="/oratio/rosary" element={<Lista nome="lista" voltarPara="/oratio/prayers" />} />
          <Route path="/oratio/rosary/:type" element={<RosaryPage />} />
        </Routes>
      </MemoryRouter>,
    )
    await screen.findByText("Primeiro Mistério")
    fireEvent.click(screen.getByText("Sair do Terço"))
    expect(await screen.findByText("lista")).toBeInTheDocument()
    fireEvent.click(screen.getByText("voltar-lista"))
    expect(await screen.findByText("categorias")).toBeInTheDocument()
    fireEvent.click(screen.getByText("voltar-categorias"))
    expect(await screen.findByText("tela-home")).toBeInTheDocument()
  })
})
