import type { ReactNode } from "react"
import { useLocation } from "react-router-dom"
import { motion } from "motion/react"

import styles from "./PageTransition.module.css"

/*
 Transição entre páginas (motion): a rota nova entra com um fade curto — só
 opacidade, nada de transform no wrapper (um transform quebraria o
 `position:fixed` das páginas; após o fim da animação o motion remove o
 estilo inline de opacidade só quando ela vira 1). Re-monta a cada mudança de
 pathname. Movimento reduzido: MotionConfig em App.tsx.
*/
export default function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return (
    <motion.div
      key={pathname}
      className={styles.page}
      data-testid="page-transition"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  )
}
