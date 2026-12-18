import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"

import styles from "./GlobalSearch.module.css"
import OIcon from "../OIcon/OIcon"
import { cachedPrayers, searchEntries, warmPrayers, normalize, __resetPrayersCache } from "./searchIndex"
import type { Entry } from "./searchIndex"

/*
 Busca global do cabeçalho (PC e tablet) — "Buscar oração, santo, livro…".
 No celular a busca é o ícone de lupa + SearchSheet (mesmo índice).
*/

export { normalize, __resetPrayersCache }

export default function GlobalSearch({ className }: { className?: string }) {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [prayers, setPrayers] = useState<Entry[]>(cachedPrayers())

  function warm() {
    if (cachedPrayers().length) return
    warmPrayers().then((l) => { if (l.length) setPrayers(l) })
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

  const results = useMemo(() => searchEntries(q, prayers), [q, prayers])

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
    <div className={`${styles.box} ${className ?? ""}`} ref={boxRef}>
      <label className={styles.field}>
        <OIcon name="search" size={18} />
        <input
          ref={inputRef}
          className={styles.input}
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls="gs-list"
          aria-autocomplete="list"
          placeholder="Buscar oração, santo, livro…"
          aria-label="Buscar no Oratio"
          value={q}
          onChange={(e) => { setQ(e.target.value); setActive(0); setOpen(true) }}
          onFocus={() => { warm(); setOpen(true) }}
          onKeyDown={onKeyDown}
        />
        <kbd className={styles.kbd} aria-hidden="true">Ctrl K</kbd>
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
