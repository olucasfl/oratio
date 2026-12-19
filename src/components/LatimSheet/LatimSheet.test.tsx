import { readFileSync } from "node:fs"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

import LatimSheet from "./LatimSheet"
import { __resetLatimCache } from "../../services/bibliaLatimService"

const arquivos: Record<string, string> = {
  "/latim/vulgata-clementina.v1.json": "public/latim/vulgata-clementina.v1.json",
  "/latim/figueiredo.v1.json": "public/latim/figueiredo.v1.json",
}
function stubRede() {
  vi.stubGlobal("fetch", vi.fn((url: string) => Promise.resolve(new Response(readFileSync(arquivos[url], "utf8")))))
}

function abrir(props: Partial<React.ComponentProps<typeof LatimSheet>> = {}) {
  const onClose = vi.fn()
  render(<LatimSheet open onClose={onClose} livro="São João" capitulo={1} versiculo={1} textoAve="No princípio era o Verbo (Ave-Maria)." {...props} />)
  return onClose
}

beforeEach(() => { __resetLatimCache(); localStorage.clear() })
afterEach(() => vi.unstubAllGlobals())

describe("LatimSheet", () => {
  it("mostra carregando e depois o latim do versículo, com lang=la", async () => {
    stubRede()
    abrir()
    expect(screen.getByRole("status")).toHaveTextContent("Abrindo o latim")
    const txt = await screen.findByText(/rincipio erat Verbum, et Verbum erat apud Deum/)
    expect(txt.closest("p")).toHaveAttribute("lang", "la")
    expect(screen.getByRole("heading", { name: "São João 1,1" })).toBeInTheDocument()
  })

  it("troca para 'Fiel ao latim' e para 'Ave-Maria', e lembra a aba", async () => {
    stubRede()
    abrir()
    await screen.findByText(/erat apud Deum/)
    fireEvent.click(screen.getByRole("tab", { name: "Fiel ao latim" }))
    expect(await screen.findByText(/No princípio era o Verbo, e o Verbo estava com Deus/)).toBeInTheDocument()
    expect(screen.getByText(/feita a partir da Vulgata/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole("tab", { name: "Ave-Maria" }))
    expect(await screen.findByText(/\(Ave-Maria\)/)).toBeInTheDocument()
    expect(localStorage.getItem("bibliaLatimAba")).toBe("ave")
  })

  it("capítulo de numeração diferente: avisa e mostra o capítulo inteiro, sem aba Ave-Maria", async () => {
    stubRede()
    abrir({ livro: "Joel", capitulo: 2, versiculo: 1 })
    expect(await screen.findByText(/numeração deste capítulo é diferente/)).toBeInTheDocument()
    expect(screen.queryByRole("tab", { name: "Ave-Maria" })).toBeNull()
    expect(screen.getAllByRole("listitem").length).toBeGreaterThan(3)
  })

  it("capítulo que nem existe na Vulgata (Joel 4): explica e não inventa texto", async () => {
    stubRede()
    abrir({ livro: "Joel", capitulo: 4, versiculo: 1 })
    expect(await screen.findByText(/não existe com este número na Vulgata/)).toBeInTheDocument()
    expect(screen.queryAllByRole("listitem")).toHaveLength(0)
  })

  it("mostra o crédito do Figueiredo (CC BY 4.0) uma vez, no rodapé", async () => {
    stubRede()
    abrir()
    await screen.findByText(/erat apud Deum/)
    expect(screen.getAllByText(/CC BY 4\.0/)).toHaveLength(1)
  })

  it("erro de rede: mensagem, 'Tentar de novo' recarrega", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")))
    abrir()
    expect(await screen.findByRole("alert")).toHaveTextContent(/Não foi possível abrir o latim|Sem conexão/)
    stubRede()
    fireEvent.click(screen.getByRole("button", { name: /Tentar de novo/ }))
    expect(await screen.findByText(/erat apud Deum/)).toBeInTheDocument()
  })

  it("fecha pelo botão e pelo Esc", async () => {
    stubRede()
    const onClose = abrir()
    await screen.findByText(/erat apud Deum/)
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }))
    fireEvent.keyDown(window, { key: "Escape" })
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(2))
  })

  it("fechada não renderiza nada nem baixa o latim", () => {
    stubRede()
    render(<LatimSheet open={false} onClose={() => {}} livro="São João" capitulo={1} versiculo={1} textoAve="x" />)
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })
})
