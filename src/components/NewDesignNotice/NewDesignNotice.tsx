import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

import Logo from "../Logo/Logo"
import { useLocation } from "react-router-dom"
import { markReleaseSeen, shouldShowReleaseNotice } from "../../utils/releaseNotice"
import { markOverlayClosed, markOverlayOpen } from "../../utils/overlayCoordinator"
import styles from "./NewDesignNotice.module.css"

/*
 "Chegou o novo design do Oratio" — quem entrar nos 21 dias seguintes ao lançamento vê uma
 vez; depois de ver (qualquer jeito de sair) ou passado o prazo, nunca mais. Ver
 `utils/releaseNotice.ts`. Não abre nas telas de entrada/consentimento/boas-vindas: espera a
 pessoa chegar ao app. Movimento só sob `prefers-reduced-motion: no-preference`.
*/
const TELAS_SEM_AVISO = ["/login","/register","/oratio/boas-vindas","/oratio/consentimento","/termos-de-uso","/politica-de-privacidade","/forgot","/reset","/verify"]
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

 const { pathname } = useLocation()
 const [open,setOpen] = useState(false)
 const btn = useRef<HTMLButtonElement>(null)

 /* abre na primeira tela "de app" e já grava o visto: sair, recarregar ou fechar não repete */
 useEffect(()=>{
  if(open) return
  if(TELAS_SEM_AVISO.some(r => pathname.startsWith(r))) return
  if(!shouldShowReleaseNotice()) return
  markReleaseSeen()
  // abrir depende da rota e do localStorage (efeito externo ao React): precisa ser aqui
  // eslint-disable-next-line react-hooks/set-state-in-effect
  setOpen(true)
 },[pathname,open])

 useEffect(()=>{
  if(!open) return
  markOverlayOpen("new-design-notice")
  btn.current?.focus()
  const onKey = (e:KeyboardEvent)=>{ if(e.key === "Escape"){ setOpen(false) } }
  window.addEventListener("keydown", onKey)
  return ()=>{
   window.removeEventListener("keydown", onKey)
   markOverlayClosed("new-design-notice")
  }
 },[open])

 function close(){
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
