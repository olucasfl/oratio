import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"

import OIcon from "./OIcon"
import { ICONS, type OIconName } from "./icons"

describe("OIcon", () => {
  it("decorativo por padrão; com label vira imagem", () => {
    const { container, rerender } = render(<OIcon name="home" />)
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
    rerender(<OIcon name="home" label="Início" />)
    expect(screen.getByRole("img", { name: "Início" })).toBeInTheDocument()
  })

  it("terço desenha as contas (círculos dourados)", () => {
    const { container } = render(<OIcon name="terco" />)
    expect(container.querySelectorAll("circle").length).toBeGreaterThanOrEqual(8)
  })

  it("todos os ícones têm traço principal e renderizam", () => {
    for (const name of Object.keys(ICONS) as OIconName[]) {
      const { container, unmount } = render(<OIcon name={name} />)
      expect(container.querySelectorAll("path").length, name).toBeGreaterThan(0)
      unmount()
    }
  })
})
