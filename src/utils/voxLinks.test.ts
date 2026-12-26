import { describe, it, expect } from "vitest"
import { addQuoteButtons, repairVoxLinks, resolveVoxLink, parseBibleRef, parseVoxHref, isVoxHref, resolverLivro } from "./voxLinks"

describe("parseVoxHref / isVoxHref", () => {
  it("reconhece o esquema oratio: e ignora o resto", () => {
    expect(isVoxHref("oratio:confissao")).toBe(true)
    expect(isVoxHref("ORATIO:confissao")).toBe(true)
    expect(isVoxHref("https://exemplo.com")).toBe(false)
    expect(isVoxHref(undefined)).toBe(false)
  })
  it("separa alvo e parâmetros (aceita espaço, %20 e +)", () => {
    expect(parseVoxHref("oratio:biblia?ref=Jo 14,6")!.params.get("ref")).toBe("Jo 14,6")
    expect(parseVoxHref("oratio:biblia?ref=Jo%2014,6")!.params.get("ref")).toBe("Jo 14,6")
    expect(parseVoxHref("oratio:biblia?ref=Jo+14,6")!.params.get("ref")).toBe("Jo 14,6")
    expect(parseVoxHref("oratio:")).toBeNull()
  })
})

describe("resolverLivro", () => {
  it.each([
    ["Jo", "São João"], ["João", "São João"], ["São João", "São João"],
    ["Mc", "São Marcos"], ["Sl", "Salmos"], ["Salmos", "Salmos"], ["Gn", "Gênesis"],
    ["1Cor", "I Coríntios"], ["1 Coríntios", "I Coríntios"], ["I Coríntios", "I Coríntios"],
    ["2Tm", "II Timóteo"], ["1Jo", "I São João"], ["1Mc", "I Macabeus"],
    ["Ap", "Apocalipse"], ["Atos", "Atos dos Apóstolos"], ["Jó", "Jó"], ["Lc", "São Lucas"],
  ])("%s → %s", (entrada, esperado) => {
    expect(resolverLivro(entrada)).toBe(esperado)
  })
  it("livro desconhecido → null", () => {
    expect(resolverLivro("Livro Inventado")).toBeNull()
  })
})

describe("parseBibleRef", () => {
  it("versículo único", () => {
    expect(parseBibleRef("Jo 14,6")).toEqual({ livro: "São João", capitulo: 14, de: 6, ate: undefined })
    expect(parseBibleRef("São João 14:6")).toEqual({ livro: "São João", capitulo: 14, de: 6, ate: undefined })
    expect(parseBibleRef("1 Pedro 5,7")).toEqual({ livro: "I São Pedro", capitulo: 5, de: 7, ate: undefined })
    expect(parseBibleRef("I Pedro 5,7")?.livro).toBe("I São Pedro")
  })
  it("faixa de versículos", () => {
    expect(parseBibleRef("Sl 23,1-3")).toEqual({ livro: "Salmos", capitulo: 23, de: 1, ate: 3 })
  })
  it("só capítulo", () => {
    expect(parseBibleRef("Mc 4")).toEqual({ livro: "São Marcos", capitulo: 4, de: undefined, ate: undefined })
  })
  it("livro com número", () => {
    expect(parseBibleRef("1Cor 13,4-7")).toMatchObject({ livro: "I Coríntios", capitulo: 13, de: 4, ate: 7 })
  })
  it("versículo inexistente rebaixa para o capítulo", () => {
    expect(parseBibleRef("Jo 14,999")).toEqual({ livro: "São João", capitulo: 14, de: undefined, ate: undefined })
  })
  it("fim de faixa inválido vira versículo único", () => {
    expect(parseBibleRef("Sl 23,3-1")).toMatchObject({ de: 3, ate: undefined })
    expect(parseBibleRef("Sl 23,1-999")).toMatchObject({ de: 1, ate: undefined })
  })
  it("capítulo ou livro inexistente → null", () => {
    expect(parseBibleRef("Jo 99")).toBeNull()
    expect(parseBibleRef("Xx 3")).toBeNull()
    expect(parseBibleRef("")).toBeNull()
  })
})

