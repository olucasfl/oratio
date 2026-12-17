import styles from "./Home.module.css"
import { QUARESMA_ENABLED } from "../../config/features"
import v from "./HomeV2.module.css"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useEffect, useMemo, useCallback, useRef, useState } from "react"
import { createPortal } from "react-dom"
import type { ComponentType } from "react"



import NotificationBell
from "../../components/NotificationBell/NotificationBell"

import NotificationNudge
from "../../components/NotificationNudge/NotificationNudge"

import GuestWelcomeModal
from "../../components/GuestWelcomeModal/GuestWelcomeModal"

import GuestGateModal
from "../../components/GuestGateModal/GuestGateModal"

import QuaresmaCard
from "../../components/QuaresmaCard/QuaresmaCard"

import QuaresmaNudge
from "../../components/QuaresmaNudge/QuaresmaNudge"

import {
 Sparkles,
 ChevronRight,
 Circle,
 Bell,
 Sun,
 Moon,
 BookOpen,
 Book
} from "lucide-react"

import { isLoggedIn } from "../../utils/auth"

import {
 preloadConsecration,
 getProgress
} from "../../services/consecrationService"
import type { ConsecrationProgress } from "../../services/consecrationService"

import { getProfile } from "../../services/profileService"

import { getHomeFeed } from "../../services/homeService"
import type { HomeSuggestion } from "../../services/homeService"

import {
 getSaudacao,
 getDataLonga,
 getMomento,
 getMomentoConvite
} from "../../utils/greeting"

import FraseCard from "../../components/FraseCard/FraseCard"
import OIcon from "../../components/OIcon/OIcon"
import type { OIconName } from "../../components/OIcon/icons"
import Wordmark from "../../components/Wordmark/Wordmark"
import Logo from "../../components/Logo/Logo"
import GlobalSearch from "../../components/GlobalSearch/GlobalSearch"
import { useBreakpoint } from "../../hooks/useBreakpoint"

import LiturgyCard from "../../components/LiturgyCard/LiturgyCard"

import { useLiturgy } from "../../hooks/useLiturgy"
import { isValidOffset } from "../../utils/liturgyDate"

import { usePullToRefresh } from "../../hooks/usePullToRefresh"

/* =========================
TIPAGENS
========================= */


/* =========================
ATALHOS — bento do novo visual (Liturgia e Santo do dia moram no cartão da liturgia)
========================= */

type Tile = {
 label:string
 sub?:string
 path:string
 icon:OIconName
 tone:"tVox" | "tTerco" | "tOracao" | "tBiblia" | "tConsag" | "tConf" | "tCat"
 cols:"s2" | "s3" | "s4"
 tall?:boolean
 art?:"stars" | "beads"
 locked?:boolean
 gateMessage?:string
}

/* cor do ícone de cada atalho — a mesma do tema da funcionalidade */
const TONE_ICON:Record<Tile["tone"],string> = {
 tVox:"#f6e4b0", tTerco:"#f6e4b0", tOracao:"#7a3550", tBiblia:"#1f4a39",
 tConsag:"#f6e4b0", tConf:"#5f3d82", tCat:"#2f5d62"
}

const TILES:Tile[] = [
 { label:"VoxAI", sub:"Converse e estude a fé", path:"/oratio/vox", icon:"vox", tone:"tVox", cols:"s3", tall:true, art:"stars", locked:true,
   gateMessage:"Crie uma conta para conversar com o VoxAI, seu assistente espiritual católico." },
 { label:"Terços", sub:"Reze com as contas", path:"/oratio/rosary", icon:"terco", tone:"tTerco", cols:"s3", art:"beads" },
 { label:"Orações", path:"/oratio/prayers", icon:"oracoes", tone:"tOracao", cols:"s3" },
 { label:"Bíblia", sub:"Antigo e Novo Testamento", path:"/oratio/biblia", icon:"biblia", tone:"tBiblia", cols:"s4" },
 { label:"Consagração a Nossa Senhora", path:"/oratio/consecration", icon:"consagracao", tone:"tConsag", cols:"s2", art:"stars", locked:true,
   gateMessage:"Crie uma conta para iniciar a Consagração de 33 dias e acompanhar seu progresso." },
 { label:"Guia de Confissão", path:"/oratio/confissao", icon:"confissao", tone:"tConf", cols:"s3", locked:true,
   gateMessage:"Crie uma conta para acessar o Guia de Confissão." },
 { label:"Catecismo", path:"/oratio/catecismo", icon:"catecismo", tone:"tCat", cols:"s3", locked:true,
   gateMessage:"Crie uma conta para acessar o Catecismo completo." }
]

