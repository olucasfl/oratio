import { describe, it, expect } from "vitest"
import { splitParagraphs } from "./liturgyParagraphs"

const verso = (n: number) => `${n}Texto do versículo número ${n} com palavras suficientes para engordar o trecho um pouco mais. `

describe("splitParagraphs", () => {
  it("respeita quebras de linha existentes", () => {
    expect(splitParagraphs("1Primeiro.\n\n2Segundo.")).toEqual(["1Primeiro.", "2Segundo."])
  })

  it("texto curto continua num parágrafo só", () => {
    expect(splitParagraphs("1Curto. 2Também curto.")).toHaveLength(1)
  })

  it("texto longo corrido é cortado em limite de versículo, sem perder nada", () => {
    const text = Array.from({ length: 12 }, (_, i) => verso(i + 1)).join("").trim()
    const parts = splitParagraphs(text)
    expect(parts.length).toBeGreaterThan(1)
    parts.slice(1).forEach((p) => expect(p).toMatch(/^\d+[A-Za-zÀ-ÿ]/))
    expect(parts.join(" ").replace(/\s+/g, " ")).toBe(text.replace(/\s+/g, " "))
  })

  it("não corta quando o trecho anterior não termina a frase", () => {
    const text = verso(1).replace(/\. $/, ", ") .repeat(1) + "2" + "Continua sem ponto final ".repeat(20)
    expect(splitParagraphs(text)).toHaveLength(1)
  })

  it("vazio devolve lista vazia", () => {
    expect(splitParagraphs("")).toEqual([])
  })
})
