import {
  useEffect,
  useState,
  useRef
} from "react"
import type { TouchEvent } from "react"

import {
  useParams,
  useNavigate,
  useSearchParams
} from "react-router-dom"

import { motion, useReducedMotion } from "motion/react"
import { toast } from "sonner"
import styles from "./RosaryPage.module.css"

import {
  ChevronLeft,
  ChevronRight,
  Check,
  Sparkles,
  Clock
} from "lucide-react"

import {
  getRosary,
  finishRosary,
  startRosary,
  getRosarySession,
  updateRosaryStep
} from "../../services/rosaryService"

import {
  rosaryPrayers
} from "../../utils/rosaryPrayers"

import { latim } from "../../data/latim"

import { isLoggedIn } from "../../utils/auth"

import RosaryMap, { RosaryMini } from "./RosaryMap"
import Skeleton from "../../components/Skeleton/Skeleton"
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal"
import GuestGateModal from "../../components/GuestGateModal/GuestGateModal"

/* =========================
FORMATAR TEMPO
========================= */

function formatElapsed(totalSeconds:number){

  const minutes =
    Math.floor(totalSeconds / 60)

  const seconds =
    totalSeconds % 60

  return (
    String(minutes).padStart(2,"0") +
    ":" +
    String(seconds).padStart(2,"0")
  )

}

