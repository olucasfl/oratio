import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, it, expect } from "vitest"

import RouteFallback from "./RouteFallback"

describe("RouteFallback", () => {
  it("é um status acessível com botão Voltar, não uma tela em branco", () => {
    render(<MemoryRouter><RouteFallback /></MemoryRouter>)
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true")
    expect(screen.getByText("Carregando…")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Voltar/ })).toBeInTheDocument()
  })
})
