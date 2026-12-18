import type { OIconName } from "../OIcon/icons"
import { OT_BOOKS, NT_BOOKS } from "../../data/bibleBookOrder"
import { BIBLE_CATEGORIES } from "../../data/bibleCategories"
import { ROSARIES } from "../../utils/rosaryList"
import { ROSARY_DAYS } from "../../utils/rosaryDays"
import { getPrayerCategories, getPrayersByCategory } from "../../services/prayersService"

/*
 Índice da busca do Oratio — compartilhado pela barra do PC/tablet (GlobalSearch)
 e pela folha de busca do celular (SearchSheet). Indexa páginas do app, livros da
 Bíblia e orações (carregadas uma vez). Só navega; não grava nada.
*/

export type Kind = "Terço" | "Oração" | "Categoria" | "Bíblia" | "Página"

/** ordem em que os grupos aparecem na folha de busca do celular */
export const KIND_ORDER: Kind[] = ["Terço", "Oração", "Categoria", "Bíblia", "Página"]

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
  { label: "Terço e Rosário", path: "/oratio/rosary", icon: "terco", extra: "misterios rezar terços" },
  { label: "Orações", path: "/oratio/prayers", icon: "oracoes", extra: "rezar biblioteca categorias" },
  { label: "Consagração a Nossa Senhora", path: "/oratio/consecration", icon: "consagracao", extra: "33 dias montfort totus tuus" },
  { label: "Tratado da Verdadeira Devoção", path: "/oratio/tratado", icon: "consagracao", extra: "montfort maria livro" },
  { label: "Quaresma de São Miguel", path: "/oratio/quaresma", icon: "quaresma", extra: "miguel arcanjo 40 dias" },
  { label: "Confissão", path: "/oratio/confissao", icon: "confissao", extra: "exame de consciencia pecados reconciliacao" },
  { label: "Bíblia de Estudo", path: "/oratio/biblia", icon: "biblia", extra: "leitura estudo" },
  { label: "Minha Bíblia", path: "/oratio/biblia/minha", icon: "biblia", extra: "anotacoes grifados coleções favoritos marcados" },
  { label: "Catecismo da Igreja", path: "/oratio/catecismo", icon: "catecismo", extra: "doutrina" },
  { label: "VoxAI", path: "/oratio/vox", icon: "vox", extra: "conversar assistente perguntar" },
  { label: "Como usar o Oratio", path: "/oratio/boas-vindas", icon: "star", extra: "boas-vindas guia tutorial ajuda" },
  { label: "Perfil", path: "/oratio/profile", icon: "perfil", extra: "conta streak sequencia" },
  { label: "Ajustes", path: "/oratio/profile/settings", icon: "gear", extra: "configuracoes senha email notificacoes conta" },
  { label: "Termos de Uso", path: "/termos-de-uso", icon: "lock", extra: "legal" },
  { label: "Política de Privacidade", path: "/politica-de-privacidade", icon: "lock", extra: "legal lgpd dados" },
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
  // 'Atos' e 'Apocalipse' já são livros: não duplicam como grupo
  ...BIBLE_CATEGORIES.filter((c) => ![...OT_BOOKS, ...NT_BOOKS].some((b) => (b as string) === c.label)).map((c) => ({
    kind: "Bíblia" as Kind, label: c.label, hint: c.testament === "AT" ? "Antigo Testamento" : "Novo Testamento",
    path: "/oratio/biblia", icon: "biblia" as OIconName, key: normalize(`${c.label} grupo livros`),
  })),
  ...ROSARIES.map((r) => ({
    kind: "Terço" as Kind, label: r.name, hint: ROSARY_DAYS[r.slug] ?? "Terço e meditações",
    path: `/oratio/rosary/${r.slug}`, icon: "terco" as OIconName,
    key: normalize(`${r.name} terco rosario misterios ${ROSARY_DAYS[r.slug] ?? ""}`),
  })),
]

/** "Gênesis 3", "salmos 23", "joao 1": sugere o capítulo do livro */
const BOOKS = [...OT_BOOKS, ...NT_BOOKS]
function chapterEntries(t: string): Entry[] {
  const m = /^(.*?[a-z])\s*(\d{1,3})(?:\s*[:.,]\s*\d+)?$/.exec(t)
  if (!m) return []
  const nome = m[1].trim()
  const n = Number(m[2])
  if (!nome || n < 1) return []
  return BOOKS.filter((b) => normalize(b).includes(nome) && nome.length >= 3).slice(0, 3).map((b) => ({
    kind: "Bíblia" as Kind, label: `${b} ${n}`, hint: "Capítulo",
    path: `/oratio/biblia/${encodeURIComponent(b)}/${n}`, icon: "biblia" as OIconName,
    key: normalize(`${b} ${n}`),
  }))
}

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
          out.push({
            kind: "Categoria", label: c.name, hint: `${l.length} ${l.length === 1 ? "oração" : "orações"}`,
            path: `/oratio/prayers/${c.slug}`, icon: "oracoes", key: normalize(`${c.name} categoria orações`),
          })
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
  const base = [...STATIC, ...prayers].filter(hit).sort((a, b) => score(a) - score(b))
  return [...chapterEntries(t), ...base].slice(0, limit)
}

/** só para testes */
export function __resetPrayersCache() {
  prayersCache = null
  prayersPromise = null
}

