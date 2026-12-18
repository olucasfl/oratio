import type { ReactNode } from "react"
import Logo from "../Logo/Logo"
import styles from "./BrandScreen.module.css"

interface Props {
  /** Linha pequena em caixa-alta dourada acima do título. */
  eyebrow: string
  title: string
  children?: ReactNode
  /** Botões (o primeiro é o principal, dourado). */
  actions?: ReactNode
  /** Número grande ao fundo (ex.: "404"). */
  mark?: string
  role?: "alert" | "status"
}

/*
 Tela cheia da marca (vinho texturizado, anéis dourados, emblema) para erro
 inesperado e página inexistente — a mesma linguagem do painel do login e da
 abertura, sem cartão branco. Quem usa só escolhe texto e botões.
*/
export default function BrandScreen({ eyebrow, title, children, actions, mark, role = "alert" }: Props) {
  return (
    <main className={styles.screen} role={role}>
      <span className={styles.ringA} aria-hidden="true" />
      <span className={styles.ringB} aria-hidden="true" />
      {mark && <span className={styles.mark} aria-hidden="true">{mark}</span>}
      <div className={styles.content}>
        <Logo size={92} animated className={styles.emblem} />
        <span className={`o-eb ${styles.eyebrow}`}>{eyebrow}</span>
        <h1 className={`o-dp ${styles.title}`}>{title}</h1>
        {children && <p className={styles.text}>{children}</p>}
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </main>
  )
}
