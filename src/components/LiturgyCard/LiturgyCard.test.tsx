import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

vi.mock("../LiturgyReadingButtons/LiturgyReadingButtons", () => ({ default: () => <div>reading-buttons</div> }))
vi.mock("../SaintOfDayCard/SaintOfDayCard", () => ({ default: () => <div>saint-card</div> }))

vi.mock("../../services/liturgiaService", () => ({
  getLiturgia: vi.fn(),
  getLiturgiaFull: vi.fn(),
}))

import LiturgyCard from "./LiturgyCard"
import { useLiturgy } from "../../hooks/useLiturgy"
import { getLiturgia } from "../../services/liturgiaService"

const getLiturgiaMock = getLiturgia as unknown as ReturnType<typeof vi.fn>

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

  it("as setas travam no último dia que o calendário oferece (31/12/2100)", () => {
    const hoje = new Date()
    const ultimo = Math.round(
      (Date.UTC(2100, 11, 31) - Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())) / 86400000
    )
    render(<LiturgyCard {...baseProps} dateOffset={ultimo} />)
    expect(screen.getByRole("button", { name: "Próximo dia" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Dia anterior" })).toBeEnabled()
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

/*
Fluxo completo com o hook REAL (só o service é mockado): escolher uma data no
calendário tem que pedir o dia certo ao backend e mostrar a liturgia dele.
Nenhum dos testes isolados prova a ligação picker → hook → card.
*/
function Home() {
  const l = useLiturgy()
  return <LiturgyCard {...l} liturgy={l.liturgy} />
}

describe("LiturgyCard + useLiturgy + calendário (fluxo completo)", () => {

  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    // sábado, 12/12/2026 — só a data é falsa; os timers do waitFor continuam reais
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date(2026, 11, 12, 12, 0, 0))
  })

  afterEach(() => vi.useRealTimers())

  it("escolher o dia 25 pede 25/12/2026 ao backend e mostra a liturgia dele", async () => {
    getLiturgiaMock.mockImplementation(async (dia?: string) =>
      dia === "25"
        ? { liturgia: "Natal do Senhor", cor: "branco", leituras: { evangelho: [{ referencia: "Jo 1" }] } }
        : { liturgia: "Sábado da 3ª Semana do Advento", cor: "roxo" }
    )

    render(<Home />)
    expect(await screen.findByText("Sábado da 3ª Semana do Advento")).toBeInTheDocument()
    expect(getLiturgiaMock).toHaveBeenCalledWith()

    fireEvent.click(screen.getByRole("button", { name: /Escolher o dia da liturgia/ }))
    fireEvent.click(screen.getByRole("button", { name: "sexta-feira, 25 de dezembro de 2026" }))

    expect(await screen.findByText("Natal do Senhor")).toBeInTheDocument()
    expect(getLiturgiaMock).toHaveBeenLastCalledWith("25", "12", 2026)
    expect(screen.getByText("25/12/2026")).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("data sem liturgia mostra a mensagem com a data escolhida e permite escolher outro dia", async () => {
    getLiturgiaMock.mockImplementation(async (dia?: string) => {
      if (dia === "25") throw { response: { status: 404 } }
      return { liturgia: "Sábado da 3ª Semana do Advento" }
    })

    render(<Home />)
    await screen.findByText("Sábado da 3ª Semana do Advento")

    fireEvent.click(screen.getByRole("button", { name: /Escolher o dia da liturgia/ }))
    fireEvent.click(screen.getByRole("button", { name: "sexta-feira, 25 de dezembro de 2026" }))

    expect(await screen.findByRole("alert")).toHaveTextContent("Não encontramos a liturgia de 25/12/2026.")
    expect(screen.queryByRole("button", { name: "Tentar de novo" })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Escolher outro dia" }))
    expect(screen.getByRole("dialog")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Ir para hoje" }))
    await waitFor(() => expect(screen.getByText("Sábado da 3ª Semana do Advento")).toBeInTheDocument())
  })

  it("falha de rede: 'Tentar de novo' pede de novo o MESMO dia e mostra o resultado", async () => {
    getLiturgiaMock.mockImplementation(async (dia?: string) => {
      if (dia === undefined) return { liturgia: "Sábado da 3ª Semana do Advento" }
      throw { response: { status: 503 } }
    })

    render(<Home />)
    await screen.findByText("Sábado da 3ª Semana do Advento")

    fireEvent.click(screen.getByRole("button", { name: "Próximo dia" }))
    const retry = await screen.findByRole("button", { name: "Tentar de novo" })
    expect(getLiturgiaMock).toHaveBeenLastCalledWith("13", "12", 2026)

    getLiturgiaMock.mockResolvedValue({ liturgia: "Domingo da 3ª Semana do Advento" })
    fireEvent.click(retry)

    expect(await screen.findByText("Domingo da 3ª Semana do Advento")).toBeInTheDocument()
    expect(getLiturgiaMock).toHaveBeenLastCalledWith("13", "12", 2026)
  })

})
