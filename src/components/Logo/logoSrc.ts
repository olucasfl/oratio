export type LogoVariant = "symbol" | "wordmark" | "lockup" | "lockup-vertical"
export type LogoTone = "auto" | "light" | "dark" | "wine" | "mono"

/*
 Símbolo = o desenho OFICIAL (`/icon-noBack-512.png`, decisão 4 do plano).
 Nome e conjuntos vêm de `public/brand/` (gerados por scripts/brand). O tom
 `auto` usa o SVG adaptativo, que segue `prefers-color-scheme` do aparelho —
 não o tema forçado do app (Fase 6b trata isso).
*/
const SYMBOL = "/icon-noBack-512.png"

const WORDMARK: Record<LogoTone, string> = {
  auto: "wordmark-adaptive",
  light: "wordmark-wine",
  dark: "wordmark-white",
  wine: "wordmark-white",
  mono: "wordmark-mono",
}

const LOCKUP: Record<LogoTone, string> = {
  auto: "adaptive",
  light: "on-light",
  dark: "on-dark",
  wine: "on-wine",
  mono: "mono",
}

export function logoSrc(variant: LogoVariant, tone: LogoTone): string {
  if (variant === "symbol") return SYMBOL
  if (variant === "wordmark") return `/brand/wordmark/${WORDMARK[tone]}.svg`
  const dir = variant === "lockup" ? "horizontal" : "vertical"
  return `/brand/lockup/${dir}-${LOCKUP[tone]}.svg`
}
