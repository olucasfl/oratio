import { useCallback, useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { X, Copy, Check, Share2, RotateCw, WifiOff } from "lucide-react"

import { useLockBodyScroll } from "../../hooks/useLockBodyScroll"
import {
  CREDITO_CURTO, getCapitulo, getVersiculo, infoCapitulo, loadLatim,
  type LatimData, type VersiculoLatim,
} from "../../services/bibliaLatimService"
import type { ReadingTheme } from "../../hooks/useReadingPrefs"

import styles from "./LatimSheet.module.css"

/*
 "Ver em latim": folha com o versículo na Vulgata Clementina, o português FIEL ao latim
 (Figueiredo) e a Ave-Maria que a pessoa está lendo. Quando a numeração da Ave-Maria não bate
 com a da Vulgata, mostra o CAPÍTULO inteiro com um aviso — nunca adivinha o versículo.
 Só anima transform/opacity; respeita movimento reduzido.
*/

type Aba = "latim" | "fiel" | "ave"
const ABA_KEY = "bibliaLatimAba" // preferência de aparelho; em KEEP_ON_LOGOUT (api.ts)
const EASE = [0.22, 1, 0.36, 1] as const

function abaSalva(): Aba {
  try {
    const v = localStorage.getItem(ABA_KEY)
    return v === "fiel" || v === "ave" || v === "latim" ? v : "latim"
  } catch { return "latim" }
}

interface Props {
  open: boolean
  onClose: () => void
  /** nome do livro como na Ave-Maria (ex.: "São João") */
  livro: string
  capitulo: number
  versiculo: number
  /** o texto que a pessoa está lendo (Ave-Maria) */
  textoAve: string
  theme?: ReadingTheme
}

type Estado =
  | { tipo: "carregando" }
  | { tipo: "erro"; offline: boolean }
  | { tipo: "pronto"; data: LatimData }

export default function LatimSheet(props: Props) {
  /* A folha monta SÓ quando abre (estado de carregamento nasce limpo a cada abertura) e
     sai com animação pelo AnimatePresence. */
  return createPortal(
    <AnimatePresence>{props.open && <Folha key="folha" {...props} />}</AnimatePresence>,
    document.body,
  )
}

function Folha({ onClose, livro, capitulo, versiculo, textoAve, theme = "claro" }: Props) {
  const open = true
  const reduce = useReducedMotion()
  useLockBodyScroll(open)

  const [estado, setEstado] = useState<Estado>({ tipo: "carregando" })
  const [aba, setAba] = useState<Aba>(abaSalva)
  const [tentativa, setTentativa] = useState(0)
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    let vivo = true
    loadLatim()
      .then((data) => { if (vivo) setEstado({ tipo: "pronto", data }) })
      .catch(() => { if (vivo) setEstado({ tipo: "erro", offline: typeof navigator !== "undefined" && navigator.onLine === false }) })
    return () => { vivo = false }
  }, [tentativa])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  const info = useMemo(() => infoCapitulo(livro, capitulo), [livro, capitulo])
  const semCapitulo = !!info?.semCapitulo
  const modoCapitulo = !!info && !info.mesmaNumeracao && !semCapitulo

  const verso: VersiculoLatim | null = useMemo(
    () => (estado.tipo === "pronto" && !modoCapitulo ? getVersiculo(estado.data, livro, capitulo, versiculo) : null),
    [estado, livro, capitulo, versiculo, modoCapitulo],
  )
  const cap: VersiculoLatim[] | null = useMemo(
    () => (estado.tipo === "pronto" && modoCapitulo ? getCapitulo(estado.data, livro, capitulo) : null),
    [estado, livro, capitulo, modoCapitulo],
  )

  const abas: { id: Aba; rotulo: string }[] = modoCapitulo || semCapitulo
    ? [{ id: "latim", rotulo: "Latim" }, { id: "fiel", rotulo: "Fiel ao latim" }]
    : [{ id: "latim", rotulo: "Latim" }, { id: "fiel", rotulo: "Fiel ao latim" }, { id: "ave", rotulo: "Ave-Maria" }]
  const abaAtiva: Aba = abas.some((a) => a.id === aba) ? aba : "latim"
  const idx = abas.findIndex((a) => a.id === abaAtiva)

  const escolher = useCallback((a: Aba) => {
    setAba(a)
    try { localStorage.setItem(ABA_KEY, a) } catch { /* modo privado */ }
  }, [])

  const referencia = modoCapitulo ? `${livro} ${capitulo}` : `${livro} ${capitulo},${versiculo}`

  const textoAtual = (): string => {
    if (modoCapitulo && cap) {
      return cap.map((v) => `${v.numero} ${abaAtiva === "fiel" ? (v.fiel ?? "") : v.latim}`).join("\n")
    }
    if (!verso) return ""
    return abaAtiva === "latim" ? verso.latim : abaAtiva === "fiel" ? (verso.fiel ?? "") : textoAve
  }

  async function compartilhar() {
    const rotulo = abaAtiva === "latim" ? "Vulgata Clementina" : abaAtiva === "fiel" ? "Figueiredo, da Vulgata" : "Bíblia Ave-Maria"
    const texto = `${textoAtual()}\n\n— ${referencia} (${rotulo})`
    if (navigator.share) {
      try { await navigator.share({ text: texto }); return } catch (e) { if ((e as Error).name === "AbortError") return }
    }
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1800)
    } catch { /* sem clipboard: silêncio */ }
  }

  const dir = 1
  const trans = reduce ? { duration: 0 } : { duration: 0.32, ease: EASE }

  return (
        <motion.div
          className={styles.overlay}
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.22 }}
        >
          <motion.div
            className={styles.sheet}
            data-theme={theme}
            role="dialog"
            aria-modal="true"
            aria-label={`${referencia} em latim`}
            onClick={(e) => e.stopPropagation()}
            initial={reduce ? false : { y: "100%" }}
            animate={{ y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "100%" }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 30 }}
            drag={reduce ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) onClose() }}
          >
            <div className={styles.handle} aria-hidden="true" />

            <header className={styles.head}>
              <div>
                <span className={styles.eyebrow}>Vulgata Clementina</span>
                <h2 className={styles.ref}>{referencia}</h2>
              </div>
              <button type="button" className={styles.close} onClick={onClose} aria-label="Fechar">
                <X size={18} />
              </button>
            </header>

            <div className={styles.tabs} role="tablist" aria-label="Idioma do texto">
              {abas.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="tab"
                  aria-selected={abaAtiva === a.id}
                  className={`${styles.tab} ${abaAtiva === a.id ? styles.tabOn : ""}`}
                  onClick={() => escolher(a.id)}
                >
                  {abaAtiva === a.id && (
                    <motion.span
                      layoutId="latim-aba"
                      className={styles.pill}
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className={styles.tabTxt}>{a.rotulo}</span>
                </button>
              ))}
            </div>

            <div className={styles.body}>
              {estado.tipo === "carregando" && <Carregando reduce={!!reduce} />}

              {estado.tipo === "erro" && (
                <div className={styles.erro} role="alert">
                  {estado.offline ? <WifiOff size={26} /> : <X size={26} />}
                  <p className={styles.erroTit}>{estado.offline ? "Sem conexão" : "Não foi possível abrir o latim"}</p>
                  <p className={styles.erroTxt}>
                    {estado.offline
                      ? "O latim precisa ser baixado uma vez. Conecte-se e tente de novo — a leitura em português continua normal."
                      : "A leitura em português continua normal. Tente de novo em instantes."}
                  </p>
                  <button type="button" className={styles.retry} onClick={() => { setEstado({ tipo: "carregando" }); setTentativa((n) => n + 1) }}>
                    <RotateCw size={15} /> Tentar de novo
                  </button>
                </div>
              )}

              {estado.tipo === "pronto" && (
                <>
                  {semCapitulo && (
                    <p className={styles.vazio}>
                      Este capítulo não existe com este número na Vulgata: nela, {livro} tem {info?.capitulosVulgata} capítulos.
                      A numeração dos livros difere entre a Bíblia em português e a latina.
                    </p>
                  )}
                  {modoCapitulo && (
                    <motion.p
                      className={styles.aviso}
                      initial={reduce ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={trans}
                    >
                      A numeração deste capítulo é diferente da Bíblia em português. Abaixo está o capítulo {capitulo} da Vulgata, inteiro.
                    </motion.p>
                  )}

                  <AnimatePresence mode="wait" initial={false} custom={dir}>
                    <motion.div
                      key={abaAtiva}
                      className={styles.painel}
                      initial={reduce ? false : { opacity: 0, x: 22 * dir, filter: "blur(4px)" }}
                      animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, x: -22 * dir, filter: "blur(4px)" }}
                      transition={trans}
                      data-idx={idx}
                    >
                      {!modoCapitulo && verso && (
                        <Versiculo
                          aba={abaAtiva}
                          verso={verso}
                          textoAve={textoAve}
                          fielAlinhado={!!info?.fielAlinhado}
                        />
                      )}
                      {modoCapitulo && cap && (
                        <ol className={styles.lista}>
                          {cap.map((v) => {
                            const t = abaAtiva === "fiel" ? v.fiel : v.latim
                            return (
                              <li key={v.numero} lang={abaAtiva === "latim" ? "la" : "pt-BR"}>
                                <span className={styles.num}>{v.numero}</span>
                                <span>{t ?? "—"}</span>
                              </li>
                            )
                          })}
                        </ol>
                      )}
                      {!verso && !cap && !semCapitulo && <p className={styles.vazio}>Texto indisponível para esta referência.</p>}
                    </motion.div>
                  </AnimatePresence>
                </>
              )}
            </div>

            <footer className={styles.foot}>
              <button
                type="button"
                className={styles.acao}
                onClick={compartilhar}
                disabled={estado.tipo !== "pronto"}
                aria-label={typeof navigator !== "undefined" && "share" in navigator ? "Compartilhar" : "Copiar texto"}
              >
                {copiado ? <Check size={16} /> : typeof navigator !== "undefined" && "share" in navigator ? <Share2 size={16} /> : <Copy size={16} />}
                <span>{copiado ? "Copiado" : typeof navigator !== "undefined" && "share" in navigator ? "Compartilhar" : "Copiar"}</span>
              </button>
              <p className={styles.credito}>{CREDITO_CURTO}</p>
            </footer>
          </motion.div>
        </motion.div>
  )
}

