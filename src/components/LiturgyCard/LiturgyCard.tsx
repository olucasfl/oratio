import { useState } from "react"
import type { Dispatch, SetStateAction } from "react"
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"

import LiturgyReadingButtons from "../LiturgyReadingButtons/LiturgyReadingButtons"
import SaintOfDayCard from "../SaintOfDayCard/SaintOfDayCard"
import LiturgyDatePicker from "../LiturgyDatePicker/LiturgyDatePicker"
import type { LiturgyData, LiturgyErrorKind } from "../../hooks/useLiturgy"
import { getLiturgicalColor, parseCelebration } from "../../utils/liturgicalCelebration"
import { isValidOffset } from "../../utils/liturgyDate"

import h from "./LiturgyHero.module.css"

interface Props {
 liturgy: LiturgyData | null
 loadingLiturgy: boolean
 liturgyError: string | null
 /* "empty" = não existe liturgia nesse dia · "failed" = vale tentar de novo */
 liturgyErrorKind?: LiturgyErrorKind | null
 dateOffset: number
 setDateOffset: Dispatch<SetStateAction<number>>
 displayDateLabel: string
 /* tenta de novo o mesmo dia (botão do erro "failed") */
 reloadLiturgy?: () => void
}

export default function LiturgyCard({
 liturgy,
 loadingLiturgy,
 liturgyError,
 liturgyErrorKind = null,
 dateOffset,
 setDateOffset,
 displayDateLabel,
 reloadLiturgy
}: Props){

 const [pickerOpen,setPickerOpen] = useState(false)

 // "Liturgia de hoje" fixo mentia quando a pessoa estava em outro dia.
 const badge =
  dateOffset === 0 ? "Liturgia de hoje" :
  dateOffset === -1 ? "Liturgia de ontem" :
  dateOffset === 1 ? "Liturgia de amanhã" :
  "Liturgia do dia"

 const lit = getLiturgicalColor(liturgy?.cor)

 const corLabel = liturgy?.cor
  ? liturgy.cor.charAt(0).toUpperCase() + liturgy.cor.slice(1)
  : null

 // "Branco" e "Dourado" são cores litúrgicas CLARAS — um hero saturado com
 // texto branco não funciona. Nesses dias o hero vira um marfim/bege com
 // texto escuro e detalhes em dourado: característico e sem se confundir
 // com o fundo de pergaminho da Home.
 const corKey = (liturgy?.cor || "").trim().toLowerCase()
 // includes (não ===) para pegar variações como "Branco e Ouro".
 const isLight =
  corKey.includes("branco") ||
  corKey.includes("dourado") ||
  corKey.includes("ouro")

 // A API entrega a celebração no campo "liturgia" (ex.: "Sábado da 19ª
 // Semana do Tempo Comum"); parseCelebration separa nome e grau quando há.
 const celeb = parseCelebration(liturgy?.liturgia)
 const celebNome = celeb?.nome || liturgy?.liturgia || "Liturgia do dia"

 return(

  <section className={h.wrap}>

   <div
    className={`${h.hero} ${isLight ? h.light : ""} o-r`}
    style={{ ["--lit" as string]: lit.hex }}
   >

    <div className={`${h.tx} o-tx`} aria-hidden="true"/>
    <div className={h.shine} aria-hidden="true"/>

    <div className={h.inner}>

     {/* CABEÇALHO + NAVEGAÇÃO DE DIA */}

     <div className={h.top}>

      <span className={`o-eb ${h.badge}`}>{badge}</span>

      <div className={h.nav}>

       <button
        className={h.navBtn}
        onClick={()=>setDateOffset(o=>o-1)}
        disabled={!isValidOffset(dateOffset - 1)}
        aria-label="Dia anterior"
       >
        <ChevronLeft size={18}/>
       </button>

       <button
        className={h.dateBtn}
        onClick={()=>setPickerOpen(true)}
        aria-label={`Escolher o dia da liturgia (mostrando: ${displayDateLabel})`}
        aria-haspopup="dialog"
       >
        <CalendarDays size={16} aria-hidden="true"/>
        <span>{displayDateLabel}</span>
       </button>

       <button
        className={h.navBtn}
        onClick={()=>setDateOffset(o=>o+1)}
        disabled={!isValidOffset(dateOffset + 1)}
        aria-label="Próximo dia"
       >
        <ChevronRight size={18}/>
       </button>

      </div>

     </div>

     {dateOffset !== 0 && (
      <button className={h.today} onClick={()=>setDateOffset(0)}>
       Voltar para hoje
      </button>
     )}

     <h2 className={`o-dp ${h.title}`}>{celebNome}</h2>

     <div className={h.sub}>
      {corLabel ? `Tempo litúrgico · ${corLabel}` : "Liturgia do dia"}
     </div>

     {loadingLiturgy && !liturgy && (
      <>
       <p className={h.info}>Carregando liturgia...</p>
       <div className={h.skels} aria-hidden="true">
        <i/><i/><i/>
       </div>
      </>
     )}

     {liturgyError && !liturgy && !loadingLiturgy && (
      <div role="alert" className={h.error}>

       <p className={h.info} style={{ margin:0 }}>{liturgyError}</p>

       <div className={h.errorActions}>

        {liturgyErrorKind === "empty" ? (
         <button
          type="button"
          className={h.errorBtn}
          onClick={()=>setPickerOpen(true)}
         >
          Escolher outro dia
         </button>
        ) : reloadLiturgy && (
         <button
          type="button"
          className={h.errorBtn}
          onClick={reloadLiturgy}
         >
          Tentar de novo
         </button>
        )}

       </div>

      </div>
     )}

     <LiturgyReadingButtons liturgy={liturgy} dateOffset={dateOffset} />

    </div>

    <div className={h.orn} aria-hidden="true"><i/><i/><i/></div>

    {/* SANTO DO DIA (dentro do mesmo cartão) */}

    <SaintOfDayCard liturgy={liturgy} dateOffset={dateOffset}/>

   </div>

   <LiturgyDatePicker
    open={pickerOpen}
    selectedOffset={dateOffset}
    onSelect={setDateOffset}
    onClose={()=>setPickerOpen(false)}
   />

  </section>

 )

}
