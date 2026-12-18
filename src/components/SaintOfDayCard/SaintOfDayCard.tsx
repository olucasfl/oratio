import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { ChevronRight } from "lucide-react"

import styles from "./SaintOfDayCard.module.css"

import type { LiturgyData } from "../../hooks/useLiturgy"
import { resolveSaintOfDay } from "../../utils/saintOfDay"
import { isLoggedIn } from "../../utils/auth"
import { useSaintPhoto } from "../../hooks/useSaintPhoto"
import GuestGateModal from "../GuestGateModal/GuestGateModal"

interface Props {
  liturgy: LiturgyData | null
  dateOffset: number
}

export default function SaintOfDayCard({ liturgy, dateOffset }: Props){

  const navigate = useNavigate()

  const [showGate,setShowGate] = useState(false)

  const info = resolveSaintOfDay(liturgy)
  const photo = useSaintPhoto(info?.nome)

  if(!info) return null

  const intro =
    dateOffset === 0 ? "Hoje é dia de" :
    dateOffset === -1 ? "Ontem foi dia de" :
    dateOffset === 1 ? "Amanhã é dia de" :
    "Nesse dia é celebrado"

  const corLabel =
    info.cor ? info.cor.charAt(0).toUpperCase() + info.cor.slice(1) : null

  function handleClick(){

    if(!isLoggedIn()){
      setShowGate(true)
      return
    }

    navigate("/oratio/santo-do-dia", { state:{ liturgy, dateOffset } })

  }

  return(

    <>

    <button
      className={`${styles.row} o-press`}
      onClick={handleClick}
    >

      <span className={`o-cz ${styles.badge}`} aria-hidden="true">
        {photo
          ? <img className={styles.photo} src={photo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e)=>{ e.currentTarget.style.display = "none" }} />
          : info.nome.trim().charAt(0).toUpperCase()}
      </span>

      <span className={styles.body}>

        <span className={`o-eb ${styles.eb}`}>
          {intro}
        </span>

        <strong className={`o-dp ${styles.nome}`}>
          {info.nome}
        </strong>

        <span className={styles.tag}>
          {info.grau}{corLabel ? ` · ${corLabel}` : ""}
        </span>

      </span>

      <span className={styles.go}>
        <span className={styles.goText}>Ver detalhes</span>
        <ChevronRight size={18}/>
      </span>

    </button>

    <GuestGateModal
      open={showGate}
      message="Crie uma conta para ver os detalhes do Santo do Dia."
      onClose={()=>setShowGate(false)}
    />

    </>

  )

}
