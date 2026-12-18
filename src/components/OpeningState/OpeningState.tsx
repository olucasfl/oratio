import styles from "./OpeningState.module.css"

interface Props {
  /** "Abrindo a Bíblia…", "Abrindo o Catecismo…" etc. */
  label: string
  /** Ocupa a tela toda (página) em vez de só o bloco. */
  fullPage?: boolean
}

/*
 Estado de carregamento de abertura de conteúdo pesado (PDF, livro): cartão de
 papel com contas douradas que crescem em onda e o texto em itálico. Mesma
 linguagem do quadro "Estados de carregamento" do canvas. Anunciado por
 leitor de tela (role=status).
*/
export default function OpeningState({ label, fullPage = false }: Props) {
  return (
    <div className={fullPage ? `${styles.wrap} ${styles.full}` : styles.wrap}>
      <div className={styles.card} role="status" aria-live="polite">
        <span className="o-beads" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        <p className={styles.text}>{label}</p>
      </div>
    </div>
  )
}
