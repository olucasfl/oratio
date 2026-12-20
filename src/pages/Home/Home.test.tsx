import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, it, expect, vi, beforeEach } from "vitest"

const navigateMock = vi.fn()

vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useNavigate: () => navigateMock,
}))

vi.mock("../../hooks/useBreakpoint", () => ({ useBreakpoint: () => "desktop" }))
vi.mock("../../utils/isPwa", () => ({ isPWA: vi.fn(() => true) }))
vi.mock("../../utils/auth", () => ({ isLoggedIn: vi.fn() }))
vi.mock("../../services/authService", () => ({ logout: vi.fn() }))
vi.mock("../../services/consecrationService", () => ({
  preloadConsecration: vi.fn(),
  getProgress: vi.fn(),
}))
vi.mock("../../services/profileService", () => ({ getProfile: vi.fn() }))
vi.mock("../../services/homeService", () => ({ getHomeFeed: vi.fn() }))
const { setDateOffsetMock } = vi.hoisted(() => ({ setDateOffsetMock: vi.fn() }))

vi.mock("../../hooks/useLiturgy", () => ({
  useLiturgy: () => ({
    liturgy: null, loadingLiturgy: false, liturgyError: null,
    dateOffset: 0, setDateOffset: setDateOffsetMock, displayDateLabel: "Hoje", reloadLiturgy: vi.fn(),
  }),
}))

vi.mock("../../components/MenuDrawer/MenuDrawer", () => ({ default: () => <div>menu</div> }))
vi.mock("../../components/NotificationBell/NotificationBell", () => ({ default: () => <div>bell</div> }))
vi.mock("../../components/NotificationNudge/NotificationNudge", () => ({ default: () => <div>nudge</div> }))
vi.mock("../../components/QuaresmaNudge/QuaresmaNudge", () => ({ default: () => <div>q-nudge</div> }))
vi.mock("../../components/QuaresmaCard/QuaresmaCard", () => ({ default: () => <div>q-card</div> }))
vi.mock("../../components/LiturgyCard/LiturgyCard", () => ({ default: () => <div>liturgy-card</div> }))
vi.mock("../../components/BottomNavbar/BottomNavbar", () => ({ default: () => <div>navbar</div> }))
vi.mock("../../components/FraseDiaria/FraseDiaria", () => ({ FraseDiaria: () => <div>frase</div> }))
vi.mock("../../components/FraseCard/FraseCard", () => ({ default: () => <div>frase-card</div> }))
vi.mock("../../components/GuestWelcomeModal/GuestWelcomeModal", () => ({
  default: ({ open }: { open: boolean }) => (open ? <div>welcome-modal</div> : null),
}))
vi.mock("../../components/GuestGateModal/GuestGateModal", () => ({
  default: ({ open, message }: { open: boolean; message: string }) => (open ? <div>gate:{message}</div> : null),
}))

import { isLoggedIn } from "../../utils/auth"

import { getProgress } from "../../services/consecrationService"
import { getProfile } from "../../services/profileService"
import { getHomeFeed } from "../../services/homeService"
import Home from "./Home"

const isLoggedInMock = isLoggedIn as unknown as ReturnType<typeof vi.fn>
const getProgressMock = getProgress as unknown as ReturnType<typeof vi.fn>
const getProfileMock = getProfile as unknown as ReturnType<typeof vi.fn>
const getHomeFeedMock = getHomeFeed as unknown as ReturnType<typeof vi.fn>

function renderHome(path = "/") {
  return render(<MemoryRouter initialEntries={[path]}><Home /></MemoryRouter>)
}

beforeEach(() => {
  vi.clearAllMocks()
  isLoggedInMock.mockReturnValue(true)
  getProgressMock.mockResolvedValue(null)
  getProfileMock.mockResolvedValue({ name: "Ana" })
  getHomeFeedMock.mockResolvedValue({ suggestions: [] })
})

