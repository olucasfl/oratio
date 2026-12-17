import Wordmark from "../Wordmark/Wordmark"
import Logo from "../Logo/Logo"
import styles from "./AuthBrandPanel.module.css"

/*
 Painel de marca das telas de entrada (Login, Cadastro) — só no PC (≥1100px),
 à esquerda. Vinho com textura de linhas, anéis dourados que pulsam e giram
 atrás do emblema, wordmark dourado e a frase de produto. Não é conteúdo
 doutrinário.
*/
export default function AuthBrandPanel() {
  return (
    <>
    <header className={`${styles.hero} o-tx`} aria-hidden="true">
      <Logo size={92} animated className={styles.heroEmblem} />
      <Wordmark size={34} tone="light" />
    </header>
    <aside className={`${styles.panel} o-tx`} aria-hidden="true">
      <div className={styles.ringA} />
      <div className={styles.ringB} />
      <div className={styles.center}>
        <Logo size={210} animated className={styles.emblem} />
        <div className={styles.word}><Wordmark size={46} tone="light"/></div>
      </div>
      <p className={styles.tagline}>
        Oração · Estudo · Caminho
        <span className={`o-eb ${styles.tiny}`}>Um dia de cada vez</span>
      </p>
    </aside>
    </>
  )
}
