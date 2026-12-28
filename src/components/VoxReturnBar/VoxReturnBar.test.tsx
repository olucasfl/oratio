import { render, screen, fireEvent, act } from "@testing-library/react"
import { MemoryRouter, Routes, Route, useLocation, useNavigate } from "react-router-dom"
import { describe, it, expect, beforeEach } from "vitest"
import VoxReturnBar from "./VoxReturnBar"
import { setVoxReturn, getVoxReturn } from "../../utils/voxReturn"

function Where() { return <div data-testid="where">{useLocation().pathname}</div> }

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <VoxReturnBar />
      <Routes><Route path="*" element={<Where />} /></Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => sessionStorage.clear())

describe("VoxReturnBar", () => {
  it("não aparece sem retorno guardado", () => {
    renderAt("/oratio/catecismo")
    expect(screen.queryByText(/Voltar à conversa com o Vox/)).not.toBeInTheDocument()
  })

  it("aparece fora do Vox quando há retorno e leva de volta ao Vox", () => {
    setVoxReturn({ conversationId: "c1", messageId: "m1" })
    renderAt("/oratio/biblia/Salmos/23")
    fireEvent.click(screen.getByRole("button", { name: /Voltar à conversa com o Vox/ }))
    expect(screen.getByTestId("where")).toHaveTextContent("/oratio/vox")
  })

  it("não aparece dentro do Vox nem em telas de entrada", () => {
    setVoxReturn({ conversationId: "c1" })
    const { unmount } = renderAt("/oratio/vox")
    expect(screen.queryByText(/Voltar à conversa/)).not.toBeInTheDocument()
    unmount()
    renderAt("/login")
    expect(screen.queryByText(/Voltar à conversa/)).not.toBeInTheDocument()
  })

  it("✕ dispensa e apaga o retorno", () => {
    setVoxReturn({ conversationId: "c1" })
    renderAt("/oratio/home")
    fireEvent.click(screen.getByRole("button", { name: "Dispensar" }))
    expect(screen.queryByText(/Voltar à conversa/)).not.toBeInTheDocument()
    expect(getVoxReturn()).toBeNull()
  })

  it("reage a um retorno gravado depois de montar", () => {
    renderAt("/oratio/home")
    expect(screen.queryByText(/Voltar à conversa/)).not.toBeInTheDocument()
    act(() => setVoxReturn({ conversationId: "c2" }))
    expect(screen.getByText(/Voltar à conversa com o Vox/)).toBeInTheDocument()
  })

  it("navegar dentro do destino não apaga a barra", () => {
    setVoxReturn({ conversationId: "c1" })
    const { rerender } = renderAt("/oratio/catecismo")
    rerender(
      <MemoryRouter initialEntries={["/oratio/catecismo?page=9"]}>
        <VoxReturnBar />
      </MemoryRouter>,
    )
    expect(screen.getByText(/Voltar à conversa com o Vox/)).toBeInTheDocument()
    expect(getVoxReturn()).not.toBeNull()
  })

  it("nas telas com rodapé próprio (Catecismo) sobe acima dele", () => {
    setVoxReturn({ conversationId: "c1" })
    renderAt("/oratio/catecismo")
    expect(screen.getByRole("region", { name: "Voltar ao Vox" }).className).toMatch(/aboveFooter/)
  })

  it("sair da tela do destino apaga o retorno; voltar a ela não traz a barra de volta", () => {
    setVoxReturn({ conversationId: "c1", area: "/oratio/biblia" })
    function Nav() {
      const nav = useNavigate()
      return (<>
        <button onClick={() => nav("/oratio/biblia/Joao/3")}>cap</button>
        <button onClick={() => nav("/oratio/profile")}>perfil</button>
        <button onClick={() => nav("/oratio/biblia")}>biblia</button>
      </>)
    }
    render(
      <MemoryRouter initialEntries={["/oratio/biblia/Joao/1"]}>
        <VoxReturnBar />
        <Nav />
      </MemoryRouter>,
    )
    expect(screen.getByText(/Voltar à conversa com o Vox/)).toBeInTheDocument()
    fireEvent.click(screen.getByText("cap"))
    expect(screen.getByText(/Voltar à conversa com o Vox/)).toBeInTheDocument()
    fireEvent.click(screen.getByText("perfil"))
    expect(screen.queryByText(/Voltar à conversa/)).not.toBeInTheDocument()
    expect(getVoxReturn()).toBeNull()
    fireEvent.click(screen.getByText("biblia"))
    expect(screen.queryByText(/Voltar à conversa/)).not.toBeInTheDocument()
  })

  it("retorno sem área (antigo) segue valendo em qualquer tela", () => {
    setVoxReturn({ conversationId: "c1" })
    renderAt("/oratio/profile")
    expect(screen.getByText(/Voltar à conversa com o Vox/)).toBeInTheDocument()
  })

  it("reserva o espaço da barra (<html data-vox-bar>) enquanto aparece e solta ao sumir", () => {
    setVoxReturn({ conversationId: "c1", area: "/oratio/biblia" })
    const { unmount } = renderAt("/oratio/biblia/Salmos/23")
    expect(document.documentElement.hasAttribute("data-vox-bar")).toBe(true)
    unmount()
    expect(document.documentElement.hasAttribute("data-vox-bar")).toBe(false)
  })

  it("telas com rodapé próprio (Catecismo) não reservam espaço extra", () => {
    setVoxReturn({ conversationId: "c1", area: "/oratio/catecismo" })
    renderAt("/oratio/catecismo")
    expect(document.documentElement.hasAttribute("data-vox-bar")).toBe(false)
  })
})
