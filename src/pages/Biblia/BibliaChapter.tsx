import { useParams,useNavigate,useSearchParams } from "react-router-dom"
import useBackOrHome from "../../hooks/useBackOrHome"
import { useState,useRef,useEffect,useCallback } from "react"
import { createPortal } from "react-dom"

import {
 ChevronLeft,
 ChevronRight,
 Search,
 BookOpen,
 Type,
 SlidersHorizontal,
 Pencil,
 Bookmark,
 MoreHorizontal,
 NotebookPen,
 BookMarked,
 Languages
} from "lucide-react"
import { motion, useReducedMotion } from "motion/react"

import { getChapter }
from "../../services/bibliaService"

import { saveReadingProgress }
from "../../services/readingProgressService"

import {
 getChapterMarks,
 upsertMark,
 isDeleted,
 type BibleMark,
 type HighlightColor
} from "../../services/bibleMarksService"

import { isLoggedIn }
from "../../utils/auth"

import { useReadingPrefs, FONT_MIN, FONT_MAX, FONT_STEP, type ReadingTheme }
from "../../hooks/useReadingPrefs"

import ReadingPanel
from "../../components/ReadingPanel/ReadingPanel"

import VerseActionSheet
from "../../components/VerseActionSheet/VerseActionSheet"
import LatimSheet from "../../components/LatimSheet/LatimSheet"
import { loadLatim, getCapitulo, infoCapitulo, type LatimData } from "../../services/bibliaLatimService"

import VerseNoteEditor
from "../../components/VerseNoteEditor/VerseNoteEditor"

import AddToCollectionSheet
from "../../components/AddToCollectionSheet/AddToCollectionSheet"

import GuestGateModal
from "../../components/GuestGateModal/GuestGateModal"


import ShareReadingButton
from "../../components/ShareReadingButton/ShareReadingButton"

import { buildBibleChapterShareText }
from "../../utils/bibleShareText"

import styles
from "./BibliaChapter.module.css"

interface Verse { versiculo:number; texto:string }

// toast simples, opcionalmente com um atalho (ex.: "Ver" → Minha Bíblia,
// já filtrada no livro/aba do que acabou de ser marcado)
interface Toast { text:string; action?: { label:string; onClick:()=>void } }

const GATE_MSG = "Crie uma conta para grifar, favoritar e anotar versículos."

const THEME_DOTS: { value:ReadingTheme; label:string }[] = [
 { value:"claro",  label:"claro" },
 { value:"sepia",  label:"sépia" },
 { value:"escuro", label:"escuro" }
]

const DOCK_COLORS: { value:HighlightColor; label:string }[] = [
 { value:"amber", label:"amarelo" },
 { value:"green", label:"verde" },
 { value:"pink",  label:"rosa" },
 { value:"blue",  label:"azul" }
]

type ModoLeitura = "pt" | "la"
const MODO_KEY = "bibliaLatimModo" // preferência de aparelho; em KEEP_ON_LOGOUT (api.ts)
const MODOS: { value: ModoLeitura; label: string }[] = [
 { value:"pt",  label:"Português" },
 { value:"la",  label:"Latim" },
]
function lerModo(): ModoLeitura {
 try {
  const v = localStorage.getItem(MODO_KEY)
  return v === "la" ? "la" : "pt"
 } catch { return "pt" }
}

