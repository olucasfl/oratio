import { describe, it, expect } from "vitest"
import { ROSARY_DAYS, ROSARY_OF_WEEKDAY, WEEKDAY_NAMES, rosaryOfTheDay } from "./rosaryDays"

const norm = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()

describe("rosaryOfTheDay", () => {
  it.each([
    ["2026-12-21", "gozosos"],   // segunda
    ["2026-12-22", "dolorosos"], // terça
    ["2026-12-23", "gloriosos"], // quarta
    ["2026-12-24", "luminosos"], // quinta
    ["2026-12-25", "dolorosos"], // sexta
    ["2026-12-26", "gozosos"],   // sábado
    ["2026-12-27", "gloriosos"], // domingo
  ])("%s → %s", (iso, slug) => {
    const [y, m, d] = iso.split("-").map(Number)
    expect(rosaryOfTheDay(new Date(y, m - 1, d, 12))).toBe(slug)
  })

  it("concorda com os rótulos de ROSARY_DAYS (dia da semana de cada terço)", () => {
    for (let dia = 0; dia < 7; dia++) {
      const slug = ROSARY_OF_WEEKDAY[dia]
      const nome = norm(WEEKDAY_NAMES[dia]).replace("-feira", "")
      expect(norm(ROSARY_DAYS[slug])).toContain(nome)
    }
  })
})
