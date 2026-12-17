import { useState } from "react"
import type { Dispatch, SetStateAction } from "react"
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"

import LiturgyReadingButtons from "../LiturgyReadingButtons/LiturgyReadingButtons"
import Skeleton from "../Skeleton/Skeleton"
import SaintOfDayCard from "../SaintOfDayCard/SaintOfDayCard"
import LiturgyDatePicker from "../LiturgyDatePicker/LiturgyDatePicker"
import type { LiturgyData, LiturgyErrorKind } from "../../hooks/useLiturgy"
import { getLiturgicalColor, parseCelebration } from "../../utils/liturgicalCelebration"
import { isValidOffset } from "../../utils/liturgyDate"

import styles from "../../pages/Home/Home.module.css"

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
 const grau = celeb?.grau || "Féria"

 return(

  <section className={styles.liturgyWrap}>

   {/* CABEÇALHO + NAVEGAÇÃO DE DIA */}

   <div className={styles.liturgyHead}>

    <span className={styles.sectionBadge}>
     {badge}
    </span>

    <div className={styles.liturgyHeadNav}>

     <button
      className={styles.liturgyNavBtn}
      onClick={()=>setDateOffset(o=>o-1)}
      disabled={!isValidOffset(dateOffset - 1)}
      aria-label="Dia anterior"
     >
      <ChevronLeft size={18}/>
     </button>

     <button
      className={styles.liturgyDateBtn}
      onClick={()=>setPickerOpen(true)}
      aria-label={`Escolher o dia da liturgia (mostrando: ${displayDateLabel})`}
      aria-haspopup="dialog"
     >
      <CalendarDays size={14} aria-hidden="true"/>
      <span>{displayDateLabel}</span>
     </button>

     <button
      className={styles.liturgyNavBtn}
      onClick={()=>setDateOffset(o=>o+1)}
      disabled={!isValidOffset(dateOffset + 1)}
      aria-label="Próximo dia"
     >
      <ChevronRight size={18}/>
     </button>

    </div>

   </div>

   {dateOffset !== 0 && (
    <div className={styles.liturgyTodayRow}>
     <button
      className={styles.liturgyTodayBtn}
      onClick={()=>setDateOffset(0)}
     >
      Voltar para hoje
     </button>
    </div>
   )}

   {/* HERO NA COR LITÚRGICA */}

   <div
    className={`${styles.liturgyHero} ${isLight ? styles.liturgyHeroLight : ""}`}
    style={{ ["--lit" as string]: lit.hex }}
   >

    <div className={styles.heroSeason}>
     <span className={styles.heroDot} aria-hidden="true"/>
     {corLabel ? `Tempo litúrgico · ${corLabel}` : "Liturgia do dia"}
    </div>

    <h2 className={styles.heroTitle}>{celebNome}</h2>

    <div className={styles.heroGrau}>{grau}</div>

    {corLabel && (
     <div className={styles.heroColorLine}>
      Cor litúrgica
      <span className={styles.heroSwatch} aria-hidden="true"/>
      {corLabel}
     </div>
    )}

    {loadingLiturgy && !liturgy && (
     <>
      <p className={styles.heroInfo}>Carregando liturgia...</p>
      <div aria-hidden="true" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, margin:"12px 0" }}>
       <Skeleton height={78} radius={14} />
       <Skeleton height={78} radius={14} />
      </div>
     </>
    )}

    {liturgyError && !liturgy && !loadingLiturgy && (
     <div role="alert" className={styles.heroError}>

      <p className={styles.heroInfo}>{liturgyError}</p>

      <div className={styles.heroActions}>

       {liturgyErrorKind === "empty" ? (
        <button
         type="button"
         className={styles.heroActionBtn}
         onClick={()=>setPickerOpen(true)}
        >
         Escolher outro dia
        </button>
       ) : reloadLiturgy && (
        <button
         type="button"
         className={styles.heroActionBtn}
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

   {/* SANTO DO DIA (card próprio, abaixo do hero) */}

   <SaintOfDayCard liturgy={liturgy} dateOffset={dateOffset}/>

   <LiturgyDatePicker
    open={pickerOpen}
    selectedOffset={dateOffset}
    onSelect={setDateOffset}
    onClose={()=>setPickerOpen(false)}
   />

  </section>

 )

}
