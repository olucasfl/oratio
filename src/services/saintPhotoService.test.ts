import { describe, it, expect, vi, beforeEach } from "vitest"

import { fetchSaintPhoto, titleMatches, nameVariants, coreTokens, _resetSaintPhotoCache } from "./saintPhotoService"

function mockWiki(page: object) {
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ query: { pages: { "1": page } } }),
  }) as unknown as typeof fetch
}

const IMG = "https://upload.wikimedia.org/wikipedia/commons/5/50/x.jpg"

describe("saintPhotoService", () => {
  beforeEach(() => { _resetSaintPhotoCache() })

  it("tira honoríficos e complementos do nome", () => {
    expect(coreTokens("São Francisco de Assis, presbítero")).toEqual(["francisco", "assis"])
  })

  it("casa título com acento e complemento", () => {
    expect(titleMatches("Santa Olímpia", "Olímpia, a Diaconisa")).toBe(true)
    expect(titleMatches("São João da Cruz", "João Batista")).toBe(false)
    expect(titleMatches("Nossa Senhora do Ó (Expectativa do Parto)", "Nossa Senhora do Ó")).toBe(true)
    expect(titleMatches("Nossa Senhora do Ó (Expectativa do Parto)", "Nossa Senhora de Fátima")).toBe(false)
  })

  it("devolve a foto quando título e resumo conferem", async () => {
    mockWiki({ title: "Olímpia, a Diaconisa", extract: "Santa Olímpia foi diaconisa", thumbnail: { source: IMG } })
    expect(await fetchSaintPhoto("Santa Olímpia")).toBe(IMG)
  })

  it("recusa título que não bate (pessoa errada)", async () => {
    mockWiki({ title: "Olímpia (cidade)", extract: "Município do estado de São Paulo", thumbnail: { source: IMG } })
    expect(await fetchSaintPhoto("Santa Olímpia")).toBeNull()
  })

  it("recusa artigo que não fala de santo", async () => {
    mockWiki({ title: "Luzia", extract: "Nome próprio feminino", thumbnail: { source: IMG } })
    expect(await fetchSaintPhoto("Santa Luzia")).toBeNull()
  })

  it("recusa imagem fora de upload.wikimedia.org", async () => {
    mockWiki({ title: "Olímpia, a Diaconisa", extract: "Santa mártir", thumbnail: { source: "https://exemplo.com/a.jpg" } })
    expect(await fetchSaintPhoto("Santa Olímpia")).toBeNull()
  })

  it("sem foto no artigo devolve null e cacheia", async () => {
    mockWiki({ title: "Santa Luzia", extract: "Santa mártir" })
    expect(await fetchSaintPhoto("Santa Luzia")).toBeNull()
    await fetchSaintPhoto("Santa Luzia")
    // 2 chamadas na 1ª vez (título + busca); a 2ª sai do cache
    expect(globalThis.fetch).toHaveBeenCalledTimes(2)
  })

  it("usa a busca quando o título direto não existe", async () => {
    const calls: string[] = []
    globalThis.fetch = vi.fn().mockImplementation(async (url: string) => {
      calls.push(url)
      const page = url.includes("generator=search")
        ? { title: "Ambrósio de Milão", extract: "Bispo de Milão e doutor da Igreja", thumbnail: { source: IMG } }
        : { title: "Santo Ambrósio", missing: "" }
      return { ok: true, json: async () => ({ query: { pages: { "1": page } } }) }
    }) as unknown as typeof fetch
    expect(await fetchSaintPhoto("Santo Ambrósio, bispo e doutor da Igreja")).toBe(IMG)
    expect(calls).toHaveLength(2)
  })

  it("falha de rede devolve null e não cacheia", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("rede")) as unknown as typeof fetch
    expect(await fetchSaintPhoto("Santa Luzia")).toBeNull()
    mockWiki({ title: "Santa Luzia", extract: "Santa mártir", thumbnail: { source: IMG } })
    expect(await fetchSaintPhoto("Santa Luzia")).toBe(IMG)
  })
})

describe("nameVariants", () => {
  it("drops 'e companheiros', 'Martírio de' and keeps the parenthetical alias", () => {
    expect(nameVariants("São Paulo Miki e companheiros, mártires")).toContain("São Paulo Miki")
    expect(nameVariants("Martírio de São João Batista")[0]).toBe("São João Batista")
    expect(nameVariants("Beato João de Fiesole (Fra Angélico)")).toContain("Fra Angélico")
  })

  it("matches the article title through any variant, still requiring every word", () => {
    expect(titleMatches("São Paulo Miki e companheiros, mártires", "Paulo Miki")).toBe(true)
    expect(titleMatches("Beato João de Fiesole (Fra Angélico)", "Fra Angélico")).toBe(true)
    expect(titleMatches("São Paulo Miki e companheiros, mártires", "Paulo de Tarso")).toBe(false)
  })
})

describe("thumbnail host", () => {
  beforeEach(() => _resetSaintPhotoCache())

  it("rewrites thumb.wikimedia.org to upload.wikimedia.org (the only host the CSP allows)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: async () => ({ query: { pages: { 1: {
        title: "Francisco de Assis",
        extract: "Francisco de Assis foi um frade católico italiano.",
        thumbnail: { source: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/X.jpg/500px-X.jpg" },
      } } } }),
    }))
    expect(await fetchSaintPhoto("São Francisco de Assis")).toBe(
      "https://upload.wikimedia.org/wikipedia/commons/thumb/1/16/X.jpg/500px-X.jpg",
    )
    vi.unstubAllGlobals()
  })

  it("sem imagem de capa, usa o primeiro retrato da lista de arquivos do artigo", async () => {
    const THUMB = "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Adelaide.jpg/480px-Adelaide.jpg"
    globalThis.fetch = vi.fn().mockImplementation(async (url: string) => {
      const isInfo = String(url).includes("prop=imageinfo")
      const pages = isInfo
        ? { "9": { title: "Ficheiro:Adelaide.jpg", imageinfo: [{ thumburl: THUMB }] } }
        : { "1": { title: "Adelaide da Borgonha", extract: "Santa Adelaide foi imperatriz", images: [{ title: "Ficheiro:Commons-logo.svg" }, { title: "Ficheiro:Adelaide.jpg" }] } }
      return { ok: true, json: async () => ({ query: { pages } }) }
    }) as unknown as typeof fetch
    expect(await fetchSaintPhoto("Santa Adelaide da Borgonha")).toBe(
      "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Adelaide.jpg/480px-Adelaide.jpg",
    )
  })

  it("não usa arquivo de logo/bandeira como retrato", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ query: { pages: { "1": { title: "Adelaide da Borgonha", extract: "Santa Adelaide", images: [{ title: "Ficheiro:Flag_of_Italy.svg" }, { title: "Ficheiro:Commons-logo.svg" }] } } } }),
    }) as unknown as typeof fetch
    expect(await fetchSaintPhoto("Santa Adelaide da Borgonha")).toBeNull()
  })
})
