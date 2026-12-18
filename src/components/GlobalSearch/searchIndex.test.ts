import { describe, it, expect } from "vitest"
import { searchEntries, type Entry } from "./searchIndex"

const prayers: Entry[] = [
  { kind: "Categoria", label: "Orações Básicas", hint: "3 orações", path: "/oratio/prayers/basicas", icon: "oracoes", key: "oracoes basicas categoria oracoes" },
  { kind: "Oração", label: "Ave Maria", hint: "Orações Básicas", path: "/oratio/prayer/p1", icon: "oracoes", key: "ave maria oracoes basicas" },
]
const labels = (q: string, limit = 60) => searchEntries(q, prayers, limit).map((e) => `${e.kind}:${e.label}`)

describe("índice da busca (tudo do Oratio)", () => {
  it("acha terços pelo nome e pelo tipo, sem acento", () => {
    expect(labels("misericordia")).toContain("Terço:Terço da Divina Misericórdia")
    expect(labels("gozosos")).toContain("Terço:Mistérios Gozosos")
    expect(labels("terco")).toEqual(expect.arrayContaining(["Terço:Terço de São Bento", "Terço:Via Sacra"]))
  })

  it("acha categorias de orações e orações específicas", () => {
    expect(labels("basicas")).toContain("Categoria:Orações Básicas")
    expect(labels("ave")).toContain("Oração:Ave Maria")
  })

  it("acha livros e grupos da Bíblia", () => {
    expect(labels("genesis")).toContain("Bíblia:Gênesis")
    expect(labels("evangelhos")).toContain("Bíblia:Evangelhos")
    expect(labels("pentateuco")).toContain("Bíblia:Pentateuco")
  })

  it("'livro + número' leva ao capítulo", () => {
    const r = searchEntries("salmos 23", prayers, 5)
    expect(r[0].label).toBe("Salmos 23")
    expect(r[0].path).toBe("/oratio/biblia/Salmos/23")
    expect(searchEntries("gênesis 3", prayers, 5)[0].path).toBe("/oratio/biblia/G%C3%AAnesis/3")
  })

  it("acha as páginas e telas do app", () => {
    expect(labels("tratado")).toContain("Página:Tratado da Verdadeira Devoção")
    expect(labels("quaresma")).toContain("Página:Quaresma de São Miguel")
    expect(labels("privacidade")).toContain("Página:Política de Privacidade")
    expect(labels("anotacoes")).toContain("Página:Minha Bíblia")
  })
})
