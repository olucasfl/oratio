import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useLocation, useNavigate } from "react-router-dom"

import styles from "./SearchSheet.module.css"
import OIcon from "../OIcon/OIcon"
import { useLockBodyScroll } from "../../hooks/useLockBodyScroll"
import { KIND_ORDER, STATIC, cachedPrayers, normalize, searchEntries, warmPrayers } from "../GlobalSearch/searchIndex"
import type { Entry } from "../GlobalSearch/searchIndex"

/*
 Busca do celular: um ícone de lupa (abaixo do ☰, seguindo a rolagem) que abre
 uma folha de busca em tela cheia — sugestões antes de digitar, resultados
 enquanto digita. Usa o mesmo índice da barra do PC/tablet. Só navega; não grava
 nada (sem histórico de buscas: não cria chave nova no localStorage).
*/

/** livros da Bíblia que a maioria abre — vão direto para o livro */
const BOOKS_TOP = ["Salmos", "São João", "São Mateus", "São Lucas", "São Marcos", "Gênesis", "Provérbios", "Romanos", "Atos dos Apóstolos", "Apocalipse"]

/** orações que a maioria procura — só aparecem se existirem na biblioteca */
const FREQUENT = ["Pai Nosso", "Ave Maria", "Salve Rainha", "Credo", "Anima Christi", "Santo Anjo do Senhor"]

export default function SearchFab() {
  // guarda em que tela a folha foi aberta: trocou de tela = fechada (sem efeito)
  const [openAt, setOpenAt] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const { pathname } = useLocation()
  const open = openAt === pathname
  const setOpen = (v: boolean) => setOpenAt(v ? pathname : null)

  function abrir() {
    // só abre a folha: o teclado sobe quando a pessoa toca na barra de escrever
    setOpen(true)
  }

  return (
    <>
      <button type="button" className={styles.fab} onClick={abrir} aria-label="Buscar no Oratio" aria-haspopup="dialog">
        <OIcon name="search" size={22} />
      </button>
      <SearchSheet open={open} onClose={() => setOpen(false)} inputRef={inputRef} />
    </>
  )
}

