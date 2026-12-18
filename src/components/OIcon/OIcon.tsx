import { ICONS, type OIconName } from "./icons"

interface Props {
  name: OIconName
  size?: number
  /** Espessura do traço. */
  stroke?: number
  /** Cor do detalhe dourado (o traço usa `currentColor`). */
  gold?: string
  className?: string
  /** Se informado, lido por leitor de tela; senão decorativo. */
  label?: string
}

/*
 Ícone de duas cores do novo visual: traço na cor do texto, preenchimento
 suave a 13% e um detalhe dourado. SVG puro (sem dangerouslySetInnerHTML,
 sem fonte externa).
*/
export default function OIcon({ name, size = 24, stroke = 1.6, gold = "#c39a35", className, label }: Props) {
  const def = ICONS[name]
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ flex: "none" }}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      {def.tint && <path d={def.tint} fill="currentColor" fillOpacity={0.13} stroke="none" />}
      <path d={def.main} stroke="currentColor" strokeWidth={stroke} />
      {def.accent && <path d={def.accent} stroke={gold} strokeWidth={stroke} />}
      {def.fill.length > 0 && (
        <g fill={gold} stroke="none">
          {def.fill.map((s, i) => ("d" in s ? <path key={i} d={s.d} /> : <circle key={i} cx={s.cx} cy={s.cy} r={s.r} />))}
        </g>
      )}
    </svg>
  )
}
