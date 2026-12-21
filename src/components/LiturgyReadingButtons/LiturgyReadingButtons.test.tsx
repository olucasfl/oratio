import { render, screen, fireEvent, within } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, it, expect, vi, beforeEach } from "vitest"

const navigateMock = vi.fn()

vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useNavigate: () => navigateMock,
}))

vi.mock("../../utils/auth", () => ({ isLoggedIn: vi.fn() }))
vi.mock("../GuestGateModal/GuestGateModal", () => ({
  default: ({ open }: { open: boolean }) => (open ? <div>guest-gate</div> : null),
}))
vi.mock("../ShareReadingButton/ShareReadingButton", () => ({
  default: ({ label }: { label: string }) => <div>share:{label}</div>,
}))

import { isLoggedIn } from "../../utils/auth"
import LiturgyReadingButtons, { formatVerses } from "./LiturgyReadingButtons"
import { splitStanzas } from "../../utils/splitStanzas"

const isLoggedInMock = isLoggedIn as unknown as ReturnType<typeof vi.fn>

const LITURGY = {
  leituras: {
    primeiraLeitura: [{ titulo: "Primeira Leitura", referencia: "Gn 1", texto: "No princípio..." }],
    salmo: [{ referencia: "Sl 22", texto: "O Senhor é meu pastor", refrao: "O Senhor é meu pastor" }],
    evangelho: [{ titulo: "Evangelho", referencia: "Jo 1", texto: "E o Verbo se fez carne" }],
    segundaLeitura: [],
    extras: [],
  },
} as never

function renderButtons(liturgy: unknown = LITURGY, path = "/oratio/home") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LiturgyReadingButtons liturgy={liturgy as never} />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  isLoggedInMock.mockReturnValue(true)
})

describe("formatVerses", () => {
  it("keeps API markup as inert text", () => {
    const { container } = render(<div>{formatVerses('<b>x</b>')}</div>)
    expect(container.querySelector("b")).toBeNull()
    expect(container.textContent).toBe("<b>x</b>")
  })
})

describe("splitStanzas", () => {
  it("separa as estrofes do Salmo (cada uma começa com –) e mantém os versos em linhas", () => {
    const texto = "– Dai graças ao Senhor.\nCantai um canto novo!\n– Mas os desígnios do Senhor.\n– No Senhor esperamos."
    expect(splitStanzas(texto)).toEqual([
      ["Dai graças ao Senhor.", "Cantai um canto novo!"],
      ["Mas os desígnios do Senhor."],
      ["No Senhor esperamos."],
    ])
  })

  it("sem marcador de estrofe devolve vazio (cai no texto corrido)", () => {
    expect(splitStanzas("O Senhor é meu pastor")).toEqual([])
    expect(splitStanzas("")).toEqual([])
  })
})

