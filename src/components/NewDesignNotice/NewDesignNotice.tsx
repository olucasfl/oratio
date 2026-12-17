import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

import Logo from "../Logo/Logo"
import { clearReleaseNotice, hasReleaseNotice } from "../../utils/releaseNotice"
import { markOverlayClosed, markOverlayOpen } from "../../utils/overlayCoordinator"
import styles from "./NewDesignNotice.module.css"

/*
 "Chegou o novo design do Oratio" — aparece uma vez, logo depois de a pessoa
 tocar em "Atualizar" no UpdateBanner. Não aparece em abertura normal do app.
 Movimento só sob `prefers-reduced-motion: no-preference`.
*/
const HIGHLIGHTS = [
  "Um visual novo, o “Missal iluminado”, para celular, tablet e computador",
  "Transições suaves e carregamento mais claro em cada tela",
  "Menu lateral, Home e telas de entrada renovados",
]

const SPARKS = Array.from({ length: 14 }, (_, i) => ({
  left: 6 + ((i * 37) % 88),
  delay: (i % 7) * 0.35,
  size: 3 + (i % 3) * 2,
}))

export default function NewDesignNotice(){

 const [open,setOpen] = useState(() => hasReleaseNotice())
 const btn = useRef<HTMLButtonElement>(null)

 useEffect(()=>{
  if(!open) return
  markOverlayOpen("new-design-notice")
  btn.current?.focus()
  const onKey = (e:KeyboardEvent)=>{ if(e.key === "Escape"){ clearReleaseNotice(); setOpen(false) } }
  window.addEventListener("keydown", onKey)
  return ()=>{
   window.removeEventListener("keydown", onKey)
   markOverlayClosed("new-design-notice")
  }
 },[open])

 function close(){
  clearReleaseNotice()
  setOpen(false)
 }

 if(!open) return null

 return createPortal(
  <div className={styles.scrim} onClick={close}>
   <div
    className={styles.card}
    role="dialog"
    aria-modal="true"
    aria-labelledby="new-design-title"
    onClick={(e)=>e.stopPropagation()}
   >
    <div className={styles.hero} aria-hidden="true">
     {SPARKS.map((s,i)=>(
      <span key={i} className={styles.spark} style={{ left:`${s.left}%`, animationDelay:`${s.delay}s`, width:s.size, height:s.size }} />
     ))}
     <span className={styles.ring} />
     <span className={styles.ringSpin} />
     <Logo size={92} tone="light" className={styles.logo} />
    </div>

    <div className={styles.body}>
     <span className={styles.eyebrow}>Novidade</span>
     <h2 id="new-design-title" className={styles.title}>Chegou o novo design do Oratio</h2>
     <ul className={styles.list}>
      {HIGHLIGHTS.map((h,i)=>(
       <li key={h} style={{ animationDelay:`${0.5 + i * 0.14}s` }}>{h}</li>
      ))}
     </ul>
     <button ref={btn} type="button" className={styles.cta} onClick={close}>
      Conhecer
     </button>
    </div>
   </div>
  </div>,
  document.body
 )

}
