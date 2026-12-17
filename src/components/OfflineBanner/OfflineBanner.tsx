import { useEffect, useRef, useState } from "react"
import OIcon from "../OIcon/OIcon"

import { useOffline } from "../../hooks/useOffline"

import styles from "./OfflineBanner.module.css"

export default function OfflineBanner(){

 const isOffline = useOffline()
 const [showBackOnline,setShowBackOnline] = useState(false)
 const wasOffline = useRef(isOffline)

 useEffect(()=>{

  if(wasOffline.current && !isOffline){

   setShowBackOnline(true)

   const timer = setTimeout(()=>setShowBackOnline(false), 2500)

   wasOffline.current = isOffline

   return ()=>clearTimeout(timer)

  }

  wasOffline.current = isOffline

 },[isOffline])

 if(!isOffline && !showBackOnline) return null

 return(

  <div
   className={`${styles.banner} ${isOffline ? styles.offline : styles.online}`}
   role="status"
   aria-live="polite"
  >

   <OIcon name={isOffline ? "wifi" : "check"} size={22}/>

   {isOffline ? (
    <>
     <span className={styles.text}>
      <strong>Você está sem internet</strong>
      <small>O que você já abriu continua disponível.</small>
     </span>
     <button type="button" className={styles.retry} onClick={()=>window.location.reload()}>
      Tentar
     </button>
    </>
   ) : (
    <span className={styles.text}><strong>Conexão restabelecida</strong></span>
   )}

  </div>

 )

}
