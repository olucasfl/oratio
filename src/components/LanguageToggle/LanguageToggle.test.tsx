import { render, screen, fireEvent } from "@testing-library/react"
import { describe, it, expect, vi } from "vitest"
import LanguageToggle from "./LanguageToggle"

describe("LanguageToggle", () => {
  it("marca Português quando não está em latim", () => {
    render(<LanguageToggle latin={false} onChange={() => {}} />)
    expect(screen.getByRole("button", { name: "Português" })).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("button", { name: "Latim" })).toHaveAttribute("aria-pressed", "false")
  })

  it("escolhe o idioma pelos botões e troca pelo ⇄", () => {
    const onChange = vi.fn()
    const { rerender } = render(<LanguageToggle latin={false} onChange={onChange} />)
    fireEvent.click(screen.getByRole("button", { name: "Latim" }))
    expect(onChange).toHaveBeenLastCalledWith(true)
    fireEvent.click(screen.getByRole("button", { name: "Trocar idioma" }))
    expect(onChange).toHaveBeenLastCalledWith(true)
    rerender(<LanguageToggle latin={true} onChange={onChange} />)
    fireEvent.click(screen.getByRole("button", { name: "Trocar idioma" }))
    expect(onChange).toHaveBeenLastCalledWith(false)
    fireEvent.click(screen.getByRole("button", { name: "Português" }))
    expect(onChange).toHaveBeenLastCalledWith(false)
  })
})
