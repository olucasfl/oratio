import { useEffect, useState } from "react"
import { motion, useReducedMotion } from "motion/react"

import styles from "./Splash.module.css"

/*
 Abertura do app. Coreografia (≈1s): anéis dourados → emblema entra com mola
 e leve brilho → ORATIO letra a letra → frase → barra de progresso. Quando o
 boot termina (`leaving`), o splash sobe como uma cortina (clip-path) e
 revela o app já montado por baixo. Só anima transform/opacity/clip-path.
 Respeita movimento reduzido e bloqueia o scroll enquanto está visível.
*/
const EASE = [0.22, 1, 0.36, 1] as const
const WORD = "ORATIO".split("")

interface Props {
  /** O boot terminou: executa a saída em cortina. */
  leaving?: boolean
  /** Chamado quando a cortina termina de subir. */
  onDone?: () => void
}

const SEEN_KEY = "splash_visto"

function seenThisSession() {
  try { return sessionStorage.getItem(SEEN_KEY) === "1" } catch { return false }
}

export default function Splash({ leaving: bootDone = false, onDone }: Props) {
  const reduce = useReducedMotion()
  /* Duração mínima: a coreografia termina sem engasgo mesmo com boot rápido.
     Na mesma sessão (recarregar, voltar ao app) fica só o mínimo curto. */
  const [minPassed, setMinPassed] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => {
      setMinPassed(true)
      try { sessionStorage.setItem(SEEN_KEY, "1") } catch { /* modo privado */ }
    }, seenThisSession() ? 350 : 1100)
    return () => clearTimeout(t)
  }, [])
  const leaving = bootDone && minPassed

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = prev }
  }, [])

  // movimento reduzido: sem cortina, sai na hora
  useEffect(() => {
    if (leaving && reduce) onDone?.()
  }, [leaving, reduce, onDone])

  return (
    <motion.div
      className={styles.splash}
      role="status"
      aria-label="Carregando o Oratio"
      initial={{ clipPath: "inset(0 0 0% 0)" }}
      animate={{ clipPath: leaving && !reduce ? "inset(0 0 100% 0)" : "inset(0 0 0% 0)" }}
      transition={{ duration: leaving ? 0.7 : 0, ease: EASE }}
      onAnimationComplete={() => { if (leaving && !reduce) onDone?.() }}
    >
      <div className={styles.tex} />
      <svg className={styles.grain} aria-hidden="true">
        <filter id="splash-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#splash-grain)" />
      </svg>

      <div className={styles.stage}>
        <div className={styles.hero}>
          <motion.span
            className={styles.ringA}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: EASE }}
          />
          <span className={styles.ringB} />

          <motion.div
            className={styles.emblem}
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 160, damping: 18, delay: 0.1 }}
          >
            <img src="/icon-noBack-512.png" alt="" draggable={false} />
            <span className={styles.shineMask}>
              <motion.span
                className={styles.shine}
                initial={{ x: "-130%" }}
                animate={{ x: "130%" }}
                transition={{ duration: 0.7, ease: EASE, delay: 0.55 }}
              />
            </span>
          </motion.div>
        </div>

        <h1 className={styles.word} aria-label="Oratio">
          {WORD.map((ch, i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE, delay: 0.35 + i * 0.06 }}
            >
              {ch}
            </motion.span>
          ))}
        </h1>

        <motion.p
          className={styles.tag}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE, delay: 0.75 }}
        >
          Reze. Medite. Caminhe diariamente com Cristo.
        </motion.p>

        <div className={styles.bar} aria-hidden="true">
          <motion.i
            initial={{ scaleX: 0.08 }}
            animate={{ scaleX: leaving ? 1 : 0.85 }}
            transition={{ duration: leaving ? 0.3 : 2.2, ease: EASE }}
          />
        </div>
      </div>
    </motion.div>
  )
}
