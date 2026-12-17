import { useEffect, useState } from "react"
import { Navigate, useNavigate } from "react-router-dom"

import Logo from "../../components/Logo/Logo"
import { isLoggedIn } from "../../utils/auth"
import styles from "./NotFound.module.css"

const SECONDS = 8

/*
 Rota inexistente (decisão 1 do plano): quem está logado vê "Página não
 encontrada" com botão e contagem que levam ao início; quem não está logado
 continua indo para /login, como sempre foi.
*/
export default function NotFound() {
  const navigate = useNavigate()
  const logged = isLoggedIn()
  const [left, setLeft] = useState(SECONDS)

  useEffect(() => {
    if (!logged) return
    const id = window.setInterval(() => setLeft((n) => n - 1), 1000)
    return () => window.clearInterval(id)
  }, [logged])

  useEffect(() => {
    if (logged && left <= 0) navigate("/oratio/home", { replace: true })
  }, [logged, left, navigate])

  if (!logged) return <Navigate to="/login" replace />

  return (
    <main className={styles.wrap} role="alert">
      <Logo size={72} animated />
      <p className={styles.code}>404</p>
      <h1 className={styles.title}>Página não encontrada</h1>
      <p className={styles.text}>
        O endereço que você abriu não existe ou foi movido. Vamos levar você ao início em{" "}
        <strong>{Math.max(left, 0)}s</strong>.
      </p>
      <button className={styles.button} onClick={() => navigate("/oratio/home", { replace: true })}>
        Ir para o início
      </button>
    </main>
  )
}
