import { useEffect, useState } from "react"

import { useFraseDiaria } from "../../hooks/useFraseDiaria"
import { isLoggedIn } from "../../utils/auth"
import GuestGateModal from "../GuestGateModal/GuestGateModal"
import styles from "./FraseCard.module.css"

/*
 Frase do dia, em destaque logo abaixo da saudação (visual do canvas).
 Logado: mostra a frase e a marca como resgatada ao exibir. Visitante: o
 cartão convida a criar conta (a frase continua sendo recurso de conta).
*/
export default function FraseCard() {
  const { frase, resgatada, resgatar } = useFraseDiaria()
  const [gate, setGate] = useState(false)
  const logged = isLoggedIn()

  useEffect(() => {
    if (logged && frase && !resgatada) resgatar()
  }, [logged, frase, resgatada, resgatar])

  if (!frase) return null

  if (!logged) {
    return (
      <>
        <button type="button" className={`${styles.card} ${styles.locked} o-r o-press`} onClick={() => setGate(true)}>
          <span className={`o-eb ${styles.eb}`}>Frase do dia</span>
          <span className={`o-dp ${styles.text}`}>Crie uma conta para receber a sua frase todos os dias.</span>
        </button>
        <GuestGateModal
          open={gate}
          message="Crie uma conta para pegar sua frase do dia, todos os dias."
          onClose={() => setGate(false)}
        />
      </>
    )
  }

  return (
    <figure className={`${styles.card} o-r`}>
      <span className={`o-dp o-gt ${styles.quote}`} aria-hidden="true">”</span>
      <figcaption className={`o-eb ${styles.eb}`}>Frase do dia</figcaption>
      <blockquote className={`o-dp ${styles.text}`}>“{frase.texto}”</blockquote>
      <span className={styles.author}>
        — {frase.autor}
        {frase.referencia ? `, ${frase.referencia}` : ""}
      </span>
    </figure>
  )
}
