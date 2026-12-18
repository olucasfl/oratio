import { describe, it, expect } from "vitest"
import { latim } from "./latim"
import { rosaryPrayers } from "../utils/rosaryPrayers"

describe("latim (Terço)", () => {
  it("as orações do Terço têm chave igual ao título em português", () => {
    for (const k of ["Credo", "Pai Nosso", "Ave Maria", "Glória ao Pai", "Salve Rainha"])
      expect(rosaryPrayers[k] && latim[k], k).toBeTruthy()
  })

  it("cada oração traz duas fontes oficiais distintas e a data da consulta", () => {
    for (const [k, v] of Object.entries(latim)) {
      expect(v.fonte, k).toMatch(/^https:\/\/www\.vatican\.va\//)
      expect(v.segundaFonte, k).toBeTruthy()
      expect(v.fonte, k).not.toBe(v.segundaFonte)
      expect(v.consultadoEm, k).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(v.texto.trim().length, k).toBeGreaterThan(20)
    }
  })

  it("usa as grafias aceitas onde as edições divergem", () => {
    expect(latim["Pai Nosso"].texto).toContain("cotidianum")
    expect(latim["Salve Rainha"].texto).toContain("Evae")
    expect(latim["Salve Rainha"].texto).toContain("post hoc")
    expect(JSON.stringify(latim)).not.toMatch(/Sancii|posi hoc|quotidianum/)
  })
})