describe("Home", () => {

  it("abre no dia do link compartilhado (?offset=N) quando N é um dia válido", () => {
    renderHome("/?offset=-40")
    expect(setDateOffsetMock).toHaveBeenCalledWith(-40)
  })

  it.each(["abc", "1.5", "1e9", "Infinity", "-99999999"])(
    "ignora ?offset=%s em vez de quebrar o rótulo e pedir NaN ao backend",
    (valor) => {
      renderHome(`/?offset=${valor}`)
      expect(setDateOffsetMock).not.toHaveBeenCalled()
    }
  )

  it("greets a guest with the welcome modal and shortcut gate", () => {
    isLoggedInMock.mockReturnValue(false)
    renderHome()
    expect(screen.getByText("welcome-modal")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Consagração a Nossa Senhora" }))
    expect(screen.getByText(/^gate:Crie uma conta para iniciar a Consagração/)).toBeInTheDocument()
    expect(navigateMock).not.toHaveBeenCalled()
  })

  it("visitante vê o aviso 'sem conta' no fluxo da página e o botão leva ao cadastro", () => {
    isLoggedInMock.mockReturnValue(false)
    renderHome()
    expect(screen.getByRole("note")).toHaveTextContent("Você ainda não tem conta")

    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }))
    expect(navigateMock).toHaveBeenCalledWith("/register")
  })

  it("quem tem conta não vê o aviso de visitante", () => {
    isLoggedInMock.mockReturnValue(true)
    renderHome()
    expect(screen.queryByRole("note")).not.toBeInTheDocument()
  })

  it("navigates straight to an unlocked shortcut", () => {
    renderHome()
    fireEvent.click(screen.getByRole("button", { name: "Orações" }))
    expect(navigateMock).toHaveBeenCalledWith("/oratio/prayers")
  })

  it("loads the member's data and shows 'continue where you left off'", async () => {
    getProgressMock.mockResolvedValue({ currentDay: 7, completedDays: 6 })
    renderHome()
    await waitFor(() => expect(getProfileMock).toHaveBeenCalled())
    expect(await screen.findByText("Continue de onde parou")).toBeInTheDocument()
    fireEvent.click(screen.getByText("Continue de onde parou").closest("button")!)
    expect(navigateMock).toHaveBeenCalledWith("/oratio/consecration/day/7")
  })

  it("renders the 'for you today' suggestions", async () => {
    getHomeFeedMock.mockResolvedValue({
      suggestions: [{ id: "s1", kind: "rosary", title: "Reze o terço", subtitle: "Gozosos", why: "Devoção", icon: "rosary", path: "/oratio/rosary" }],
    })
    renderHome()
    expect(await screen.findByText("Reze o terço")).toBeInTheDocument()
  })

  it("o perfil abre pelo avatar do cabeçalho (o logout fica no Perfil)", () => {
    renderHome()
    fireEvent.click(screen.getByRole("button", { name: "Abrir perfil" }))
    expect(navigateMock).toHaveBeenCalledWith("/oratio/profile")
  })

  it("o botão Ver tudo abre o menu completo", () => {
    renderHome()
    const opened = vi.fn()
    window.addEventListener("oratio:open-menu", opened)
    fireEvent.click(screen.getAllByRole("button", { name: /Ver tudo/ })[0])
    window.removeEventListener("oratio:open-menu", opened)
    expect(opened).toHaveBeenCalled()
  })



  it("PC: a pergunta ao VoxAI abre uma conversa nova com o texto digitado", async () => {
    isLoggedInMock.mockReturnValue(true)
    getProfileMock.mockResolvedValue({ name: "Fulano de Tal" })
    getHomeFeedMock.mockResolvedValue({ suggestions: [] })
    getProgressMock.mockResolvedValue(null)
    renderHome()
    const box = screen.getByLabelText("Escreva sua dúvida ao VoxAI")
    const send = screen.getByRole("button", { name: "Enviar para o VoxAI" })
    expect(send).toBeDisabled()
    fireEvent.change(box, { target: { value: "O que é a graça?" } })
    fireEvent.click(send)
    expect(navigateMock).toHaveBeenCalledWith("/oratio/vox", { state: { ask: "O que é a graça?" } })
  })
})
