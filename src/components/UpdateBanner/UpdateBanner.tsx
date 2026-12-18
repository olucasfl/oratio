import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { RefreshCw } from "lucide-react"

import { applyUpdate, onUpdateReady } from "../../utils/swUpdate"
import { markReleaseNotice } from "../../utils/releaseNotice"

import styles from "./UpdateBanner.module.css"

/*
Barra no topo: "Nova versão disponível" + botão Atualizar.

Não é modal de propósito: a pessoa pode estar no meio de um formulário ou de
uma leitura, e atualizar recarrega a página. A barra fica à vista até ela
decidir, sem interromper nada.
*/
export default function UpdateBanner(){

 const [ready,setReady] = useState(false)
 const [applying,setApplying] = useState(false)
 const bar = useRef<HTMLDivElement>(null)

 useEffect(()=> onUpdateReady(setReady),[])

 /*
 A barra é `fixed`, então cobriria o topo da tela. Empurra o corpo pela altura
 real dela, que varia com a safe-area do aparelho.
 */
 useLayoutEffect(()=>{

  if(!ready){
   document.body.style.paddingTop = ""
   return
  }

  const measure = ()=>{
   const h = bar.current?.offsetHeight ?? 0
   document.body.style.paddingTop = h ? `${h}px` : ""
  }

  measure()
  window.addEventListener("resize",measure)

  return ()=>{
   window.removeEventListener("resize",measure)
   document.body.style.paddingTop = ""
  }

 },[ready])

 if(!ready) return null

 return(

  <div className={styles.bar} ref={bar} role="status" aria-live="polite">

   <RefreshCw
    size={16}
    className={applying ? styles.spin : undefined}
    aria-hidden="true"
   />

   <span className={styles.text}>
    {applying ? "Atualizando…" : "Nova versão do Oratio disponível"}
   </span>

   <button
    type="button"
    className={styles.action}
    disabled={applying}
    onClick={()=>{
     setApplying(true)
     markReleaseNotice()
     applyUpdate()
    }}
   >
    Atualizar
   </button>

  </div>

 )

}
