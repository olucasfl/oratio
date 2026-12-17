import type { CSSProperties } from "react"
import styles from "./Spinner.module.css"

interface Props {
  size?: number
  className?: string
  /** Texto para leitor de tela. Sem ele o spinner é decorativo. */
  label?: string
  style?: CSSProperties
}

/*
 Spinner único do app (substitui o spinner genérico do lucide): anel dourado do canvas
 "Missal iluminado". Herda a cor do texto no arco (`currentColor`), então
 funciona em botão claro ou escuro.
*/
export default function Spinner({ size = 16, className, label, style }: Props) {
  const cls = [styles.ring, className ?? ""].filter(Boolean).join(" ")
  return (
    <span
      className={cls}
      style={{ width: size, height: size, borderWidth: Math.max(2, Math.round(size / 9)), ...style }}
      {...(label ? { role: "status", "aria-label": label } : { "aria-hidden": true })}
    />
  )
}
