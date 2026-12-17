import { render, screen, fireEvent } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, it, expect, vi, beforeEach } from "vitest"

const navigateMock = vi.fn()
vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useNavigate: () => navigateMock,
}))
const isLoggedIn = vi.fn()
vi.mock("../../utils/auth", () => ({ isLoggedIn: () => isLoggedIn() }))
vi.mock("../GuestGateModal/GuestGateModal", () => ({ default: ({ open, message }: { open: boolean; message: string }) => (open ? <div>{message}</div> : null) }))

import SideRail from "./SideRail"

function renderRail(path = "/oratio/home") {
  return render(<MemoryRouter initialEntries={[path]}><SideRail /></MemoryRouter>)
}

describe("SideRail", () => {
  beforeEach(() => { navigateMock.mockClear(); localStorage.clear(); vi.unstubAllEnvs() })

  it("lista os grupos do canvas e navega ao tocar", () => {
    isLoggedIn.mockReturnValue(true)
    renderRail()
    expect(screen.getByText("Oração diária")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Bíblia de Estudo" }))
    expect(navigateMock).toHaveBeenCalledWith("/oratio/biblia")
  })

  it("marca a página atual", () => {
    isLoggedIn.mockReturnValue(true)
    renderRail("/oratio/biblia")
    expect(screen.getByRole("button", { name: "Bíblia de Estudo" })).toHaveAttribute("aria-current", "page")
  })

  it("visitante: item protegido abre o aviso em vez de navegar", () => {
    isLoggedIn.mockReturnValue(false)
    renderRail()
    fireEvent.click(screen.getByRole("button", { name: "Catecismo" }))
    expect(screen.getByText(/Catecismo completo/)).toBeInTheDocument()
    expect(navigateMock).not.toHaveBeenCalled()
  })

  it("Pote só aparece para a conta liberada", () => {
    vi.stubEnv("VITE_POTE_EMAIL", "usuario@exemplo.com")
    isLoggedIn.mockReturnValue(true)
    const { unmount } = renderRail()
    expect(screen.queryByRole("button", { name: /Pote/ })).toBeNull()
    unmount()
    localStorage.setItem("oratio-profile", JSON.stringify({ isAdmin: true, email: "usuario@exemplo.com" }))
    renderRail()
    expect(screen.getByRole("button", { name: /Pote/ })).toBeInTheDocument()
  })
})
