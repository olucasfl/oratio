import { render, screen, fireEvent } from "@testing-library/react"
import { MemoryRouter, useNavigate } from "react-router-dom"
import { describe, it, expect } from "vitest"

import PageTransition from "./PageTransition"

function Go() {
  const nav = useNavigate()
  return <button onClick={() => nav("/b")}>ir</button>
}

describe("PageTransition", () => {
  it("renderiza o conteúdo e remonta o wrapper ao trocar de rota", () => {
    render(
      <MemoryRouter initialEntries={["/a"]}>
        <PageTransition><Go /></PageTransition>
      </MemoryRouter>
    )
    const before = screen.getByTestId("page-transition")
    fireEvent.click(screen.getByText("ir"))
    expect(screen.getByTestId("page-transition")).not.toBe(before)
  })
})
