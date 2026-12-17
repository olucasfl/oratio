import { useEffect, useRef, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"

import { verifyEmail } from "../../services/authService"
import { getAuthErrorMessage } from "../../utils/authErrors"

import BrandScreen from "../../components/BrandScreen/BrandScreen"

type Status = "loading" | "success" | "error"

export default function VerifyEmail(){

 const navigate = useNavigate()
 const [searchParams] = useSearchParams()
 const token = searchParams.get("token")

 const [status,setStatus] = useState<Status>("loading")
 const [errorMessage,setErrorMessage] = useState("")

 /*
 Protege contra chamada duplicada (StrictMode re-monta efeitos em dev).
 Não é estritamente necessário — o backend já é idempotente — mas evita
 uma segunda requisição desnecessária.
 */
 const requested = useRef(false)

 useEffect(()=>{

  if(!token){
   setStatus("error")
   setErrorMessage("Link inválido: nenhum token de verificação encontrado.")
   return
  }

  if(requested.current) return
  requested.current = true

  verifyEmail(token)
   .then(()=>{
    setStatus("success")
   })
   .catch((err:unknown)=>{
    setStatus("error")
    setErrorMessage(getAuthErrorMessage(err, "Esse link não é mais válido. Peça um novo email de verificação."))
   })

 },[token])

 const toLogin = (label:string) => (
  <button type="button" onClick={()=>navigate("/login")}>{label}</button>
 )

 if(status === "loading"){
  return(
   <BrandScreen role="status" eyebrow="Só um instante" title="Confirmando seu email…"/>
  )
 }

 if(status === "success"){
  return(
   <BrandScreen
    role="status"
    eyebrow="Email confirmado"
    title="Tudo certo"
    actions={toLogin("Ir para o login")}
   >
    Email confirmado com sucesso! Você já pode fazer login.
   </BrandScreen>
  )
 }

 return(
  <BrandScreen
   eyebrow="Link inválido"
   title="Não deu certo"
   actions={toLogin("Voltar ao login")}
  >
   {errorMessage}
  </BrandScreen>
 )

}
