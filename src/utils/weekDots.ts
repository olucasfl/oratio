/*
 As 7 bolinhas da "Vida espiritual" (Perfil): os últimos 7 dias, terminando HOJE (fuso America/Sao_Paulo,
 o mesmo do backend). Uma bolinha fica marcada se a pessoa ENTROU no app naquele dia (`loginDays`, do
 backend, "YYYY-MM-DD") — assim as marcas passadas NÃO somem quando a sequência quebra — ou, como
 reforço (backend antigo / dia ainda sem registro), se cai dentro da sequência atual: a sequência é
 atualizada ao abrir o app e termina hoje, então cobre os últimos `streak` dias.
*/
const DAY = 86400000

const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" })

// dia civil em Brasília como "número de dia", sem depender do fuso do aparelho nem do horário de verão
function dayNum(d: Date): number {
  const [y, m, dd] = fmt.format(d).split("-").map(Number)
  return Math.round(Date.UTC(y, m - 1, dd) / DAY)
}

export interface WeekDot { label: string; on: boolean }

export function weekDots(streak: number, loginDays: readonly string[] = [], now: Date = new Date()): WeekDot[] {
  const entered = new Set(loginDays)
  const todayN = dayNum(now)
  return Array.from({ length: 7 }, (_, i) => {
    const t = todayN - (6 - i)
    const date = new Date(t * DAY)
    const iso = date.toISOString().slice(0, 10)
    const inStreak = streak > 0 && t > todayN - streak
    return { label: "DSTQQSS"[date.getUTCDay()], on: entered.has(iso) || inStreak }
  })
}
