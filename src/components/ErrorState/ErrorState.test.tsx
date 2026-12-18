import { render, screen, fireEvent } from "@testing-library/react"
import { describe, it, expect, vi } from "vitest"

import ErrorState from "./ErrorState"

describe("ErrorState", () => {
  it("rede: anuncia como alerta e oferece tentar de novo", () => {
    const retry = vi.fn()
    render(<ErrorState kind="network" onRetry={retry} />)
    expect(screen.getByRole("alert")).toHaveTextContent("Sem conexão")
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }))
    expect(retry).toHaveBeenCalledOnce()
  })

  it("sem onRetry não mostra o botão", () => {
    render(<ErrorState kind="notFound" />)
    expect(screen.queryByRole("button")).toBeNull()
  })

  it("vazio é status (não alerta) e aceita texto próprio", () => {
    render(<ErrorState kind="empty" title="Sem anotações" message="Anote um versículo." />)
    expect(screen.getByRole("status")).toHaveTextContent("Sem anotações")
    expect(screen.getByText("Anote um versículo.")).toBeInTheDocument()
  })
})
