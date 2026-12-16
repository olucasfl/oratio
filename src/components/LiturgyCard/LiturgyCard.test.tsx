import { render, screen, fireEvent } from "@testing-library/react"
import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("../LiturgyReadingButtons/LiturgyReadingButtons", () => ({ default: () => <div>reading-buttons</div> }))
vi.mock("../SaintOfDayCard/SaintOfDayCard", () => ({ default: () => <div>saint-card</div> }))

import LiturgyCard from "./LiturgyCard"

const baseProps = {
  liturgy: { liturgia: "São Bento, abade", cor: "branco" } as never,
  loadingLiturgy: false,
  liturgyError: null as string | null,
  dateOffset: 0,
  setDateOffset: vi.fn(),
  displayDateLabel: "Hoje",
}

beforeEach(() => {
  vi.clearAllMocks()
  window.scrollTo = vi.fn() // useLockBodyScroll do calendário
})

describe("LiturgyCard", () => {

  it("renders the celebration name, grade and liturgical colour", () => {
    render(<LiturgyCard {...baseProps} />)
    expect(screen.getByText("São Bento, abade")).toBeInTheDocument()
    expect(screen.getByText("Tempo litúrgico · Branco")).toBeInTheDocument()
    expect(screen.getByText("reading-buttons")).toBeInTheDocument()
    expect(screen.getByText("saint-card")).toBeInTheDocument()
  })

  it("steps the day backwards and forwards", () => {
    const setDateOffset = vi.fn()
    render(<LiturgyCard {...baseProps} setDateOffset={setDateOffset} />)
    fireEvent.click(screen.getByRole("button", { name: "Dia anterior" }))
    fireEvent.click(screen.getByRole("button", { name: "Próximo dia" }))
    expect(setDateOffset).toHaveBeenCalledTimes(2)
  })

  it("não trava mais a seta de avançar: qualquer data é possível", () => {
    render(<LiturgyCard {...baseProps} dateOffset={40} />)
    expect(screen.getByRole("button", { name: "Próximo dia" })).toBeEnabled()
  })

  it("o rótulo do dia abre o calendário e escolher uma data muda o dia", () => {
    const setDateOffset = vi.fn()
    render(<LiturgyCard {...baseProps} setDateOffset={setDateOffset} />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Escolher o dia da liturgia/ }))
    expect(screen.getByRole("dialog", { name: "Escolher o dia da liturgia" })).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Ir para hoje" }))
    expect(setDateOffset).toHaveBeenCalledWith(0)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("o selo acompanha o dia mostrado em vez de dizer sempre 'de hoje'", () => {
    const { rerender } = render(<LiturgyCard {...baseProps} />)
    expect(screen.getByText("Liturgia de hoje")).toBeInTheDocument()
    rerender(<LiturgyCard {...baseProps} dateOffset={-1} />)
    expect(screen.getByText("Liturgia de ontem")).toBeInTheDocument()
    rerender(<LiturgyCard {...baseProps} dateOffset={9} />)
    expect(screen.getByText("Liturgia do dia")).toBeInTheDocument()
  })

  it("dia sem liturgia: explica, oferece escolher outro dia e o atalho de voltar para hoje continua à mão", () => {
    const setDateOffset = vi.fn()
    render(
      <LiturgyCard
        {...baseProps}
        liturgy={null}
        liturgyError="Não encontramos a liturgia de 12/12/2030."
        liturgyErrorKind="empty"
        dateOffset={1500}
        setDateOffset={setDateOffset}
      />
    )
    expect(screen.getByRole("alert")).toHaveTextContent("Não encontramos a liturgia de 12/12/2030.")
    expect(screen.queryByRole("button", { name: "Tentar de novo" })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Voltar para hoje" }))
    expect(setDateOffset).toHaveBeenCalledWith(0)

    fireEvent.click(screen.getByRole("button", { name: "Escolher outro dia" }))
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("falha de rede: oferece 'Tentar de novo' e ele recarrega o mesmo dia", () => {
    const reloadLiturgy = vi.fn()
    render(
      <LiturgyCard
        {...baseProps}
        liturgy={null}
        liturgyError="Não foi possível carregar a liturgia agora."
        liturgyErrorKind="failed"
        reloadLiturgy={reloadLiturgy}
      />
    )
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }))
    expect(reloadLiturgy).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("button", { name: "Escolher outro dia" })).not.toBeInTheDocument()
  })

  it("não mostra o erro enquanto ainda está carregando", () => {
    render(
      <LiturgyCard
        {...baseProps}
        liturgy={null}
        loadingLiturgy
        liturgyError="Falha"
        liturgyErrorKind="failed"
      />
    )
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("offers a 'back to today' shortcut when viewing another day", () => {
    const setDateOffset = vi.fn()
    render(<LiturgyCard {...baseProps} dateOffset={-1} setDateOffset={setDateOffset} />)
    fireEvent.click(screen.getByRole("button", { name: "Voltar para hoje" }))
    expect(setDateOffset).toHaveBeenCalledWith(0)
  })

  it("shows the loading and error hints while there is no liturgy yet", () => {
    const { rerender } = render(
      <LiturgyCard {...baseProps} liturgy={null} loadingLiturgy />,
    )
    expect(screen.getByText("Carregando liturgia...")).toBeInTheDocument()

    rerender(<LiturgyCard {...baseProps} liturgy={null} liturgyError="Falha" />)
    expect(screen.getByText("Falha")).toBeInTheDocument()
  })

})