export function SearchSheet({
  open, onClose, inputRef,
}: { open: boolean; onClose: () => void; inputRef: React.RefObject<HTMLInputElement | null> }) {
  const navigate = useNavigate()
  const [q, setQ] = useState("")
  const [active, setActive] = useState(0)
  const [prayers, setPrayers] = useState<Entry[]>(cachedPrayers())
  const [tried, setTried] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const dragFrom = useRef<number | null>(null)

  // arrastar a alça (ou o topo) para baixo fecha a folha
  function dragStart(e: React.PointerEvent) {
    dragFrom.current = e.clientY
    rootRef.current?.setAttribute("data-drag", "true")
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  function dragMove(e: React.PointerEvent) {
    if (dragFrom.current === null) return
    const dy = Math.max(0, e.clientY - dragFrom.current)
    rootRef.current?.style.setProperty("--drag", `${dy}px`)
  }
  function dragEnd(e: React.PointerEvent) {
    if (dragFrom.current === null) return
    const dy = Math.max(0, e.clientY - dragFrom.current)
    dragFrom.current = null
    rootRef.current?.removeAttribute("data-drag")
    rootRef.current?.style.removeProperty("--drag")
    if (dy > 90) onClose()
  }

  useLockBodyScroll(open)

  // carrega as orações na primeira vez que a folha abre
  useEffect(() => {
    if (!open || cachedPrayers().length) return
    let vivo = true
    warmPrayers().then((l) => { if (vivo) { if (l.length) setPrayers(l); setTried(true) } })
    return () => { vivo = false }
  }, [open])
  const loading = open && prayers.length === 0 && !tried

  // teclado do celular: a folha cobre a tela toda; o teclado só ganha um espaço
  // embaixo da lista (para o último resultado não ficar escondido atrás dele)
  useEffect(() => {
    if (!open) return
    const vv = window.visualViewport
    if (!vv) return
    const fit = () => {
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
      rootRef.current?.style.setProperty("--kb", `${Math.round(kb)}px`)
    }
    fit()
    vv.addEventListener("resize", fit)
    vv.addEventListener("scroll", fit)
    return () => { vv.removeEventListener("resize", fit); vv.removeEventListener("scroll", fit) }
  }, [open])

  // Esc fecha
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  // ao fechar, espera a animação acabar e limpa o campo
  useEffect(() => {
    if (open) return
    const t = setTimeout(() => { setQ(""); setActive(0) }, 320)
    return () => clearTimeout(t)
  }, [open])

  // agrupa por tipo (Terços, Orações, Categorias, Bíblia, Páginas) e numera em sequência
  const grupos = useMemo(() => {
    const found = searchEntries(q, prayers, 60)
    const chap = found.filter((e) => e.hint === "Capítulo")
    const rest = found.filter((e) => e.hint !== "Capítulo")
    const out: { titulo: string; itens: Entry[] }[] = []
    if (chap.length) out.push({ titulo: "Capítulo", itens: chap })
    for (const k of KIND_ORDER) {
      const itens = rest.filter((e) => e.kind === k)
      if (itens.length) out.push({ titulo: k === "Terço" ? "Terços" : k === "Oração" ? "Orações" : k === "Categoria" ? "Categorias de orações" : k === "Página" ? "Páginas" : k, itens })
    }
    return out
  }, [q, prayers])
  const results = useMemo(() => grupos.flatMap((g) => g.itens), [grupos])
  const typing = q.trim().length > 0

  const frequentes = useMemo(() => {
    const byTitle = new Map(prayers.map((p) => [normalize(p.label), p]))
    return FREQUENT.map((t) => byTitle.get(normalize(t))).filter((e): e is Entry => !!e)
  }, [prayers])

  const todosTercos = useMemo(() => STATIC.filter((e) => e.kind === "Terço"), [])
  // os 4 mistérios do dia a dia em destaque; as devoções (São Bento, Divina Misericórdia…) viram chips
  const tercos = useMemo(() => todosTercos.filter((e) => e.label.startsWith("Mistérios")), [todosTercos])
  const outrosTercos = useMemo(() => todosTercos.filter((e) => !e.label.startsWith("Mistérios")), [todosTercos])
  const livros = useMemo(() => {
    const byLabel = new Map(STATIC.filter((e) => e.kind === "Bíblia" && e.hint === "Livro").map((e) => [e.label, e]))
    return BOOKS_TOP.map((l) => byLabel.get(l)).filter((e): e is Entry => !!e)
  }, [])
  const categorias = useMemo(() => prayers.filter((e) => e.kind === "Categoria"), [prayers])

  const go = useCallback((path: string) => {
    inputRef.current?.blur()
    onClose()
    navigate(path)
  }, [inputRef, onClose, navigate])

  function onKeyDown(e: React.KeyboardEvent) {
    if (!results.length) return
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => (i + 1) % results.length) }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (i - 1 + results.length) % results.length) }
    else if (e.key === "Enter") { e.preventDefault(); go((results[active] ?? results[0]).path) }
  }

  return createPortal(
    <div
      ref={rootRef}
      className={styles.root}
      data-open={open}
      aria-hidden={!open}
      inert={!open}
    >
      <div className={styles.backdrop} onClick={onClose} />

      <section className={styles.sheet} role="dialog" aria-modal="true" aria-label="Buscar no Oratio">
        <div
          className={styles.grab}
          aria-hidden="true"
          onPointerDown={dragStart}
          onPointerMove={dragMove}
          onPointerUp={dragEnd}
          onPointerCancel={dragEnd}
        >
          <i />
        </div>
        <header className={styles.top}>
          <label className={styles.field}>
            <OIcon name="search" size={18} />
            <input
              ref={inputRef}
              className={styles.input}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Buscar oração, santo, livro…"
              aria-label="Buscar no Oratio"
              value={q}
              onChange={(e) => { setQ(e.target.value); setActive(0) }}
              onKeyDown={onKeyDown}
            />
            {q && (
              <button type="button" className={styles.clear} aria-label="Limpar busca" onClick={() => { setQ(""); inputRef.current?.focus() }}>
                <OIcon name="x" size={14} />
              </button>
            )}
          </label>
          <button type="button" className={styles.cancel} onClick={onClose}>Cancelar</button>
        </header>

        <div className={styles.body}>
          {!typing && (
            <>
              <h2 className={`o-eb ${styles.sec}`}>Terços</h2>
              <div className={styles.grid}>
                {tercos.map((e, i) => (
                  <button key={e.path} type="button" className={styles.tile} style={{ ["--i" as string]: i }} onClick={() => go(e.path)}>
                    <span className={styles.ico}><OIcon name={e.icon} size={18} /></span>
                    <span className={styles.tileLbl}>{e.label}</span>
                  </button>
                ))}
              </div>

              {(frequentes.length > 0 || loading) && <h2 className={`o-eb ${styles.sec}`}>Orações frequentes</h2>}
              {loading && frequentes.length === 0 && (
                <div className={styles.skel} aria-hidden="true"><i /><i /><i /></div>
              )}
              <ul className={styles.list}>
                {frequentes.map((e, i) => (
                  <li key={e.path}>
                    <button type="button" className={styles.item} style={{ ["--i" as string]: i + 4 }} onClick={() => go(e.path)}>
                      <span className={styles.ico}><OIcon name={e.icon} size={18} /></span>
                      <span className={styles.txt}><span className={styles.lbl}>{e.label}</span>{e.hint && <span className={styles.hint}>{e.hint}</span>}</span>
                      <OIcon name="arrow" size={16} />
                    </button>
                  </li>
                ))}
              </ul>

              <h2 className={`o-eb ${styles.sec}`}>Livros da Bíblia</h2>
              <div className={styles.chips}>
                {livros.map((e) => (
                  <button key={e.path} type="button" className={styles.chip} onClick={() => go(e.path)}>{e.label}</button>
                ))}
              </div>

              {outrosTercos.length > 0 && (
                <>
                  <h2 className={`o-eb ${styles.sec}`}>Outros terços</h2>
                  <div className={styles.chips}>
                    {outrosTercos.map((e) => (
                      <button key={e.path} type="button" className={styles.chip} onClick={() => go(e.path)}>{e.label}</button>
                    ))}
                  </div>
                </>
              )}

              {categorias.length > 0 && (
                <>
                  <h2 className={`o-eb ${styles.sec}`}>Categorias de orações</h2>
                  <div className={styles.chips}>
                    {categorias.map((e) => (
                      <button key={e.path} type="button" className={styles.chip} onClick={() => go(e.path)}>{e.label}</button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          {typing && (
            <div role="listbox" aria-label="Resultados">
              {results.length === 0 && (
                <div className={styles.empty}>
                  <span className="o-dp">Nada encontrado para “{q.trim()}”</span>
                  <small>Tente o nome de uma oração, de um terço, de uma categoria ou de um livro da Bíblia.</small>
                </div>
              )}
              {grupos.map((g) => (
                <section key={g.titulo} className={styles.group}>
                  <h2 className={`o-eb ${styles.sec}`}>{g.titulo}</h2>
                  <ul className={styles.list}>
                    {g.itens.map((r) => {
                      const i = results.indexOf(r)
                      return (
                        <li key={r.kind + r.path + r.label} role="option" aria-selected={i === active}>
                          <button
                            type="button"
                            className={`${styles.item} ${i === active ? styles.on : ""}`}
                            style={{ ["--i" as string]: Math.min(i, 10) }}
                            onClick={() => go(r.path)}
                          >
                            <span className={styles.ico}><OIcon name={r.icon} size={18} /></span>
                            <span className={styles.txt}><span className={styles.lbl}>{r.label}</span>{r.hint && <span className={styles.hint}>{r.hint}</span>}</span>
                            <OIcon name="arrow" size={16} />
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>,
    document.body,
  )
}
