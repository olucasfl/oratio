import { render, screen, act, fireEvent } from "@testing-library/react"
import { MemoryRouter, Routes, Route } from "react-router-dom"
import { describe, it, expect, vi, afterEach } from "vitest"

import LoadingScreen, { type LoadingVariant } from "./LoadingScreen"

const wrap = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>)

afterEach(() => { vi.useRealTimers() })

describe("LoadingScreen", () => {
  const variantes: [LoadingVariant, string][] = [
    ["geral", "Carregando…"],
    ["oracao", "Preparando a oração…"],
    ["terco", "Abrindo o terço…"],
    ["biblia", "Abrindo a Bíblia…"],
    ["liturgia", "Buscando a liturgia…"],
    ["santo", "Buscando o santo do dia…"],
  ]

  it.each(variantes)("variante %s mostra o texto próprio e o Voltar", (variant, texto) => {
    wrap(<LoadingScreen variant={variant} />)
    expect(screen.getByTestId("loading-screen")).toHaveAttribute("aria-busy", "true")
    expect(screen.getByText(texto)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Voltar/ })).toBeInTheDocument()
  })

  it("aceita um texto personalizado", () => {
    wrap(<LoadingScreen label="Abrindo o dia…" />)
    expect(screen.getByText("Abrindo o dia…")).toBeInTheDocument()
  })

  it("Voltar sem histórico vai para o destino de segurança", () => {
    render(
      <MemoryRouter initialEntries={["/carregando"]}>
        <Routes>
          <Route path="/carregando" element={<LoadingScreen backTo="/destino" />} />
          <Route path="/destino" element={<div>tela-destino</div>} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole("button", { name: /Voltar/ }))
    expect(screen.getByText("tela-destino")).toBeInTheDocument()
  })

  it("depois de 8 s avisa que está demorando e oferece tentar de novo", () => {
    vi.useFakeTimers()
    wrap(<LoadingScreen />)
    expect(screen.queryByText(/demorando/)).toBeNull()
    act(() => { vi.advanceTimersByTime(8100) })
    expect(screen.getByText(/demorando/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Tentar de novo/ })).toBeInTheDocument()
  })

  it("embutido não tem Voltar até demorar", () => {
    vi.useFakeTimers()
    wrap(<LoadingScreen embedded />)
    expect(screen.queryByRole("button", { name: /Voltar/ })).toBeNull()
    act(() => { vi.advanceTimersByTime(8100) })
    expect(screen.getByRole("button", { name: /Voltar/ })).toBeInTheDocument()
  })
})
