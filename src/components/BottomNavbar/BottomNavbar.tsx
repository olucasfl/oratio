import { useNavigate, useLocation } from "react-router-dom"
import { useLayoutEffect, useState } from "react"

import OIcon from "../OIcon/OIcon"
import type { OIconName } from "../OIcon/icons"

import styles from "./BottomNavbar.module.css"

import { isPWA } from "../../utils/isPwa"
import { isLoggedIn } from "../../utils/auth"
import { useKeyboardOpen } from "../../hooks/useKeyboardOpen"
import Portal from "../Portal/Portal"
import GuestGateModal from "../GuestGateModal/GuestGateModal"

type NavItem = {
 label:string
 path:string
 icon:OIconName
 locked?:boolean
 gateMessage?:string
}

export default function BottomNavbar(){

 const navigate = useNavigate()
 const location = useLocation()

 const [gateMessage,setGateMessage] = useState<string | null>(null)

 /*
 Quando o teclado do celular abre, a navbar sai de cena (translateY)
 em vez de tentar flutuar acima dele — ver useKeyboardOpen. É o único
 caso em que o viewport visível encolhe num PWA standalone; não há mais
 nenhum offset perseguindo o visualViewport.
 */
 const keyboardOpen = useKeyboardOpen()

 /*
 Tela de leitura da Bíblia (/oratio/biblia/:livro/:capítulo): a navbar some pra dar a tela toda ao texto.
 "colecao/:id" tem o mesmo formato de caminho mas é uma lista, não leitura — mantém a navbar.
 */
 const reading = /^\/oratio\/biblia\/(?!colecao\/)[^/]+\/[^/]+\/?$/.test(location.pathname)

 const visible = isPWA() && !reading

 /*
 Enquanto a navbar está na tela, <html data-navbar> faz as variáveis de
 borda de baixo (variables.css: --navbar-h, --bottom-inset, --page-end)
 reservarem a altura dela. Sai da tela → o atributo sai junto, e o espaço
 volta a ser só "área segura + margem".
 */
 useLayoutEffect(()=>{
  if(!visible) return
  const root = document.documentElement
  root.setAttribute("data-navbar", "")
  return ()=>root.removeAttribute("data-navbar")
 },[visible])

 if(!visible){
  return null
 }

 function isActive(path:string){
  return location.pathname.startsWith(path)
 }

 const leftItems:NavItem[] = [
  { label:"Bíblia", path:"/oratio/biblia", icon:"biblia" },
  {
   label:"Catecismo",
   path:"/oratio/catecismo",
   icon:"catecismo",
   locked:true,
   gateMessage:"Crie uma conta para acessar o Catecismo completo."
  }
 ]

 const rightItems:NavItem[] = [
  {
   label:"VoxAI",
   path:"/oratio/vox",
   icon:"vox",
   locked:true,
   gateMessage:"Crie uma conta para conversar com o VoxAI, seu assistente espiritual católico."
  },
  {
   label:"Perfil",
   path:"/oratio/profile",
   icon:"perfil",
   locked:true,
   gateMessage:"Crie uma conta para acessar seu perfil, salvar suas configurações e acompanhar seu progresso espiritual."
  }
 ]

 function handleItemClick(item:NavItem){

  if(item.locked && !isLoggedIn()){
   setGateMessage(item.gateMessage || "Crie uma conta para acessar essa área.")
   return
  }

  navigate(item.path)

 }

 function renderItem(item:NavItem){
  const active = isActive(item.path)

  return (
   <button
    key={item.path}
    className={`${styles.item} ${active ? styles.active : ""}`}
    onClick={()=>handleItemClick(item)}
    aria-label={`Abrir ${item.label}`}
   >
    <OIcon name={item.icon} size={24}/>
    <span>{item.label}</span>
   </button>
  )
 }

 return (
  <Portal>

  <nav
   className={`${styles.navbar} ${keyboardOpen ? styles.keyboardOpen : ""}`}
   aria-label="Navegação inferior"
   aria-hidden={keyboardOpen}
  >
    <div className={styles.side}>
      {leftItems.map(renderItem)}
    </div>

    <button
        className={`${styles.centerButton} ${isActive("/oratio/home") ? styles.centerActive : ""}`}
        onClick={()=>navigate("/oratio/home")}
        aria-label="Abrir início"
    >
        <OIcon name="home" size={28}/>
    </button>

    <div className={styles.side}>
      {rightItems.map(renderItem)}
    </div>

   </nav>

   <GuestGateModal
    open={gateMessage !== null}
    message={gateMessage || ""}
    onClose={()=>setGateMessage(null)}
   />

  </Portal>
 )
}