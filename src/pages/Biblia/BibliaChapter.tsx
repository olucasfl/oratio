import { useParams,useNavigate,useSearchParams } from "react-router-dom"
import ChapterPager from "./ChapterPager"
import useBackOrHome from "../../hooks/useBackOrHome"
import { useState,useRef,useEffect,useLayoutEffect,useCallback } from "react"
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
 X,
 CheckCheck,
 Languages
} from "lucide-react"
import { motion, useReducedMotion, AnimatePresence } from "motion/react"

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
import { loadLatim, getCapitulo, infoCapitulo, CREDITO_CURTO, type LatimData } from "../../services/bibliaLatimService"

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

type ModoLeitura = "pt" | "la" | "fiel"
/** sem versículo selecionado, a barra esmaece depois de tanto tempo parado */
const IDLE_MS = 2000
/** marcas feitas na numeração da Vulgata (capítulos em que ela difere da Ave-Maria) */
const VUL_TAG = " (Vulgata)"
const MODO_KEY = "bibliaLatimModo" // preferência de aparelho; em KEEP_ON_LOGOUT (api.ts)
const MODOS: { value: ModoLeitura; label: string }[] = [
 { value:"pt",  label:"Português" },
 { value:"la",  label:"Latim" },
 { value:"fiel", label:"Fiel ao latim" },
]
const FONTE_BADGE: Record<ModoLeitura,string> = {
 pt:   "Tradução Ave-Maria",
 la:   "Vulgata Clementina · texto em latim",
 fiel: "Tradução do Pe. António Pereira de Figueiredo, feita a partir da Vulgata",
}
function lerModo(): ModoLeitura {
 try {
  const v = localStorage.getItem(MODO_KEY)
  return v === "la" || v === "fiel" ? v : "pt"
 } catch { return "pt" }
}

