import { useEffect, useState } from "react"
import { Navigate, useNavigate } from "react-router-dom"

import BrandScreen from "../../components/BrandScreen/BrandScreen"
import { isLoggedIn } from "../../utils/auth"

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
    <BrandScreen
      mark="404"
      eyebrow="Caminho perdido"
      title="Página não encontrada"
      actions={
        <button type="button" onClick={() => navigate("/oratio/home", { replace: true })}>
          Ir para o início
        </button>
      }
    >
      O endereço que você abriu não existe ou foi movido. Vamos levar você ao início em{" "}
      <strong>{Math.max(left, 0)}s</strong>.
    </BrandScreen>
  )
}
