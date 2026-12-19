import { useState } from "react"
import { Check, ChevronDown, Clock, Lock, Hourglass } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import Spinner from "../Spinner/Spinner"
import styles from "./ConsecrationStage.module.css"

/*
 Uma etapa da consagração, em sanfona (só a etapa em andamento abre sozinha — a Home
 deixa de despejar os 33 dias de uma vez) com os dias em 5 estados animados:
   done     concluído           — selo dourado que "pousa" ao aparecer
   current  é hoje, a fazer     — halo que pulsa + "HOJE"
   late     já passou, não feito — vinco rosado, relógio balançando devagar
   locked   ainda não chegou    — brilho que varre devagar; o próximo da fila respira
   (waiting = jornada ainda não começou: todos "a chegar", com ampulheta no cabeçalho)
 Ler a oração de qualquer dia é sempre permitido; só concluir é que espera o dia.
*/
export type DayState = "done" | "current" | "late" | "locked"

export interface StageDay { id: string; dayNumber: number; title?: string | null }

interface Props {
  title: string
  description?: string
  start: number
  end: number
  days: StageDay[]
  loading: boolean
  stateOf: (dayNumber: number) => DayState
  /** a preparação ainda não começou (nenhum dia liberado) */
  waiting: boolean
  /** o próximo dia a ser liberado (recebe o "respirar") */
  nextDay: number | null
  defaultOpen: boolean
  onOpenDay: (dayNumber: number) => void
}

const ROTULO: Record<DayState, string> = {
  done: "concluído",
  current: "é hoje",
  late: "em atraso",
  locked: "ainda não liberado",
}

export default function ConsecrationStage({
  title, description, start, end, days, loading, stateOf, waiting, nextDay, defaultOpen, onOpenDay,
}: Props) {
  const reduce = useReducedMotion()
  const [open, setOpen] = useState(defaultOpen)
  const feitos = days.filter((d) => stateOf(d.dayNumber) === "done").length
  const total = days.length || end - start + 1
  const pct = total > 0 ? Math.round((feitos / total) * 100) : 0
  const completa = total > 0 && feitos === total
  const regionId = `etapa-${start}-${end}`

  return (
    <section className={`${styles.stage} ${open ? styles.open : ""} ${completa ? styles.complete : ""}`}>
      <button
        type="button"
        className={styles.head}
        aria-expanded={open}
        aria-controls={regionId}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.headText}>
          <span className={styles.range}>dias {start}–{end}</span>
          <strong className={styles.title}>{title}</strong>
        </span>

        <span className={styles.headMeta}>
          {waiting ? (
            <span className={styles.waitChip}><Hourglass size={12} aria-hidden="true" /> a chegar</span>
          ) : completa ? (
            <span className={styles.doneChip}><Check size={12} aria-hidden="true" /> completa</span>
          ) : (
            <span className={styles.count}>{feitos}<small>/{total}</small></span>
          )}
          <ChevronDown size={18} className={styles.chevron} aria-hidden="true" />
        </span>

        <span className={styles.bar} aria-hidden="true">
          <span className={styles.barFill} style={{ width: `${pct}%` }} />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={regionId}
            key="conteudo"
            className={styles.body}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className={styles.bodyInner}>
              {description && <p className={styles.desc}>{description}</p>}

              {loading && days.length === 0 ? (
                <div className={styles.loading}><Spinner size={16} /> Carregando os dias…</div>
              ) : (
                <div className={styles.grid}>
                  {days.map((day, i) => {
                    const state = stateOf(day.dayNumber)
                    const isNext = state === "locked" && day.dayNumber === nextDay
                    return (
                      <button
                        key={day.id}
                        type="button"
                        className={`${styles.cell} ${styles[state]} ${waiting && state === "locked" ? styles.waiting : ""} ${isNext ? styles.next : ""}`}
                        style={{ "--i": Math.min(i, 14) } as React.CSSProperties}
                        onClick={() => onOpenDay(day.dayNumber)}
                        aria-label={`Dia ${day.dayNumber}, ${ROTULO[state]}${day.title ? `: ${day.title}` : ""}`}
                        title={day.title ? `Dia ${day.dayNumber} — ${day.title}` : `Dia ${day.dayNumber}`}
                      >
                        <span className={styles.num}>{day.dayNumber}</span>
                        {state === "done" && <span className={styles.seal} aria-hidden="true"><Check size={11} strokeWidth={3} /></span>}
                        {state === "late" && <Clock size={12} className={styles.clock} aria-hidden="true" />}
                        {state === "locked" && <Lock size={11} className={styles.lock} aria-hidden="true" />}
                        {state === "current" && (
                          <>
                            <span className={styles.halo} aria-hidden="true" />
                            <span className={styles.hoje}>hoje</span>
                          </>
                        )}
                        {isNext && <span className={styles.breve}>em breve</span>}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