export default function BibliaChapter(){

 const { book,chapter } = useParams()
 const [searchParams]   = useSearchParams()
 const navigate         = useNavigate()
 const goBack           = useBackOrHome(`/oratio/biblia/${book ?? ""}`)

 const targetVerse = Number(searchParams.get("verse")) || 0

 const capitulo =
  getChapter(book!,Number(chapter))

 const chapterNum = Number(chapter)

 const [search,setSearch] = useState("")

 const [panelOpen,setPanelOpen] = useState(false)

 const { prefs, update, lineHeight, fontFamily } = useReadingPrefs()

 /* marcações do capítulo (grifo / favorito / nota), por número de versículo */
 const [marks,setMarks] = useState<Record<number,BibleMark>>({})

 const reduce = useReducedMotion()
 const [selected,setSelected] = useState<number | null>(null)
 const hasPrev = chapterNum > 1
 const hasNext = !!getChapter(book!, chapterNum + 1)

 const [sheetVerse,setSheetVerse] = useState<number | null>(null)
 const [latimVerse,setLatimVerse] = useState<number | null>(null)
 const [modo,setModoState] = useState<ModoLeitura>(lerModo)
 const [latimData,setLatimData] = useState<LatimData | null>(null)
 const [latimErro,setLatimErro] = useState(false)
 const [latimTentativa,setLatimTentativa] = useState(0)
 const setModo = (m:ModoLeitura)=>{
  setModoState(m)
  try { localStorage.setItem(MODO_KEY, m) } catch { /* sem storage: só não lembra */ }
 }
 /* o latim só baixa quando alguém pede (não entra no bundle) */
 useEffect(()=>{
  if(modo === "pt" || latimData) return
  let vivo = true
  loadLatim()
   .then(d=>{ if(vivo){ setLatimData(d); setLatimErro(false) } })
   .catch(()=>{ if(vivo) setLatimErro(true) })
  return ()=>{ vivo = false }
 },[modo,latimData,latimTentativa])
 const [noteVerse,setNoteVerse]   = useState<number | null>(null)
 const [collVerse,setCollVerse]   = useState<number | null>(null)
 const [noteSaving,setNoteSaving] = useState(false)
 const [toast,setToast]           = useState<Toast | null>(null)
 const [gateMsg,setGateMsg]       = useState<string | null>(null)

 const verseRefs =
  useRef<Record<number,HTMLParagraphElement | null>>({})

 /* scroll to top apenas quando não tem versículo alvo */
 useEffect(()=>{
  setSelected(null)
  if(!targetVerse){
   window.scrollTo({ top:0, behavior:"instant" })
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[book,chapter])

 /* salva "onde parou" na Bíblia (best-effort) — alimenta a seção
    "Para você hoje" da Home. Só grava capítulo válido e só quem tem conta. */
 useEffect(()=>{
  if(!book || !chapter || !capitulo) return
  const reference = `${encodeURIComponent(book)}/${encodeURIComponent(chapter)}`
  saveReadingProgress("BIBLE", reference, `${book} ${chapter}`)
 },[book,chapter,capitulo])

 /* carrega as marcações do capítulo (silencioso — leitura nunca depende disso) */
 useEffect(()=>{
  if(!book || !capitulo) return
  let alive = true
  getChapterMarks(book, chapterNum).then((list)=>{
   if(!alive) return
   const map:Record<number,BibleMark> = {}
   for(const m of list) map[m.verse] = m
   setMarks(map)
  })
  return ()=>{ alive = false }
 },[book,chapterNum,capitulo])

 /* auto-dismiss do toast */
 useEffect(()=>{
  if(!toast) return
  const t = setTimeout(()=>setToast(null), 3200)
  return ()=>clearTimeout(t)
 },[toast])

 /* auto-scroll + highlight para o versículo vindo da busca */
 useEffect(()=>{
  if(!targetVerse) return

  const timer = setTimeout(()=>{

   const el = verseRefs.current[targetVerse]
   if(!el) return

   el.scrollIntoView({ behavior:"smooth", block:"center" })
   el.classList.add(styles.highlight)

   setTimeout(()=>{
    el.classList.remove(styles.highlight)
   }, 2500)

  }, 250) // aguarda o DOM renderizar

  return ()=> clearTimeout(timer)

 },[targetVerse])

 function goToVerse(){

  if(!search) return

  const verseNumber =
   Number(search)

  if(isNaN(verseNumber)) return

  const element =
   verseRefs.current[verseNumber]

  if(!element) return

  element.scrollIntoView({
   behavior:"smooth",
   block:"center"
  })

  element.classList.add(styles.highlight)

  setTimeout(()=>{
   element.classList.remove(styles.highlight)
  },2200)

 }

 const buildReference = useCallback(
  (verseNum:number)=>`${book} ${chapter},${verseNum}`,
  [book,chapter]
 )

 // vai junto sempre que se navega daqui pra Minha Bíblia (ícone do topo ou
 // atalho "Ver" do toast) — é o que deixa Minha Bíblia oferecer "Voltar
 // para <livro> <capítulo>"
 const readingState = { readingBook: book, readingChapter: chapterNum }

 /*
  Aplica um patch (grifo / favorito / nota) num versículo de forma
  otimista e persiste no backend. Em erro, desfaz e avisa.
  Retorna se deu certo (o editor de nota usa pra saber se fecha).
 */
 const applyMark = useCallback(async (
  verseNum:number,
  patch:{ highlighted?:boolean; highlightColor?:HighlightColor; favorite?:boolean; note?:string }
 ):Promise<boolean>=>{

  if(!isLoggedIn()){
   setGateMsg("Crie uma conta para grifar, favoritar e anotar versículos.")
   return false
  }

  const verse = capitulo?.versiculos.find((v:Verse)=>v.versiculo === verseNum)
  if(!verse) return false

  const reference = buildReference(verseNum)
  const prev = marks[verseNum]

  const nextNote =
   patch.note !== undefined
    ? (patch.note.trim() || null)
    : (prev?.note ?? null)

  const nextHighlighted =
   patch.highlighted ?? (patch.highlightColor ? true : (prev?.highlighted ?? false))

  const optimistic:BibleMark = {
   id: prev?.id ?? `tmp-${verseNum}`,
   book: book!,
   chapter: chapterNum,
   verse: verseNum,
   reference,
   text: verse.texto,
   highlighted: nextHighlighted,
   highlightColor: nextHighlighted
    ? (patch.highlightColor ?? prev?.highlightColor ?? "amber")
    : null,
   favorite: patch.favorite ?? prev?.favorite ?? false,
   note: nextNote,
   createdAt: prev?.createdAt ?? new Date().toISOString(),
   updatedAt: new Date().toISOString()
  }

  setMarks((m)=>{
   const next = { ...m }
   if(!optimistic.highlighted && !optimistic.favorite && !optimistic.note){
    delete next[verseNum]
   }else{
    next[verseNum] = optimistic
   }
   return next
  })

  try{
   const result = await upsertMark({
    book: book!,
    chapter: chapterNum,
    verse: verseNum,
    reference,
    text: verse.texto,
    ...patch
   })

   setMarks((m)=>{
    const next = { ...m }
    if(isDeleted(result)) delete next[verseNum]
    else next[verseNum] = result
    return next
   })

   return true

  }catch{
   setMarks((m)=>{
    const next = { ...m }
    if(prev) next[verseNum] = prev
    else delete next[verseNum]
    return next
   })
   setToast({ text:"Não foi possível salvar. Tente de novo." })
   return false
  }

 },[book,chapter,chapterNum,capitulo,marks,buildReference])

 function goChapter(n:number){
  navigate(`/oratio/biblia/${encodeURIComponent(book!)}/${n}`, { replace: true })
 }

 /* as ações da barra flutuante valem para o versículo selecionado */
 function withSelected(fn:(verse:number)=>void, paraQue = "marcá-lo"){
  if(selected === null){
   setToast({ text:`Toque num versículo para ${paraQue}.` })
   return
  }
  fn(selected)
 }

 function openSheet(verseNum:number){
  if(!isLoggedIn()){
   setGateMsg(GATE_MSG)
   return
  }
  setSheetVerse(verseNum)
 }

 async function toggleFavoriteQuick(verseNum:number){
  const current = !!marks[verseNum]?.favorite
  await applyMark(verseNum, { favorite: !current })
 }

 async function saveNote(note:string){
  if(noteVerse === null) return
  setNoteSaving(true)
  const ok = await applyMark(noteVerse, { note })
  setNoteSaving(false)
  if(ok){
   setNoteVerse(null)
   if(note.trim()){
    setToast({
     text:"Anotação salva",
     action:{ label:"Ver", onClick:()=>navigate(minhaBibliaLink("anotacoes"), { state: readingState }) }
    })
   }
  }
 }

 async function deleteNote(){
  if(noteVerse === null) return
  setNoteSaving(true)
  const ok = await applyMark(noteVerse, { note: "" })
  setNoteSaving(false)
  if(ok) setNoteVerse(null)
 }

 // link de atalho pro toast: pousa direto na aba/livro/capítulo do que
 // acabou de ser marcado (3º nível), em vez de a pessoa ter que navegar
 // até "Minha Bíblia" e achar o livro e o capítulo de novo
 function minhaBibliaLink(tab:"grifados"|"anotacoes"){
  return `/oratio/biblia/minha?tab=${tab}&book=${encodeURIComponent(book!)}&chapter=${chapterNum}`
 }

 if(!capitulo){

  return(
   <div className={styles.notFound}>
    Capítulo não encontrado
   </div>
  )

 }

 const selectedMark = selected !== null ? marks[selected] : undefined
 const sheetMark = sheetVerse !== null ? marks[sheetVerse] : undefined
 const noteMark  = noteVerse  !== null ? marks[noteVerse]  : undefined

 /* modo latim / comparar */
 const infoLatim = modo !== "pt" ? infoCapitulo(book!, chapterNum) : null
 const latimOk   = modo !== "pt" && !!latimData && !!infoLatim
 const alinhado  = latimOk && !!infoLatim?.mesmaNumeracao
 const latCap    = latimOk ? getCapitulo(latimData!, book!, chapterNum) : null
 const carregandoLatim = modo !== "pt" && !latimData && !latimErro
 const capituloAparte  = latimOk && !alinhado   // numeração diferente: mostra o capítulo da Vulgata inteiro
 const listaPt = modo === "pt" || alinhado

 return(

  <div className={`${styles.container} page-enter`}>

   <div className={styles.glow}></div>

   {/* BARRA DE TOPO */}

   <div className={styles.topBar}>

    <button
      className={styles.backButton}
      onClick={goBack}
    >
      <ChevronLeft size={18}/>
      Voltar
    </button>

    <span className={styles.topTitle}>
      <BookOpen size={18}/>
      {book}
    </span>

    {/* atalho pra Minha Bíblia — leva o livro/capítulo atual no state,
        pra Minha Bíblia poder oferecer "Voltar para X Y". */}
    <button
      className={styles.minhaBibliaLink}
      onClick={()=>navigate("/oratio/biblia/minha", { state: readingState })}
    >
      <BookMarked size={17}/>
      Minha Bíblia
    </button>

   </div>

   {/* FERRAMENTAS DE LEITURA */}

   <div className={styles.tools}>

    <button
      className={styles.toolPill}
      onClick={()=>goChapter(chapterNum - 1)}
      disabled={!hasPrev}
    >
      <ChevronLeft size={16}/>
      Anterior
    </button>

    <div className={styles.toolPill}>
      <Type size={15}/>
      <button
        className={styles.toolIcon}
        aria-label="Diminuir letra"
        onClick={()=>update({ fontSize: Math.max(FONT_MIN, prefs.fontSize - FONT_STEP) })}
      >A−</button>
      <button
        className={styles.toolIcon}
        aria-label="Aumentar letra"
        onClick={()=>update({ fontSize: Math.min(FONT_MAX, prefs.fontSize + FONT_STEP) })}
      >A+</button>
    </div>

    <div className={styles.toolPill} role="group" aria-label="Fundo da leitura">
      {THEME_DOTS.map((t)=>(
        <button
          key={t.value}
          className={`${styles.themeDot} ${prefs.theme === t.value ? styles.themeDotOn : ""}`}
          data-dot={t.value}
          aria-label={`Fundo ${t.label}`}
          aria-pressed={prefs.theme === t.value}
          onClick={()=>update({ theme: t.value })}
        />
      ))}
    </div>

    <button
      className={styles.toolPill}
      onClick={()=>setPanelOpen(true)}
      aria-label="Ajustes de leitura"
    >
      <SlidersHorizontal size={15}/>
    </button>

    <form
      className={styles.toolPill}
      onSubmit={(e)=>{ e.preventDefault(); goToVerse() }}
    >
      <Search size={15}/>
      <input
        type="text"
        inputMode="numeric"
        placeholder="Versículo"
        aria-label="Número do versículo"
        value={search}
        onChange={(e)=>setSearch(e.target.value)}
        className={styles.toolInput}
      />
      <button type="submit" className={styles.toolIcon}>Ir</button>
    </form>

    <button
      className={styles.toolPill}
      onClick={()=>goChapter(chapterNum + 1)}
      disabled={!hasNext}
    >
      Próximo
      <ChevronRight size={16}/>
    </button>

   </div>

   {/* TEXTO */}

   <motion.div
     key={`${book}-${chapter}`}
     className={styles.textCard}
     data-reading-theme={prefs.theme}
     data-reading-width={prefs.width}
     initial={reduce ? false : { opacity:0, y:18 }}
     animate={{ opacity:1, y:0 }}
     transition={{ duration:.5, ease:[.16,1,.3,1] }}
     style={{
       "--reading-font": `${prefs.fontSize}px`,
       "--reading-line": String(lineHeight),
       "--reading-family": fontFamily
     } as React.CSSProperties}
   >

    <div className={styles.chapterHeader}>
      <span className={styles.eyebrow}>{book}</span>
      <h1 className={styles.chapterTitle}>Capítulo {chapter}</h1>
      <span className={styles.rule} />
    </div>

    <div className={styles.modoBar} role="tablist" aria-label="Idioma de leitura">
      {MODOS.map(m=>(
        <button
          key={m.value}
          type="button"
          role="tab"
          aria-selected={modo === m.value}
          className={`${styles.modoBtn} ${modo === m.value ? styles.modoBtnOn : ""}`}
          onClick={()=>setModo(m.value)}
        >
          {modo === m.value && (
            <motion.span layoutId="biblia-modo" className={styles.modoPill} transition={reduce ? { duration:0 } : { type:"spring", stiffness:420, damping:36 }} />
          )}
          <span className={styles.modoLabel}>{m.label}</span>
        </button>
      ))}
    </div>

    {carregandoLatim && (
      <div className={styles.latimLoad} role="status" aria-live="polite">
        <span className={styles.latimCruz} aria-hidden="true">✠</span>
        <span>Abrindo o latim…</span>
      </div>
    )}

    {modo !== "pt" && latimErro && !latimData && (
      <div className={styles.latimErro} role="alert">
        <p>Não consegui abrir o latim agora. Ele precisa ser baixado uma vez (depois funciona offline).</p>
        <button type="button" className={styles.latimRetry} onClick={()=>{ setLatimErro(false); setLatimTentativa(t=>t+1) }}>Tentar de novo</button>
      </div>
    )}

    {capituloAparte && (
      <div className={styles.latimAviso} role="note">
        {infoLatim?.semCapitulo
          ? `Este capítulo não existe com este número na Vulgata: nela, ${book} tem ${infoLatim.capitulosVulgata} capítulos. A numeração dos livros difere entre a Bíblia em português e a latina.`
          : `A numeração deste capítulo é diferente da Bíblia em português. Abaixo está o capítulo ${chapterNum} da Vulgata, inteiro.`}
      </div>
    )}

    {capituloAparte && latCap && (
      <div key={`${modo}-aparte`} className={styles.aparte}>
        {latCap.map(v=>(
          <p key={v.numero} className={styles.verse} style={{ cursor:"default" }}>
            <span className={styles.number}>{v.numero}</span>
            <span lang="la">{v.latim}</span>
          </p>
        ))}
      </div>
    )}

    {listaPt && !carregandoLatim && !(modo !== "pt" && !latimOk) && capitulo.versiculos.map((v:Verse)=>{

      const mark = marks[v.versiculo]
      const lv = alinhado ? latCap?.[v.versiculo - 1] : undefined
      const isSel = selected === v.versiculo

      return(

        <p
          key={v.versiculo}
          ref={(el)=>{
            verseRefs.current[v.versiculo] = el
          }}
          className={`${styles.verse} ${isSel ? styles.verseSel : ""}`}
          aria-selected={isSel}
          onClick={()=>setSelected(isSel ? null : v.versiculo)}
        >

          <span className={styles.number}>{v.versiculo}</span>
          <span
            className={mark?.highlighted ? styles.hl : undefined}
            data-hl-color={mark?.highlighted ? (mark.highlightColor ?? "amber") : undefined}
          >
            {modo === "la" && lv ? <span lang="la">{lv.latim}</span> : v.texto}
          </span>

          {mark?.favorite && (
            <Bookmark size={13} fill="currentColor" className={styles.favFlag} aria-label="Versículo favoritado" />
          )}

          {mark?.note && (
            <NotebookPen
              size={14}
              className={styles.noteFlag}
              onClick={(e)=>{ e.stopPropagation(); setNoteVerse(v.versiculo) }}
            />
          )}

        </p>

      )

    })}

   </motion.div>

   {/* BARRA FLUTUANTE: age no versículo selecionado */}

   <motion.div
     className={styles.dock}
     role="toolbar"
     aria-label="Ações do versículo"
     initial={reduce ? false : { opacity:0, y:30 }}
     animate={{ opacity:1, y:0 }}
     transition={{ duration:.5, delay:.25, ease:[.16,1,.3,1] }}
   >
     <button
       className={styles.dockBtn}
       aria-label="Anotar versículo"
       onClick={()=>withSelected((v)=>{ if(isLoggedIn()) setNoteVerse(v); else setGateMsg(GATE_MSG) }, "anotá-lo")}
     ><Pencil size={17}/></button>

     <button
       className={`${styles.dockBtn} ${selectedMark?.favorite ? styles.dockBtnOn : ""}`}
       aria-label={selectedMark?.favorite ? "Desfavoritar versículo" : "Favoritar versículo"}
       onClick={()=>withSelected((v)=>toggleFavoriteQuick(v), "favoritá-lo")}
     ><Bookmark size={17} fill={selectedMark?.favorite ? "currentColor" : "none"}/></button>

     <ShareReadingButton
       compact
       label={`${book} ${chapter}`}
       buildText={()=>
        buildBibleChapterShareText(
         book!,
         chapter!,
         `${window.location.origin}/oratio/biblia/${encodeURIComponent(book!)}/${encodeURIComponent(chapter!)}`
        )
       }
     />

     <button
       className={styles.dockBtn}
       aria-label="Ver em latim"
       onClick={()=>withSelected((v)=>setLatimVerse(v), "ver em latim")}
     ><Languages size={17}/></button>

     <button
       className={styles.dockBtn}
       aria-label="Mais ações do versículo"
       onClick={()=>withSelected((v)=>openSheet(v), "ver mais opções")}
     ><MoreHorizontal size={17}/></button>

     <span className={styles.dockSep} />

     {DOCK_COLORS.map((c)=>(
       <button
         key={c.value}
         className={`${styles.dockColor} ${selectedMark?.highlighted && selectedMark.highlightColor === c.value ? styles.dockColorOn : ""}`}
         data-c={c.value}
         aria-label={`Grifar de ${c.label}`}
         onClick={()=>withSelected((v)=>{
           const same = selectedMark?.highlighted && selectedMark.highlightColor === c.value
           applyMark(v, same ? { highlighted:false } : { highlighted:true, highlightColor:c.value }).then((ok)=>{
             if(ok && !same){
               setToast({
                 text:"Grifo salvo",
                 action:{ label:"Ver", onClick:()=>navigate(minhaBibliaLink("grifados"), { state: readingState }) }
               })
             }
           })
         })}
       />
     ))}
   </motion.div>

   <div className={styles.pageSpacer}></div>

   <ReadingPanel
     open={panelOpen}
     onClose={()=>setPanelOpen(false)}
     prefs={prefs}
     update={update}
   />

   <LatimSheet
     open={latimVerse !== null}
     onClose={()=>setLatimVerse(null)}
     livro={book!}
     capitulo={chapterNum}
     versiculo={latimVerse ?? 1}
     textoAve={latimVerse !== null ? (capitulo.versiculos.find((v:Verse)=>v.versiculo === latimVerse)?.texto ?? "") : ""}
     theme={prefs.theme}
   />

   <VerseActionSheet
     open={sheetVerse !== null}
     onClose={()=>setSheetVerse(null)}
     reference={sheetVerse !== null ? buildReference(sheetVerse) : ""}
     text={sheetVerse !== null ? (capitulo.versiculos.find((v:Verse)=>v.versiculo === sheetVerse)?.texto ?? "") : ""}
     mark={sheetMark}
     onSetHighlight={(color)=>{
       if(sheetVerse === null) return
       applyMark(
         sheetVerse,
         color ? { highlighted:true, highlightColor:color } : { highlighted:false }
       ).then((ok)=>{
         if(ok && color){
           setToast({
             text:"Grifo salvo",
             action:{ label:"Ver", onClick:()=>navigate(minhaBibliaLink("grifados"), { state: readingState }) }
           })
         }
       })
       setSheetVerse(null)
     }}
     onToggleFavorite={()=>{
       if(sheetVerse === null) return
       applyMark(sheetVerse, { favorite: !sheetMark?.favorite })
       setSheetVerse(null)
     }}
     onEditNote={()=>{
       const v = sheetVerse
       setSheetVerse(null)
       setNoteVerse(v)
     }}
     onAddToCollection={()=>{
       const v = sheetVerse
       setSheetVerse(null)
       setCollVerse(v)
     }}
     onAskVox={()=>{
       if(sheetVerse === null) return
       const text = capitulo.versiculos.find((v:Verse)=>v.versiculo === sheetVerse)?.texto ?? ""
       const ref = buildReference(sheetVerse)
       setSheetVerse(null)
       navigate("/oratio/vox", {
         state: { draft: `${ref} — "${text}"\n\nO que este versículo quer me dizer?` }
       })
     }}
   />

   <AddToCollectionSheet
     open={collVerse !== null}
     onClose={()=>setCollVerse(null)}
     reference={collVerse !== null ? buildReference(collVerse) : ""}
     item={
       collVerse !== null
        ? (()=>{
            const vv = capitulo.versiculos.find((v:Verse)=>v.versiculo === collVerse)
            return vv
             ? {
                 book: book!,
                 chapter: chapterNum,
                 verse: collVerse,
                 reference: buildReference(collVerse),
                 text: vv.texto
               }
             : null
          })()
        : null
     }
     onDone={(msg)=>setToast({ text:msg })}
   />

   <VerseNoteEditor
     open={noteVerse !== null}
     reference={noteVerse !== null ? buildReference(noteVerse) : ""}
     initialNote={noteMark?.note ?? ""}
     saving={noteSaving}
     onClose={()=>setNoteVerse(null)}
     onSave={saveNote}
     onDelete={deleteNote}
   />

   <GuestGateModal
     open={gateMsg !== null}
     message={gateMsg || ""}
     onClose={()=>setGateMsg(null)}
   />

   {toast && createPortal(
     <div className={styles.toast}>
       <span>{toast.text}</span>
       {toast.action && (
         <button
           className={styles.toastAction}
           onClick={()=>{ toast.action!.onClick(); setToast(null) }}
         >
           {toast.action.label}
         </button>
       )}
     </div>,
     document.body
   )}

  </div>

 )

}
