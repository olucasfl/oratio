import Logo from "../Logo/Logo"
import styles from "./AuthBrandPanel.module.css"

/*
 Painel de marca das telas de entrada (Login, Cadastro) — só aparece no PC
 (≥1100px), à esquerda; em telas menores a página fica como sempre foi.
 O texto é a frase de produto já usada na abertura do app, não conteúdo
 doutrinário.
*/
export default function AuthBrandPanel() {
  return (
    <aside className={styles.panel} aria-hidden="true">
      <Logo variant="lockup-vertical" tone="wine" size={220} animated />
      <p className={styles.tagline}>Reze. Medite. Caminhe diariamente com Cristo.</p>
    </aside>
  )
}
