import styles from "./Logo.module.css"
import { logoSrc, type LogoVariant, type LogoTone } from "./logoSrc"

interface Props {
  variant?: LogoVariant
  /** `auto` acompanha o tema do aparelho (SVG adaptativo). */
  tone?: LogoTone
  /** Altura em px (a largura segue a proporção). */
  size?: number
  /** Entrada animada (respeita movimento reduzido via motion.css). */
  animated?: boolean
  className?: string
  /** Decorativo por padrão; informe para leitor de tela. */
  label?: string
}

export default function Logo({
  variant = "symbol",
  tone = "auto",
  size = 40,
  animated = false,
  className,
  label,
}: Props) {
  const cls = [styles.logo, animated ? styles.animated : "", className ?? ""].filter(Boolean).join(" ")
  return (
    <img
      className={cls}
      src={logoSrc(variant, tone)}
      alt={label ?? ""}
      aria-hidden={label ? undefined : true}
      style={{ height: size, width: "auto" }}
      draggable={false}
    />
  )
}
