/*
Datas da liturgia — tudo em DIA DE CALENDÁRIO LOCAL, nunca em milissegundos.

Por que não `(data - hoje) / 86400000`: no dia em que o relógio muda (horário
de verão), um dia tem 23 ou 25 horas e a divisão erra por um. Aqui os dois
lados viram "número de dia" via Date.UTC(ano, mês, dia), que não tem horário
de verão, então a diferença é sempre exata.

O resto do app (`useLiturgy`, `SaintOfDayCard`, o link `?offset=N`) fala em
"offset": quantos dias a partir de hoje. O calendário converte a data
escolhida em offset e entrega pro mesmo estado — nada mais precisa mudar.
*/

/* Limites do calendário. Fora disso o backend não tem o que mostrar. */
export const MIN_YEAR = 2000
export const MAX_YEAR = 2100

export const MONTH_NAMES = [
 "janeiro", "fevereiro", "março", "abril", "maio", "junho",
 "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"
]

export const WEEKDAY_INITIALS = ["D", "S", "T", "Q", "Q", "S", "S"]

export type Ymd = { year: number; month: number; day: number }

function dayNumber(year: number, month: number, day: number){
 return Math.round(Date.UTC(year, month, day) / 86400000)
}

/* month é 0–11, como em Date. */
export function offsetFromYmd(
 year: number,
 month: number,
 day: number,
 today: Date = new Date()
){
 return dayNumber(year, month, day) -
  dayNumber(today.getFullYear(), today.getMonth(), today.getDate())
}

export function ymdFromOffset(offset: number, today: Date = new Date()): Ymd{
 const d = new Date(
  today.getFullYear(),
  today.getMonth(),
  today.getDate() + offset
 )
 return { year: d.getFullYear(), month: d.getMonth(), day: d.getDate() }
}

export function daysInMonth(year: number, month: number){
 return new Date(year, month + 1, 0).getDate()
}

/*
Semanas do mês, começando no domingo. Células fora do mês são `null`
(o calendário as desenha vazias, sem número).
*/
export function buildMonthGrid(year: number, month: number): (number | null)[][]{

 const firstWeekday = new Date(year, month, 1).getDay()
 const total = daysInMonth(year, month)

 const cells: (number | null)[] = [
  ...Array.from({ length: firstWeekday }, () => null),
  ...Array.from({ length: total }, (_, i) => i + 1)
 ]

 while(cells.length % 7 !== 0) cells.push(null)

 const weeks: (number | null)[][] = []
 for(let i = 0; i < cells.length; i += 7){
  weeks.push(cells.slice(i, i + 7))
 }

 return weeks
}

/* "sábado, 12 de dezembro de 2026" — pra leitor de tela e mensagens de erro. */
export function formatLongDate(year: number, month: number, day: number){
 return new Date(year, month, day).toLocaleDateString("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric"
 })
}

export function isWithinSupportedYears(year: number){
 return year >= MIN_YEAR && year <= MAX_YEAR
}

/*
Um offset só é aceito se for inteiro e cair num ano que o calendário oferece.
Protege o `?offset=N` da URL (qualquer um pode digitar) e as setas ◀ ▶, que
não têm mais o limite de +2: sem isso, `1e9`, `1.5` ou `Infinity` viravam
"Invalid Date" no rótulo e uma chamada ao backend com NaN/NaN/NaN.
*/
export function isValidOffset(offset: number){
 return Number.isInteger(offset) &&
  isWithinSupportedYears(ymdFromOffset(offset).year)
}
