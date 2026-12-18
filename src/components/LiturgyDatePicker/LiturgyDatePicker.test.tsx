import { render, screen, fireEvent } from "@testing-library/react"
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

import LiturgyDatePicker from "./LiturgyDatePicker"

// sábado, 12/12/2026
beforeEach(() => {
  window.scrollTo = vi.fn() // useLockBodyScroll (jsdom não implementa)
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(new Date(2026, 11, 12, 12, 0, 0))
})

afterEach(() => vi.useRealTimers())

function setup(selectedOffset = 0) {
  const onSelect = vi.fn()
  const onClose = vi.fn()
  render(
    <LiturgyDatePicker open selectedOffset={selectedOffset} onSelect={onSelect} onClose={onClose} />
  )
  return { onSelect, onClose }
}

describe("LiturgyDatePicker", () => {

  it("não renderiza nada fechado", () => {
    const { container } = render(
      <LiturgyDatePicker open={false} selectedOffset={0} onSelect={vi.fn()} onClose={vi.fn()} />
    )
    expect(container).toBeEmptyDOMElement()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("abre no mês do dia mostrado e marca hoje e o dia escolhido", () => {
    setup(0)
    expect(screen.getByText("dezembro de 2026")).toBeInTheDocument()
    const hoje = screen.getByRole("button", { name: "sábado, 12 de dezembro de 2026" })
    expect(hoje).toHaveAttribute("aria-current", "date")
    expect(hoje).toHaveAttribute("aria-pressed", "true")
  })

  it("abre no mês do dia que está na tela, não no de hoje", () => {
    setup(20) // 01/01/2027
    expect(screen.getByText("janeiro de 2027")).toBeInTheDocument()
  })

  it("tocar num dia devolve quantos dias ele está de hoje e fecha", () => {
    const { onSelect, onClose } = setup(0)
    fireEvent.click(screen.getByRole("button", { name: "sexta-feira, 25 de dezembro de 2026" }))
    expect(onSelect).toHaveBeenCalledWith(13)
    expect(onClose).toHaveBeenCalled()
  })

  it("navega para outro mês e outro ano e escolhe uma data do passado", () => {
    const { onSelect } = setup(0)

    fireEvent.click(screen.getByRole("button", { name: "Mês anterior" }))
    expect(screen.getByText("novembro de 2026")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Ano anterior" }))
    expect(screen.getByText("novembro de 2025")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "terça-feira, 25 de novembro de 2025" }))
    // de 25/11/2025 a 12/12/2026 são 382 dias
    expect(onSelect).toHaveBeenCalledWith(-382)
  })

  it("virar de dezembro para janeiro troca o ano", () => {
    setup(0)
    fireEvent.click(screen.getByRole("button", { name: "Próximo mês" }))
    expect(screen.getByText("janeiro de 2027")).toBeInTheDocument()
  })

  it("'Ir para hoje' volta pro offset 0 de qualquer mês", () => {
    const { onSelect, onClose } = setup(400)
    fireEvent.click(screen.getByRole("button", { name: "Ir para hoje" }))
    expect(onSelect).toHaveBeenCalledWith(0)
    expect(onClose).toHaveBeenCalled()
  })

  it("não deixa navegar para além do último ano oferecido", () => {
    setup(0)
    for (let i = 0; i < 80; i++) {
      const next = screen.getByRole("button", { name: "Próximo ano" })
      if ((next as HTMLButtonElement).disabled) break
      fireEvent.click(next)
    }
    expect(screen.getByText("dezembro de 2100")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Próximo ano" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Próximo mês" })).toBeDisabled()
  })

  it("fecha com Esc, pelo botão X e clicando fora", () => {
    const { onClose } = setup(0)

    fireEvent.keyDown(document, { key: "Escape" })
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole("button", { name: "Fechar calendário" }))
    expect(onClose).toHaveBeenCalledTimes(2)

    fireEvent.click(screen.getByRole("dialog").parentElement!)
    expect(onClose).toHaveBeenCalledTimes(3)
  })

  it("clicar dentro da folha não fecha", () => {
    const { onClose } = setup(0)
    fireEvent.click(screen.getByRole("dialog"))
    expect(onClose).not.toHaveBeenCalled()
  })

})
