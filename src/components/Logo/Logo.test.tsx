import { readFileSync, existsSync } from "node:fs"
import { resolve } from "node:path"
import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"

import Logo from "./Logo"
import { logoSrc, type LogoVariant, type LogoTone } from "./logoSrc"

describe("Logo", () => {
  it("símbolo usa o PNG oficial, decorativo por padrão", () => {
    const { container } = render(<Logo />)
    const img = container.querySelector("img")!
    expect(img.getAttribute("src")).toBe("/icon-noBack-512.png")
    expect(img).toHaveAttribute("aria-hidden", "true")
  })

  it("com label vira imagem acessível", () => {
    render(<Logo variant="wordmark" label="Oratio" />)
    expect(screen.getByRole("img", { name: "Oratio" })).toBeInTheDocument()
  })

  it("auto usa o SVG adaptativo (segue o tema do aparelho)", () => {
    expect(logoSrc("wordmark", "auto")).toBe("/brand/wordmark/wordmark-adaptive.svg")
    expect(logoSrc("lockup", "auto")).toBe("/brand/lockup/horizontal-adaptive.svg")
    expect(logoSrc("lockup-vertical", "wine")).toBe("/brand/lockup/vertical-on-wine.svg")
  })

  it("todo caminho gerado existe em public/", () => {
    const variants: LogoVariant[] = ["symbol", "wordmark", "lockup", "lockup-vertical"]
    const tones: LogoTone[] = ["auto", "light", "dark", "wine", "mono"]
    for (const v of variants)
      for (const t of tones)
        expect(existsSync(resolve(process.cwd(), "public" + logoSrc(v, t))), logoSrc(v, t)).toBe(true)
    expect(readFileSync(resolve(process.cwd(), "public/icon-noBack-512.png")).length).toBeGreaterThan(0)
  })
})
