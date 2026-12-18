import { render } from "@testing-library/react"
import { describe, it, expect } from "vitest"

import AuthBrandPanel from "./AuthBrandPanel"

describe("AuthBrandPanel", () => {
  it("é decorativo (aria-hidden) e traz o emblema, o wordmark e a frase", () => {
    const { container } = render(<AuthBrandPanel />)
    expect(container.querySelector("aside")).toHaveAttribute("aria-hidden", "true")
    expect(container.querySelector("img")!.getAttribute("src")).toContain("icon-noBack")
    expect(container.querySelector("[aria-label=\"Oratio\"]")).not.toBeNull()
    expect(container.textContent).toContain("Oração · Estudo · Caminho")
  })
})
