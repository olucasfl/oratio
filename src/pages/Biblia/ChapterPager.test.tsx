import { render, screen, fireEvent } from "@testing-library/react"
import { describe, it, expect, vi } from "vitest"

vi.mock("../../services/bibliaService", () => ({
  getBook: (nome: string) => {
    const n: Record<string, number> = { "Gênesis": 50, "Êxodo": 40, "Apocalipse": 22 }
    return n[nome] ? { capitulos: Array.from({ length: n[nome] }) } : undefined
  },
}))

import ChapterPager, { vizinhos } from "./ChapterPager"

describe("vizinhos", () => {
  it("dentro do livro", () => {
    expect(vizinhos("Gênesis", 5)).toEqual({
      prev: { book: "Gênesis", chapter: 4, mudaLivro: false },
      next: { book: "Gênesis", chapter: 6, mudaLivro: false },
    })
  })
  it("atravessa para o livro seguinte no último capítulo", () => {
    expect(vizinhos("Gênesis", 50).next).toEqual({ book: "Êxodo", chapter: 1, mudaLivro: true })
  })
  it("volta ao último capítulo do livro anterior", () => {
    expect(vizinhos("Êxodo", 1).prev).toEqual({ book: "Gênesis", chapter: 50, mudaLivro: true })
  })
  it("Gênesis 1 não tem anterior; Apocalipse 22 não tem seguinte", () => {
    expect(vizinhos("Gênesis", 1).prev).toBeNull()
    expect(vizinhos("Apocalipse", 22).next).toBeNull()
  })
})

describe("ChapterPager", () => {
  it("na virada de livro avisa o livro seguinte", () => {
    const onGo = vi.fn()
    render(<ChapterPager book="Gênesis" chapter={50} onGo={onGo} />)
    expect(screen.getByText("Fim de Gênesis")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: /Próximo livro\s*Êxodo 1/ }))
    expect(onGo).toHaveBeenCalledWith("Êxodo", 1)
  })
  it("no fim da Bíblia mostra a despedida em vez do botão", () => {
    render(<ChapterPager book="Apocalipse" chapter={22} onGo={vi.fn()} />)
    expect(screen.getByText(/fim da Bíblia/)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Continuar|Próximo livro/ })).not.toBeInTheDocument()
  })
})
