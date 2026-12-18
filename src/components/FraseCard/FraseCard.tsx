import { useEffect, useState } from "react"
import { createPortal } from "react-dom"

import { useFraseDiaria } from "../../hooks/useFraseDiaria"
import { useLockBodyScroll } from "../../hooks/useLockBodyScroll"
import { isLoggedIn } from "../../utils/auth"
import OIcon from "../OIcon/OIcon"
import GuestGateModal from "../GuestGateModal/GuestGateModal"
import styles from "./FraseCard.module.css"

/*
 Frase do dia: só um link discreto ("Frase do dia"), sem bloco. Ao tocar abre um
 pop-up com a frase; fecha no X, no fundo ou no Esc e pode ser aberto de novo
 quantas vezes quiser. A primeira abertura do dia "resgata" a frase (some o
 pontinho). Visitante: o toque convida a criar conta.
*/
export default function FraseCard() {
  const { frase, resgatada, resgatar } = useFraseDiaria()
  const [aberta, setAberta] = useState(false)
  const [gate, setGate] = useState(false)

  useLockBodyScroll(aberta)

  useEffect(() => {
    if (!aberta) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setAberta(false) }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [aberta])

  if (!frase) return null

  function abrir() {
    if (!isLoggedIn()) {
      setGate(true)
      return
    }
    if (!resgatada) resgatar()
    setAberta(true)
  }

  return (
    <>
      <button type="button" className={`${styles.link} o-paper o-press`} onClick={abrir} aria-label="Ver a frase do dia">
        <span className={styles.ico}><OIcon name="star" size={20} /></span>
        <span className={styles.grow}>
          <strong className={`o-dp ${styles.linkTitle}`}>Frase do dia</strong>
          <span className={styles.linkSub}>{resgatada ? "Toque para reler a frase de hoje" : "Toque para ler a frase de hoje"}</span>
        </span>
        {!resgatada && <span className={styles.tag}>Nova</span>}
      </button>

      {aberta && createPortal(
        <div className={styles.overlay} onClick={() => setAberta(false)}>
          <div
            className={styles.pop}
            role="dialog"
            aria-modal="true"
            aria-label="Frase do dia"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className={styles.close} onClick={() => setAberta(false)} aria-label="Fechar a frase do dia">
              <OIcon name="x" size={18} />
            </button>
            <span className={`o-eb ${styles.eb}`}>Frase do dia</span>
            <blockquote className={`o-dp ${styles.text}`}>“{frase.texto}”</blockquote>
            <span className={styles.author}>
              — {frase.autor}
              {frase.referencia ? `, ${frase.referencia}` : ""}
            </span>
          </div>
        </div>,
        document.body
      )}

      <GuestGateModal
        open={gate}
        message="Crie uma conta para pegar sua frase do dia, todos os dias."
        onClose={() => setGate(false)}
      />
    </>
  )
}
