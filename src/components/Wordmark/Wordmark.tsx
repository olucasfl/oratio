import styles from "./Wordmark.module.css"

interface Props {
  /** Tamanho da fonte em px (o desenho inteiro escala junto). Sem valor, herda o da classe. */
  size?: number
  /** `dark`: letras vinho (fundo claro) · `light`: letras creme (fundo vinho). */
  tone?: "dark" | "light"
  className?: string
}

/*
 Marca "ORATIO" com a haste do T subindo e o braço do T atravessando a palavra
 inteira, formando uma cruz dourada sobre as letras. Só texto + CSS (sem imagem),
 então acompanha a fonte da marca e escala em qualquer tamanho.
*/
export default function Wordmark({ size, tone = "dark", className }: Props) {
  return (
    <span
      className={[styles.wm, tone === "light" ? styles.light : styles.dark, className ?? ""].filter(Boolean).join(" ")}
      style={size ? { fontSize: size } : undefined}
      role="img"
      aria-label="Oratio"
    >
      <span className={styles.row} aria-hidden="true">
        <span>O</span>
        <span>R</span>
        <span>A</span>
        <span className={styles.t}><i className={styles.stem} /></span>
        <span>I</span>
        <span>O</span>
        <i className={styles.bar} />
      </span>
    </span>
  )
}
