import { useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { useFraseDiaria } from "../../hooks/useFraseDiaria"
import { isLoggedIn } from "../../utils/auth"
import OIcon from "../OIcon/OIcon"
import GuestGateModal from "../GuestGateModal/GuestGateModal"
import styles from "./FraseCard.module.css"

/*
 Frase do dia: fechada por padrão ("Toque para ver"). A primeira abertura do dia
 "resgata" a frase (some o ponto de novidade) e depois dá para abrir e fechar
 quantas vezes quiser. Visitante: o toque convida a criar conta.
*/
export default function FraseCard() {
  const { frase, resgatada, resgatar } = useFraseDiaria()
  const [aberta, setAberta] = useState(false)
  const [gate, setGate] = useState(false)
  const reduce = useReducedMotion()

  if (!frase) return null

  function alternar() {
    if (!isLoggedIn()) {
      setGate(true)
      return
    }
    if (!aberta && !resgatada) resgatar()
    setAberta((v) => !v)
  }

  return (
    <>
      <div className={`${styles.card} ${aberta ? styles.open : ""} o-r`}>
        <button
          type="button"
          className={`${styles.head} o-press`}
          onClick={alternar}
          aria-expanded={aberta}
          aria-label={aberta ? "Fechar a frase do dia" : "Ver a frase do dia"}
        >
          <span className={styles.icon}><OIcon name="star" size={18} /></span>
          <span className={styles.headText}>
            <span className={`o-eb ${styles.eb}`}>Frase do dia</span>
            <span className={styles.hint}>{aberta ? "Toque para fechar" : "Toque para ver"}</span>
          </span>
          {!resgatada && !aberta && <span className={styles.dot} aria-hidden="true" />}
          <span className={`${styles.chev} ${aberta ? styles.chevOpen : ""}`} aria-hidden="true">
            <OIcon name="ch" size={18} />
          </span>
        </button>

        <AnimatePresence initial={false}>
          {aberta && (
            <motion.div
              key="frase"
              className={styles.body}
              initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
              animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
              transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className={styles.inner}>
                <span className={`o-dp o-gt ${styles.quote}`} aria-hidden="true">”</span>
                <blockquote className={`o-dp ${styles.text}`}>“{frase.texto}”</blockquote>
                <span className={styles.author}>
                  — {frase.autor}
                  {frase.referencia ? `, ${frase.referencia}` : ""}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <GuestGateModal
        open={gate}
        message="Crie uma conta para pegar sua frase do dia, todos os dias."
        onClose={() => setGate(false)}
      />
    </>
  )
}
