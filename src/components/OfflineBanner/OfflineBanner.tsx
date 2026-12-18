import { useEffect, useState } from "react"
import OIcon from "../OIcon/OIcon"

import { useOffline } from "../../hooks/useOffline"

import styles from "./OfflineBanner.module.css"

export default function OfflineBanner(){

 const isOffline = useOffline()
 const [showBackOnline,setShowBackOnline] = useState(false)
 const [prevOffline,setPrevOffline] = useState(isOffline)

 // voltou a ficar online: mostra "De volta" por 2,5 s (derivado no render)
 if(prevOffline !== isOffline){
  setPrevOffline(isOffline)
  if(prevOffline && !isOffline) setShowBackOnline(true)
 }

 useEffect(()=>{
  if(!showBackOnline) return
  const timer = setTimeout(()=>setShowBackOnline(false), 2500)
  return ()=>clearTimeout(timer)
 },[showBackOnline])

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
