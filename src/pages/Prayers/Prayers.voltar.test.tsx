import { render, screen, fireEvent } from "@testing-library/react"
import { MemoryRouter, Routes, Route } from "react-router-dom"
import { describe, it, expect, vi } from "vitest"

/* Aqui o react-router é de verdade (sem mock de navigate): o que importa é o
   caminho que o histórico faz. Voltar de uma oração = UMA página (a lista da
   categoria), nunca duas (a lista de categorias). */
vi.mock("../../services/prayersService", () => ({
  getPrayer: vi.fn().mockResolvedValue({ title: "Oração de Exemplo", content: "Texto de exemplo" }),
  completePrayer: vi.fn(),
}))
vi.mock("../../utils/auth", () => ({ isLoggedIn: vi.fn().mockReturnValue(true) }))
vi.mock("../../components/BottomNavbar/BottomNavbar", () => ({ default: () => null }))
vi.mock("../../components/ShareReadingButton/ShareReadingButton", () => ({ default: () => null }))

import Prayers from "./Prayers"

describe("Voltar na oração", () => {
  it("volta para a lista da categoria (uma página), não para as categorias", async () => {
    render(
      <MemoryRouter initialEntries={["/oratio/prayers", "/oratio/prayers/basicas", "/oratio/prayer/p1"]} initialIndex={2}>
        <Routes>
          <Route path="/oratio/prayers" element={<div>tela-categorias</div>} />
          <Route path="/oratio/prayers/:slug" element={<div>tela-lista-da-categoria</div>} />
          <Route path="/oratio/prayer/:id" element={<Prayers />} />
        </Routes>
      </MemoryRouter>,
    )
    await screen.findByText("Oração de Exemplo")
    fireEvent.click(await screen.findByRole("button", { name: /Voltar/ }))
    expect(await screen.findByText("tela-lista-da-categoria")).toBeInTheDocument()
    expect(screen.queryByText(/tela-categorias/)).toBeNull()
  })
})
