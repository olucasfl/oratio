import Icon from "../Icon/Icon"
import styles from "./ErrorState.module.css"

export type ErrorKind = "network" | "server" | "session" | "notFound" | "empty"

interface Props {
  kind?: ErrorKind
  /** Sobrescreve o texto padrão do tipo. */
  title?: string
  message?: string
  /** Se informado, mostra o botão "Tentar de novo". */
  onRetry?: () => void
  /** Versão enxuta para dentro de um cartão/bloco. */
  compact?: boolean
  className?: string
}

const COPY: Record<ErrorKind, { icon: string; title: string; message: string }> = {
  network: { icon: "wifi_off", title: "Sem conexão", message: "Confira sua internet e tente de novo." },
  server: { icon: "cloud_off", title: "Algo deu errado", message: "Não conseguimos carregar agora. Tente de novo em instantes." },
  session: { icon: "lock", title: "Sessão expirada", message: "Entre novamente para continuar." },
  notFound: { icon: "search_off", title: "Não encontrado", message: "Não achamos o que você procurava." },
  empty: { icon: "inbox", title: "Nada por aqui ainda", message: "Quando houver conteúdo, ele aparece aqui." },
}

/*
 Estado de erro/vazio único do app: entra com animação suave, é anunciado por
 leitor de tela (`role="alert"` exceto "vazio") e sempre oferece uma saída.
 Os ícones precisam estar em `iconNames.ts` e no subconjunto do `index.html`.
*/
export default function ErrorState({ kind = "server", title, message, onRetry, compact, className }: Props) {
  const c = COPY[kind]
  const cls = [styles.box, compact ? styles.compact : "", className ?? ""].filter(Boolean).join(" ")
  return (
    <div className={cls} role={kind === "empty" ? "status" : "alert"} data-kind={kind}>
      <Icon name={c.icon} size={compact ? 22 : 30} tone="duotone" />
      <p className={styles.title}>{title ?? c.title}</p>
      <p className={styles.message}>{message ?? c.message}</p>
      {onRetry && (
        <button type="button" className={styles.retry} onClick={onRetry}>
          Tentar de novo
        </button>
      )}
    </div>
  )
}
