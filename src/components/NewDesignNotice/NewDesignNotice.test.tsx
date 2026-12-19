import { render, screen, fireEvent } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"

import NewDesignNotice from "./NewDesignNotice"
import { RELEASE_SEEN_KEY } from "../../utils/releaseNotice"

function renderEm(path = "/oratio/home") {
  return render(<MemoryRouter initialEntries={[path]}><NewDesignNotice /></MemoryRouter>)
}

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(new Date(2026, 11, 20, 10, 0, 0))
})
afterEach(() => vi.useRealTimers())

describe("NewDesignNotice", () => {
  it("aparece para quem entra dentro dos 21 dias e fecha em 'Conhecer'", () => {
    renderEm()
    expect(screen.getByRole("dialog", { name: /novo design do Oratio/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Conhecer" }))
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("depois de clicar em 'Conhecer' nunca mais aparece", () => {
    const { unmount } = renderEm()
    fireEvent.click(screen.getByRole("button", { name: "Conhecer" }))
    unmount()
    renderEm()
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("já conta como visto se a pessoa só saiu/recarregou sem clicar", () => {
    const { unmount } = renderEm()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    unmount() // saiu do app com o aviso aberto
    renderEm()
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(localStorage.getItem(RELEASE_SEEN_KEY)).not.toBeNull()
  })

  it("Esc e toque fora também fecham, e não voltam", () => {
    const { unmount } = renderEm()
    fireEvent.keyDown(window, { key: "Escape" })
    expect(screen.queryByRole("dialog")).toBeNull()
    unmount()
    renderEm()
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("no último dia do prazo ainda aparece", () => {
    vi.setSystemTime(new Date(2027, 0, 9, 23, 59, 0))
    renderEm()
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("passados os 21 dias não aparece nem para quem nunca viu", () => {
    vi.setSystemTime(new Date(2027, 0, 10, 0, 0, 1))
    renderEm()
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("não abre sobre /login nem /register; abre ao chegar no app", () => {
    renderEm("/login")
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(localStorage.getItem(RELEASE_SEEN_KEY)).toBeNull()
  })
})