describe("resolveVoxLink", () => {
  it("catecismo válido", () => {
    expect(resolveVoxLink("oratio:catecismo?n=1857")).toEqual({
      kind: "catecismo", to: "/oratio/catecismo?artigo=1857", label: "Catecismo §1857",
    })
  })
  it.each(["0", "2866", "-3", "abc", "", "1.5"])("catecismo §%s é inválido → null", (n) => {
    expect(resolveVoxLink(`oratio:catecismo?n=${n}`)).toBeNull()
  })
  it("fronteiras do Catecismo: 1 e 2865 valem", () => {
    expect(resolveVoxLink("oratio:catecismo?n=1")).not.toBeNull()
    expect(resolveVoxLink("oratio:catecismo?n=2865")).not.toBeNull()
  })
  it("bíblia com versículo, faixa e só capítulo", () => {
    expect(resolveVoxLink("oratio:biblia?ref=Jo 14,6")).toMatchObject({
      to: `/oratio/biblia/${encodeURIComponent("São João")}/14?verse=6`, label: "São João 14,6",
    })
    expect(resolveVoxLink("oratio:biblia?ref=Sl 23,1-3")!.to).toBe("/oratio/biblia/Salmos/23?verse=1-3")
    expect(resolveVoxLink("oratio:biblia?ref=Mc 4")!.to).toBe(`/oratio/biblia/${encodeURIComponent("São Marcos")}/4`)
  })
  it("bíblia inválida → null", () => {
    expect(resolveVoxLink("oratio:biblia?ref=Jo 99")).toBeNull()
    expect(resolveVoxLink("oratio:biblia")).toBeNull()
  })
  it("rotas fixas", () => {
    expect(resolveVoxLink("oratio:confissao")!.to).toBe("/oratio/confissao")
    expect(resolveVoxLink("oratio:liturgia")!.to).toBe("/oratio/liturgia-completa")
    expect(resolveVoxLink("oratio:santo")!.to).toBe("/oratio/santo-do-dia")
    expect(resolveVoxLink("oratio:consagracao")!.to).toBe("/oratio/consecration")
    expect(resolveVoxLink("oratio:carta")!.to).toBe("/oratio/consecration/carta")
    expect(resolveVoxLink("oratio:quaresma")!.to).toBe("/oratio/quaresma")
    expect(resolveVoxLink("oratio:tratado")!.to).toBe("/oratio/tratado")
  })
  it("terço: lista, tipo válido, tipo desconhecido rebaixa para a lista", () => {
    expect(resolveVoxLink("oratio:terco")!.to).toBe("/oratio/rosary")
    expect(resolveVoxLink("oratio:terco?tipo=gozosos")!.to).toBe("/oratio/rosary/gozosos")
    expect(resolveVoxLink("oratio:terco?tipo=inventado")!.to).toBe("/oratio/rosary")
  })
  it("oração só com slug seguro", () => {
    expect(resolveVoxLink("oratio:oracao?slug=ave-maria")!.to).toBe("/oratio/prayers/ave-maria")
    expect(resolveVoxLink("oratio:oracao?slug=../admin")).toBeNull()
    expect(resolveVoxLink("oratio:oracao")).toBeNull()
    expect(resolveVoxLink("oratio:oracoes")).toEqual({ kind: "oracao", to: "/oratio/prayers", label: "Orações" })
  })
  it("alvo desconhecido e link comum → null", () => {
    expect(resolveVoxLink("oratio:admin")).toBeNull()
    expect(resolveVoxLink("javascript:alert(1)")).toBeNull()
    expect(resolveVoxLink("https://exemplo.com")).toBeNull()
  })
})

describe("repairVoxLinks", () => {
  it("troca espaços de destinos oratio: fechados por %20", () => {
    expect(repairVoxLinks("Leia [Jo 14,6](oratio:biblia?ref=Jo 14,6) hoje")).toBe("Leia [Jo 14,6](oratio:biblia?ref=Jo%2014,6) hoje")
  })
  it("não mexe em destino com < >, link web nem link ainda aberto (streaming)", () => {
    expect(repairVoxLinks("[a](<oratio:biblia?ref=Jo 14,6>)")).toBe("[a](<oratio:biblia?ref=Jo 14,6>)")
    expect(repairVoxLinks("[a](https://x.com/a b)")).toBe("[a](https://x.com/a b)")
    expect(repairVoxLinks("[a](oratio:biblia?ref=Jo 14")).toBe("[a](oratio:biblia?ref=Jo 14")
  })
})