export default function RosaryPage(){

  const { type } =
    useParams<{ type:string }>()

  const navigate = useNavigate()

  const [searchParams,setSearchParams] =
    useSearchParams()

  const [latinStep, setLatinStep] = useState<number | null>(null)

  const [steps,setSteps] =
    useState<{ type?:string; title:string; text?:string; [k:string]:unknown }[]>([])

  const [current,setCurrent] =
    useState(0)

  const [loading,setLoading] =
    useState(true)

  const [mapOpen,setMapOpen] =
    useState(false)

  const [loadFailed,setLoadFailed] =
    useState(false)

  const reduce = useReducedMotion()

  const [finished,setFinished] =
    useState(false)

  const [finishing,setFinishing] =
    useState(false)

  const [showGate,setShowGate] =
    useState(false)

  const [
    direction,
    setDirection
  ] = useState<"next"|"prev">(
    "next"
  )

  const [
    resumePrompt,
    setResumePrompt
  ] = useState<{
    step:number
    total:number
  } | null>(null)

  const [elapsed,setElapsed] =
    useState(0)

  const touchStart =
    useRef<number | null>(null)

  const elapsedRef =
    useRef(0)

  const currentRef =
    useRef(0)

  useEffect(()=>{
    elapsedRef.current = elapsed
  },[elapsed])

  useEffect(()=>{
    currentRef.current = current
  },[current])

  /*
  =========================
  LOAD ROSARY
  =========================
  */

  useEffect(()=>{

    if(!type) return

    loadRosary(type)

  },[type])

  async function loadRosary(
    rosaryType:string
  ){

    setLoadFailed(false)

    try{

      /*
      Visitante sem conta: só busca o conteúdo do terço (público).
      Sessão/retomar progresso são recursos ligados a uma conta.
      */
      if(!isLoggedIn()){

        const data =
          await getRosary(
            rosaryType
          )

        setSteps(data)
        setElapsed(0)

        return

      }

      let session:{ elapsedSeconds?:number; currentStep?:number; [k:string]:unknown } | null = null

      try{

        session =
          await getRosarySession(
            rosaryType
          )

      }catch{

        session = null

      }

      if(!session){

        session =
          await startRosary(
            rosaryType
          )

      }

      const data =
        await getRosary(
          rosaryType
        )

      setSteps(data)

      setElapsed(
        session?.elapsedSeconds || 0
      )

      /*
      Voltando de um login feito no meio do terço (ex: pra concluir) —
      a sessão nova sempre nasce no passo 0, então o prompt normal de
      retomar nunca dispararia sozinho. Pula direto pro passo que a
      pessoa estava antes de sair pra logar, em vez de recomeçar do
      início.
      */
      const resumeStepParam =
        searchParams.get("resumeStep")

      if(resumeStepParam !== null){

        const resumeStep =
          Number(resumeStepParam)

        setSearchParams(
          (prev)=>{
            const next = new URLSearchParams(prev)
            next.delete("resumeStep")
            return next
          },
          { replace:true }
        )

        if(
          !Number.isNaN(resumeStep) &&
          resumeStep >= 0 &&
          resumeStep < data.length
        ){

          currentRef.current = resumeStep
          setCurrent(resumeStep)

          return

        }

      }

      const resumeStep = session?.currentStep ?? 0

      if(
        resumeStep > 0 &&
        resumeStep < data.length
      ){

        setResumePrompt({
          step:resumeStep,
          total:data.length
        })

      }

    }catch(err){

      console.log(
        "Erro ao carregar terço",
        err
      )

      setLoadFailed(true)
      toast.error("Não foi possível carregar o terço.")

    }finally{

      setLoading(false)

    }

  }

  /*
  =========================
  RETOMAR / REINICIAR
  =========================
  */

  function handleContinue(){

    if(!resumePrompt) return

    currentRef.current =
      resumePrompt.step

    setCurrent(resumePrompt.step)
    setResumePrompt(null)

  }

  async function handleRestart(){

    if(!type) return

    setResumePrompt(null)

    try{

      await startRosary(type,true)

    }catch{

      console.log(
        "Erro ao reiniciar terço"
      )

    }

    currentRef.current = 0
    elapsedRef.current = 0

    setCurrent(0)
    setElapsed(0)

  }

  /*
  =========================
  TIMER (visual)
  =========================
  */

  useEffect(()=>{

    if(loading || resumePrompt){
      return
    }

    const interval =
      setInterval(()=>{

        setElapsed((prev)=>
          prev + 1
        )

      },1000)

    return ()=>
      clearInterval(interval)

  },[loading,resumePrompt])

  /*
  =========================
  SYNC STEP / TEMPO

  Só existe 1 requisição de
  sincronização em voo por vez.
  Se chegar um pedido novo
  enquanto uma está em andamento,
  ele só é reenviado (com os
  valores mais recentes) depois
  que a anterior terminar — isso
  evita que respostas fora de
  ordem sobrescrevam um passo
  mais avançado com um mais antigo.
  =========================
  */

  const syncInFlight =
    useRef(false)

  const syncPending =
    useRef(false)

  function syncProgress(){

    if(!type) return

    // Sincronizar passo/tempo é um recurso de conta — visitante não tem
    // sessão de terço pra sincronizar.
    if(!isLoggedIn()) return

    if(syncInFlight.current){
      syncPending.current = true
      return
    }

    runSync(type)

  }

  async function runSync(
    rosaryType:string
  ){

    syncInFlight.current = true

    try{

      await updateRosaryStep(
        rosaryType,
        currentRef.current,
        elapsedRef.current
      )

    }catch{

      // ignora, tenta de novo
      // no próximo sync

    }finally{

      syncInFlight.current = false

      if(syncPending.current){

        syncPending.current = false

        runSync(rosaryType)

      }

    }

  }

  useEffect(()=>{

    if(loading || resumePrompt){
      return
    }

    const interval =
      setInterval(
        syncProgress,
        8000
      )

    function handleVisibility(){

      if(document.hidden){
        syncProgress()
      }

    }

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    )

    return ()=>{

      clearInterval(interval)

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      )

      // salva o progresso ao sair
      // da tela (troca de rota
      // dentro do app, botão
      // "Sair do Terço" etc.),
      // caso contrário isso não é
      // pego pelo visibilitychange
      syncProgress()

    }

  },[loading,resumePrompt,type])

  /*
  =========================
  GROUP
  =========================
  */

  function getCurrentGroup(){

    const currentStep =
      steps[current]

    if(!currentStep?.title){
      return null
    }

    const baseTitle =
      currentStep.title.replace(
        /\s\d+\/\d+/,
        ""
      )

    const ignore = [

      "Sinal da Santa Cruz",

      "Pai Nosso",

      "Credo",

      "Glória ao Pai",

      "Salve Rainha",

      "Jaculatória de Fátima",

      "Oração ao Espírito Santo"

    ]

    if(
      ignore.includes(baseTitle)
    ){
      return null
    }

    let start = current

    while(

      start > 0 &&

      steps[start - 1]
        ?.title
        ?.replace(
          /\s\d+\/\d+/,
          ""
        ) === baseTitle

    ){

      start--

    }

    let end = current

    while(

      end < steps.length - 1 &&

      steps[end + 1]
        ?.title
        ?.replace(
          /\s\d+\/\d+/,
          ""
        ) === baseTitle

    ){

      end++

    }

    const total =
      end - start + 1

    if(total <= 1){
      return null
    }

    const index =
      current - start + 1

    return {
      total,
      index,
      start,
      baseTitle
    }

  }

  const group =
    getCurrentGroup()

  /*
  =========================
  NAVIGATION
  =========================
  */

  function next(){

    setCurrent((prev)=>{

      if(
        prev >= steps.length - 1
      ){
        return prev
      }

      setDirection("next")

      const newStep = prev + 1

      currentRef.current = newStep

      syncProgress()

      return newStep

    })

  }

  /*
  Pula direto para um passo (toque numa conta do terço). Quem já rezou as
  10 Ave-Marias toca na 10ª e não precisa apertar "Próximo" nove vezes.
  Fora do updater do setCurrent de propósito: o sync de progresso lê
  currentRef, então o ref tem que estar certo antes de chamar syncProgress.
  */
  function goTo(step:number){

    if(
      step < 0 ||
      step > steps.length - 1 ||
      step === currentRef.current
    ){
      return
    }

    setDirection(
      step > currentRef.current
      ? "next"
      : "prev"
    )

    currentRef.current = step

    setCurrent(step)

    syncProgress()

  }

  function prev(){

    setCurrent((prev)=>{

      if(prev <= 0){
        return prev
      }

      setDirection("prev")

      const newStep = prev - 1

      currentRef.current = newStep

      syncProgress()

      return newStep

    })

  }

  /*
  =========================
  SWIPE
  =========================
  */

  function handleTouchStart(
    e:TouchEvent<HTMLElement>
  ){

    touchStart.current =
      e.touches[0].clientX

  }

  function handleTouchEnd(
    e:TouchEvent<HTMLElement>
  ){

    if(
      touchStart.current === null
    ){
      return
    }

    const diff =
      e.changedTouches[0].clientX -
      touchStart.current

    if(diff < -60){
      next()
    }

    if(diff > 60){
      prev()
    }

    touchStart.current = null

  }

  /*
  =========================
  LOADING
  =========================
  */

  if(loading){

    return(

      <main className={`${styles.page} page-enter`}>

        <div style={{padding:"20px 20px 0"}}>
          <button
            style={{background:"none",border:"none",display:"flex",alignItems:"center",gap:6,color:"var(--oratio-primary)",fontSize:15,cursor:"pointer",fontFamily:"var(--oratio-font-text)"}}
            onClick={()=>navigate("/oratio/rosary")}
          >
            <ChevronLeft size={18}/>
            Voltar
          </button>
        </div>

        <div style={{display:"flex",flexDirection:"column",gap:16,padding:"24px 20px"}}>
          <Skeleton height={26} width="65%" radius={8}/>
          <Skeleton height={18} width="45%" radius={6}/>
          <Skeleton height={200} width="100%" radius={20}/>
          <Skeleton height={56} width="100%" radius={12}/>
          <Skeleton height={56} width="100%" radius={12}/>
        </div>

      </main>

    )

  }

  /*
  =========================
  EMPTY
  =========================
  */

  if(!steps.length){

    return(

      <div className={styles.loading}>

        <motion.div
          className={styles.errorCard}
          role="alert"
          initial={reduce ? false : { opacity:0, y:18 }}
          animate={{ opacity:1, y:0 }}
          transition={{ duration:.5, ease:[.16,1,.3,1] }}
        >

          <p>
            Não foi possível
            carregar o terço.
          </p>

          {loadFailed && (
            <small>
              Verifique a conexão e tente de novo.
            </small>
          )}

          <div className={styles.errorActions}>
            <button
              type="button"
              className={styles.errorRetry}
              onClick={()=>{
                if(!type) return
                setLoading(true)
                loadRosary(type)
              }}
            >
              Tentar novamente
            </button>
            <button
              type="button"
              className={styles.errorBack}
              onClick={()=>navigate("/oratio/rosary")}
            >
              Voltar
            </button>
          </div>

        </motion.div>

      </div>

    )

  }

  const step = steps[current]

  // Latim: sempre começa em português; só aparece se a pessoa clicar (e volta ao PT ao mudar de passo).
  const prayerKey = step?.type === "prayer"
    ? step.title.replace(/\s\d+\/\d+/, "")
    : ""
  const latinPrayer = prayerKey ? latim[prayerKey] : undefined
  const showLatin = !!latinPrayer && latinStep === current

  const isLastStep =
    current === steps.length - 1

  /*
  =========================
  FINISH
  =========================
  */

  async function handleFinish(){

    if(!isLoggedIn()){
      setShowGate(true)
      return
    }

    if(finishing || !type){
      return
    }

    try{

      setFinishing(true)

      await finishRosary(type)

      setFinished(true)

      setTimeout(()=>{

        navigate(
          "/oratio/rosary"
        )

      },2000)

    }catch{

      console.log(
        "Erro ao finalizar terço"
      )

    }finally{

      setFinishing(false)

    }

  }

  /*
  =========================
  PROGRESS
  =========================
  */

  const progress =
    ((current + 1) /
    steps.length) * 100

  /*
  =========================
  RENDER
  =========================
  */

  return(

    <main
      className={`${styles.page} page-enter`}
      onTouchStart={
        handleTouchStart
      }
      onTouchEnd={
        handleTouchEnd
      }
    >

      <ConfirmModal
        open={resumePrompt !== null}
        title="Retomar terço?"
        message={
          resumePrompt
          ? `Você parou no passo ${resumePrompt.step + 1} de ${resumePrompt.total}. Deseja continuar de onde parou ou começar do início?`
          : ""
        }
        confirmLabel="Continuar de onde parei"
        cancelLabel="Começar do zero"
        onConfirm={handleContinue}
        onCancel={handleRestart}
      />

      {finished && (

        <div
          className={
            styles.finishedOverlay
          }
        >

          <div
            className={
              styles.finishedCard
            }
          >

            <div
              className={
                styles.finishedIcon
              }
            >

              <Sparkles size={30}/>

            </div>

            <h2>
              Terço concluído
            </h2>

            <p>
              Que Nossa Senhora
              interceda por você.
            </p>

          </div>

        </div>

      )}

      <section
        className={styles.container}
      >

        {/* =========================
        HEADER
        ========================= */}

        <div className={styles.headerRow}>

          <button
            className={styles.back}
            onClick={()=>{
              syncProgress()
              navigate("/oratio/rosary")
            }}
          >

            <ChevronLeft size={18}/>

            <span>
              Sair do Terço
            </span>

          </button>

          <div className={styles.timer}>

            <Clock size={13}/>

            <span>
              {formatElapsed(elapsed)}
            </span>

          </div>

        </div>

        {/* =========================
        PROGRESSO — barra + terço em miniatura (abre o mapa)
        ========================= */}

        <button
          type="button"
          className={styles.progressCard}
          onClick={()=>setMapOpen(true)}
          aria-label="Abrir o mapa do terço"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          <RosaryMini steps={steps} current={current}/>
          <span className={styles.progressBody}>
            <span className={styles.progressTop}>
              <span>Progresso</span>
              <b>{current + 1}{" / "}{steps.length}</b>
            </span>
            <span className={styles.progressBar}>
              <motion.span
                className={styles.progressFill}
                initial={false}
                animate={{ width:`${progress}%` }}
                transition={reduce ? { duration:0 } : { type:"spring", stiffness:140, damping:22 }}
              />
            </span>
            <small>Toque para ver o terço e ir a qualquer conta</small>
          </span>
        </button>

        {mapOpen && (
          <RosaryMap
            steps={steps}
            current={current}
            onPick={goTo}
            onClose={()=>setMapOpen(false)}
          />
        )}

        {/* =========================
        ROSARY GROUP
        ========================= */}

        {group &&
        group.total > 1 && (

          <div
            className={
              styles.rosary
            }
          >

            {Array.from({
              length:group.total
            }).map((_,i)=>{

              const active =
                i < group.index

              const isCurrent =
                i === group.index - 1

              return(

                <button
                  type="button"
                  key={i}
                  className={
                    active
                    ? styles.beadActive
                    : styles.bead
                  }
                  onClick={()=>goTo(group.start + i)}
                  aria-label={`${group.baseTitle} ${i + 1} de ${group.total}`}
                  aria-current={isCurrent ? "step" : undefined}
                >

                  {i + 1}

                </button>

              )

            })}

          </div>

        )}

        {/* =========================
        CONTENT
        ========================= */}

        <div
          key={current}
          className={
            direction === "next"
            ? styles.slideNext
            : styles.slidePrev
          }
        >

          {step.type ===
          "mystery" && (

            <div
              className={
                styles.mystery
              }
            >

              <h2>
                {step.title}
              </h2>

              <div
                className={
                  styles.text
                }
              >

                {step.text}

              </div>

            </div>

          )}

          {step.type ===
          "prayer" && (

            <div
              className={
                styles.prayer
              }
            >

              <h2>

                {step.title.replace(
                  /\s\d+\/\d+/,
                  ""
                )}

              </h2>

              {latinPrayer && (
                <button
                  type="button"
                  className={styles.langToggle}
                  aria-pressed={showLatin}
                  onClick={() =>
                    setLatinStep(showLatin ? null : current)
                  }
                >
                  {showLatin ? "Ver em português" : "Ver em latim"}
                </button>
              )}

              <div
                className={
                  styles.text
                }
                lang={showLatin ? "la" : undefined}
              >

                {showLatin ? latinPrayer.texto : step.text ||

                rosaryPrayers[
                  step.title.replace(
                    /\s\d+\/\d+/,
                    ""
                  )
                ]}

              </div>

            </div>

          )}

        </div>

        <div
          className={
            styles.pageSpacer
          }
        />

      </section>

      {/* =========================
      BOTTOM BAR
      ========================= */}

      <div
        className={
          styles.bottomBar
        }
      >

        {current > 0 && (

          <button
            className={styles.prev}
            onClick={prev}
          >

            <ChevronLeft size={18}/>

            <span>
              Anterior
            </span>

          </button>

        )}

        {isLastStep ? (

          <button
            className={styles.finish}
            onClick={
              handleFinish
            }
            disabled={finishing}
          >

            {finishing ? (

              <div
                className={
                  styles.spinner
                }
              />

            ) : (

              <>

                <Check size={18}/>

                <span>
                  Concluir
                </span>

              </>

            )}

          </button>

        ) : (

          <button
            className={styles.next}
            onClick={next}
          >

            <span>
              Próximo
            </span>

            <ChevronRight
              size={18}
            />

          </button>

        )}

      </div>

      <GuestGateModal
        open={showGate}
        message="Crie uma conta para concluir o terço e acompanhar seu progresso espiritual."
        onClose={()=>setShowGate(false)}
        redirectPath={`/oratio/rosary/${type}?resumeStep=${current}`}
      />

    </main>

  )

}
