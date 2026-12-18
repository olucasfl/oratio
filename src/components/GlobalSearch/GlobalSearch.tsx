import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"

import styles from "./GlobalSearch.module.css"
import OIcon from "../OIcon/OIcon"
import type { OIconName } from "../OIcon/icons"
import { OT_BOOKS, NT_BOOKS } from "../../data/bibleBookOrder"
import { getPrayerCategories, getPrayersByCategory } from "../../services/prayersService"

/*
 Busca global do cabeçalho (PC) — "Buscar oração, santo, livro…".
 Indexa páginas do app, livros da Bíblia e orações (carregadas uma vez,
 na primeira vez que o campo recebe foco). Só navega; não grava nada.
*/

type Kind = "Página" | "Oração" | "Bíblia"

type Entry = {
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

const PAGES: { label: string; path: string; icon: OIconName; extra?: string }[] = [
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

const STATIC: Entry[] = [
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

/** só para testes */
export function __resetPrayersCache() {
  prayersCache = null
  prayersPromise = null
}

export default function GlobalSearch({ className, compact }: { className?: string; compact?: boolean }) {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [prayers, setPrayers] = useState<Entry[]>(prayersCache ?? [])

  function warm() {
    if (prayersCache) return
    loadPrayers().then((l) => { if (l.length) setPrayers(l) })
  }

  // Ctrl/⌘ + K foca a busca
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  // fecha ao clicar fora
  useEffect(() => {
    if (!open) return
    function onDown(e: MouseEvent) {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [open])

  const results = useMemo(() => {
    const t = normalize(q)
    if (!t) return []
    const words = t.split(/\s+/)
    const hit = (e: Entry) => words.every((w) => e.key.includes(w))
    const score = (e: Entry) => (e.key.startsWith(t) ? 0 : 1)
    return [...STATIC.filter((e) => e.kind === "Página"), ...prayers, ...STATIC.filter((e) => e.kind === "Bíblia")]
      .filter(hit)
      .sort((a, b) => score(a) - score(b))
      .slice(0, 8)
  }, [q, prayers])

  function go(e: Entry) {
    setOpen(false)
    setQ("")
    inputRef.current?.blur()
    navigate(e.path)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") { setOpen(false); inputRef.current?.blur(); return }
    if (!results.length) return
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => (i + 1) % results.length) }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (i - 1 + results.length) % results.length) }
    else if (e.key === "Enter") { e.preventDefault(); go(results[active] ?? results[0]) }
  }

  const showList = open && q.trim().length > 0

  return (
    <div className={`${styles.box} ${compact ? styles.compact : ""} ${className ?? ""}`} ref={boxRef}>
      <label className={styles.field}>
        <OIcon name="search" size={compact ? 16 : 18} />
        <input
          ref={inputRef}
          className={styles.input}
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls="gs-list"
          aria-autocomplete="list"
          placeholder={compact ? "Buscar…" : "Buscar oração, santo, livro…"}
          aria-label="Buscar no Oratio"
          value={q}
          onChange={(e) => { setQ(e.target.value); setActive(0); setOpen(true) }}
          onFocus={() => { warm(); setOpen(true) }}
          onKeyDown={onKeyDown}
        />
        {!compact && <kbd className={styles.kbd} aria-hidden="true">Ctrl K</kbd>}
      </label>

      {showList && (
        <ul id="gs-list" role="listbox" className={styles.list}>
          {results.length === 0 && <li className={styles.empty}>Nada encontrado para “{q.trim()}”</li>}
          {results.map((r, i) => (
            <li
              key={r.kind + r.path}
              role="option"
              aria-selected={i === active}
              className={`${styles.item} ${i === active ? styles.on : ""}`}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => { e.preventDefault(); go(r) }}
            >
              <span className={styles.ico}><OIcon name={r.icon} size={18} /></span>
              <span className={styles.txt}>
                <span className={styles.lbl}>{r.label}</span>
                {r.hint && <span className={styles.hint}>{r.hint}</span>}
              </span>
              <span className={`o-eb ${styles.kind}`}>{r.kind}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