describe("addQuoteButtons", () => {
  it("botão logo abaixo da citação da Bíblia (rótulo antes do bloco)", () => {
    const md = addQuoteButtons("**Filipenses 4,6-7**\n> Não vos inquieteis\n> com nada\n\nOutro parágrafo")
    expect(md).toBe("**Filipenses 4,6-7**\n> Não vos inquieteis\n> com nada\n\n[Ler na Bíblia](oratio:biblia?ref=Filipenses%204,6-7)\n\nOutro parágrafo")
  })
  it("botão abaixo da citação do Catecismo (rótulo dentro do bloco)", () => {
    const md = addQuoteButtons("> **Catecismo da Igreja Católica §1818**\n> \"A virtude da esperança\"\n\nFim")
    expect(md).toContain("[Abrir no Catecismo](oratio:catecismo?n=1818)")
    expect(md.indexOf("[Abrir no Catecismo]")).toBeGreaterThan(md.indexOf("A virtude"))
    expect(md.indexOf("[Abrir no Catecismo]")).toBeLessThan(md.indexOf("Fim"))
  })
  it("aceita 'CIC 2180' e livro numerado por extenso", () => {
    expect(addQuoteButtons("**CIC 2180**\n> x\n\nfim")).toContain("oratio:catecismo?n=2180")
    expect(addQuoteButtons("**I São Pedro 5,7**\n> x\n\nfim")).toContain("oratio:biblia?ref=I%20São%20Pedro%205,7")
  })
  it("não põe botão em Salmos, sem versículo, cânon/IGMR, Catecismo fora do app, nem com bloco ainda aberto", () => {
    for (const t of ["**Salmos 22,1**\n> x\n\nfim", "**Filipenses 4**\n> x\n\nfim", "**can. 1248**\n> x\n\nfim", "**IGMR 372**\n> x\n\nfim", "**CIC 2600**\n> x\n\nfim", "**Filipenses 4,6-7**\n> x"]) {
      expect(addQuoteButtons(t)).toBe(t)
    }
  })
  it("não duplica quando o Vox já pôs o link logo depois", () => {
    const t = "**Filipenses 4,6-7**\n> x\n\n[Fl 4,6-7](oratio:biblia?ref=Fl%204,6-7)\n\nfim"
    expect(addQuoteButtons(t)).toBe(t)
  })
})

describe("oratio:oracao?id=", () => {
  it("abre a oração direto pelo id; id inválido vira texto", () => {
    const id = "123e4567-e89b-12d3-a456-426614174000"
    expect(resolveVoxLink(`oratio:oracao?id=${id}`)).toEqual({ kind: "oracao", to: `/oratio/prayer/${id}`, label: "Oração" })
    expect(resolveVoxLink("oratio:oracao?id=../admin")).toBeNull()
  })
})

describe("liturgia e santo com ?data=", () => {
  it("levam ao dia pedido; data inválida ou impossível vira o link de hoje", () => {
    expect(resolveVoxLink("oratio:liturgia?data=2026-12-27")?.to).toBe("/oratio/liturgia-completa?data=2026-12-27")
    expect(resolveVoxLink("oratio:santo?data=2026-12-27")?.to).toBe("/oratio/santo-do-dia?data=2026-12-27")
    for (const ruim of ["2026-02-30", "amanha", "27/12/2026", "2026-12-27;x", ""]) {
      expect(resolveVoxLink(`oratio:santo?data=${ruim}`)?.to).toBe("/oratio/santo-do-dia")
      expect(resolveVoxLink(`oratio:liturgia?data=${ruim}`)?.to).toBe("/oratio/liturgia-completa")
    }
    expect(resolveVoxLink("oratio:liturgia")?.to).toBe("/oratio/liturgia-completa")
  })
})
