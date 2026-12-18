import { useEffect, useRef, useState } from "react"
import Spinner from "../../components/Spinner/Spinner"
import { useNavigate, useSearchParams } from "react-router-dom"

import styles from "./AccountSettings.module.css"

import ChangePasswordModal from "../../components/ChangePasswordModal/ChangePasswordModal"
import SetPasswordModal from "../../components/SetPasswordModal/SetPasswordModal"
import ChangeEmailModal from "../../components/ChangeEmailModal/ChangeEmailModal"
import EditNameModal from "../../components/EditNameModal/EditNameModal"

import { getProfile } from "../../services/profileService"
import { asApiError } from "../../utils/authErrors"

import {
 ChevronLeft,
 KeyRound,
 Mail,
 Pencil
} from "lucide-react"

import useBackOrHome from "../../hooks/useBackOrHome"
/*
 Lê o `hasPassword` do cache que a tela de Perfil já gravou (`oratio-profile`)
 pra decidir na primeira renderização entre "Definir senha" e "Trocar senha"
 sem flash. Sem cache, mostra um placeholder até o fetch responder.
*/
function cachedHasPassword():boolean | null{
 try{
  const raw = localStorage.getItem("oratio-profile")
  if(!raw) return null
  const parsed = JSON.parse(raw)
  return typeof parsed?.hasPassword === "boolean" ? parsed.hasPassword : null
 }catch{
  return null
 }
}

function cachedEmail():string | null{
 try{
  const raw = localStorage.getItem("oratio-profile")
  if(!raw) return null
  const parsed = JSON.parse(raw)
  return typeof parsed?.email === "string" ? parsed.email : null
 }catch{
  return null
 }
}

function cachedName():string | null{
 try{
  const raw = localStorage.getItem("oratio-profile")
  if(!raw) return null
  const parsed = JSON.parse(raw)
  return typeof parsed?.name === "string" ? parsed.name : null
 }catch{
  return null
 }
}

/*
 A tela de Perfil lê o mesmo cache "oratio-profile" pra render sem flash
 (mesma técnica de `cachedHasPassword`/`cachedEmail` acima). Depois de
 salvar um nome novo, funde só o campo `name` no que já estava cacheado —
 nunca sobrescreve com um objeto parcial, que apagaria hasPassword/
 hasGoogle/showWelcome/spiritualProgress do cache.
*/
function updateCachedName(name:string){
 try{
  const raw = localStorage.getItem("oratio-profile")
  const parsed = raw ? JSON.parse(raw) : {}
  localStorage.setItem("oratio-profile", JSON.stringify({ ...parsed, name }))
 }catch{
  // cache é conveniência — segue sem ele
 }
}

