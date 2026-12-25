import { describe, it, expect } from "vitest"
import { weekDots } from "./weekDots"

// 25/12/2026 é sexta-feira; a janela é sáb 19 → sex 25 (rótulos S D S T Q Q S)
const NOW = new Date("2026-12-25T15:00:00Z")
const marcados = (d: ReturnType<typeof weekDots>) => d.map(x => (x.on ? "1" : "0")).join("")

describe("weekDots", () => {
  it("rótulos dos últimos 7 dias terminando hoje", () => {
    expect(weekDots(0, [], NOW).map(d => d.label).join("")).toBe("SDSTQQS")
  })
  it("sem histórico e sem sequência: tudo apagado", () => {
    expect(marcados(weekDots(0, [], NOW))).toBe("0000000")
  })
  it("sem histórico, a sequência marca os últimos N dias (comportamento antigo)", () => {
    expect(marcados(weekDots(2, [], NOW))).toBe("0000011")
  })
  it("sequência quebrada: as marcas dos dias em que entrou continuam lá", () => {
    expect(marcados(weekDots(0, ["2026-12-20", "2026-12-21", "2026-12-22"], NOW))).toBe("0111000")
  })
  it("une histórico e sequência, ignora dias fora da janela e o fuso de Brasília vale", () => {
    expect(marcados(weekDots(1, ["2026-12-19", "2026-12-23", "2026-12-01"], NOW))).toBe("1000101")
    // 26/12 01:30 UTC ainda é 25/12 à noite em Brasília
    expect(marcados(weekDots(1, [], new Date("2026-12-26T01:30:00Z")))).toBe("0000001")
  })
})