export default function BibliaChapter(){

 const { book,chapter } = useParams()
 const [searchParams]   = useSearchParams()
 const navigate         = useNavigate()
 const goBack           = useBackOrHome(`/oratio/biblia/${book ?? ""}`)

 /* ?verse=6 ou ?verse=3-7 (faixa, vinda de um link do Vox): rola até o primeiro e destaca todos */
 const verseParam = searchParams.get("verse") ?? ""
 const [targetVerse, targetEnd] = (() => {
  const m = verseParam.match(/^(\d{1,3})(?:-(\d{1,3}))?$/)
  if(!m) return [0, 0] as const
  const de = Number(m[1])
  const ate = m[2] ? Number(m[2]) : de
  return [de, ate > de ? ate : de] as const
 })()

 const capitulo =
  getChapter(book!,Number(chapter))

 const chapterNum = Number(chapter)

 const [search,setSearch] = useState("")

 const [panelOpen,setPanelOpen] = useState(false)

 const { prefs, update, lineHeight, fontFamily } = useReadingPrefs()

 /* marcações do capítulo (grifo / favorito / nota), por número de versículo */
 const [marks,setMarks] = useState<Record<number,BibleMark>>({})

 const reduce = useReducedMotion()
 const [sel,setSel] = useState<number[]>([])   // versículos selecionados (ordenados)
 /* Barra de ações: com versículo selecionado ela fica FIXA. Sem seleção ela só aparece
    enquanto a pessoa mexe (rolar/tocar) e esmaece devagar depois de IDLE_MS parada. */
 const [mexendo,setMexendo] = useState(false)
 useEffect(()=>{
  let t:ReturnType<typeof setTimeout> | undefined
  const acordar = ()=>{
   setMexendo(true)
   clearTimeout(t)
   t = setTimeout(()=>setMexendo(false), IDLE_MS)
  }
  const ev = ["scroll","touchstart","pointerdown","wheel","keydown"] as const
  ev.forEach(e=>window.addEventListener(e, acordar, { passive:true }))
  return ()=>{
   clearTimeout(t)
   ev.forEach(e=>window.removeEventListener(e, acordar))
  }
 },[])
 const mostrarDock = sel.length > 0 || mexendo
 const toggleSel = (n:number)=>setSel(cur=> cur.includes(n) ? cur.filter(x=>x!==n) : [...cur, n].sort((a,b)=>a-b))
 const hasPrev = chapterNum > 1
 const hasNext = !!getChapter(book!, chapterNum + 1)

 const [sheetVerse,setSheetVerse] = useState<number | null>(null)
 const [modo,setModoState] = useState<ModoLeitura>(lerModo)
 const [latimData,setLatimData] = useState<LatimData | null>(null)
 const [latimErro,setLatimErro] = useState(false)
 const [latimTentativa,setLatimTentativa] = useState(0)
 const modoBarRef = useRef<HTMLDivElement | null>(null)
 const [modoBarFora,setModoBarFora] = useState(false)   // barra do topo fora de vista → mostra o seletor flutuante
 const [modoMenu,setModoMenu] = useState(false)
 /* versículo no topo da tela antes de trocar o idioma, p/ voltar a ele depois */
 const anchorRef = useRef<{ verse:number; top:number } | null>(null)
 const setModo = (m:ModoLeitura)=>{
  if(m !== modo && modoBarFora){
   const nums = Object.keys(verseRefs.current).map(Number).sort((a,b)=>a-b)
   for(const n of nums){
    const el = verseRefs.current[n]
    if(!el) continue
    const r = el.getBoundingClientRect()
    if(r.bottom > 70){ anchorRef.current = { verse:n, top:r.top }; break }
   }
  }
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
 const [noteRange,setNoteRange]   = useState<number[]>([])   // versículos cobertos pela anotação aberta
 const [collVerse,setCollVerse]   = useState<number | null>(null)
 const [noteSaving,setNoteSaving] = useState(false)
 const [toast,setToast]           = useState<Toast | null>(null)
 const [gateMsg,setGateMsg]       = useState<string | null>(null)

 const verseRefs =
  useRef<Record<number,HTMLParagraphElement | null>>({})

 /* o seletor flutuante só existe enquanto a barra de idioma do topo está fora de vista */
 useEffect(()=>{
  const el = modoBarRef.current
  if(!el || typeof IntersectionObserver === "undefined") return
  const io = new IntersectionObserver(([e])=>{
   // "acima da tela" = rolou além dela; abaixo/visível = não precisa do flutuante
   const acima = !e.isIntersecting && e.boundingClientRect.bottom < 0
   setModoBarFora(acima)
   if(!acima) setModoMenu(false)
  }, { threshold:0 })
  io.observe(el)
  return ()=>io.disconnect()
 },[book,chapter])

 /* depois de trocar o idioma (e o texto novo montar), volta pro mesmo versículo */
 useLayoutEffect(()=>{
  const a = anchorRef.current
  if(!a) return
  if(modo !== "pt" && !latimData && !latimErro) return   // latim ainda baixando
  const el = verseRefs.current[a.verse]
  anchorRef.current = null
  if(!el) return
  window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - a.top, behavior:"instant" })
 },[modo,latimData,latimErro])

 /* scroll to top apenas quando não tem versículo alvo */
 useEffect(()=>{
  setSel([])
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

   const els: HTMLElement[] = []
   for(let v = targetVerse; v <= targetEnd; v++){
    const e = verseRefs.current[v]
    if(e) els.push(e)
   }
   if(!els.length) return

   els[0].scrollIntoView({ behavior:"smooth", block:"center" })
   for(const e of els) e.classList.add(styles.highlight)

   setTimeout(()=>{
    for(const e of els) e.classList.remove(styles.highlight)
   }, 2500)

  }, 250) // aguarda o DOM renderizar

  return ()=> clearTimeout(timer)

 },[targetVerse, targetEnd])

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
  patch:{ highlighted?:boolean; highlightColor?:HighlightColor; favorite?:boolean; note?:string },
  /* anotação de vários versículos: a marca fica no 1º, com a referência e o texto do trecho todo */
  snap?:{ reference:string; text:string }
 ):Promise<boolean>=>{

  if(!isLoggedIn()){
   setGateMsg("Crie uma conta para grifar, favoritar e anotar versículos.")
   return false
  }

  const verse = capitulo?.versiculos.find((v:Verse)=>v.versiculo === verseNum)
  if(!verse && !snap) return false

  const reference = snap?.reference ?? buildReference(verseNum)
  const snapText  = snap?.text ?? verse!.texto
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
   text: snapText,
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
    text: snapText,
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

 /* as ações da barra flutuante valem para TODOS os versículos selecionados */
 function withSelected(fn:(verses:number[])=>void, paraQue = "marcá-lo"){
  if(sel.length === 0){
   setToast({ text:`Toque num versículo para ${paraQue}.` })
   return
  }
  fn(sel)
 }

 /* "1-3.5" (trechos seguidos viram intervalo) */
 function rotuloVersiculos(vs:number[]){
  const out:string[] = []
  let i = 0
  while(i < vs.length){
   let j = i
   while(j + 1 < vs.length && vs[j + 1] === vs[j] + 1) j++
   out.push(j > i ? `${vs[i]}-${vs[j]}` : `${vs[i]}`)
   i = j + 1
  }
  return out.join(".")
 }
 const rotuloSel = (vs:number[])=>{
  const tag = emVulgata() ? VUL_TAG : ""
  const ref = `${book} ${chapter},${rotuloVersiculos(vs)}`
  return (ref.length + tag.length > 60 ? `${ref.slice(0,59 - tag.length)}…` : ref) + tag
 }
 const textoSel = (vs:number[])=>
  vs.map(n=>`${n} ${snapDe(n)?.text ?? capitulo?.versiculos.find((v:Verse)=>v.versiculo === n)?.texto ?? ""}`).join(" ").slice(0,4000)

 /* capítulo em que a Vulgata tem outra numeração: o que se vê (e se seleciona) é o latim */
 const emVulgata = ()=> modo !== "pt" && !!latimData && !!infoCapitulo(book!, chapterNum) && !infoCapitulo(book!, chapterNum)!.mesmaNumeracao
 const snapDe = (n:number)=>{
  if(!emVulgata()) return undefined
  const lv = getCapitulo(latimData!, book!, chapterNum)?.find(x=>x.numero === n)
  return { reference:`${book} ${chapter},${n}${VUL_TAG}`, text:(modo === "fiel" && lv?.fiel) ? lv.fiel : (lv?.latim ?? "") }
 }
 /* só mostra a marca da numeração em que ela foi feita */
 const markOf = (n:number)=>{
  const m = marks[n]
  if(!m) return undefined
  return m.reference?.endsWith(VUL_TAG) === emVulgata() ? m : undefined
 }

 function openNote(vs:number[]){
  if(!isLoggedIn()){ setGateMsg(GATE_MSG); return }
  setNoteRange(vs)
  setNoteVerse(vs[0])
 }

 async function grifarSel(vs:number[], cor:HighlightColor){
  const todosIguais = vs.every(n=>markOf(n)?.highlighted && markOf(n)?.highlightColor === cor)
  const oks = await Promise.all(vs.map(n=>applyMark(n, todosIguais ? { highlighted:false } : { highlighted:true, highlightColor:cor }, snapDe(n))))
  if(oks.every(Boolean)) setSel([])   // ação feita: solta a seleção
  if(oks.every(Boolean) && !todosIguais){
   setToast({
    text: vs.length > 1 ? `Grifo salvo em ${vs.length} versículos` : "Grifo salvo",
    action:{ label:"Ver", onClick:()=>navigate(minhaBibliaLink("grifados"), { state: readingState }) }
   })
  }
 }

 function openSheet(verseNum:number){
  if(!isLoggedIn()){
   setGateMsg(GATE_MSG)
   return
  }
  setSheetVerse(verseNum)
 }

 async function toggleFavoriteQuick(vs:number[]){
  const todosFav = vs.every(n=>!!markOf(n)?.favorite)
  const oks = await Promise.all(vs.map(n=>applyMark(n, { favorite: !todosFav }, snapDe(n))))
  if(oks.every(Boolean)) setSel([])   // ação feita: solta a seleção
 }

 async function saveNote(note:string){
  if(noteVerse === null) return
  setNoteSaving(true)
  const ok = noteRange.length > 1
   ? await applyMark(noteRange[0], { note }, { reference: rotuloSel(noteRange), text: textoSel(noteRange) })
   : await applyMark(noteVerse, { note }, snapDe(noteVerse))
  setNoteSaving(false)
  if(ok){
   setNoteVerse(null)
   setSel([])   // anotação salva: solta a seleção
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
  const ok = await applyMark(noteVerse, { note: "" }, snapDe(noteVerse))
  setNoteSaving(false)
  if(ok){ setNoteVerse(null); setSel([]) }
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

 const todosFav = sel.length > 0 && sel.every(n=>!!markOf(n)?.favorite)
 const corUnica = sel.length > 0 && sel.every(n=>markOf(n)?.highlighted && markOf(n)?.highlightColor === markOf(sel[0])?.highlightColor) ? markOf(sel[0])?.highlightColor : undefined
 const sheetMark = sheetVerse !== null ? markOf(sheetVerse) : undefined
 const noteMark  = noteVerse  !== null ? markOf(noteVerse)  : undefined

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

    <span className={`${styles.toolPill} ${styles.toolShare}`}>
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
    </span>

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

    <div ref={modoBarRef} className={styles.modoBar} role="tablist" aria-label="Idioma de leitura">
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

    <div className={styles.fonteWrap} aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={modo}
          className={styles.fonteBadge}
          initial={reduce ? false : { opacity:0, y:6 }}
          animate={{ opacity:1, y:0 }}
          exit={reduce ? { opacity:0 } : { opacity:0, y:-6 }}
          transition={{ duration:.22 }}
        >
          <span className={styles.fonteDot} aria-hidden="true" />
          {FONTE_BADGE[modo]}
        </motion.span>
      </AnimatePresence>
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
          : `A numeração deste capítulo é diferente da Bíblia em português. Abaixo está o capítulo ${chapterNum} da Vulgata, inteiro${modo === "fiel" && latCap && !latCap.some(v=>v.fiel) ? " (a tradução fiel ao latim deste capítulo não tem a mesma numeração, então aparece o latim)" : ""}.`}
      </div>
    )}

    {capituloAparte && latCap && (
      <div key={`${modo}-aparte`} className={styles.aparte}>
        {latCap.map(v=>{
          const mark = markOf(v.numero)
          const isSel = sel.includes(v.numero)
          return (
            <p
              key={v.numero}
              className={`${styles.verse} ${isSel ? styles.verseSel : ""}`}
              aria-selected={isSel}
              onClick={()=>toggleSel(v.numero)}
            >
              <span className={styles.number}>{v.numero}</span>
              <span
                className={mark?.highlighted ? styles.hl : undefined}
                data-hl-color={mark?.highlighted ? (mark.highlightColor ?? "amber") : undefined}
              >
                {modo === "fiel" && v.fiel ? v.fiel : <span lang="la">{v.latim}</span>}
              </span>
              {modo === "fiel" && v.pendente && <span className={styles.confDot} title="Texto em conferência" aria-label="Texto em conferência" />}
              {mark?.favorite && <Bookmark size={13} fill="currentColor" className={styles.favFlag} aria-label="Versículo favoritado" />}
              {mark?.note && <NotebookPen size={14} className={styles.noteFlag} aria-label="Tem anotação" />}
            </p>
          )
        })}
      </div>
    )}

    {listaPt && !carregandoLatim && !(modo !== "pt" && !latimOk) && capitulo.versiculos.map((v:Verse)=>{

      const mark = markOf(v.versiculo)
      const lv = alinhado ? latCap?.[v.versiculo - 1] : undefined
      const isSel = sel.includes(v.versiculo)

      return(

        <p
          key={v.versiculo}
          ref={(el)=>{
            verseRefs.current[v.versiculo] = el
          }}
          className={`${styles.verse} ${isSel ? styles.verseSel : ""}`}
          aria-selected={isSel}
          onClick={()=>toggleSel(v.versiculo)}
        >

          <span className={styles.number}>{v.versiculo}</span>
          <span
            className={mark?.highlighted ? styles.hl : undefined}
            data-hl-color={mark?.highlighted ? (mark.highlightColor ?? "amber") : undefined}
          >
            {modo === "la" && lv ? <span lang="la">{lv.latim}</span> : modo === "fiel" && lv ? (lv.fiel ?? v.texto) : v.texto}
            {modo === "fiel" && lv?.pendente && <span className={styles.confDot} title="Texto em conferência" aria-label="Texto em conferência" />}
          </span>

          {mark?.favorite && (
            <Bookmark size={13} fill="currentColor" className={styles.favFlag} aria-label="Versículo favoritado" />
          )}

          {mark?.note && (
            <NotebookPen
              size={14}
              className={styles.noteFlag}
              onClick={(e)=>{ e.stopPropagation(); setNoteRange([v.versiculo]); setNoteVerse(v.versiculo) }}
            />
          )}

        </p>

      )

    })}

    {modo !== "pt" && latimOk && (
      <p className={styles.credito}>{CREDITO_CURTO}</p>
    )}

    <ChapterPager
      book={book!}
      chapter={chapterNum}
      onGo={(b, n)=>navigate(`/oratio/biblia/${encodeURIComponent(b)}/${n}`, { replace: true })}
    />

   </motion.div>

   {/* BARRA DE SELEÇÃO: aparece quando há versículos escolhidos */}

   <AnimatePresence>
     {sel.length > 0 && (
       <motion.div
         key="selbar"
         className={styles.selBar}
         role="status"
         aria-live="polite"
         initial={reduce ? false : { opacity:0, y:14, scale:.96 }}
         animate={{ opacity:1, y:0, scale:1 }}
         exit={reduce ? { opacity:0 } : { opacity:0, y:10, scale:.96 }}
         transition={{ duration:.28, ease:[.16,1,.3,1] }}
       >
         <span className={styles.selCount}>
           {sel.length === 1 ? "1 versículo" : `${sel.length} versículos`}
         </span>
         <button
           type="button"
           className={styles.selBtn}
           onClick={()=>setSel(emVulgata() ? (getCapitulo(latimData!, book!, chapterNum) ?? []).map(v=>v.numero) : capitulo.versiculos.map((v:Verse)=>v.versiculo))}
           disabled={sel.length === (emVulgata() ? (latCap?.length ?? 0) : capitulo.versiculos.length)}
         >
           <CheckCheck size={14}/> Capítulo todo
         </button>
         <button type="button" className={styles.selBtn} onClick={()=>setSel([])} aria-label="Limpar seleção">
           <X size={14}/> Limpar
         </button>
       </motion.div>
     )}
   </AnimatePresence>

   {/* BARRA FLUTUANTE: só aparece com versículo(s) selecionado(s); leitura limpa no resto */}

   <AnimatePresence>
     {mostrarDock && (
   <motion.div
     className={styles.dock}
     role="toolbar"
     aria-label="Ações do versículo"
     key="dock"
     initial={reduce ? { opacity:0 } : { opacity:0, y:30 }}
     animate={{ opacity:1, y:0 }}
     exit={reduce ? { opacity:0 } : { opacity:0, y:12, transition:{ duration:1, ease:"easeOut" } }}
     transition={{ duration:.25, ease:[.16,1,.3,1] }}
   >
     <button
       className={styles.dockBtn}
       aria-label={sel.length > 1 ? "Anotar versículos" : "Anotar versículo"}
       onClick={()=>withSelected((vs)=>openNote(vs), "anotá-lo")}
     ><Pencil size={17}/></button>

     <button
       className={`${styles.dockBtn} ${todosFav ? styles.dockBtnOn : ""}`}
       aria-label={todosFav ? "Desfavoritar versículo" : "Favoritar versículo"}
       onClick={()=>withSelected((vs)=>toggleFavoriteQuick(vs), "favoritá-lo")}
     ><Bookmark size={17} fill={todosFav ? "currentColor" : "none"}/></button>

     {sel.length <= 1 && !capituloAparte && (
       <button
         className={styles.dockBtn}
         aria-label="Mais ações do versículo"
         onClick={()=>withSelected((vs)=>openSheet(vs[0]), "ver mais opções")}
       ><MoreHorizontal size={17}/></button>
     )}

     <span className={styles.dockSep} />

     {DOCK_COLORS.map((c)=>(
       <button
         key={c.value}
         className={`${styles.dockColor} ${corUnica === c.value ? styles.dockColorOn : ""}`}
         data-c={c.value}
         aria-label={`Grifar de ${c.label}`}
         onClick={()=>withSelected((vs)=>{ void grifarSel(vs, c.value) })}
       />
     ))}
   </motion.div>
     )}
   </AnimatePresence>

   <div className={styles.pageSpacer}></div>

   <ReadingPanel
     open={panelOpen}
     onClose={()=>setPanelOpen(false)}
     prefs={prefs}
     update={update}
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
       if(v !== null){ setNoteRange([v]); setNoteVerse(v) }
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
     reference={noteVerse !== null ? (noteRange.length > 1 ? rotuloSel(noteRange) : buildReference(noteVerse)) : ""}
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

   {/* troca de idioma sem voltar ao topo: só aparece com a barra do topo fora de vista */}
   <AnimatePresence>
     {modoBarFora && sel.length === 0 && (
       <motion.div
         key="modo-flutuante"
         className={styles.modoFloat}
         initial={reduce ? false : { opacity:0, y:10 }}
         animate={{ opacity:1, y:0 }}
         exit={reduce ? { opacity:0 } : { opacity:0, y:10 }}
         transition={{ duration:.2 }}
       >
         {modoMenu && (
           <div className={styles.modoFloatMenu} role="menu" aria-label="Idioma de leitura">
             {MODOS.map(m=>(
               <button
                 key={m.value}
                 type="button"
                 role="menuitemradio"
                 aria-checked={modo === m.value}
                 className={`${styles.modoFloatItem} ${modo === m.value ? styles.modoFloatItemOn : ""}`}
                 onClick={()=>{ setModo(m.value); setModoMenu(false) }}
               >{m.label}</button>
             ))}
           </div>
         )}
         <button
           type="button"
           className={styles.modoFloatBtn}
           aria-haspopup="menu"
           aria-expanded={modoMenu}
           aria-label={`Idioma de leitura: ${MODOS.find(m=>m.value===modo)?.label}. Trocar`}
           onClick={()=>setModoMenu(v=>!v)}
         >
           <Languages size={15} aria-hidden="true" />
           <span>{modo === "pt" ? "PT" : modo === "la" ? "LA" : "PT·LA"}</span>
         </button>
       </motion.div>
     )}
   </AnimatePresence>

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
