import { describe, it, expect } from "vitest"

import {
  offsetFromYmd,
  ymdFromOffset,
  buildMonthGrid,
  daysInMonth,
  formatLongDate,
  isWithinSupportedYears,
} from "./liturgyDate"

// "hoje" fixo: sábado, 12/12/2026 (ao meio-dia, longe de qualquer virada de dia)
const TODAY = new Date(2026, 11, 12, 12, 0, 0)

describe("offsetFromYmd", () => {

  it("é 0 para o próprio dia, positivo no futuro e negativo no passado", () => {
    expect(offsetFromYmd(2026, 11, 12, TODAY)).toBe(0)
    expect(offsetFromYmd(2026, 11, 25, TODAY)).toBe(13)
    expect(offsetFromYmd(2026, 11, 1, TODAY)).toBe(-11)
  })

  it("atravessa a virada de ano e o ano bissexto sem errar um dia", () => {
    expect(offsetFromYmd(2027, 0, 1, TODAY)).toBe(20)
    // 2028 é bissexto: de 12/12/2026 a 29/02/2028 são 444 dias
    expect(offsetFromYmd(2028, 1, 29, TODAY)).toBe(444)
  })

  it("não depende da hora do dia de 'hoje'", () => {
    const madrugada = new Date(2026, 11, 12, 0, 5, 0)
    const noite = new Date(2026, 11, 12, 23, 55, 0)
    expect(offsetFromYmd(2026, 11, 13, madrugada)).toBe(1)
    expect(offsetFromYmd(2026, 11, 13, noite)).toBe(1)
  })

})

describe("ymdFromOffset", () => {

  it("é a inversa de offsetFromYmd", () => {
    for (const offset of [-400, -31, -1, 0, 1, 2, 3, 59, 444, 1000]) {
      const { year, month, day } = ymdFromOffset(offset, TODAY)
      expect(offsetFromYmd(year, month, day, TODAY)).toBe(offset)
    }
  })

  it("devolve o dia certo ao cruzar mês e ano", () => {
    expect(ymdFromOffset(20, TODAY)).toEqual({ year: 2027, month: 0, day: 1 })
    expect(ymdFromOffset(-12, TODAY)).toEqual({ year: 2026, month: 11 - 1, day: 30 })
  })

})

describe("buildMonthGrid", () => {

  it("começa no domingo e preenche as pontas com null", () => {
    // dezembro/2026 começa numa terça-feira
    const weeks = buildMonthGrid(2026, 11)
    expect(weeks[0]).toEqual([null, null, 1, 2, 3, 4, 5])
    expect(weeks.every((w) => w.length === 7)).toBe(true)
    expect(weeks.flat().filter((d) => d !== null)).toHaveLength(31)
    expect(weeks.at(-1)!.at(-1)).toBeNull()
  })

  it("fevereiro bissexto tem 29 dias e o comum, 28", () => {
    expect(daysInMonth(2028, 1)).toBe(29)
    expect(daysInMonth(2027, 1)).toBe(28)
    expect(buildMonthGrid(2028, 1).flat().filter((d) => d !== null)).toHaveLength(29)
  })

  it("mês que começa no domingo não tem célula vazia na frente", () => {
    // fevereiro/2026 começa num domingo
    expect(buildMonthGrid(2026, 1)[0][0]).toBe(1)
  })

})

describe("formatLongDate / limites", () => {

  it("escreve a data por extenso em português", () => {
    expect(formatLongDate(2026, 11, 12)).toBe("sábado, 12 de dezembro de 2026")
  })

  it("aceita só os anos que o calendário oferece", () => {
    expect(isWithinSupportedYears(2026)).toBe(true)
    expect(isWithinSupportedYears(1999)).toBe(false)
    expect(isWithinSupportedYears(2101)).toBe(false)
  })

})
