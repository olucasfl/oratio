import { render } from "@testing-library/react"
import { describe, it, expect } from "vitest"

import AuthBrandPanel from "./AuthBrandPanel"

describe("AuthBrandPanel", () => {
  it("é decorativo (aria-hidden) e traz o lockup sobre vinho", () => {
    const { container } = render(<AuthBrandPanel />)
    expect(container.querySelector("aside")).toHaveAttribute("aria-hidden", "true")
    expect(container.querySelector("img")!.getAttribute("src")).toBe("/brand/lockup/vertical-on-wine.svg")
  })
})
