import { asApiError } from "../../utils/authErrors"
import { useEffect,useState,useRef } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useOffline } from "../../hooks/useOffline"
import { usePullToRefresh } from "../../hooks/usePullToRefresh"

import styles from "./Profile.module.css"
import p from "./ProfileV2.module.css"
import { AnimatePresence, motion } from "motion/react"

import { getProfile, cancelEmailChange } from "../../services/profileService"
import type { UserProfile } from "../../services/profileService"
import { logout as authLogout } from "../../services/authService"
import { FONT_SCALE_OPTIONS, getStoredFontScale, setFontScale } from "../../utils/fontScale"

import Portal from "../../components/Portal/Portal"
import OIcon from "../../components/OIcon/OIcon"
import ErrorState from "../../components/ErrorState/ErrorState"
import DeleteAccountModal from "../../components/DeleteAccountModal/DeleteAccountModal"
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal"
import { getProgress as getConsecrationProgress } from "../../services/consecrationService"
import {
 isPushSupported,
 getPushStatus,
 enablePush,
 disablePush
} from "../../services/pushService"

import {
 Sparkles,
 ShieldCheck,
 Crown,
 Footprints,
 HeartHandshake,
 Hand,
 Compass,
 Gem,
 Award,
 Check
} from "lucide-react"

