import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, it, expect, beforeEach } from "vitest"
import { fireEvent } from "@testing-library/react"
import { getVoxReturn } from "../../utils/voxReturn"
import VoxMarkdown from "./VoxMarkdown"

function renderMd(md: string) {
  return render(<MemoryRouter><VoxMarkdown>{md}</VoxMarkdown></MemoryRouter>)
}

describe("VoxMarkdown — links oratio:", () => {
  it("vira botão-link que aponta para a rota certa (Catecismo)", () => {
    renderMd("Veja o [Catecismo §1857](oratio:catecismo?n=1857) sobre o pecado mortal.")
    const a = screen.getByRole("link", { name: /Catecismo §1857/ })
    expect(a).toHaveAttribute("href", "/oratio/catecismo?artigo=1857")
    expect(a).toHaveAttribute("data-vox-link", "catecismo")
  })

  it("Bíblia com referência que tem espaço no destino (entre < >) e vírgula", () => {
    renderMd("Leia [Jo 14,6](<oratio:biblia?ref=Jo 14,6>).")
    expect(screen.getByRole("link", { name: /Jo 14,6/ })).toHaveAttribute(
      "href", `/oratio/biblia/${encodeURIComponent("São João")}/14?verse=6`,
    )
  })

  it("link inválido nunca quebra: sobra só o texto", () => {
    renderMd("Veja o [Catecismo §9999](oratio:catecismo?n=9999) agora.")
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
    expect(screen.getByText(/Catecismo §9999/)).toBeInTheDocument()
  })

  it("alvo desconhecido vira texto", () => {
    renderMd("Abra [o painel](oratio:admin).")
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
    expect(screen.getByText(/o painel/)).toBeInTheDocument()
  })

  it("link incompleto (streaming) aparece como texto, sem botão", () => {
    renderMd("Leia [Jo 14,6](oratio:biblia?ref=Jo 14")
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
    expect(screen.getByText(/Leia/)).toBeInTheDocument()
  })

  it("link web comum continua um link comum", () => {
    renderMd("Fonte: [Vaticano](https://www.vatican.va).")
    expect(screen.getByRole("link", { name: "Vaticano" })).toHaveAttribute("href", "https://www.vatican.va")
  })

  it("fora de um Router (exemplos de perfil) renderiza só o texto", () => {
    render(<VoxMarkdown>{"Ver [Confissão](oratio:confissao)."}</VoxMarkdown>)
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
    expect(screen.getByText(/Confissão/)).toBeInTheDocument()
  })
  describe("caminho de volta", () => {
    beforeEach(() => sessionStorage.clear())

    it("tocar no link grava de qual conversa e mensagem ele saiu", () => {
      render(
        <MemoryRouter>
          <VoxMarkdown returnTo={{ conversationId: "c1", messageId: "m7", title: "Pecado" }}>
            {"Veja [Catecismo §1857](oratio:catecismo?n=1857)."}
          </VoxMarkdown>
        </MemoryRouter>,
      )
      fireEvent.click(screen.getByRole("link", { name: /Catecismo §1857/ }))
      expect(getVoxReturn()).toMatchObject({ conversationId: "c1", messageId: "m7", title: "Pecado" })
    })

    it("sem returnTo (exemplos de perfil) não grava nada", () => {
      renderMd("Veja [Confissão](oratio:confissao).")
      fireEvent.click(screen.getByRole("link", { name: /Confissão/ }))
      expect(getVoxReturn()).toBeNull()
    })
  })

})
