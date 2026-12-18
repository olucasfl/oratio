import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { Menu } from "lucide-react"

import styles from "./MenuDrawer.module.css"

import { useLockBodyScroll } from "../../hooks/useLockBodyScroll"
import SideRail from "../SideRail/SideRail"

/*
 Menu do celular: a mesma barra lateral do PC (grupos, ícones, item da página
 atual em dourado), só que como gaveta que desliza da esquerda. Abre pelo botão
 da Home ou pelo evento "oratio:open-menu" ("Ver tudo").
*/
export default function MenuDrawer(){

  const [open,setOpen] = useState(false)

  useLockBodyScroll(open)

  useEffect(()=>{
    const openIt = ()=>setOpen(true)
    window.addEventListener("oratio:open-menu", openIt)
    return ()=>window.removeEventListener("oratio:open-menu", openIt)
  },[])

  useEffect(()=>{
    if(!open) return
    const onKey = (e:KeyboardEvent)=>{ if(e.key === "Escape") setOpen(false) }
    window.addEventListener("keydown", onKey)
    return ()=>window.removeEventListener("keydown", onKey)
  },[open])

  return(
    <>
      <button
        className={styles.fab}
        onClick={()=>setOpen(true)}
        aria-label="Abrir menu do aplicativo"
      >
        <Menu size={22}/>
      </button>

      {createPortal(
        <SideRail drawer open={open} onClose={()=>setOpen(false)}/>,
        document.body
      )}
    </>
  )

}
