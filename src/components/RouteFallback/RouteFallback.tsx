import Skeleton from "../Skeleton/Skeleton"
import styles from "./RouteFallback.module.css"

/*
 Fallback do <Suspense> das rotas: enquanto o JS da página baixa, mostra a
 forma de uma página (cabeçalho, cartão, linhas) em vez de uma tela em
 branco. `role="status"` + texto escondido avisa leitor de tela.
*/
export default function RouteFallback() {
  return (
    <div className={styles.wrap} role="status" aria-busy="true" data-testid="route-fallback">
      <span className={styles.sr}>Carregando…</span>
      <Skeleton width="55%" height={26} />
      <Skeleton width="100%" height={150} radius={20} />
      <Skeleton width="100%" height={14} />
      <Skeleton width="85%" height={14} />
      <Skeleton width="100%" height={90} radius={14} />
    </div>
  )
}
