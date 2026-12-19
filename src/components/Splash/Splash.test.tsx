import { render, screen, act } from "@testing-library/react"
import { describe, it, expect, vi, afterEach } from "vitest"

import Splash from "./Splash"

afterEach(() => { vi.useRealTimers(); sessionStorage.clear() })

describe("Splash", () => {
  it("é um status acessível e mostra a marca", () => {
    render(<Splash progress={0.3} ready={false} />)
    expect(screen.getByRole("status", { name: "Carregando o Oratio" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Oratio" })).toBeInTheDocument()
  })

  it("não sai enquanto o app por baixo não está pronto", () => {
    vi.useFakeTimers()
    const onDone = vi.fn()
    render(<Splash progress={1} ready={false} onDone={onDone} />)
    act(() => { vi.advanceTimersByTime(20000) })
    expect(onDone).not.toHaveBeenCalled()
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true")
  })
})
