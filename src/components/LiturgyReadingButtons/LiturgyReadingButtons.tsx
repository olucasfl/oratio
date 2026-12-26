import { useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"
import { createPortal } from "react-dom"
import { useNavigate, useSearchParams } from "react-router-dom"
import { ArrowRight } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"

import { useLockBodyScroll } from "../../hooks/useLockBodyScroll"
import type { LiturgyData, LiturgyReading } from "../../hooks/useLiturgy"
import { buildQuickReadingShareText } from "../../utils/liturgyShareText"
import { splitStanzas } from "../../utils/splitStanzas"
import { splitParagraphs } from "../../utils/liturgyParagraphs"
import { isLoggedIn } from "../../utils/auth"
import GuestGateModal from "../GuestGateModal/GuestGateModal"
import OIcon from "../OIcon/OIcon"
import ShareReadingButton from "../ShareReadingButton/ShareReadingButton"

import styles from "../../pages/Home/Home.module.css"
import h from "../LiturgyCard/LiturgyHero.module.css"

const TIPO_LABEL: Record<string, string> = {
 primeira: "1ª Leitura",
 segunda: "2ª Leitura",
 salmo: "Salmo",
 evangelho: "Evangelho",
 extra: "Leitura"
}

const TIPOS_VALIDOS = Object.keys(TIPO_LABEL)

interface Props {
 liturgy: LiturgyData | null
 dateOffset?: number
}

type ReadingType =
 | "primeira"
 | "segunda"
 | "salmo"
 | "evangelho"
 | "extra"

/*
Retorna nós React (texto + <span> pontuais), nunca HTML bruto — o texto
vem da API pública de liturgia (terceiro, fora do nosso controle), então
montar uma string HTML e injetar via dangerouslySetInnerHTML abriria XSS
pra quem abrir essa leitura rápida caso a API devolva algo malicioso.
*/
export function formatVerses(text:string, withCapitular = true): ReactNode[]{

 const value = text || ""
 const nodes: ReactNode[] = []
 let key = 0
 let lastIndex = 0

 const versePattern = /(\d+)(?=[A-Za-zÀ-ÿ“])/g
 let match: RegExpExecArray | null

 while((match = versePattern.exec(value)) !== null){

  if(match.index > lastIndex){
   nodes.push(value.slice(lastIndex, match.index))
  }

  nodes.push(<span key={key++} className="verse">{match[1]}</span>)

  lastIndex = match.index + match[1].length

 }

 if(lastIndex < value.length){
  nodes.push(value.slice(lastIndex))
 }

 if(withCapitular && typeof nodes[0] === "string" && /^[A-Za-zÀ-ÿ]/.test(nodes[0])){

  const first = nodes[0]

  nodes[0] = (
   <span key={`capitular-${key++}`}>
    <span className="capitular">{first[0]}</span>
    {first.slice(1)}
   </span>
  )

 }

 return nodes

}

export default function LiturgyReadingButtons({ liturgy, dateOffset = 0 }: Props){

 const navigate = useNavigate()
 const [searchParams, setSearchParams] = useSearchParams()

 const [modal,setModal] =
 useState<
 (LiturgyReading & {
  tipoLeitura?: string
 }) | null
 >(null)

 const [selector,setSelector] =
 useState<LiturgyReading[] | null>(null)

 const [currentType,setCurrentType] =
  useState<ReadingType | null>(null)

 const [showGate,setShowGate] = useState(false)

 const [tab,setTab] = useState<ReadingType>("evangelho")
 const [dir,setDir] = useState(1)
 const reduce = useReducedMotion()

 useLockBodyScroll(!!(modal || selector))

 /* =========================
 ESC FECHAR MODAL
 ========================= */

 useEffect(()=>{

  if(!modal && !selector) return

  function onEsc(
   e:KeyboardEvent
  ){

   if(e.key === "Escape"){

    setModal(null)

    setSelector(null)

   }

  }

  window.addEventListener(
   "keydown",
   onEsc
  )

  return ()=>window.removeEventListener(
   "keydown",
   onEsc
  )

 },[modal, selector])

 /* =========================
 MODAL
 ========================= */

 function openModal(type: ReadingType){

  setCurrentType(type)

  if(!liturgy?.leituras) return

  let readings:LiturgyReading[] = []

  if(type === "extra"){
   readings =
   liturgy.leituras.extras ?? []
  }

  if(type === "primeira"){
   readings =
   liturgy.leituras.primeiraLeitura ?? []
  }

  if(type === "segunda"){
   readings =
   liturgy.leituras.segundaLeitura ?? []
  }

  if(type === "salmo"){
   readings =
   liturgy.leituras.salmo ?? []
  }

  if(type === "evangelho"){
   readings =
   liturgy.leituras.evangelho ?? []
  }

  if(readings.length === 0){

   setModal({
    titulo:"",
    texto:
    "Hoje não há leitura disponível"
   })

   return

  }

  if(readings.length === 1){

   setModal({
    ...readings[0],
    tipoLeitura:type
   })

   return

  }

  setSelector(readings)

 }

 /* =========================
 ABRIR AUTOMATICAMENTE
 (link compartilhado: ?leitura=tipo)
 ========================= */

 const autoOpenedRef = useRef(false)

 useEffect(()=>{

  if(autoOpenedRef.current) return
  if(!liturgy) return

  const tipo = searchParams.get("leitura")

  if(!tipo || !TIPOS_VALIDOS.includes(tipo)) return

  autoOpenedRef.current = true

  openModal(tipo as ReadingType)

  // limpa o parâmetro da URL sem recarregar a página
  const next = new URLSearchParams(searchParams)
  next.delete("leitura")
  next.delete("offset")
  setSearchParams(next, { replace:true })

 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[liturgy, searchParams])

 /* =========================
 RESPOSTA FINAL
 ========================= */

 function getRespostaFinal(
  tipo?:string
 ){

  if(tipo === "evangelho"){

   return{
    padre:
    "Palavra da Salvação.",

    assembleia:
    "Glória a vós, Senhor."
   }

  }

  if(
   tipo === "primeira" ||
   tipo === "segunda" ||
   tipo === "extra"
  ){

   return{
    padre:
    "Palavra do Senhor.",

    assembleia:
    "Graças a Deus."
   }

  }

  return null

 }

 if(!liturgy) return null

 const L = liturgy.leituras
 const tabs: { type:ReadingType; label:string; ref?:string; disabled?:boolean }[] = [
  ...((L?.extras?.length ?? 0) > 0
   ? [{ type:"extra" as ReadingType, label:"Extra", ref:L?.extras?.[0]?.referencia }]
   : []),
  { type:"primeira", label:"1ª Leitura", ref:L?.primeiraLeitura?.[0]?.referencia },
  /* ordem da Missa: 1ª leitura → Salmo → 2ª leitura → Evangelho */
  { type:"salmo", label:"Salmo", ref:L?.salmo?.[0]?.referencia },
  { type:"segunda", label:"2ª Leitura", ref:L?.segundaLeitura?.[0]?.referencia,
    disabled:(L?.segundaLeitura?.length ?? 0) === 0 },
  { type:"evangelho", label:"Evangelho", ref:L?.evangelho?.[0]?.referencia }
 ]
 const activeTab = tabs.find((t)=>t.type === tab && !t.disabled) ?? tabs[tabs.length - 1]
 const active = activeTab.type

 return(

  <>

   <div className={h.tabs} role="tablist" aria-label="Leituras">

    {tabs.map((t)=>(
     <button
      key={t.type}
      role="tab"
      aria-selected={active === t.type}
      aria-disabled={t.disabled || undefined}
      disabled={t.disabled}
      className={`${h.tab} ${active === t.type ? h.tabOn : ""} ${t.disabled ? h.tabOff : ""}`}
      onClick={()=>{
       setDir(tabs.findIndex(x=>x.type === t.type) >= tabs.findIndex(x=>x.type === active) ? 1 : -1)
       setTab(t.type)
      }}
     >
      {t.label}
      {active === t.type && (
       <motion.span
        layoutId="reading-tab-underline"
        className={h.tabLine}
        transition={reduce ? { duration:0 } : { type:"spring", stiffness:520, damping:40 }}
       />
      )}
     </button>
    ))}

   </div>

   {(()=>{
    const Card = activeTab.disabled ? motion.div : motion.button
    const reading =
     active === "extra" ? L?.extras?.[0] :
     active === "primeira" ? L?.primeiraLeitura?.[0] :
     active === "segunda" ? L?.segundaLeitura?.[0] :
     active === "salmo" ? L?.salmo?.[0] :
     L?.evangelho?.[0]
    /*
    O cartão (caixa com borda) fica PARADO; só o conteúdo faz a transição. Antes, o cartão inteiro era remontado
    a cada aba (key) e deslizava 28px com a CSS `transition: transform` ainda ligada nele: as duas animações
    disputavam o mesmo `transform` e o cartão dava uma "travadinha" e voltava ao lugar. Agora: sem transition CSS
    de transform no cartão, o toque vira `whileTap` do motion, e o conteúdo só troca com um fade curto.
    */
    return(
     <Card
      className={h.card}
      key={activeTab.disabled ? "off" : "on"}
      {...(activeTab.disabled ? {} : {
       type:"button" as const,
       onClick:()=>openModal(active),
       whileTap: reduce ? undefined : { scale:0.985 },
       "aria-label":`Ler ${activeTab.label}`
      })}
     >
      <motion.div
       key={active}
       initial={reduce ? false : { opacity:0, x:dir*10 }}
       animate={{ opacity:1, x:0 }}
       transition={{ duration:0.22, ease:[0.16,1,0.3,1] }}
      >
       {activeTab.disabled ? (
        <p className={h.cardOff}>Não há {activeTab.label.toLowerCase()} hoje — só aos domingos e solenidades.</p>
       ) : (
        <div className={h.cardTop}>
         <span className={h.cardId}>
          <span className={`o-eb ${h.cardEb}`}>{activeTab.label}</span>
          <span className={`o-dp ${h.cardRef}`}>{activeTab.ref || "Abrir"}</span>
          {reading?.titulo && reading.titulo.trim().toLowerCase() !== activeTab.label.toLowerCase() && (
           <span className={h.cardBook}>{reading.titulo}</span>
          )}
         </span>
         <span className={`${h.readBtn} o-press`} aria-hidden="true">
          Ler<ArrowRight size={16}/>
         </span>
        </div>
       )}
      </motion.div>
     </Card>
    )
   })()}

   <button
    className={`${h.mass} o-press`}
    aria-label="Ler a Missa completa"
    onClick={()=>{
     if(!isLoggedIn()){
      setShowGate(true)
      return
     }
     navigate("/oratio/liturgia-completa")
    }}
   >
    <span className={h.massIcon}><OIcon name="lit" size={20} gold="currentColor"/></span>
    <span className={h.massText}>
     <span className={`o-eb ${h.massEb}`}>Do início ao fim</span>
     <span className={`o-dp ${h.massTitle}`}>Missa completa do dia</span>
    </span>
    <span className={h.massGo}><ArrowRight size={20}/></span>
   </button>

   {/* SELECTOR */}

   {selector && createPortal(

    <div
     className={styles.modalOverlay}
     onClick={()=>
      setSelector(null)
     }
    >

     <div
      className={styles.modal}
      onClick={(e)=>
       e.stopPropagation()
      }
     >

      <h2 className={styles.modalTitle}>
       Escolha a leitura
      </h2>

      <div
       className={styles.selectorList}
      >

       {selector.map((item,index)=>(

        <button
         key={index}
         className={styles.selectorButton}
         onClick={()=>{

          setSelector(null)

          setTimeout(()=>{

           setModal({
            ...item,
            tipoLeitura:
            currentType || undefined
           })

          },0)

         }}
        >

         {item.tipo && (

          <span className={styles.selectorType}>
           {item.tipo}
          </span>

         )}

         <strong>
          {item.titulo ||
           `Leitura ${index + 1}`}
         </strong>

         {item.referencia && (

          <span className={styles.selectorRef}>
           {item.referencia}
          </span>

         )}

        </button>

       ))}

      </div>

      <button
       className={styles.closeButton}
       onClick={()=>
        setSelector(null)
       }
      >

       Fechar

      </button>

     </div>

    </div>,

    document.body

   )}

   {/* MODAL (folha de leitura) */}

   {modal && createPortal(

    <div className={h.readerOverlay} onClick={()=>setModal(null)}>

     <div
      className={h.reader}
      role="dialog"
      aria-modal="true"
      aria-label={modal.titulo || modal.referencia || "Leitura"}
      onClick={(e)=>e.stopPropagation()}
     >

      <header className={h.readerHead}>

       <span className={h.readerRingA} aria-hidden="true"/>

       {modal.tipoLeitura && (
        <span className={`o-eb ${h.readerEb}`}>{TIPO_LABEL[modal.tipoLeitura] || "Leitura"}</span>
       )}

       <h2 className={`o-dp ${h.readerTitle}`}>
        {modal.titulo || modal.referencia}
       </h2>

       {/* só mostra a referência separada quando o título é outro texto (senão repetia "Sl 71(72)" duas vezes) */}
       {modal.referencia && modal.referencia !== (modal.titulo || modal.referencia) && (
        <p className={h.readerRef}>{modal.referencia}</p>
       )}

      </header>

      <div className={h.readerBody}>

       {modal.tipoLeitura &&
        modal.texto !== "Hoje não há leitura disponível" && (

         <div className={h.readerShare}>
          <ShareReadingButton
           label={TIPO_LABEL[modal.tipoLeitura] || "Leitura"}
           buildText={()=>
            buildQuickReadingShareText(
             TIPO_LABEL[modal.tipoLeitura!] || "Leitura",
             modal,
             getRespostaFinal(modal.tipoLeitura),
             `${window.location.origin}/oratio/home?leitura=${encodeURIComponent(modal.tipoLeitura!)}${dateOffset ? `&offset=${encodeURIComponent(String(dateOffset))}` : ""}`
            )
           }
          />
         </div>

        )}

       {modal.refrao && (
        <p className={h.readerRefrao}>{modal.refrao}</p>
       )}

       <div className={`${styles.modalText} ${h.readerText}`}>
        {modal.tipoLeitura === "salmo" && splitStanzas(modal.texto || "").length > 0
         ? splitStanzas(modal.texto || "").map((linhas,i)=>(
          <div key={i} className={h.readerStanza}>
           <p className={h.readerStanzaText}>
            {linhas.map((linha,j)=>(
             <span key={j} className={h.readerStanzaLine}>{formatVerses(linha, false)}</span>
            ))}
           </p>
          </div>
         ))
         : modal.tipoLeitura === "salmo"
         ? formatVerses(modal.texto || "")
         : splitParagraphs(modal.texto || "").map((par,i)=>(
          <p key={i} className={h.readerPara}>{formatVerses(par, i === 0)}</p>
         ))}
       </div>

       {(() => {

        const resposta = getRespostaFinal(modal.tipoLeitura)

        if(!resposta) return null

        return(
         <div className={h.readerResponse}>
          <p><strong>P.</strong> {resposta.padre}</p>
          <p className={h.readerAmen}><strong>R.</strong> {resposta.assembleia}</p>
         </div>
        )

       })()}

      </div>

      <footer className={h.readerFoot}>
       <button className={h.readerClose} onClick={()=>setModal(null)}>
        Fechar
       </button>
      </footer>

     </div>

    </div>,

    document.body

   )}

   <GuestGateModal
    open={showGate}
    message="Crie uma conta para ler a Missa completa do dia."
    onClose={()=>setShowGate(false)}
   />

  </>

 )

}
