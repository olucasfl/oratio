import { render, screen, fireEvent } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, it, expect, vi, beforeEach } from "vitest"

const navigateMock = vi.fn()

vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useNavigate: () => navigateMock,
}))

vi.mock("../../utils/saintOfDay", () => ({ resolveSaintOfDay: vi.fn() }))
vi.mock("../../utils/auth", () => ({ isLoggedIn: vi.fn() }))
vi.mock("../GuestGateModal/GuestGateModal", () => ({
  default: ({ open }: { open: boolean }) => (open ? <div>guest-gate</div> : null),
}))

let photoMock: string | null = null
vi.mock("../../hooks/useSaintPhoto", () => ({ useSaintPhoto: () => photoMock }))

import { resolveSaintOfDay } from "../../utils/saintOfDay"
import { isLoggedIn } from "../../utils/auth"
import SaintOfDayCard from "./SaintOfDayCard"

const resolveMock = resolveSaintOfDay as unknown as ReturnType<typeof vi.fn>
const isLoggedInMock = isLoggedIn as unknown as ReturnType<typeof vi.fn>

const INFO = { nome: "São Bento", grau: "Memória", cor: "branco", corHex: "#fff" }

function renderCard(dateOffset = 0) {
  return render(
    <MemoryRouter>
      <SaintOfDayCard liturgy={null} dateOffset={dateOffset} />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  resolveMock.mockReturnValue(INFO)
  isLoggedInMock.mockReturnValue(true)
  photoMock = null
})

describe("SaintOfDayCard", () => {

  it("clicar na foto abre ela ampliada, sem navegar para os detalhes", () => {
    photoMock = "https://upload.wikimedia.org/x/thumb/a/ab/Bento.jpg/480px-Bento.jpg"
    renderCard()
    fireEvent.click(screen.getByRole("button", { name: /Ampliar foto de São Bento/ }))
    const dialog = screen.getByRole("dialog")
    expect(dialog.querySelector("img")?.getAttribute("src")).toContain("/1000px-")
    expect(navigateMock).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole("button", { name: "Fechar foto" }))
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("sem foto não há botão de ampliar", () => {
    renderCard()
    expect(screen.queryByRole("button", { name: /Ampliar foto/ })).toBeNull()
  })

  it("renders nothing when there is no saint resolved", () => {
    resolveMock.mockReturnValue(null)
    const { container } = renderCard()
    expect(container).toBeEmptyDOMElement()
  })

  it("shows the saint's name, grade and colour", () => {
    renderCard()
    expect(screen.getByText("São Bento")).toBeInTheDocument()
    expect(screen.getByText("Memória · Branco")).toBeInTheDocument()
    expect(screen.getByText("Hoje é dia de")).toBeInTheDocument()
  })

  it("adapts the intro to the date offset", () => {
    renderCard(1)
    expect(screen.getByText("Amanhã é dia de")).toBeInTheDocument()
  })

  it("navigates to the details page for a logged-in user", () => {
    renderCard()
    fireEvent.click(screen.getByRole("button"))
    expect(navigateMock).toHaveBeenCalledWith("/oratio/santo-do-dia", expect.objectContaining({
      state: expect.objectContaining({ dateOffset: 0 }),
    }))
  })

  it("shows the guest gate instead when not logged in", () => {
    isLoggedInMock.mockReturnValue(false)
    renderCard()
    fireEvent.click(screen.getByRole("button", { name: /Ver detalhes/ }))
    expect(screen.getByText("guest-gate")).toBeInTheDocument()
    expect(navigateMock).not.toHaveBeenCalled()
  })

})
