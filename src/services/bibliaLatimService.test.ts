import { readFileSync } from "node:fs"
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

import meta from "../data/bibliaLatimMeta.json"
import {
  CREDITO_CURTO, __resetLatimCache, getCapitulo, getVersiculo, infoCapitulo, loadLatim, type LatimData,
} from "./bibliaLatimService"

const lerJson = (f: string) => JSON.parse(readFileSync(`public/latim/${f}`, "utf8"))
const dados = (): LatimData => ({ latim: lerJson("vulgata-clementina.v1.json"), fiel: lerJson("figueiredo.v1.json") })

describe("dados gerados (integridade)", () => {
  const d = dados()

  it("73 livros nos dois textos e no meta", () => {
    expect(Object.keys(d.latim.livros)).toHaveLength(73)
    expect(Object.keys(d.fiel.livros)).toHaveLength(73)
    expect(meta.livros).toHaveLength(73)
  })

  it("nenhum versículo vazio, em nenhum dos dois textos", () => {
    for (const t of [d.latim, d.fiel]) {
      for (const cap of Object.values(t.livros).flat()) for (const v of cap) expect(v.trim().length).toBeGreaterThan(0)
    }
  })

  it("totais batem com o registrado no meta", () => {
    const n = (t: LatimData["latim"]) => Object.values(t.livros).flat().reduce((s, c) => s + c.length, 0)
    expect(n(d.latim)).toBe(meta.totalLatim)
    expect(n(d.fiel)).toBe(meta.totalFigueiredo)
  })

  it("amostras de aceite (Jo 1,1; Sl 22,1; Mt 6,9)", () => {
    expect(getVersiculo(d, "São João", 1, 1)?.latim).toBe("In principio erat Verbum, et Verbum erat apud Deum, et Deus erat Verbum.")
    expect(getVersiculo(d, "São João", 1, 1)?.fiel).toBe("No princípio era o Verbo, e o Verbo estava com Deus, e o Verbo era Deus.")
    expect(getVersiculo(d, "Salmos", 22, 1)?.latim).toMatch(/^Psalmus David\. Dominus regit me/)
    expect(getVersiculo(d, "São Mateus", 6, 9)?.latim).toMatch(/Pater noster, qui es in cælis/)
  })

  it("o Figueiredo carrega o crédito exigido pela licença", () => {
    expect(d.fiel.titulo).toMatch(/Figueiredo/)
    expect(meta.credito).toMatch(/CC BY 4\.0/)
    expect(CREDITO_CURTO).toMatch(/CC BY 4\.0/)
  })
})

describe("infoCapitulo / getVersiculo", () => {
  const d = dados()

  it("devolve null para livro ou capítulo que não existe", () => {
    expect(infoCapitulo("Livro Inexistente", 1)).toBeNull()
    expect(infoCapitulo("Salmos", 0)).toBeNull()
    // capítulo além dos da Vulgata: sem par possível (não é "null": a folha explica o porquê)
    expect(infoCapitulo("Salmos", 151)).toMatchObject({ semCapitulo: true, capitulosVulgata: 150 })
    expect(getVersiculo(dados(), "Salmos", 151, 1)).toBeNull()
  })

  it("capítulo de numeração diferente (Joel) não liga versículo: null", () => {
    const i = infoCapitulo("Joel", 1)
    expect(i).not.toBeNull()
    const diferentes = meta.livros.find((l) => l.ave === "Joel")!
    const cap = diferentes.av.findIndex((n, k) => n !== diferentes.la[k]) + 1
    expect(cap).toBeGreaterThan(0)
    expect(infoCapitulo("Joel", cap)!.mesmaNumeracao).toBe(false)
    expect(getVersiculo(d, "Joel", cap, 1)).toBeNull()
    expect(getCapitulo(d, "Joel", cap)!.length).toBe(diferentes.la[cap - 1])
  })

  it("Salmos seguem a numeração da Vulgata (Sl 22 = Dominus regit me)", () => {
    expect(infoCapitulo("Salmos", 22)!.mesmaNumeracao).toBe(true)
  })

  it("Gn 5 e Is 45 não têm o Figueiredo alinhado ao latim: fiel = null", () => {
    expect(infoCapitulo("Gênesis", 5)!.fielAlinhado).toBe(false)
    expect(getCapitulo(d, "Gênesis", 5)!.every((v) => v.fiel === null)).toBe(true)
  })

  it("marca versículos 'em conferência' do Figueiredo", () => {
    const pend = Object.entries(d.fiel.pendentes ?? {})
    expect(pend.length).toBeGreaterThan(0)
  })
})

describe("loadLatim", () => {
  beforeEach(() => __resetLatimCache())
  afterEach(() => vi.unstubAllGlobals())

  it("baixa os dois textos uma vez só e guarda", async () => {
    const fetchMock = vi.fn((url: string) => Promise.resolve(new Response(JSON.stringify({ titulo: url, livros: {} }))))
    vi.stubGlobal("fetch", fetchMock)
    await loadLatim(); await loadLatim()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it("falhou ⇒ esquece, para 'Tentar de novo' funcionar", async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new Error("rede")).mockImplementation(() => Promise.resolve(new Response("{\"livros\":{}}")))
    vi.stubGlobal("fetch", fetchMock)
    await expect(loadLatim()).rejects.toThrow()
    await expect(loadLatim()).resolves.toBeTruthy()
  })

  it("resposta não-OK vira erro", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("x", { status: 404 })))
    await expect(loadLatim()).rejects.toThrow(/404/)
  })
})
