import { render, screen, fireEvent } from "@testing-library/react"
import { MemoryRouter, Routes, Route } from "react-router-dom"
import { describe, it, expect, vi } from "vitest"

/* Aqui o react-router é de verdade (sem mock de navigate). Voltar de uma oração leva SEMPRE à lista da categoria
   dela (o pai), venha a pessoa de onde vier — inclusive sem passar pela lista (link do Vox). */
vi.mock("../../services/prayersService", () => ({
  getPrayer: vi.fn().mockResolvedValue({ title: "Oração de Exemplo", content: "Texto de exemplo", category: { slug: "basicas" } }),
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

  it("aberta de fora (ex.: botão do Vox, sem passar pela categoria), o voltar também vai à categoria da oração", async () => {
    render(
      <MemoryRouter initialEntries={["/oratio/santo-do-dia", "/oratio/vox", "/oratio/prayer/p1"]} initialIndex={2}>
        <Routes>
          <Route path="/oratio/prayers/:slug" element={<div>tela-lista-da-categoria</div>} />
          <Route path="/oratio/prayer/:id" element={<Prayers />} />
          <Route path="*" element={<div>outra-tela</div>} />
        </Routes>
      </MemoryRouter>,
    )
    await screen.findByText("Oração de Exemplo")
    fireEvent.click(await screen.findByRole("button", { name: /Voltar/ }))
    expect(await screen.findByText("tela-lista-da-categoria")).toBeInTheDocument()
  })
})
