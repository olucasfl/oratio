/*
 Entrada em cascata de itens de lista (motion). Só opacidade + leve subida;
 `MotionConfig reducedMotion="user"` (App.tsx) zera o movimento para quem pede
 menos animação. Passe o índice do item: `<motion.li {...enterProps(i)} />`.
*/
export function enterProps(index: number) {
  return {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: Math.min(index, 10) * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] as const },
  }
}
