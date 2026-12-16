import { useEffect, useRef, useState } from "react"
import {
 ChevronLeft,
 ChevronRight,
 ChevronsLeft,
 ChevronsRight,
 X
} from "lucide-react"

import Portal from "../Portal/Portal"
import { useLockBodyScroll } from "../../hooks/useLockBodyScroll"
import { markOverlayOpen, markOverlayClosed } from "../../utils/overlayCoordinator"
import {
 MAX_YEAR,
 MIN_YEAR,
 MONTH_NAMES,
 WEEKDAY_INITIALS,
 buildMonthGrid,
 formatLongDate,
 offsetFromYmd,
 ymdFromOffset
} from "../../utils/liturgyDate"

import styles from "./LiturgyDatePicker.module.css"

interface Props {
 open: boolean
 /* offset do dia que está na tela (0 = hoje) */
 selectedOffset: number
 onSelect: (offset: number) => void
 onClose: () => void
}

/*
Folha com o mês em grade pra escolher o dia da liturgia.

Devolve um OFFSET (dias a partir de hoje) e não uma data: é a unidade que o
resto da Home já usa. A conta data→offset é feita em dia de calendário
(utils/liturgyDate), então não erra no dia em que o relógio muda.
*/
export default function LiturgyDatePicker({
 open,
 selectedOffset,
 onSelect,
 onClose
}: Props){

 const selected = ymdFromOffset(selectedOffset)

 const [year,setYear] = useState(selected.year)
 const [month,setMonth] = useState(selected.month)

 const sheetRef = useRef<HTMLDivElement>(null)

 useLockBodyScroll(open)

 /* Sempre abre no mês do dia que está na tela. */
 useEffect(()=>{

  if(!open) return

  const s = ymdFromOffset(selectedOffset)

  setYear(s.year)
  setMonth(s.month)

 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[open])

 /* Avisa os popups automáticos (ex.: instalar o app) pra não empilharem. */
 useEffect(()=>{

  if(!open) return

  markOverlayOpen("liturgy-date-picker")

  return ()=>markOverlayClosed("liturgy-date-picker")

 },[open])

 /* Foco entra na folha (no dia escolhido, ou no título) e Esc fecha. */
 useEffect(()=>{

  if(!open) return

  const target =
   sheetRef.current?.querySelector<HTMLElement>("[aria-pressed='true']") ??
   sheetRef.current

  target?.focus()

  function onKey(e: KeyboardEvent){
   if(e.key === "Escape") onClose()
  }

  document.addEventListener("keydown", onKey)

  return ()=>document.removeEventListener("keydown", onKey)

 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[open])

 if(!open) return null

 function shiftMonth(delta: number){

  const d = new Date(year, month + delta, 1)

  if(d.getFullYear() < MIN_YEAR || d.getFullYear() > MAX_YEAR) return

  setYear(d.getFullYear())
  setMonth(d.getMonth())

 }

 function shiftYear(delta: number){

  const next = year + delta

  if(next < MIN_YEAR || next > MAX_YEAR) return

  setYear(next)

 }

 function pick(day: number){

  onSelect(offsetFromYmd(year, month, day))

  onClose()

 }

 const weeks = buildMonthGrid(year, month)

 const today = ymdFromOffset(0)

 const monthLabel = `${MONTH_NAMES[month]} de ${year}`

 const atMinMonth = year === MIN_YEAR && month === 0
 const atMaxMonth = year === MAX_YEAR && month === 11

 return(

  <Portal>

   <div
    className={styles.backdrop}
    onClick={onClose}
   >

    <div
     ref={sheetRef}
     className={styles.sheet}
     role="dialog"
     aria-modal="true"
     aria-label="Escolher o dia da liturgia"
     tabIndex={-1}
     onClick={(e)=>e.stopPropagation()}
    >

     <div className={styles.header}>

      <h2 className={styles.title}>Escolha o dia</h2>

      <button
       type="button"
       className={styles.close}
       onClick={onClose}
       aria-label="Fechar calendário"
      >
       <X size={18}/>
      </button>

     </div>

     <div className={styles.monthBar}>

      <button
       type="button"
       className={styles.navBtn}
       onClick={()=>shiftYear(-1)}
       disabled={year <= MIN_YEAR}
       aria-label="Ano anterior"
      >
       <ChevronsLeft size={18}/>
      </button>

      <button
       type="button"
       className={styles.navBtn}
       onClick={()=>shiftMonth(-1)}
       disabled={atMinMonth}
       aria-label="Mês anterior"
      >
       <ChevronLeft size={18}/>
      </button>

      <span className={styles.monthLabel} aria-live="polite">
       {monthLabel}
      </span>

      <button
       type="button"
       className={styles.navBtn}
       onClick={()=>shiftMonth(1)}
       disabled={atMaxMonth}
       aria-label="Próximo mês"
      >
       <ChevronRight size={18}/>
      </button>

      <button
       type="button"
       className={styles.navBtn}
       onClick={()=>shiftYear(1)}
       disabled={year >= MAX_YEAR}
       aria-label="Próximo ano"
      >
       <ChevronsRight size={18}/>
      </button>

     </div>

     <div className={styles.weekdays} aria-hidden="true">
      {WEEKDAY_INITIALS.map((w,i)=>(
       <span key={i}>{w}</span>
      ))}
     </div>

     <div className={styles.grid}>

      {weeks.flat().map((day,i)=>{

       if(day === null){
        return <span key={i} className={styles.empty} aria-hidden="true"/>
       }

       const isSelected =
        day === selected.day &&
        month === selected.month &&
        year === selected.year

       const isToday =
        day === today.day &&
        month === today.month &&
        year === today.year

       return(

        <button
         type="button"
         key={i}
         className={[
          styles.day,
          isSelected ? styles.daySelected : "",
          isToday ? styles.dayToday : ""
         ].join(" ").trim()}
         onClick={()=>pick(day)}
         aria-label={formatLongDate(year, month, day)}
         aria-pressed={isSelected}
         aria-current={isToday ? "date" : undefined}
        >
         {day}
        </button>

       )

      })}

     </div>

     <div className={styles.footer}>

      <button
       type="button"
       className={styles.todayBtn}
       onClick={()=>{ onSelect(0); onClose() }}
      >
       Ir para hoje
      </button>

     </div>

    </div>

   </div>

  </Portal>

 )

}
