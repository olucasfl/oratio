import type { OIconName } from "../OIcon/icons"
import { OT_BOOKS, NT_BOOKS } from "../../data/bibleBookOrder"
import { getPrayerCategories, getPrayersByCategory } from "../../services/prayersService"

/*
 Índice da busca do Oratio — compartilhado pela barra do PC/tablet (GlobalSearch)
 e pela folha de busca do celular (SearchSheet). Indexa páginas do app, livros da
 Bíblia e orações (carregadas uma vez). Só navega; não grava nada.
*/

export type Kind = "Página" | "Oração" | "Bíblia"

export type Entry = {
  kind: Kind
  label: string
  hint?: string
  path: string
  icon: OIconName
  /** texto já normalizado, usado só na comparação */
  key: string
}

export function normalize(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()
}

export const PAGES: { label: string; path: string; icon: OIconName; extra?: string }[] = [
  { label: "Liturgia do dia", path: "/oratio/liturgia-completa", icon: "lit", extra: "evangelho leitura salmo missa" },
  { label: "Santo do dia", path: "/oratio/santo-do-dia", icon: "santo", extra: "santa biografia" },
  { label: "Terço e Rosário", path: "/oratio/rosary", icon: "terco", extra: "misterios" },
  { label: "Orações", path: "/oratio/prayers", icon: "oracoes", extra: "rezar" },
  { label: "Consagração", path: "/oratio/consecration", icon: "consagracao", extra: "33 dias" },
  { label: "Confissão", path: "/oratio/confissao", icon: "confissao", extra: "exame de consciencia" },
  { label: "Bíblia de Estudo", path: "/oratio/biblia", icon: "biblia" },
  { label: "Catecismo", path: "/oratio/catecismo", icon: "catecismo" },
  { label: "VoxAI", path: "/oratio/vox", icon: "vox", extra: "conversar assistente" },
  { label: "Perfil", path: "/oratio/profile", icon: "perfil", extra: "conta" },
  { label: "Ajustes", path: "/oratio/profile/settings", icon: "gear", extra: "configuracoes" },
]

export const STATIC: Entry[] = [
  ...PAGES.map((p) => ({
    kind: "Página" as Kind, label: p.label, path: p.path, icon: p.icon,
    key: normalize(`${p.label} ${p.extra ?? ""}`),
  })),
  ...[...OT_BOOKS, ...NT_BOOKS].map((b) => ({
    kind: "Bíblia" as Kind, label: b, hint: "Livro", path: `/oratio/biblia/${b}`, icon: "biblia" as OIconName,
    key: normalize(b),
  })),
]

let prayersCache: Entry[] | null = null
let prayersPromise: Promise<Entry[]> | null = null

async function loadPrayers(): Promise<Entry[]> {
  if (prayersCache) return prayersCache
  if (!prayersPromise) {
    prayersPromise = (async () => {
      const out: Entry[] = []
      try {
        const cats = (await getPrayerCategories()) as { name: string; slug: string }[]
        const lists = await Promise.all(
          (cats || [])
            .filter((c) => c.slug !== "tercos")
            .map((c) =>
              getPrayersByCategory(c.slug)
                .then((l: { id: string; title?: string; name?: string }[]) => ({ c, l: l || [] }))
                .catch(() => ({ c, l: [] as { id: string; title?: string; name?: string }[] }))
            )
        )
        for (const { c, l } of lists) {
          for (const p of l) {
            const title = p.title ?? p.name
            if (!title) continue
            out.push({
              kind: "Oração", label: title, hint: c.name, path: `/oratio/prayer/${p.id}`,
              icon: "oracoes", key: normalize(`${title} ${c.name}`),
            })
          }
        }
        prayersCache = out
      } catch {
        // sem rede / sem login: a busca segue só com páginas e livros
        prayersPromise = null
      }
      return out
    })()
  }
  return prayersPromise
}

/** orações já carregadas (vazio até alguém abrir a busca) */
export function cachedPrayers(): Entry[] {
  return prayersCache ?? []
}

/** carrega as orações uma vez; devolve a lista (vazia se não deu) */
export function warmPrayers(): Promise<Entry[]> {
  return loadPrayers()
}

/** acha por todas as palavras, sem acento; começa-com vem primeiro */
export function searchEntries(q: string, prayers: Entry[], limit = 8): Entry[] {
  const t = normalize(q)
  if (!t) return []
  const words = t.split(/\s+/)
  const hit = (e: Entry) => words.every((w) => e.key.includes(w))
  const score = (e: Entry) => (e.key.startsWith(t) ? 0 : 1)
  return [...STATIC.filter((e) => e.kind === "Página"), ...prayers, ...STATIC.filter((e) => e.kind === "Bíblia")]
    .filter(hit)
    .sort((a, b) => score(a) - score(b))
    .slice(0, limit)
}

/** só para testes */
export function __resetPrayersCache() {
  prayersCache = null
  prayersPromise = null
}