function Versiculo({ aba, verso, textoAve, fielAlinhado }: { aba: Aba; verso: VersiculoLatim; textoAve: string; fielAlinhado: boolean }) {
  if (aba === "latim") {
    const t = verso.latim
    return (
      <p className={`${styles.texto} ${styles.latim}`} lang="la">
        <span className={styles.capitular}>{t.charAt(0)}</span>{t.slice(1)}
      </p>
    )
  }
  if (aba === "fiel") {
    return verso.fiel ? (
      <>
        <p className={styles.texto} lang="pt-BR">{verso.fiel}</p>
        <p className={styles.nota}>
          Tradução do Pe. António Pereira de Figueiredo, feita a partir da Vulgata.
          {verso.pendente && <span className={styles.conf}><i /> Texto em conferência</span>}
        </p>
      </>
    ) : (
      <p className={styles.vazio}>
        {fielAlinhado ? "Texto indisponível." : "Neste capítulo a numeração do latim e a do Figueiredo diferem; veja a leitura em latim."}
      </p>
    )
  }
  return (
    <>
      <p className={styles.texto} lang="pt-BR">{textoAve}</p>
      <p className={styles.nota}>Bíblia Ave-Maria — a que você está lendo.</p>
    </>
  )
}

function Carregando({ reduce }: { reduce: boolean }) {
  return (
    <div className={styles.carregando} role="status" aria-live="polite" aria-busy="true">
      <span className={`${styles.cruz} ${reduce ? styles.semAnim : ""}`} aria-hidden="true">
        <i /><i />
      </span>
      <p>Abrindo o latim…</p>
      <div className={styles.shim} aria-hidden="true"><i /><i /><i /></div>
    </div>
  )
}
