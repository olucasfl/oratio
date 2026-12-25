/*
 "De onde vim" do Vox: ao seguir um link de uma resposta (Catecismo, Bíblia…), guardamos qual
 conversa e mensagem eram, para a barra "Voltar à conversa com o Vox" reabrir exatamente ali.

 sessionStorage de propósito: vale só nesta aba, some ao fechá-la e NÃO é chave de localStorage
 (nada em KEEP_ON_LOGOUT / APP_VERSION). O logout limpa também (api.ts → clearSession).
*/
export const VOX_RETURN_KEY = "oratio_vox_return"
export const VOX_RETURN_EVENT = "oratio:vox-return"

export interface VoxReturn {
  conversationId: string
  messageId?: string
  title?: string
  /** tela do destino ("/oratio/biblia"): sair dela apaga o retorno (a barra só vale enquanto se está lá) */
  area?: string
  at: number
}

/** "/oratio/biblia/Joao/3?x=1" → "/oratio/biblia" */
export function areaOf(to: string): string {
  const path = to.split(/[?#]/)[0]
  return path.split("/").slice(0, 3).join("/")
}

export function getVoxReturn(): VoxReturn | null {
  try {
    const raw = sessionStorage.getItem(VOX_RETURN_KEY)
    if (!raw) return null
    const v = JSON.parse(raw) as Partial<VoxReturn> | null
    if (!v || typeof v.conversationId !== "string" || !v.conversationId) return null
    return {
      conversationId: v.conversationId,
      messageId: typeof v.messageId === "string" ? v.messageId : undefined,
      title: typeof v.title === "string" ? v.title : undefined,
      area: typeof v.area === "string" && v.area.startsWith("/oratio/") ? v.area : undefined,
      at: typeof v.at === "number" ? v.at : 0,
    }
  } catch {
    return null
  }
}

function notify() {
  window.dispatchEvent(new Event(VOX_RETURN_EVENT))
}

export function setVoxReturn(v: Omit<VoxReturn, "at">) {
  try {
    sessionStorage.setItem(VOX_RETURN_KEY, JSON.stringify({ ...v, at: Date.now() }))
  } catch { /* modo privado / cota: sem barra, o resto segue */ }
  notify()
}

export function clearVoxReturn() {
  try { sessionStorage.removeItem(VOX_RETURN_KEY) } catch { /* idem */ }
  notify()
}

/** lê e apaga (o Vox consome o retorno ao abrir) */
export function takeVoxReturn(): VoxReturn | null {
  const v = getVoxReturn()
  if (v) clearVoxReturn()
  return v
}
