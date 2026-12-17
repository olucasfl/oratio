/*
 Liberação de funcionalidades no frontend.

 - Quaresma de São Miguel: oculta para todos (decisão do dono do produto). Para
   reabrir, troque para `true`: entradas de menu, busca, cartões da Home e rotas
   voltam juntos.
 - Dinâmicas · Pote: só aparece para a conta cujo e-mail estiver em
   `VITE_POTE_EMAIL` (variável de ambiente; o e-mail NÃO fica no código). Sem a
   variável, ninguém vê. Isto só esconde a interface — quem de fato autoriza é
   o backend (rotas de admin do Pote).
*/
export const QUARESMA_ENABLED = false

function normalizeEmail(v: unknown): string {
  return typeof v === "string" ? v.trim().toLowerCase() : ""
}

export function canSeePote(email: unknown): boolean {
  const allowed = normalizeEmail(import.meta.env.VITE_POTE_EMAIL)
  return allowed !== "" && normalizeEmail(email) === allowed
}

export function cachedProfileEmail(): string {
  try {
    return normalizeEmail(JSON.parse(localStorage.getItem("oratio-profile") || "{}").email)
  } catch {
    return ""
  }
}
