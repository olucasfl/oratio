import { useEffect, useState } from "react"
import { ChevronLeft } from "lucide-react"

import styles from "./LoadingScreen.module.css"
import useBackOrHome from "../../hooks/useBackOrHome"

/*
 Tela de carregamento do Oratio — uma só, com uma animação por assunto.
 Substitui as telas "brancas com esqueleto invisível": fundo de papel, uma
 animação dourada que combina com o conteúdo que está abrindo, o texto em
 itálico e SEMPRE o botão Voltar (uma tela que trava não pode prender a pessoa).
 Passou de ~8 s: avisa que está demorando e oferece "Tentar de novo".
 `embedded`: versão para dentro de uma página que já tem o próprio Voltar.
*/

export type LoadingVariant = "geral" | "oracao" | "terco" | "biblia" | "liturgia" | "santo"

const LABELS: Record<LoadingVariant, string> = {
  geral: "Carregando…",
  oracao: "Preparando a oração…",
  terco: "Abrindo o terço…",
  biblia: "Abrindo a Bíblia…",
  liturgia: "Buscando a liturgia…",
  santo: "Buscando o santo do dia…",
}

const SLOW_MS = 8000

function Emblem({ variant }: { variant: LoadingVariant }) {
  switch (variant) {
    case "oracao":
      // vela acesa: chama que vacila e halo que respira
      return (
        <span className={`${styles.emblem} ${styles.candle}`} aria-hidden="true">
          <i className={styles.glow} />
          <svg viewBox="0 0 64 96" width="64" height="96">
            <g className={styles.flame}>
              <path d="M32 6c7 9 11 16 11 23a11 11 0 01-22 0c0-7 4-14 11-23z" fill="url(#flameG)" />
              <path d="M32 20c3 4 5 7 5 10a5 5 0 01-10 0c0-3 2-6 5-10z" fill="#fff6dc" opacity=".9" />
            </g>
            <rect x="29.4" y="38" width="5.2" height="6" rx="2.2" fill="#6b4a1f" />
            <rect x="20" y="42" width="24" height="46" rx="4" fill="url(#waxG)" />
            <rect x="20" y="42" width="24" height="6" rx="3" fill="#fff8e8" opacity=".7" />
            <defs>
              <linearGradient id="flameG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6e4b0" /><stop offset="1" stopColor="#d9b255" /></linearGradient>
              <linearGradient id="waxG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#efe0c0" /><stop offset=".5" stopColor="#fff8e8" /><stop offset="1" stopColor="#e6d3ab" /></linearGradient>
            </defs>
          </svg>
        </span>
      )
    case "terco":
      // contas em círculo acendendo em sequência + crucifixo
      return (
        <span className={`${styles.emblem} ${styles.rosary}`} aria-hidden="true">
          <span className={styles.ring}>
            {Array.from({ length: 10 }, (_, n) => (
              <i key={n} style={{ ["--n" as string]: n }} />
            ))}
          </span>
          <svg className={styles.cross} viewBox="0 0 24 34" width="22" height="31">
            <path d="M10 2h4v8h8v4h-8v18h-4V14H2v-4h8z" fill="#d9b255" />
          </svg>
        </span>
      )
    case "biblia":
      // livro aberto com páginas que viram
      return (
        <span className={`${styles.emblem} ${styles.book}`} aria-hidden="true">
          <span className={styles.cover} />
          <span className={styles.pageL} />
          <span className={styles.pageR} />
          <span className={`${styles.leaf} ${styles.leaf1}`} />
          <span className={`${styles.leaf} ${styles.leaf2}`} />
          <span className={`${styles.leaf} ${styles.leaf3}`} />
          <svg className={styles.bookCross} viewBox="0 0 24 24" width="16" height="16"><path d="M10.5 3h3v6h6v3h-6v9h-3v-9h-6V9h6z" fill="#d9b255" /></svg>
        </span>
      )
    case "liturgia":
      // sol com raios que giram devagar
      return (
        <span className={`${styles.emblem} ${styles.sun}`} aria-hidden="true">
          <span className={styles.rays}>
            {Array.from({ length: 12 }, (_, n) => <i key={n} style={{ ["--n" as string]: n }} />)}
          </span>
          <span className={styles.disc} />
        </span>
      )
    case "santo":
      // auréola que pulsa sobre a silhueta
      return (
        <span className={`${styles.emblem} ${styles.saint}`} aria-hidden="true">
          <i className={styles.halo} />
          <i className={`${styles.halo} ${styles.halo2}`} />
          <svg viewBox="0 0 64 64" width="64" height="64">
            <ellipse cx="32" cy="12" rx="14" ry="4.5" fill="none" stroke="#d9b255" strokeWidth="2.4" />
            <circle cx="32" cy="27" r="10" fill="#7d1113" />
            <path d="M12 60c1-13 9-20 20-20s19 7 20 20z" fill="#7d1113" />
          </svg>
        </span>
      )
    default:
      // geral: anel dourado girando em volta de uma cruz
      return (
        <span className={`${styles.emblem} ${styles.spin}`} aria-hidden="true">
          <i className={styles.arc} />
          <svg viewBox="0 0 24 24" width="26" height="26"><path d="M10.5 3h3v6h6v3h-6v9h-3v-9h-6V9h6z" fill="#d9b255" /></svg>
        </span>
      )
  }
}

export default function LoadingScreen({
  variant = "geral",
  label,
  embedded = false,
  backTo = "/oratio/home",
}: {
  variant?: LoadingVariant
  label?: string
  embedded?: boolean
  /** para onde o Voltar cai se a página foi aberta direto (sem histórico) */
  backTo?: string
}) {
  const goBack = useBackOrHome(backTo)
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setSlow(true), SLOW_MS)
    return () => clearTimeout(t)
  }, [])

  const text = label ?? LABELS[variant]

  return (
    <div className={embedded ? `${styles.root} ${styles.embedded}` : styles.root} role="status" aria-live="polite" aria-busy="true" data-testid="loading-screen">
      {!embedded && (
        <button type="button" className={styles.back} onClick={goBack}>
          <ChevronLeft size={18} />
          <span>Voltar</span>
        </button>
      )}

      <div className={styles.center}>
        <Emblem variant={variant} />
        <p className={styles.text}>{text}</p>
        <span className="o-beads" aria-hidden="true"><i /><i /><i /><i /><i /></span>

        {slow && (
          <div className={styles.slow}>
            <p>Está demorando mais que o normal.</p>
            <div className={styles.slowBtns}>
              <button type="button" className={styles.retry} onClick={() => window.location.reload()}>Tentar de novo</button>
              {embedded && <button type="button" className={styles.ghost} onClick={goBack}>Voltar</button>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
