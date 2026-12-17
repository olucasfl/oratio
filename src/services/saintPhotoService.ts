/*
 Foto do santo do dia, vinda da Wikipédia em português (imagem principal do
 artigo, geralmente pintura sacra em domínio público). Sem chave de API.

 Segurança doutrinária: busca por nome pode devolver a pessoa errada. Só
 aceitamos a foto se (1) o título do artigo contém todas as palavras do nome
 do santo e (2) o resumo do artigo fala de santo/beato/mártir etc. Na dúvida,
 devolve null e a tela mostra a bolinha com a inicial.

 Cache: memória + sessionStorage (NÃO localStorage — não entra em
 KEEP_ON_LOGOUT nem no bump de APP_VERSION). Falha de rede não é cacheada.

 A CSP do vercel.json precisa liberar connect-src pt.wikipedia.org e
 img-src upload.wikimedia.org.
*/

const API = "https://pt.wikipedia.org/w/api.php"
const KEY = "saint_photo_v1:"

const HONORIFICS = new Set([
  "santo","santa","sao","beato","beata","venerável","veneravel","nossa","senhora","de","da","do","das","dos","e","a","o",
])

const SAINT_WORDS = /\b(beato|beata|mártir|martir|papa|bispo|presbítero|presbitero|diácono|diacono|diaconisa|virgem|doutor da igreja|padroeiro|padroeira|canonizad|venerad|igreja|cristã|cristão|católic|ortodox|teólog|monge|monja|freira|religios|apóstolo|apostolo|evangelista|profeta)/i

const memory = new Map<string, string | null>()

export function normalize(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
}

/** "São Francisco de Assis, presbítero" → "Francisco Assis" (palavras que identificam). */
export function coreTokens(nome: string): string[] {
  const base = nome.split(/[,(–—-]/)[0]
  return normalize(base)
    .split(/[^a-z0-9]+/)
    .filter((t) => t && !HONORIFICS.has(t))
}

export function titleMatches(nome: string, title: string): boolean {
  const core = coreTokens(nome)
  if (core.length === 0) return false
  const t = normalize(title)
  return core.every((tok) => t.includes(tok))
}

interface WikiPage {
  title?: string
  missing?: unknown
  extract?: string
  thumbnail?: { source?: string }
}

export async function fetchSaintPhoto(nome: string): Promise<string | null> {
  const key = normalize(nome).trim()
  if (!key) return null
  if (memory.has(key)) return memory.get(key) ?? null
  try {
    const cached = sessionStorage.getItem(KEY + key)
    if (cached !== null) {
      const v = JSON.parse(cached) as string | null
      memory.set(key, v)
      return v
    }
  } catch { /* sessionStorage indisponível */ }

  const first = nome.split(/[,(]/)[0].trim()
  const params = new URLSearchParams({
    action: "query",
    titles: first,
    prop: "pageimages|extracts",
    format: "json",
    pithumbsize: "480",
    redirects: "1",
    exintro: "1",
    explaintext: "1",
    exchars: "400",
    origin: "*",
  })

  let result: string | null = null
  try {
    const res = await fetch(`${API}?${params}`)
    if (!res.ok) return null
    const data = await res.json() as { query?: { pages?: Record<string, WikiPage> } }
    const page = Object.values(data.query?.pages ?? {})[0]
    if (
      page && !page.missing && page.title &&
      titleMatches(nome, page.title) &&
      SAINT_WORDS.test(page.extract ?? "") &&
      page.thumbnail?.source
    ) {
      // só https de upload.wikimedia.org (é o que a CSP libera)
      const url = page.thumbnail.source
      result = url.startsWith("https://upload.wikimedia.org/") ? url : null
    }
  } catch {
    return null // rede/CSP: não cacheia
  }

  memory.set(key, result)
  try { sessionStorage.setItem(KEY + key, JSON.stringify(result)) } catch { /* ignora */ }
  return result
}

/** Só para testes. */
export function _resetSaintPhotoCache() {
  memory.clear()
  try {
    Object.keys(sessionStorage).filter((k) => k.startsWith(KEY)).forEach((k) => sessionStorage.removeItem(k))
  } catch { /* ignora */ }
}
