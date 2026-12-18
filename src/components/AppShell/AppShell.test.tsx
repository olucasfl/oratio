import { render, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { describe, it, expect, vi } from "vitest"

vi.mock("../MenuDrawer/MenuDrawer", () => ({ default: () => <div data-testid="menu" /> }))
vi.mock("../BottomNavbar/BottomNavbar", () => ({ default: () => <div data-testid="navbar" /> }))

import AppShell from "./AppShell"

describe("AppShell", () => {
  it("renderiza menu, conteúdo da rota e barra uma única vez", () => {
    render(
      <MemoryRouter initialEntries={["/oratio/home"]}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/oratio/home" element={<p>conteúdo</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getAllByTestId("menu")).toHaveLength(1)
    expect(screen.getAllByTestId("navbar")).toHaveLength(1)
    expect(screen.getByText("conteúdo")).toBeInTheDocument()
  })

  it("o menu flutuante só aparece na Home (até a Fase 5)", () => {
    render(
      <MemoryRouter initialEntries={["/oratio/prayers"]}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/oratio/prayers" element={<p>orações</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )
    expect(screen.queryByTestId("menu")).toBeNull()
    expect(screen.getByTestId("navbar")).toBeInTheDocument()
  })
})
