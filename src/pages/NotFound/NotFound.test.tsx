import { render, screen, act, fireEvent } from "@testing-library/react"
import { MemoryRouter, Routes, Route } from "react-router-dom"
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

const isLoggedIn = vi.fn()
vi.mock("../../utils/auth", () => ({ isLoggedIn: () => isLoggedIn() }))

import NotFound from "./NotFound"

function setup() {
  return render(
    <MemoryRouter initialEntries={["/nada-aqui"]}>
      <Routes>
        <Route path="/login" element={<p>tela de login</p>} />
        <Route path="/oratio/home" element={<p>tela inicial</p>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </MemoryRouter>
  )
}

describe("NotFound", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => vi.useRealTimers())

  it("deslogado: vai para /login", () => {
    isLoggedIn.mockReturnValue(false)
    setup()
    expect(screen.getByText("tela de login")).toBeInTheDocument()
  })

  it("logado: mostra 404 com contagem e redireciona ao fim", () => {
    isLoggedIn.mockReturnValue(true)
    setup()
    expect(screen.getByRole("heading", { name: "Página não encontrada" })).toBeInTheDocument()
    expect(screen.getByText("8s")).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(8100) })
    expect(screen.getByText("tela inicial")).toBeInTheDocument()
  })

  it("logado: o botão leva ao início na hora", () => {
    isLoggedIn.mockReturnValue(true)
    setup()
    fireEvent.click(screen.getByRole("button", { name: "Ir para o início" }))
    expect(screen.getByText("tela inicial")).toBeInTheDocument()
  })
})
