import { render, screen, act, fireEvent } from "@testing-library/react"
import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("../../utils/swUpdate", () => ({
  onUpdateReady: vi.fn(),
  applyUpdate: vi.fn(),
}))

import { onUpdateReady, applyUpdate } from "../../utils/swUpdate"
import UpdateBanner from "./UpdateBanner"

const onUpdateReadyMock = onUpdateReady as unknown as ReturnType<typeof vi.fn>
const applyUpdateMock = applyUpdate as unknown as ReturnType<typeof vi.fn>

let notify: (ready: boolean) => void

beforeEach(() => {
  vi.clearAllMocks()
  document.body.style.paddingTop = ""
  onUpdateReadyMock.mockImplementation((fn: (ready: boolean) => void) => {
    notify = fn
    return () => {}
  })
})

describe("UpdateBanner", () => {

  it("não renderiza nada enquanto não há versão nova", () => {
    const { container } = render(<UpdateBanner />)
    expect(container).toBeEmptyDOMElement()
  })

  it("mostra o aviso e o botão quando há versão nova", () => {
    render(<UpdateBanner />)
    act(() => notify(true))
    expect(screen.getByText("Nova versão do Oratio disponível")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Atualizar" })).toBeEnabled()
  })

  it("só aplica a atualização quando a pessoa toca em Atualizar", () => {
    render(<UpdateBanner />)
    act(() => notify(true))
    expect(applyUpdateMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "Atualizar" }))

    expect(applyUpdateMock).toHaveBeenCalledTimes(1)
    expect(screen.getByText("Atualizando…")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Atualizar" })).toBeDisabled()
  })

  it("some quando a versão deixa de estar pendente", () => {
    const { container } = render(<UpdateBanner />)
    act(() => notify(true))
    act(() => notify(false))
    expect(container).toBeEmptyDOMElement()
  })

  it("limpa o padding do body ao desmontar", () => {
    const { unmount } = render(<UpdateBanner />)
    act(() => notify(true))
    document.body.style.paddingTop = "40px"
    unmount()
    expect(document.body.style.paddingTop).toBe("")
  })

})
