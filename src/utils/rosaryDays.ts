/* Dia(s) da semana de cada terço, como aparece nos cartões da lista. */
export const ROSARY_DAYS: Record<string, string> = {
  gozosos: "Segunda e Sábado",
  luminosos: "Quinta",
  dolorosos: "Terça e Sexta",
  gloriosos: "Quarta e Domingo",
  "via-sacra": "Sexta-feira e Quaresma"
}

/*
 Terço sugerido para cada dia da semana (0 = domingo), pela distribuição tradicional da carta
 apostólica Rosarium Virginis Mariae (n. 38), como a Santa Sé a publica em
 vatican.va/special/rosary/documents/misteri_po.html (e a CNBB repete). É uma sugestão: o próprio
 n. 38 diz que a indicação não limita a liberdade de escolha. Só os 4 mistérios têm dia fixo; os
 demais terços (Sete Dores, São Miguel, São Bento…) e a Via Sacra não entram aqui.
 Deve concordar com ROSARY_DAYS acima (há um teste que confere).
*/
export const ROSARY_OF_WEEKDAY: readonly string[] = [
  "gloriosos", // domingo
  "gozosos",   // segunda
  "dolorosos", // terça
  "gloriosos", // quarta
  "luminosos", // quinta
  "dolorosos", // sexta
  "gozosos"    // sábado
]

export const WEEKDAY_NAMES: readonly string[] = [
  "domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"
]

/** slug do terço sugerido para a data (usa o dia da semana do aparelho) */
export function rosaryOfTheDay(date: Date = new Date()): string {
  return ROSARY_OF_WEEKDAY[date.getDay()]
}
