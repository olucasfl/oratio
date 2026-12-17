import { describe, it, expect, vi, beforeEach } from "vitest"

import { fetchSaintPhoto, titleMatches, coreTokens, _resetSaintPhotoCache } from "./saintPhotoService"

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
    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
  })

  it("falha de rede devolve null e não cacheia", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("rede")) as unknown as typeof fetch
    expect(await fetchSaintPhoto("Santa Luzia")).toBeNull()
    mockWiki({ title: "Santa Luzia", extract: "Santa mártir", thumbnail: { source: IMG } })
    expect(await fetchSaintPhoto("Santa Luzia")).toBe(IMG)
  })
})