function initials(name:string | null){
 const parts = (name ?? "").trim().split(/\s+/).filter(Boolean)
 if(parts.length === 0) return "•"
 return ((parts[0][0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase()
}

function openMenu(){
 window.dispatchEvent(new Event("oratio:open-menu"))
}

/* =========================
COMPONENTE
========================= */

export default function Home(){

 const navigate = useNavigate()

 const [searchParams] = useSearchParams()

 const guest = !isLoggedIn()

 const [showWelcome, setShowWelcome] = useState(false)

 const [gateMessage, setGateMessage] = useState<string | null>(null)

 const [userName, setUserName] = useState<string | null>(null)
 const desktop = useBreakpoint() !== "mobile"
 const [ask,setAsk] = useState("")
 const askRef = useRef<HTMLTextAreaElement>(null)

 const [streak, setStreak] = useState<number | null>(null)

 const [progress, setProgress] = useState<ConsecrationProgress | null>(null)

 const [suggestions, setSuggestions] = useState<HomeSuggestion[]>([])

 /* saudação / momento do dia — recalculada na montagem */
 const saudacao = useMemo(()=>getSaudacao(userName),[userName])
 const dataLonga = useMemo(()=>getDataLonga(),[])
 const momento = useMemo(()=>getMomento(),[])
 const convite = useMemo(()=>getMomentoConvite(),[])

 function handleShortcut(item:{ path:string; locked?:boolean; gateMessage?:string }){

  if(item.locked && guest){
   setGateMessage(item.gateMessage || "Crie uma conta para acessar essa área.")
   return
  }

  navigate(item.path)

 }

 const {
  liturgy,
  loadingLiturgy,
  liturgyError,
  liturgyErrorKind,
  dateOffset,
  setDateOffset,
  displayDateLabel,
  reloadLiturgy
 } = useLiturgy()

 // Abrindo a partir de um link compartilhado de uma leitura específica
 // (?leitura=tipo&offset=N) — ajusta o dia da liturgia antes de tudo.
 useEffect(()=>{
  const offsetParam = searchParams.get("offset")
  if(offsetParam){
   const parsed = Number(offsetParam)
   if(isValidOffset(parsed)) setDateOffset(parsed)
  }
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[])

 /* =========================
 INIT (usuário logado)
 ========================= */

 useEffect(()=>{

  if(guest) return

  preloadConsecration()

  getProgress()
   .then((p)=>{ if(p) setProgress(p) })
   .catch(()=>{})

  getProfile()
   .then((u)=>{ setUserName(u?.name ?? null); setStreak(u?.spiritualProgress?.prayerStreak ?? null) })
   .catch(()=>{})

  getHomeFeed()
   .then((f)=>{ setSuggestions(f?.suggestions ?? []) })
   .catch(()=>{ setSuggestions([]) })

 },[guest])

 // Aparece toda vez que a pessoa entra na Home sem conta.
 useEffect(()=>{

  if(guest) setShowWelcome(true)

 },[guest])

 const handleRefresh = useCallback(async ()=>{
  await Promise.all([
   reloadLiturgy(),
   guest ? Promise.resolve() : preloadConsecration(),
   // Atualiza também o "Continue de onde parou" e o "Para você hoje",
   // senão a Home fica com dados da montagem mesmo após o pull-to-refresh.
   guest ? Promise.resolve() :
    getProgress().then((p)=>{ if(p) setProgress(p) }).catch(()=>{}),
   guest ? Promise.resolve() :
    getHomeFeed().then((f)=>{ setSuggestions(f?.suggestions ?? []) }).catch(()=>{})
  ])
 },[reloadLiturgy, guest])

 usePullToRefresh(handleRefresh)

 /* =========================
 CONTINUAR (consagração em andamento)
 ========================= */

 const hasConsecration =
  !guest &&
  progress &&
  typeof progress.currentDay === "number" &&
  progress.currentDay >= 1

 const consecrationDone = Number(progress?.completedDays ?? 0)

 const MomentoIcon =
  momento === "manha" ? Sun :
  momento === "tarde" ? Bell :
  Moon

 /* =========================
 PARA VOCÊ HOJE
 (sugestões do backend + evangelho do dia, da liturgia)
 ========================= */

 const SUG_ICON:Record<string, ComponentType<{ size?: number }>> = {
  rosary: Circle,
  bible: BookOpen,
  catechism: Book,
  gospel: BookOpen
 }

 const forYou = useMemo<HomeSuggestion[]>(()=>{

  const list = [...suggestions]

  const gospelRef =
   liturgy?.leituras?.evangelho?.[0]?.referencia

  if(gospelRef){

   const gospel:HomeSuggestion = {
    id:"gospel-today",
    kind:"gospel",
    title:"Leia o Evangelho de hoje",
    subtitle:gospelRef,
    why:"Liturgia",
    icon:"gospel",
    path:"/oratio/liturgia-completa"
   }

   // O evangelho entra logo após o terço (se houver), como no layout.
   const rosaryIdx = list.findIndex((s)=> s.kind === "rosary")
   list.splice(rosaryIdx + 1, 0, gospel)

  }

  return list

 },[suggestions, liturgy])

 /*
 "Para você hoje": UM bloco só, no máximo 2 itens. O convite do momento
 (oferecer o dia / pausa / exame) entra no mesmo conjunto das sugestões e os
 dois escolhidos giram a cada dia, pra não ser sempre a mesma dupla.
 */
 const picks = useMemo(()=>{

  type Pick = { id:string; title:string; subtitle:string; why:string; Icon:ComponentType<{ size?: number }>; path:string }

  const pool:Pick[] = [
   { id:"momento", title:convite.titulo, subtitle:convite.sub, why:convite.acaoLabel, Icon:MomentoIcon, path:convite.path },
   ...(guest ? [] : forYou.map((s):Pick=>({
    id:s.id, title:s.title, subtitle:s.subtitle, why:s.why, Icon:SUG_ICON[s.icon] ?? Circle, path:s.path
   })))
  ]

  const day = Math.floor(Date.now() / 86400000)
  const start = day % pool.length

  return pool.length === 1
   ? pool
   : [pool[start], pool[(start + 1) % pool.length]]

 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[convite, forYou, guest])

 /* =========================
 JSX
 ========================= */

 return(

  <div className={`${v.page} page-enter`}>


   {!guest && <NotificationNudge/>}

   {guest && (

    <>

     {createPortal(

      <button
       className={styles.guestBanner}
       // abaixo da fileira de botões do topo (menu 46px em 16px + safe-area)
       // nos DOIS modos: no PWA a barra ficava em 10px e cobria o menu
       style={{ top:"calc(72px + env(safe-area-inset-top))" }}
       onClick={()=>navigate("/register")}
      >

       <span className={styles.guestBannerIcon}>
        <Sparkles size={16}/>
       </span>

       <span className={styles.guestBannerText}>
        <strong>Você está navegando sem conta</strong>
        <span>Crie a sua para salvar seu progresso</span>
       </span>

       <ChevronRight size={18}/>

      </button>,

      document.body

     )}

     <div
      className={styles.guestBannerSpacer}
      style={{ height:"142px" }}
     />

    </>

   )}

   <GuestWelcomeModal
    open={showWelcome}
    onClose={()=>setShowWelcome(false)}
   />

   <GuestGateModal
    open={gateMessage !== null}
    message={gateMessage || ""}
    onClose={()=>setGateMessage(null)}
   />

   {QUARESMA_ENABLED && (
    <QuaresmaNudge
     guest={guest}
     blocked={showWelcome || gateMessage !== null}
    />
   )}

   <div className={v.col}>

    {/* CABEÇALHO */}

    <div className={`${v.head} ${v.full} o-r`}>

     <span className={v.headSpace} aria-hidden="true"/>

     <span className={v.brand}>
      <Logo size={30} className={v.brandLogo}/>
      <Wordmark className={v.brandWm}/>
     </span>

     {desktop && <GlobalSearch className={v.search}/>}

     {guest ? (
      <span className={v.guestBtns}>
       <button className={v.ghost} onClick={()=>navigate("/login")} aria-label="Entrar">Entrar</button>
       <button className={v.solid} onClick={()=>navigate("/register")} aria-label="Criar conta">Criar conta</button>
      </span>
     ) : (
      <span className={v.tools}>
       <NotificationBell inline/>
       <button
        className={`${v.avatar} ${v.me} o-press`}
        onClick={()=>navigate("/oratio/profile")}
        aria-label="Abrir perfil"
       >
        <span className={v.avatarDot}>{initials(userName)}</span>
        {desktop && userName && <span className={v.meName}>{userName.trim().split(/\s+/)[0]}</span>}
       </button>
      </span>
     )}

    </div>

    {/* SAUDAÇÃO */}

    <div className={`${v.hello} ${v.full} o-r`}>
     <div>
      <div className={`o-eb ${v.date}`}>{dataLonga}</div>
      <h1 className={`o-dp ${v.hi}`}>{saudacao}</h1>
     </div>
     {!guest && streak !== null && streak > 0 && (
      <button
       className={`${v.streak} o-press`}
       onClick={()=>navigate("/oratio/profile")}
       aria-label={`${streak} ${streak === 1 ? "dia" : "dias"} de oração seguidos`}
      >
       <OIcon name="chama" size={26}/>{streak}
      </button>
     )}
    </div>

    {QUARESMA_ENABLED && (
     <QuaresmaCard
      guest={guest}
      onGuestClick={()=>setGateMessage(
       "Crie uma conta para acompanhar a Quaresma de São Miguel — os dias, suas penitências e seu progresso ficam salvos."
      )}
     />
    )}

    {/* LITURGIA + SANTO DO DIA */}

    {/* FRASE DO DIA — cartão no mesmo padrão dos demais */}

    <div className={`${v.right} ${v.fraseRow}`}>
     <FraseCard />
    </div>

    <div className={v.left}>
     <LiturgyCard
      liturgy={liturgy}
      loadingLiturgy={loadingLiturgy}
      liturgyError={liturgyError}
      liturgyErrorKind={liturgyErrorKind}
      reloadLiturgy={reloadLiturgy}
      dateOffset={dateOffset}
      setDateOffset={setDateOffset}
      displayDateLabel={displayDateLabel}
     />

    </div>

    {/* ATALHOS (bento) — fora da coluna esquerda: no PC ocupa a largura toda */}

    <div className={v.shortcuts}>

     <div className={v.sectionHead}>
      <span className={`o-eb ${v.sectionEb}`}>Atalhos</span>
      <button className={v.seeAll} onClick={openMenu}>
       Ver tudo<ChevronRight size={18}/>
      </button>
     </div>

     <div className={v.bento} style={{ marginTop:10 }}>

      {TILES.map((t,k)=>(
       <button
        key={t.label}
        className={`${v.tile} ${v[t.tone]} ${v[t.cols]} ${t.tall ? v.r2 : ""} o-r o-press`}
        style={{ animationDelay:`${0.3 + k*0.05}s` }}
        onClick={()=>handleShortcut(t)}
        aria-label={t.label}
       >
        {t.art === "stars" && (
         <span className={v.stars} aria-hidden="true">
          {[[62,12],[78,28],[88,10],[70,40],[92,36],[55,26],[84,52]].map(([x,y],n)=>(
           <i key={n} style={{ left:`${x}%`, top:`${y}%`, animationDelay:`${n*0.4}s` }}/>
          ))}
         </span>
        )}
        {t.art === "beads" && (
         <svg className={v.beadArt} viewBox="0 0 120 60" width="112" height="56" aria-hidden="true">
          <path d="M4 56C30 52 70 34 116 6" fill="none" stroke="rgba(246,228,176,.35)" strokeWidth="1.4"/>
          {Array.from({ length:10 }).map((_,n)=>{
           const x = n/9
           return <circle key={n} cx={4 + x*112} cy={56 - x*50 + x*(1-x)*14} r={n%5 ? 4 : 6} fill="#e6c36c"/>
          })}
         </svg>
        )}
        <span className={v.tIcon}><OIcon name={t.icon} size={t.tall ? 26 : 24} gold={TONE_ICON[t.tone]}/></span>
        <span className={v.tText}>
         <span className={`o-dp ${v.tName}`}>{t.label}</span>
         {t.sub && <span className={v.tSub}>{t.sub}</span>}
        </span>
       </button>
      ))}

     </div>

     <button className={`${v.all} o-press`} onClick={openMenu}>
      <OIcon name="menu" size={22}/>Ver tudo no Oratio
     </button>

    </div>

    {/* CONTINUAR DE ONDE PAROU */}

    {hasConsecration && (

     <button
      className={`${v.paper} o-paper o-r o-press ${v.right}`}
      onClick={()=>navigate(`/oratio/consecration/day/${progress.currentDay}`)}
      style={{ animationDelay:".2s" }}
     >

      <span className={v.ring}>
       <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
        <circle cx="28" cy="28" r="23" fill="none" stroke="#eadfce" strokeWidth="5"/>
        <circle
         cx="28" cy="28" r="23" fill="none" stroke="#b0181a" strokeWidth="5" strokeLinecap="round"
         strokeDasharray="144.5" strokeDashoffset={144.5 * (1 - consecrationDone / 33)}
         transform="rotate(-90 28 28)"
        />
        <circle cx="28" cy="5" r="3" fill="#c39a35"/>
       </svg>
       <span className={v.ringNum}>{progress.currentDay}</span>
      </span>

      <span className={v.grow}>
       <span className={`o-eb ${v.paperEb}`}>Continue de onde parou</span>
       <strong className={`o-dp ${v.paperTitle}`}>Consagração · Dia {progress.currentDay}</strong>
       <span className={v.paperSub}>{consecrationDone} de 33 dias concluídos</span>
      </span>

      <span className={v.go}><OIcon name="play" size={24}/></span>

     </button>

    )}

    {/* PARA VOCÊ HOJE — bloco único (máx. 2) */}

    <div className={`${v.list} ${v.right}`}>

     <div className={v.sectionHead}>
      <span className={`o-eb ${v.sectionEb}`}>Para você hoje</span>
     </div>

     {picks.map((s)=>(
      <button
       key={s.id}
       className={`${v.paper} ${s.id === "momento" ? v.moment : ""} o-paper o-r o-press`}
       onClick={()=>s.id === "momento" ? handleShortcut({ path:s.path }) : navigate(s.path)}
      >
       <span className={v.iconBox}><s.Icon size={20}/></span>
       <span className={v.grow}>
        <strong className={`o-dp ${v.paperTitle}`} style={{ fontSize:20 }}>{s.title}</strong>
        <span className={v.paperSub}>{s.subtitle}</span>
       </span>
       <span className={v.sugWhy}>{s.why}</span>
      </button>
     ))}

    </div>

    {/* PERGUNTE AO VOXAI (PC, abaixo do resto na coluna da direita) */}

    {desktop && !guest && (
     <form
      className={`${v.askVox} ${v.right} o-r`}
      onSubmit={(e)=>{
       e.preventDefault()
       const text = ask.trim()
       if(!text) return
       navigate("/oratio/vox", { state:{ ask:text } })
      }}
     >
      <span className={`o-eb ${v.askEb}`}>Pergunte ao VoxAI</span>
      <span className={v.askHint}>Converse e estude a fé com seu assistente católico.</span>
      <span className={v.askField}>
       <textarea
        ref={askRef}
        className={v.askInput}
        rows={1}
        maxLength={1000}
        placeholder="Escreva sua dúvida…"
        aria-label="Escreva sua dúvida ao VoxAI"
        value={ask}
        onChange={(e)=>{
         setAsk(e.target.value)
         e.currentTarget.style.height = "auto"
         e.currentTarget.style.height = Math.min(e.currentTarget.scrollHeight, 180) + "px"
        }}
        onKeyDown={(e)=>{
         if(e.key === "Enter" && !e.shiftKey){
          e.preventDefault()
          e.currentTarget.form?.requestSubmit()
         }
        }}
       />
       <button type="submit" className={`${v.askSend} o-press`} aria-label="Enviar para o VoxAI" disabled={!ask.trim()}>
        <OIcon name="send" size={16}/>
       </button>
      </span>
     </form>
    )}

   </div>

  </div>

 )

}