export default function AccountSettings(){

 const navigate = useNavigate()

 const goBack = useBackOrHome("/oratio/profile")
 const [searchParams] = useSearchParams()

 const [changePasswordOpen,setChangePasswordOpen] = useState(false)
 const [setPasswordOpen,setSetPasswordOpen] = useState(false)
 const [changeEmailOpen,setChangeEmailOpen] = useState(false)
 const [editNameOpen,setEditNameOpen] = useState(false)
 const [emailRequestedMsg,setEmailRequestedMsg] = useState<string | null>(null)

 const [hasPassword,setHasPassword] = useState<boolean | null>(cachedHasPassword)
 const [userEmail,setUserEmail] = useState<string | null>(cachedEmail)
 const [userName,setUserName] = useState<string | null>(cachedName)

 /* chegou do aviso do Perfil (?senha=1) → destaca o botão "Definir senha" */
 const [pwdHighlight,setPwdHighlight] = useState(
  ()=> searchParams.get("senha") === "1",
 )
 const setPwdBtnRef = useRef<HTMLButtonElement>(null)

 useEffect(()=>{
  if(!pwdHighlight) return
  const t = setTimeout(()=>setPwdHighlight(false),3600)
  return ()=>clearTimeout(t)
 },[pwdHighlight])

 // rola até o botão só depois que ele existe (hasPassword resolvido)
 useEffect(()=>{
  if(pwdHighlight && hasPassword === false){
   requestAnimationFrame(()=>{
    setPwdBtnRef.current?.scrollIntoView({ behavior:"smooth", block:"center" })
   })
  }
 },[pwdHighlight, hasPassword])

 useEffect(()=>{

  let active = true

  getProfile()
   .then((data)=>{
    if(!active) return
    /*
     Só um `false` explícito vira "Definir senha". Se o backend ainda não
     expõe `hasPassword` (deploy fora de ordem), cai no default "Trocar
     senha" — o status quo, seguro para uma conta com senha.
    */
    setHasPassword(typeof data?.hasPassword === "boolean" ? data.hasPassword : true)
    if(typeof data?.email === "string") setUserEmail(data.email)
    if(typeof data?.name === "string") setUserName(data.name)
    try{
     localStorage.setItem("oratio-profile", JSON.stringify(data))
    }catch{
     // cache é conveniência — segue sem ele
    }
   })
   .catch((err)=>{
    if(asApiError(err).response?.status === 401){
     navigate("/login")
    }
    // outros erros: mantém o que veio do cache (ou o placeholder)
   })

  return ()=>{ active = false }

 },[navigate])

 function handleEmailRequested(pendingEmail:string){

  setChangeEmailOpen(false)
  setEmailRequestedMsg(
   `Enviamos um link de confirmação para ${pendingEmail}.`
  )

 }

 function handleNameSaved(name:string){

  setUserName(name)
  updateCachedName(name)

 }

 return(

  <div className={`${styles.page} page-enter`}>

   <header className={styles.header}>

    <button
     className={styles.backButton}
     onClick={()=>goBack()}
    >

     <ChevronLeft size={22}/>

    </button>

    <h1>Configurações da conta</h1>

   </header>

   <div className={styles.container}>

    {/* SEGURANÇA */}

    <div className={styles.card}>

     <div className={styles.cardTitle}>

      <KeyRound size={18}/>

      <h3>Segurança</h3>

     </div>

     {emailRequestedMsg && (

      <div className={styles.infoBanner}>
       {emailRequestedMsg}
      </div>

     )}

     <div className={styles.actionList}>

      <button
       className={styles.actionButton}
       onClick={()=>setEditNameOpen(true)}
      >
       <Pencil size={16}/> Editar nome
      </button>

      {hasPassword === null && (

       <button className={styles.actionButton} disabled>
        <Spinner size={16} className={styles.spinIcon}/> Carregando…
       </button>

      )}

      {hasPassword === true && (

       <button
        className={styles.actionButton}
        onClick={()=>setChangePasswordOpen(true)}
       >
        <KeyRound size={16}/> Trocar senha
       </button>

      )}

      {hasPassword === false && (

       <button
        ref={setPwdBtnRef}
        className={`${styles.actionButton} ${pwdHighlight ? styles.actionButtonPulse : ""}`}
        onClick={()=>setSetPasswordOpen(true)}
       >
        <KeyRound size={16}/> Definir senha
       </button>

      )}

      <button
       className={styles.actionButton}
       onClick={()=>setChangeEmailOpen(true)}
      >
       <Mail size={16}/> Trocar email
      </button>

     </div>

    </div>

   </div>

   <EditNameModal
    open={editNameOpen}
    name={userName ?? ""}
    onClose={()=>setEditNameOpen(false)}
    onSaved={handleNameSaved}
   />

   <ChangePasswordModal
    open={changePasswordOpen}
    email={userEmail ?? undefined}
    onClose={()=>setChangePasswordOpen(false)}
   />

   <SetPasswordModal
    open={setPasswordOpen}
    onClose={()=>setSetPasswordOpen(false)}
    onDefined={()=>setHasPassword(true)}
   />

   <ChangeEmailModal
    open={changeEmailOpen}
    onClose={()=>setChangeEmailOpen(false)}
    onRequested={handleEmailRequested}
   />

  </div>

 )

}