import useBackOrHome from "../../hooks/useBackOrHome"
export default function Profile(){

 const navigate = useNavigate()

 const goBack = useBackOrHome("/oratio/home")

 const [profile,setProfile] = useState<UserProfile | null>(null)
 const [loading,setLoading] = useState(true)

 const [deleteAccountOpen,setDeleteAccountOpen] = useState(false)
 const [fontScale,setFontScaleState] = useState(getStoredFontScale())
 const [loggingOut,setLoggingOut] = useState(false)
 const [openPanel,setOpenPanel] = useState<null | "notif" | "text">(null)

 const [pushSupported] = useState(isPushSupported())
 const [pushEnabled,setPushEnabled] = useState(false)
 const [pushLoading,setPushLoading] = useState(false)
 const [pushConfirm,setPushConfirm] = useState<null | "enable" | "disable">(null)
 const [pushError,setPushError] = useState<string | null>(null)

 const [searchParams] = useSearchParams()
 const notifCardRef = useRef<HTMLDivElement>(null)
 const [notifHighlight,setNotifHighlight] = useState(false)

 /*
 Aviso "Defina uma senha" para conta só-Google (spec login-google §"Fase E → E1b").
 De vez em quando (a cada 7 dias, timestamp em localStorage), quando a pessoa
 entra no Perfil: a engrenagem de Configurações pulsa e um balão aponta pra ela.
 Não é modal. Some pra sempre quando a conta ganha senha.

 O balão vive num <Portal/> (fora de `.profileHero`, que tem `overflow:hidden` e
 recortava a última linha no desktop — BUG-E1). É `position:fixed`, posicionado a
 partir do rect da engrenagem e recalculado no resize/scroll.
 */
 const [pwdHint,setPwdHint] = useState(false)
 const pwdHintChecked = useRef(false)
 const gearRef = useRef<HTMLButtonElement>(null)
 const [hintPos,setHintPos] = useState<{ top:number; right:number } | null>(null)

 /* chegou do popup de reengajamento (?notif=1) → destaca a opção */
 useEffect(()=>{
  if(searchParams.get("notif") === "1"){
   setNotifHighlight(true); setOpenPanel("notif")
   const t = setTimeout(()=>setNotifHighlight(false),3200)
   return ()=>clearTimeout(t)
  }
 },[searchParams])

 useEffect(()=>{
  if(pwdHintChecked.current || loading || !profile) return
  pwdHintChecked.current = true
  if(profile.hasPassword !== false) return

  const EVERY_MS = 7 * 24 * 60 * 60 * 1000
  let last = 0
  try{ last = Number(localStorage.getItem("set_password_hint_last") || 0) }catch{ /* ignore */ }
  if(Date.now() - last >= EVERY_MS) setPwdHint(true)
 },[loading, profile])

 function dismissPwdHint(){
  try{ localStorage.setItem("set_password_hint_last", String(Date.now())) }catch{ /* ignore */ }
  setPwdHint(false)
 }

 function goSetPassword(){
  dismissPwdHint()
  navigate("/oratio/profile/settings?senha=1")
 }

 // posiciona o balão a partir da engrenagem enquanto o aviso está aberto
 useEffect(()=>{
  if(!pwdHint) return

  let raf = 0
  const place = ()=>{
   raf = requestAnimationFrame(()=>{
    const el = gearRef.current
    if(!el) return
    const r = el.getBoundingClientRect()
    setHintPos({ top: r.bottom + 8, right: Math.max(8, window.innerWidth - r.right) })
   })
  }

  place()
  window.addEventListener("resize", place)
  window.addEventListener("scroll", place, true)
  return ()=>{
   cancelAnimationFrame(raf)
   window.removeEventListener("resize", place)
   window.removeEventListener("scroll", place, true)
  }
 },[pwdHint])

 // rola até o card só depois que o perfil renderizou (senão o ref é nulo)
 useEffect(()=>{
  if(notifHighlight && !loading){
   requestAnimationFrame(()=>{
    notifCardRef.current?.scrollIntoView({ behavior:"smooth", block:"center" })
   })
  }
 },[notifHighlight, loading])

 const isOffline = useOffline()

 /* data de início agendada da Consagração (o perfil não a traz) */
 const [consecrationStart,setConsecrationStart] = useState<string|null>(null)
 useEffect(()=>{
  let alive = true
  getConsecrationProgress()
   .then(c=>{
    if(!alive || !c || !c.startDate) return
    /* agendada: ainda não começou, ou o backend marcou como iniciada mas a data de início está no futuro */
    const future = (c.daysUntilStart ?? 0) > 0 || new Date(c.startDate).getTime() > Date.now()
    if(!c.started || future) setConsecrationStart(c.startDate)
   })
   .catch(()=>{})
  return ()=>{ alive = false }
 },[])

 useEffect(()=>{

  loadProfile()

 },[])

 useEffect(()=>{

  if(!isOffline) loadProfile()

 },[isOffline])

 usePullToRefresh(loadProfile, !isOffline)

 /* estado inicial do push (existe inscrição neste aparelho?) */
 useEffect(()=>{
  if(pushSupported) getPushStatus().then(setPushEnabled).catch(()=>{})
 },[pushSupported])

 function handlePushToggle(){
  setPushError(null)
  setPushConfirm(pushEnabled ? "disable" : "enable")
 }

 async function confirmEnablePush(){
  setPushConfirm(null)
  setPushLoading(true)
  try{
   await enablePush()
   setPushEnabled(true)
  }catch(err){
   /*
    `enablePush()` sinaliza o motivo pelo `message` do Error ("denied" quando o
    usuário recusou a permissão, "unsupported" quando o aparelho não tem Web
    Push). Qualquer outra coisa cai no genérico.
   */
   const reason = err instanceof Error ? err.message : ""
   if(reason === "denied")
    setPushError("Permissão negada. Ative as notificações nas configurações do aparelho.")
   else if(reason === "unsupported")
    setPushError("Seu aparelho não suporta notificações aqui.")
   else
    setPushError("Não foi possível ativar agora. Tente novamente.")
  }finally{
   setPushLoading(false)
  }
 }

 async function confirmDisablePush(){
  setPushConfirm(null)
  setPushLoading(true)
  try{
   await disablePush()
   setPushEnabled(false)
  }catch{
   setPushError("Não foi possível desativar agora.")
  }finally{
   setPushLoading(false)
  }
 }

 async function loadProfile(){

  try{

   const token = localStorage.getItem("access_token")

   if(!token){

    navigate("/login")

    return

   }

   const cached =
    localStorage.getItem("oratio-profile")

   if(cached && !navigator.onLine){

    setProfile(JSON.parse(cached))

   }

   if(!navigator.onLine){

    return

   }

   const data = await getProfile()

   setProfile(data)

   localStorage.setItem(
    "oratio-profile",
    JSON.stringify(data)
   )

  }catch(err){

   if(asApiError(err).response?.status === 401){

    navigate("/login")

   }else{

    console.log("Erro ao carregar perfil")

   }

  }finally{

   setLoading(false)

  }

 }

 async function logout(){

  if(loggingOut) return

  navigator.vibrate?.(15)

  setLoggingOut(true)

  await authLogout("/oratio/home")

 }

 function handlePickFontScale(value:number){

  setFontScale(value)
  setFontScaleState(value)

 }

 async function handleCancelEmailChange(){

  try{

   await cancelEmailChange()
   setProfile(prev=> prev ? { ...prev, pendingEmail:null } : prev)

  }catch{

   console.log("Erro ao cancelar troca de email")

  }

 }

 if(loading){

  return(

   <div className={p.page} aria-busy="true" aria-label="Carregando perfil" role="status">
    <div className={p.topbar}>
     <span className={`${p.round} o-sk`}/>
     <span className={`o-sk ${p.skTitle}`}/>
     <span className={`${p.round} o-sk`}/>
    </div>
    <div className={p.col}>
     <div className={p.idRow}>
      <span className={`${p.avatar} o-sk`}/>
      <div className={p.skStack}>
       <span className={`o-sk ${p.skLine}`} style={{ width:"70%" }}/>
       <span className={`o-sk ${p.skLine}`} style={{ width:"50%", height:14 }}/>
      </div>
     </div>
     <span className={`o-sk ${p.skCard}`}/>
     <div className={p.tiles}>
      <span className={`o-sk ${p.skTile}`}/>
      <span className={`o-sk ${p.skTile}`}/>
     </div>
     <span className={`o-sk ${p.skList}`}/>
    </div>
   </div>

  )

 }

 if(!profile){

  return(

   <div className={p.page}>
    <div className={p.col} style={{ paddingTop:80 }}>
     <ErrorState
      kind={isOffline ? "network" : "server"}
      title="Não foi possível carregar o perfil"
      onRetry={()=>{ setLoading(true); loadProfile() }}
     />
    </div>
   </div>

  )

 }

 const days =
  profile.spiritualProgress?.daysCompleted || 0

 const prayers =
  profile.spiritualProgress?.prayersPrayed || 0

 const rosaries =
  profile.spiritualProgress?.rosariesPrayed || 0

 const lastPrayer =
  profile.spiritualProgress?.lastPrayerDate

 const streak =
  profile.spiritualProgress?.prayerStreak || 0

 /* só aparece depois de iniciar (ou de agendar a data de início) */
 const consecrationStarted = profile.spiritualProgress?.consecrationStarted === true && !consecrationStart
 const consecrationVisible = consecrationStarted || !!consecrationStart
 const startLabel = consecrationStart
  ? new Date(consecrationStart).toLocaleDateString("pt-BR",{ day:"2-digit", month:"2-digit", year:"numeric", timeZone:"UTC" })
  : ""

 const progress =
  Math.min((days / 33) * 100,100)

 const lastPrayerFormatted = lastPrayer
  ? new Date(lastPrayer).toLocaleString(
     "pt-BR",
     {
      dateStyle:"short",
      timeStyle:"short"
     }
    )
  : null

 /*
 Faixas de sequência de oração.
 Cada faixa tem rótulo, cor e ícone
 próprios (sem repetição), numa
 progressão de tom que lembra
 metais e pedras — do neutro ao
 dourado — para dar sensação real
 de patente conforme o usuário
 avança.
 */

 function getStreakInfo(streak:number){

  if(streak === 0){

   return {
    Icon:Sparkles,
    color:"#9a8f80",
    label:"Comece hoje"
   }

  }

  if(streak <= 3){

   return {
    Icon:Footprints,
    color:"#c17a4f",
    label:"Discípulo"
   }

  }

  if(streak <= 7){

   return {
    Icon:HeartHandshake,
    color:"#b8860b",
    label:"Servo de Deus"
   }

  }

  if(streak <= 15){

   return {
    Icon:ShieldCheck,
    color:"#7c828d",
    label:"Fiel Perseverante"
   }

  }

  if(streak <= 30){

   return {
    Icon:Hand,
    color:"#4c8577",
    label:"Intercessor"
   }

  }

  if(streak <= 90){

   return {
    Icon:Crown,
    color:"#3a6ea5",
    label:"Consagrado"
   }

  }

  if(streak <= 180){

   return {
    Icon:Compass,
    color:"#6a4c93",
    label:"Peregrino Fiel"
   }

  }

  if(streak <= 365){

   return {
    Icon:Gem,
    color:"#9a2846",
    label:"Coluna de Fé"
   }

  }

  return {

   Icon:Award,
   color:"#b8952f",
   label:"Testemunha de Cristo"

  }

 }

 const streakInfo = getStreakInfo(streak)

 const initials = (profile.name || "?")
  .split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase()

 /*
 Os 7 dias da semana de oração, derivados de dados que já existem
 (sequência + data da última oração) — sem endpoint novo. A sequência termina
 na data da última oração; se ela é mais antiga que ontem, a sequência já
 quebrou e nenhum dia fica marcado.
 */
 const streakDots = (()=>{
  const day = 86400000
  // dia civil em America/Sao_Paulo (o mesmo fuso do backend), em "número de dia",
  // sem depender do fuso do aparelho nem da troca de horário de verão.
  const fmt = new Intl.DateTimeFormat("en-CA",{ timeZone:"America/Sao_Paulo", year:"numeric", month:"2-digit", day:"2-digit" })
  const dayNum = (d:Date)=>{
   const [y,m,dd] = fmt.format(d).split("-").map(Number)
   return Math.round(Date.UTC(y,m-1,dd) / day)
  }
  const todayN = dayNum(new Date())
  const lastN = lastPrayer ? dayNum(new Date(lastPrayer)) : null
  const alive = lastN !== null && streak > 0 && (todayN - lastN) <= 1
  return Array.from({ length:7 },(_,i)=>{
   const t = todayN - (6 - i)
   const label = "DSTQQSS"[new Date(t * day).getUTCDay()]
   const on = alive && lastN !== null && t <= lastN && t > lastN - streak
   return { label, on }
  })
 })()

 return(

  <div className={`${p.page} page-enter`}>

   <header className={p.topbar}>

    <button className={p.round} onClick={()=>goBack()} aria-label="Voltar">
     <OIcon name="back" size={22}/>
    </button>

    <h1 className={`o-eb ${p.topTitle}`}>Perfil</h1>

    <button
     ref={gearRef}
     className={`${p.round} ${pwdHint ? styles.settingsGearPulse : ""}`}
     onClick={()=>navigate("/oratio/profile/settings")}
     aria-label="Configurações da conta"
     title="Configurações da conta"
    >
     <OIcon name="gear" size={22}/>
    </button>

   </header>

   {pwdHint && hintPos && (
    <Portal>
     <div className={styles.pwdHintBackdrop} onClick={dismissPwdHint} />
     <div
      className={styles.pwdHint}
      role="status"
      style={{ top: hintPos.top, right: hintPos.right }}
     >
      <p>
       Sua conta entra com o Google. Defina uma senha em
       <strong> Configurações da conta</strong> (a engrenagem acima) para
       também entrar sem o Google.
      </p>
      <div className={styles.pwdHintActions}>
       <button type="button" className={styles.pwdHintLater} onClick={dismissPwdHint}>
        Agora não
       </button>
       <button type="button" className={styles.pwdHintGo} onClick={goSetPassword}>
        Definir senha
       </button>
      </div>
     </div>
    </Portal>
   )}

   <div className={p.col}>

    {isOffline && (
     <div className={p.offline} role="status">
      <OIcon name="wifi" size={22}/>
      <span><strong>Você está sem internet</strong><br/>O que você já abriu continua disponível.</span>
     </div>
    )}

    <div className={`${p.idRow} ${p.rise}`}>
     <div className={`o-cz ${p.avatar}`}>{initials}</div>
     <div className={p.idText}>
      <h2 className={`o-dp ${p.name}`}>{profile.name}</h2>
      <p className={p.email}>{profile.email}</p>
      <span className={p.since}>Membro desde {new Date(profile.createdAt).toLocaleDateString("pt-BR")}</span>
     </div>
    </div>

    <section className={`${p.wine} o-tx ${p.rise}`} style={{ animationDelay:".08s" }}>
     <div className={p.wineHead}>
      <span className="o-eb">Vida espiritual</span>
      <span className={p.flame}><OIcon name="chama" size={22}/></span>
     </div>
     <div className={p.big}>
      <span className={`o-dp o-gt ${p.num}`}>{streak}</span>
      <span className={p.bigText}>{streak === 1 ? "dia de oração seguido" : "dias de oração seguidos"}</span>
     </div>
     <div className={p.week} aria-label={`Últimos 7 dias: ${streakDots.filter(d=>d.on).length} com oração`}>
      {streakDots.map((d,i)=>(
       <motion.span
        key={i}
        className={p.day}
        initial={{ opacity:0, scale:.6 }}
        animate={{ opacity:1, scale:1 }}
        transition={{ type:"spring", stiffness:300, damping:22, delay:.25 + i*.06 }}
       >
        <i className={d.on ? p.dotOn : p.dotOff}>{d.on && <OIcon name="check" size={18} stroke={2.6} gold="#7d1113"/>}</i>
        {d.label}
       </motion.span>
      ))}
     </div>
     <p className={p.wineFoot}>
      {streakInfo.label}
      {lastPrayerFormatted ? ` · última oração ${lastPrayerFormatted}` : ""}
     </p>
    </section>

    <div className={`${p.stats} ${p.rise}`} style={{ animationDelay:".14s" }}>
     <div>
      <span className={p.statIcon}><OIcon name="oracoes" size={20}/></span>
      <strong>{prayers}</strong><span className={p.statLabel}>Orações</span>
     </div>
     <div>
      <span className={p.statIcon}><OIcon name="terco" size={20}/></span>
      <strong>{rosaries}</strong><span className={p.statLabel}>Terços</span>
     </div>
    </div>

    {(consecrationVisible || profile.isAdmin) && (
     <div className={`${p.tiles} ${p.rise}`} style={{ animationDelay:".2s" }}>
      {consecrationVisible && (
       <button className={`${p.tile} ${p.tPaper}`} onClick={()=>navigate("/oratio/consecration")}>
        <OIcon name="consagracao" size={26}/>
        <span className={`o-dp ${p.tName}`}>Consagração</span>
        <span className={p.tSub}>{consecrationStarted ? (days > 0 ? `Dia ${days} de 33` : "Começou hoje") : `Começa em ${startLabel}`}</span>
        <span className={p.bar}><i style={{ width:`${progress}%` }}/></span>
       </button>
      )}
     </div>
    )}

    <div className={`o-eb ${p.section}`}>Conta</div>

    <div className={`${p.list} ${p.rise}`} style={{ animationDelay:".26s" }}>

     <button className={p.row} onClick={()=>navigate("/oratio/profile/settings")}>
      <span className={p.rIcon}><OIcon name="perfil" size={22}/></span>
      <span className={p.rText}><strong className="o-dp">Dados da conta</strong></span>
      <OIcon name="ch" size={18}/>
     </button>

     <button className={p.row} onClick={()=>navigate("/oratio/profile/settings?senha=1")}>
      <span className={p.rIcon}><OIcon name="lock" size={22}/></span>
      <span className={p.rText}><strong className="o-dp">Alterar senha</strong><small>Ou recupere por e-mail</small></span>
      <OIcon name="ch" size={18}/>
     </button>

     <button
      ref={notifCardRef as unknown as React.Ref<HTMLButtonElement>}
      className={`${p.row} ${notifHighlight ? p.highlight : ""}`}
      aria-expanded={openPanel === "notif"}
      onClick={()=>setOpenPanel(openPanel === "notif" ? null : "notif")}
     >
      <span className={p.rIcon}><OIcon name="bell" size={22}/></span>
      <span className={p.rText}><strong className="o-dp">Notificações</strong><small>{pushEnabled ? "Ativadas" : "Lembretes de oração"}</small></span>
      <span className={`${p.chev} ${openPanel === "notif" ? p.chevOpen : ""}`}><OIcon name="ch" size={18}/></span>
     </button>

     <AnimatePresence initial={false}>
      {openPanel === "notif" && (
       <motion.div
        key="notif"
        className={p.panel}
        initial={{ height:0, opacity:0 }}
        animate={{ height:"auto", opacity:1 }}
        exit={{ height:0, opacity:0 }}
        transition={{ duration:.35, ease:[0.22,1,0.36,1] }}
       >
        <div className={p.panelIn}>
         <p className={p.hint}>Lembretes de oração, liturgia e novidades — também fora do app.</p>
         {!pushSupported ? (
          <p className={styles.notifUnsupported}>
           Este aparelho não suporta notificações aqui. No iPhone, adicione o Oratio à tela inicial primeiro.
          </p>
         ) : (
          <>
           <button
            className={`${styles.notifToggle} ${pushEnabled ? styles.notifToggleOn : ""}`}
            onClick={handlePushToggle}
            disabled={pushLoading}
            role="switch"
            aria-checked={pushEnabled}
           >
            <span className={styles.notifToggleLabel}>
             {pushEnabled ? "Notificações ativadas" : "Ativar notificações"}
            </span>
            <span className={styles.notifSwitch}><span className={styles.notifKnob}/></span>
           </button>
           {pushError && <p className={styles.notifError}>{pushError}</p>}
          </>
         )}
        </div>
       </motion.div>
      )}
     </AnimatePresence>

     <button
      className={p.row}
      aria-expanded={openPanel === "text"}
      onClick={()=>setOpenPanel(openPanel === "text" ? null : "text")}
     >
      <span className={p.rIcon}><OIcon name="eye" size={22}/></span>
      <span className={p.rText}><strong className="o-dp">Aparência</strong><small>Tamanho do texto</small></span>
      <span className={`${p.chev} ${openPanel === "text" ? p.chevOpen : ""}`}><OIcon name="ch" size={18}/></span>
     </button>

     <AnimatePresence initial={false}>
      {openPanel === "text" && (
       <motion.div
        key="text"
        className={p.panel}
        initial={{ height:0, opacity:0 }}
        animate={{ height:"auto", opacity:1 }}
        exit={{ height:0, opacity:0 }}
        transition={{ duration:.35, ease:[0.22,1,0.36,1] }}
       >
        <div className={`${p.panelIn} ${styles.fontScaleGrid}`}>
         {FONT_SCALE_OPTIONS.map(opt=>{
          const active = fontScale === opt.value
          return(
           <button
            key={opt.value}
            className={`${styles.fontScaleOption} ${active ? styles.fontScaleOptionActive : ""}`}
            onClick={()=>handlePickFontScale(opt.value)}
           >
            <span className={styles.fontScalePreview} style={{ fontSize:`${16 * opt.value}px` }}>Aa</span>
            <span className={styles.fontScaleLabel}>{opt.label}{active && <Check size={12}/>}</span>
           </button>
          )
         })}
        </div>
       </motion.div>
      )}
     </AnimatePresence>

     <button className={p.row} onClick={()=>navigate("/termos-de-uso")}>
      <span className={p.rIcon}><OIcon name="confissao" size={22}/></span>
      <span className={p.rText}><strong className="o-dp">Termos e Política</strong><small>Privacidade e consentimento</small></span>
      <OIcon name="ch" size={18}/>
     </button>

     {profile.isAdmin && (
      <button className={p.row} onClick={()=>navigate("/oratio/admin")}>
       <span className={p.rIcon}><OIcon name="star" size={22}/></span>
       <span className={p.rText}><strong className="o-dp">Painel administrador</strong><small>Usuários, estatísticas e dados</small></span>
       <OIcon name="ch" size={18}/>
      </button>
     )}

    </div>

    {profile.pendingEmail && (
     <div className={styles.pendingEmailBanner}>
      <span>
       Confirmação pendente para <strong>{profile.pendingEmail}</strong>.
       Verifique a caixa de entrada desse email.
      </span>
      <button className={styles.pendingEmailCancel} onClick={handleCancelEmailChange}>
       Cancelar
      </button>
     </div>
    )}

    {profile.hasPassword === false && (
     <p className={p.notice}>
      <strong>Defina uma senha.</strong> Sua conta entra com Google; uma senha serve de reserva.
     </p>
    )}

    <div className={p.account}>

     <span className={`o-eb ${p.accountEb}`}>Conta</span>

     <div className={p.accountRow}>

      <button className={p.logout} onClick={logout} disabled={loggingOut}>
       {loggingOut ? (<><span className={styles.logoutSpinner}/>Saindo...</>) : (<><OIcon name="out" size={18}/>Sair</>)}
      </button>

      <button className={p.delete} onClick={()=>setDeleteAccountOpen(true)}>
       Excluir minha conta
      </button>

     </div>

    </div>

   </div>

   <ConfirmModal
    open={pushConfirm === "enable"}
    title="Ativar notificações"
    message="Você passará a receber lembretes de oração, liturgia e novidades também fora do app. Pode desligar quando quiser."
    confirmLabel="Ativar"
    cancelLabel="Agora não"
    onConfirm={confirmEnablePush}
    onCancel={()=>setPushConfirm(null)}
   />

   <ConfirmModal
    open={pushConfirm === "disable"}
    title="Desativar notificações"
    message="Você deixará de receber notificações fora do app. Elas continuam guardadas no sino, dentro do aplicativo."
    confirmLabel="Desativar"
    cancelLabel="Cancelar"
    danger
    onConfirm={confirmDisablePush}
    onCancel={()=>setPushConfirm(null)}
   />

   <DeleteAccountModal
    open={deleteAccountOpen}
    userEmail={profile.email}
    /* cache antigo pode não ter os campos — default seguro é o fluxo por senha */
    hasPassword={profile.hasPassword ?? true}
    hasGoogle={profile.hasGoogle ?? false}
    onClose={()=>setDeleteAccountOpen(false)}
   />

  </div>

 )

}


