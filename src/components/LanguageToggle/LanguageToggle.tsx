import styles from "./LanguageToggle.module.css"

interface Props {
  latin: boolean
  onChange: (latin: boolean) => void
}

/** Seletor de idioma estilo tradutor: [ Português ] ⇄ [ Latim ]. Sempre começa em português. */
export default function LanguageToggle({ latin, onChange }: Props) {
  return (
    <div className={styles.toggle} role="group" aria-label="Idioma da oração">
      <button
        type="button"
        className={`${styles.lang} ${!latin ? styles.active : ""}`}
        aria-pressed={!latin}
        onClick={() => onChange(false)}
      >
        Português
      </button>

      <button
        type="button"
        className={styles.swap}
        aria-label="Trocar idioma"
        onClick={() => onChange(!latin)}
      >
        ⇄
      </button>

      <button
        type="button"
        className={`${styles.lang} ${latin ? styles.active : ""}`}
        aria-pressed={latin}
        onClick={() => onChange(true)}
      >
        Latim
      </button>
    </div>
  )
}
