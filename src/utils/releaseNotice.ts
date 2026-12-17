/*
 Aviso de novidade depois de "Atualizar" (UpdateBanner).

 O banner marca `sessionStorage` com o id da novidade antes de recarregar; o
 `NewDesignNotice` lê a marca ao subir e a apaga quando a pessoa fecha o aviso. sessionStorage (e não
 localStorage) de propósito: some sozinho ao fechar a aba, não entra em
 `KEEP_ON_LOGOUT` nem na limpeza do `APP_VERSION`.

 Para anunciar outra novidade numa versão futura, troque `RELEASE_NOTICE_ID`
 (e o texto do componente); ids antigos deixam de mostrar o aviso.
*/
export const RELEASE_NOTICE_ID = "novo-design-2026-12"
const KEY = "oratio_release_notice"

export function markReleaseNotice(): void {
  try { sessionStorage.setItem(KEY, RELEASE_NOTICE_ID) } catch { /* modo privado: sem aviso */ }
}

/** true se a marca da novidade atual está presente (não apaga). */
export function hasReleaseNotice(): boolean {
  try { return sessionStorage.getItem(KEY) === RELEASE_NOTICE_ID } catch { return false }
}

/** Apaga a marca — chamado quando a pessoa fecha o aviso. */
export function clearReleaseNotice(): void {
  try { sessionStorage.removeItem(KEY) } catch { /* ignora */ }
}
