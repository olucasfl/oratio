import { useEffect, useRef, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"

import { confirmEmailChange } from "../../services/authService"
import { getAuthErrorMessage } from "../../utils/authErrors"

import BrandScreen from "../../components/BrandScreen/BrandScreen"

type Status = "loading" | "success" | "error"

export default function ConfirmEmailChange(){

 const navigate = useNavigate()
 const [searchParams] = useSearchParams()
 const token = searchParams.get("token")

 const [status,setStatus] = useState<Status>("loading")
 const [errorMessage,setErrorMessage] = useState("")
 const [newEmail,setNewEmail] = useState("")

 const requested = useRef(false)

 useEffect(()=>{

  if(!token){
   setStatus("error")
   setErrorMessage("Link inválido: nenhum token de confirmação encontrado.")
   return
  }

  if(requested.current) return
  requested.current = true

  confirmEmailChange(token)
   .then((data)=>{
    setNewEmail(data.email)
    setStatus("success")
   })
   .catch((err:unknown)=>{
    setStatus("error")
    setErrorMessage(getAuthErrorMessage(err, "Esse link não é mais válido. Peça uma nova troca de email no seu perfil."))
   })

 },[token])

 const toLogin = (label:string) => (
  <button type="button" onClick={()=>navigate("/login")}>{label}</button>
 )

 if(status === "loading"){
  return(
   <BrandScreen role="status" eyebrow="Só um instante" title="Confirmando seu novo email…"/>
  )
 }

 if(status === "success"){
  return(
   <BrandScreen
    role="status"
    eyebrow="Email atualizado"
    title="Tudo certo"
    actions={toLogin("Ir para o login")}
   >
    Seu email foi atualizado para <strong>{newEmail}</strong>. Use esse endereço no próximo login.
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
