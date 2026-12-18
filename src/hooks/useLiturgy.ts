import { useEffect, useMemo, useRef, useState } from "react"
import { getLiturgia } from "../services/liturgiaService"
import { isValidOffset } from "../utils/liturgyDate"

export type LiturgyReading = {
 tipo?: string
 titulo?: string
 referencia?: string
 texto?: string
 refrao?: string
}

export type LiturgyData = {
 data?: string
 liturgia?: string
 cor?: string
 leituras?: {
  primeiraLeitura?: LiturgyReading[]
  segundaLeitura?: LiturgyReading[]
  salmo?: LiturgyReading[]
  evangelho?: LiturgyReading[]
  extras?: LiturgyReading[]
 }
}

const LITURGY_CACHE_KEY =
"last_liturgy"

/*
Por que não há liturgia pra mostrar:
- "empty":  o backend respondeu, mas não existe liturgia desse dia
            (404/400/422, ou 200 sem celebração nem leituras).
- "failed": não deu pra saber — sem internet, timeout, 5xx. Vale tentar de novo.
*/
export type LiturgyErrorKind = "empty" | "failed"

function hasReadings(data: LiturgyData){

 const l = data.leituras

 if(!l) return false

 return Object.values(l).some(
  (group)=>Array.isArray(group) && group.length > 0
 )

}

export function isEmptyLiturgy(data: unknown){

 if(!data || typeof data !== "object") return true

 const d = data as LiturgyData

 return !d.liturgia && !hasReadings(d)

}

function httpStatus(err: unknown){

 return (err as { response?: { status?: number } } | null)
  ?.response?.status

}

function isNotFound(err: unknown){

 const status = httpStatus(err)

 return status === 404 || status === 400 || status === 422

}

/*
Dia escolhido na Home: vive na sessionStorage, então sobrevive a navegar entre
telas (o hook é remontado) mas some quando o app é fechado — aí volta pra "hoje".
Guarda o dia em que foi escolhido: passou da meia-noite, o offset já não vale.
*/
const OFFSET_SESSION_KEY = "liturgy_offset_session"

function readSessionOffset(){
 try{
  const raw = sessionStorage.getItem(OFFSET_SESSION_KEY)
  if(!raw) return 0
  const p = JSON.parse(raw)
  const today = new Date().toLocaleDateString("pt-BR")
  if(p?.day !== today || !isValidOffset(p?.offset)) return 0
  return p.offset as number
 }catch{
  return 0
 }
}

/* Rotas em que o dia escolhido na Home continua valendo. Qualquer outra
   (terço, Bíblia, perfil…) zera: ao voltar pro menu, volta pra hoje. */
const LITURGY_PATHS = ["/oratio/home","/oratio/liturgia-completa","/oratio/santo-do-dia"]

export function resetSessionOffsetOutsideLiturgy(pathname: string){
 if(LITURGY_PATHS.includes(pathname.replace(/\/+$/,""))) return
 try{ sessionStorage.removeItem(OFFSET_SESSION_KEY) }catch{ /* ignora */ }
}

function writeSessionOffset(offset: number){
 try{
  if(offset === 0){
   sessionStorage.removeItem(OFFSET_SESSION_KEY)
   return
  }
  sessionStorage.setItem(OFFSET_SESSION_KEY, JSON.stringify({
   day: new Date().toLocaleDateString("pt-BR"),
   offset
  }))
 }catch{
  /* storage indisponível: só não persiste */
 }
}

