import { useEffect, useMemo, useState } from "react"
import { motion, useReducedMotion } from "motion/react"

import styles from "./Splash.module.css"

/*
 Abertura do app. UMA instância só, montada na raiz do App (antes havia duas,
 em posições diferentes da árvore: a troca desmontava e remontava o splash —
 a "duplicação" e o recomeço da animação).

 Coreografia: raios dourados girando devagar → anéis → emblema entra com mola
 → brilho → ORATIO letra a letra → frase → barra de progresso REAL
 (`progress`, vindo do boot de verdade).
 Saída: só quando `ready` (o app por baixo já montou a primeira tela) E a
 barra chegou ao fim E a entrada terminou. Aí o emblema "abre" e a cortina
 sobe por transform (compositor — sem repintar filtros/clip-path, que era o
 que travava), revelando a tela já carregada.
 Só anima transform/opacity. Respeita movimento reduzido e trava o scroll
 enquanto está visível.
*/
const EASE = [0.22, 1, 0.36, 1] as const
const WORD = "ORATIO".split("")
const SEEN_KEY = "splash_visto"

interface Props {
  /** 0–1: progresso real do boot. */
  progress: number
  /** O app por baixo está pronto: pode sair. */
  ready: boolean
  /** Chamado quando a cortina terminou de subir. */
  onDone?: () => void
}

function seenThisSession() {
  try { return sessionStorage.getItem(SEEN_KEY) === "1" } catch { return false }
}

export default function Splash({ progress, ready, onDone }: Props) {
  const reduce = useReducedMotion()
  const [returning] = useState(seenThisSession)

  /* Duração mínima: a coreografia de entrada termina sem engasgo mesmo com
     boot rápido. Na mesma sessão (recarregar) fica só o mínimo curto. */
  const [minPassed, setMinPassed] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => {
      setMinPassed(true)
      try { sessionStorage.setItem(SEEN_KEY, "1") } catch { /* modo privado */ }
    }, returning ? 450 : 1500)
    return () => clearTimeout(t)
  }, [returning])

  // a barra visível chegou de fato ao fim (a saída espera o 100% aparecer)
  const [barFull, setBarFull] = useState(false)
  const leaving = ready && minPassed && barFull

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = prev }
  }, [])

  // movimento reduzido: sem cortina, sai na hora
  useEffect(() => {
    if (leaving && reduce) onDone?.()
  }, [leaving, reduce, onDone])

  const motes = useMemo(
    () => Array.from({ length: 14 }, (_, i) => ({
      left: `${6 + ((i * 37) % 88)}%`,
      size: 2 + (i % 3),
      delay: (i * 0.53) % 5,
      dur: 5 + (i % 5),
    })),
    [],
  )

  return (
    <motion.div
      className={styles.splash}
      role="status"
      aria-label="Carregando o Oratio"
      aria-busy={!leaving}
      initial={{ y: "0%" }}
      animate={{ y: leaving && !reduce ? "-100%" : "0%" }}
      transition={{ duration: leaving ? 0.85 : 0, ease: [0.76, 0, 0.24, 1], delay: leaving ? 0.28 : 0 }}
      onAnimationComplete={() => { if (leaving && !reduce) onDone?.() }}
    >
      <div className={styles.tex} />
      <div className={styles.rays} aria-hidden="true" />
      <div className={styles.motes} aria-hidden="true">
        {motes.map((m, i) => (
          <i key={i} style={{ left: m.left, width: m.size, height: m.size, animationDelay: `${m.delay}s`, animationDuration: `${m.dur}s` }} />
        ))}
      </div>

      <motion.div
        className={styles.stage}
        animate={leaving && !reduce ? { opacity: 0, scale: 1.06, y: -16 } : { opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: leaving ? 0.35 : 0, ease: EASE }}
      >
        <div className={styles.hero}>
          <motion.span
            className={styles.ringA}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: EASE }}
          />
          <span className={styles.ringB} />
          <span className={styles.glow} />

          <motion.div
            className={styles.emblem}
            initial={{ opacity: 0, scale: 0.86, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 150, damping: 17, delay: 0.1 }}
          >
            <img src="/icon-noBack-512.png" alt="" draggable={false} />
            <span className={styles.shineMask}>
              <motion.span
                className={styles.shine}
                initial={{ x: "-130%" }}
                animate={{ x: "130%" }}
                transition={{ duration: 0.8, ease: EASE, delay: 0.6, repeat: Infinity, repeatDelay: 2.4 }}
              />
            </span>
          </motion.div>
        </div>

        <h1 className={styles.word} aria-label="Oratio">
          {WORD.map((ch, i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASE, delay: 0.4 + i * 0.07 }}
            >
              {ch}
            </motion.span>
          ))}
        </h1>

        <motion.p
          className={styles.tag}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE, delay: 0.9 }}
        >
          Reze. Medite. Caminhe diariamente com Cristo.
        </motion.p>

        <motion.div
          className={styles.bar}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          <motion.i
            initial={{ scaleX: 0.04 }}
            animate={{ scaleX: Math.max(progress, 0.04) }}
            transition={{ type: "spring", stiffness: 70, damping: 20, mass: 0.9 }}
            onAnimationComplete={() => { if (progress >= 1) setBarFull(true) }}
          />
          <span className={styles.glint} />
        </motion.div>
      </motion.div>
    </motion.div>
  )
}
