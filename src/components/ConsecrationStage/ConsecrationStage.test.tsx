import { render, screen, fireEvent } from "@testing-library/react"
import { describe, it, expect, vi } from "vitest"

import ConsecrationStage, { type DayState } from "./ConsecrationStage"

const days = [1, 2, 3, 4].map((n) => ({ id: `d${n}`, dayNumber: n, title: `Título ${n}` }))
const estados: Record<number, DayState> = { 1: "done", 2: "current", 3: "late", 4: "locked" }

function montar(extra: Partial<React.ComponentProps<typeof ConsecrationStage>> = {}) {
  const onOpenDay = vi.fn()
  render(
    <ConsecrationStage
      title="Esvaziar-se do mundo" start={1} end={4} days={days} loading={false}
      stateOf={(n) => estados[n]} waiting={false} nextDay={4} defaultOpen onOpenDay={onOpenDay}
      {...extra}
    />,
  )
  return onOpenDay
}

describe("ConsecrationStage", () => {
  it("descreve cada dia pelo estado (acessível) e mostra o progresso da etapa", () => {
    montar()
    expect(screen.getByRole("button", { name: /Dia 1, concluído/ })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Dia 2, é hoje/ })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Dia 3, em atraso/ })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Dia 4, ainda não liberado/ })).toBeInTheDocument()
    expect(screen.getByText("em breve")).toBeInTheDocument()
  })

  it("qualquer dia abre (ler a oração é livre), inclusive os ainda não liberados", () => {
    const onOpenDay = montar()
    fireEvent.click(screen.getByRole("button", { name: /Dia 4/ }))
    expect(onOpenDay).toHaveBeenCalledWith(4)
  })

  it("a sanfona fecha e abre no cabeçalho", async () => {
    montar()
    const cab = screen.getByRole("button", { name: /Esvaziar-se do mundo/ })
    expect(cab).toHaveAttribute("aria-expanded", "true")
    fireEvent.click(cab)
    expect(cab).toHaveAttribute("aria-expanded", "false")
  })

  it("fechada por padrão quando defaultOpen é falso", () => {
    montar({ defaultOpen: false })
    expect(screen.queryByRole("button", { name: /Dia 1/ })).toBeNull()
  })

  it("antes de a jornada começar mostra 'a chegar'", () => {
    montar({ waiting: true, stateOf: () => "locked", nextDay: 1 })
    expect(screen.getByText("a chegar")).toBeInTheDocument()
  })

  it("etapa toda concluída mostra 'completa'", () => {
    montar({ stateOf: () => "done", nextDay: null })
    expect(screen.getByText("completa")).toBeInTheDocument()
  })
})
