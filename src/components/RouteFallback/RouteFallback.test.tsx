import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"

import RouteFallback from "./RouteFallback"

describe("RouteFallback", () => {
  it("é um status acessível com esqueletos, não uma tela em branco", () => {
    const { container } = render(<RouteFallback />)
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true")
    expect(screen.getByText("Carregando…")).toBeInTheDocument()
    expect(container.querySelectorAll(".skeleton").length).toBeGreaterThanOrEqual(4)
  })
})
