/*
 Aviso de novidade ("Chegou o novo design do Oratio").

 Regras (decisão do Lucas, 2026-12-19):
  - só aparece para quem entra até `RELEASE_NOTICE_UNTIL` (21 dias depois do lançamento);
    passada a data, ninguém mais vê — nem quem nunca viu;
  - cada pessoa vê UMA vez e nunca mais: vale ter clicado em "Conhecer", fechado, apertado
    Esc, saído do app ou recarregado — o "visto" é gravado quando o aviso abre.

 O "visto" fica no `localStorage` (por aparelho), com chave própria:
  - em `KEEP_ON_LOGOUT` (api.ts), senão o logout o apagaria e o aviso voltaria;
  - isento da limpeza por bump de `APP_VERSION` (App.tsx, prefixo `oratio_release_seen_`).

 Para anunciar outra novidade no futuro, troque `RELEASE_NOTICE_ID` e `RELEASE_NOTICE_UNTIL`
 (e o texto do componente): a chave muda, então todo mundo volta a ver uma vez.
*/
export const RELEASE_NOTICE_ID = "novo-design-2026-12"
/** 21 dias após 2026-12-19: vale até 2027-01-09 inclusive (hora local do aparelho). */
export const RELEASE_NOTICE_UNTIL = new Date(2027, 0, 10, 0, 0, 0).getTime()
export const RELEASE_SEEN_PREFIX = "oratio_release_seen_"
export const RELEASE_SEEN_KEY = `${RELEASE_SEEN_PREFIX}${RELEASE_NOTICE_ID}`

/** true se ainda está no prazo e esta pessoa (aparelho) ainda não viu o aviso. */
export function shouldShowReleaseNotice(now: number = Date.now()): boolean {
  if (now >= RELEASE_NOTICE_UNTIL) return false
  try { return localStorage.getItem(RELEASE_SEEN_KEY) === null } catch { return false }
}

/** Grava que a pessoa viu o aviso (chamado quando ele abre). */
export function markReleaseSeen(): void {
  try { localStorage.setItem(RELEASE_SEEN_KEY, String(Date.now())) } catch { /* sem storage: sem aviso nas próximas */ }
}
