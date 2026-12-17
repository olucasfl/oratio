import type { ReactNode } from "react"
import { useLocation } from "react-router-dom"

import styles from "./PageTransition.module.css"

/*
 Transição entre páginas: a rota nova entra com um fade curto (só opacidade,
 nada de transform — um transform no wrapper quebraria `position:fixed` das
 páginas). Re-monta a cada mudança de pathname; movimento reduzido é zerado
 globalmente em motion.css.
*/
export default function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return (
    <div key={pathname} className={styles.page} data-testid="page-transition">
      {children}
    </div>
  )
}