/* persist=false: telas que sempre querem "hoje" (ex.: Santo do Dia aberto direto). */
export function useLiturgy(initialOffset = 0, persist = true){

 const today = useMemo(
  ()=>new Date().toLocaleDateString("pt-BR"),
 [])

 const [liturgy,setLiturgy] =
  useState<LiturgyData | null>(null)

 const [loadingLiturgy,setLoadingLiturgy] =
  useState(true)

 const [liturgyError,setLiturgyError] =
  useState<string | null>(null)

 const [dateOffset,setDateOffset] =
  useState(()=>initialOffset !== 0 || !persist ? initialOffset : readSessionOffset())

 useEffect(()=>{
  if(persist) writeSessionOffset(dateOffset)
 },[dateOffset,persist])

 const [liturgyErrorKind,setLiturgyErrorKind] =
  useState<LiturgyErrorKind | null>(null)

 /*
 Só a ÚLTIMA requisição pode escrever no estado. Sem isso, trocar de dia
 rápido (ou escolher uma data no calendário enquanto a anterior ainda
 carrega) deixava a resposta lenta do dia antigo sobrescrever a do novo.
 */
 const requestId = useRef(0)

 const displayDateStr = useMemo(()=>{
  const d = new Date()
  d.setDate(d.getDate() + dateOffset)
  return d.toLocaleDateString("pt-BR")
 },[dateOffset])

 const displayDateLabel = useMemo(()=>{
  if(dateOffset === 0) return "Hoje"
  if(dateOffset === -1) return "Ontem"
  if(dateOffset === 1) return "Amanhã"
  return displayDateStr
 },[dateOffset, displayDateStr])

 function loadLiturgyFromCache(){

  const saved =
  localStorage.getItem(
   LITURGY_CACHE_KEY
  )

  if(!saved) return false

  try{

   const parsed =
   JSON.parse(saved)

   if(parsed?.date === today){

    setLiturgy(parsed.data)

    return true

   }

  }catch{

   localStorage.removeItem(
    LITURGY_CACHE_KEY
   )

  }

  return false

 }

 async function loadLiturgy(){

  const myRequest = ++requestId.current

  setLoadingLiturgy(true)

  setLiturgyError(null)

  setLiturgyErrorKind(null)

  const d = new Date()
  d.setDate(d.getDate() + dateOffset)

  const dia = String(d.getDate()).padStart(2,"0")
  const mes = String(d.getMonth()+1).padStart(2,"0")
  const ano = d.getFullYear()

  const dateStr = d.toLocaleDateString("pt-BR")

  try{

   const data = dateOffset === 0
    ? await getLiturgia()
    : await getLiturgia(dia, mes, ano)

   if(myRequest !== requestId.current) return

   if(isEmptyLiturgy(data)){

    setLiturgy(null)

    setLiturgyErrorKind("empty")

    setLiturgyError(
     `Não encontramos a liturgia de ${dateStr}.`
    )

    return

   }

   setLiturgy(data)

   if(dateOffset === 0){
    localStorage.setItem(
     LITURGY_CACHE_KEY,
     JSON.stringify({ date:today, data })
    )
   }

  }catch(err){

   if(myRequest !== requestId.current) return

   if(isNotFound(err)){

    setLiturgy(null)

    setLiturgyErrorKind("empty")

    setLiturgyError(
     `Não encontramos a liturgia de ${dateStr}.`
    )

   }else{

    setLiturgyErrorKind("failed")

    setLiturgyError(
     navigator.onLine === false
      ? "Você está sem internet. Conecte-se e tente de novo."
      : "Não foi possível carregar a liturgia agora."
    )

   }

  }finally{

   if(myRequest === requestId.current){
    setLoadingLiturgy(false)
   }

  }

 }

 useEffect(()=>{

  /*
  Sem cache de hoje (ou em qualquer outro dia), limpa a liturgia anterior:
  voltando de "amanhã" pra "hoje" com a rede falhando, a de amanhã ficava
  na tela sob o rótulo "Hoje" e o erro nem aparecia.
  */
  if(dateOffset !== 0 || !loadLiturgyFromCache()){
   setLiturgy(null)
  }

  void loadLiturgy()

 },[dateOffset])

 return {
  liturgy,
  loadingLiturgy,
  liturgyError,
  liturgyErrorKind,
  dateOffset,
  setDateOffset,
  displayDateLabel,
  displayDateStr,
  reloadLiturgy: loadLiturgy
 }

}