describe("LiturgyReadingButtons", () => {

  it("renders nothing without a liturgy", () => {
    const { container } = renderButtons(null)
    expect(container).toBeEmptyDOMElement()
  })

  it("shows the reading tabs and the reference of the selected one", () => {
    renderButtons()
    expect(screen.getByRole("tab", { name: "Evangelho" })).toHaveAttribute("aria-selected", "true")
    fireEvent.click(screen.getByRole("tab", { name: "1ª Leitura" }))
    expect(screen.getByText("Gn 1")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("tab", { name: "Salmo" }))
    expect(screen.getByText("Sl 22")).toBeInTheDocument()
  })

  it("mostra as abas na ordem da Missa: 1ª leitura, Salmo, 2ª leitura, Evangelho", () => {
    renderButtons()
    const nomes = screen.getAllByRole("tab").map((t) => t.textContent?.trim())
    expect(nomes).toEqual(["1ª Leitura", "Salmo", "2ª Leitura", "Evangelho"])
  })

  it("o Salmo abre dividido em estrofes", () => {
    renderButtons({ leituras: { ...(LITURGY as unknown as { leituras: object }).leituras,
      salmo: [{ referencia: "Sl 32", texto: "– Primeira estrofe.\nSegundo verso.\n– Segunda estrofe.", refrao: "R. Cantai!" }] } })
    fireEvent.click(screen.getByRole("tab", { name: "Salmo" }))
    fireEvent.click(screen.getByRole("button", { name: "Ler Salmo" }))
    const estrofes = document.querySelectorAll('[class*=readerStanza]:not([class*=Text]):not([class*=Line])')
    expect(estrofes).toHaveLength(2)
    expect(estrofes[0].textContent).toContain("Primeira estrofe.")
    expect(estrofes[1].textContent).toContain("Segunda estrofe.")
  })

  it("disables the 2nd reading tab when there is none (weekdays)", () => {
    renderButtons()
    expect(screen.getByRole("tab", { name: "2ª Leitura" })).toBeDisabled()
  })

  it("opens a single reading straight into the modal", () => {
    renderButtons()
    fireEvent.click(screen.getByRole("tab", { name: "1ª Leitura" }))
    fireEvent.click(screen.getByRole("button", { name: "Ler 1ª Leitura" }))
    expect(document.querySelector('[class*=modalText]')?.textContent).toContain("No princípio")
  })

  it("abre a leitura clicando em qualquer parte do cartão, não só no \"Ler\"", () => {
    renderButtons()
    fireEvent.click(screen.getByRole("tab", { name: "1ª Leitura" }))
    const card = screen.getByRole("button", { name: "Ler 1ª Leitura" })
    fireEvent.click(card.querySelector("span") as Element)
    expect(document.querySelector('[class*=modalText]')?.textContent).toContain("No princípio")
  })

  it("shows the priest/assembly response for the gospel", () => {
    renderButtons()
    fireEvent.click(screen.getByRole("button", { name: "Ler Evangelho" }))
    expect(screen.getByText("Glória a vós, Senhor.")).toBeInTheDocument()
  })

  it("tells the user when a reading is missing for the day", () => {
    renderButtons({ leituras: { primeiraLeitura: [], salmo: [], evangelho: [], segundaLeitura: [], extras: [] } })
    fireEvent.click(screen.getByRole("tab", { name: "Salmo" }))
    fireEvent.click(screen.getByRole("button", { name: "Ler Salmo" }))
    expect(document.querySelector('[class*=modalText]')?.textContent).toContain("Hoje não há leitura")
  })

  it("gates the full-mass link for guests and navigates for members", () => {
    isLoggedInMock.mockReturnValue(false)
    renderButtons()
    fireEvent.click(screen.getByRole("button", { name: /Ler a Missa completa/ }))
    expect(screen.getByText("guest-gate")).toBeInTheDocument()
    expect(navigateMock).not.toHaveBeenCalled()
  })

  it("navigates to the full mass for a logged-in user", () => {
    renderButtons()
    fireEvent.click(screen.getByRole("button", { name: /Ler a Missa completa/ }))
    expect(navigateMock).toHaveBeenCalledWith("/oratio/liturgia-completa")
  })

  it("auto-opens the reading named in ?leitura=", () => {
    renderButtons(LITURGY, "/oratio/home?leitura=evangelho")
    expect(document.querySelector('[class*=modalText]')?.textContent).toContain("Verbo se fez carne")
  })

  it("offers a picker when a reading has multiple options", async () => {
    renderButtons({
      leituras: {
        primeiraLeitura: [
          { titulo: "Opção A", referencia: "Is 1", texto: "texto a" },
          { titulo: "Opção B", referencia: "Jr 2", texto: "texto b" },
        ],
        salmo: [], evangelho: [], segundaLeitura: [], extras: [],
      },
    })
    fireEvent.click(screen.getByRole("tab", { name: "1ª Leitura" }))
    fireEvent.click(screen.getByRole("button", { name: "Ler 1ª Leitura" }))
    const picker = screen.getByText("Escolha a leitura").closest("div")!
    fireEvent.click(within(picker).getByText("Opção B"))
    await screen.findByText("Jr 2"); expect(document.querySelector('[class*=modalText]')?.textContent).toContain("texto b")
  })

})
