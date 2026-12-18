import { toast } from "sonner"
import { useEffect,useState } from "react"

import {
  useNavigate,
  useParams
} from "react-router-dom"

import {
  ChevronLeft,
  BookOpen,
  LoaderCircle,
  Check
} from "lucide-react"

import styles from "./Prayers.module.css"

import {
  getPrayer,
  completePrayer
} from "../../services/prayersService"

import { isLoggedIn } from "../../utils/auth"

import { latim } from "../../data/latim"
import { buildPrayerShareText } from "../../utils/prayerShareText"


import GuestGateModal
from "../../components/GuestGateModal/GuestGateModal"

import ShareReadingButton
from "../../components/ShareReadingButton/ShareReadingButton"

export default function Prayers(){

  const { id } =
    useParams<{ id:string }>()

  const navigate = useNavigate()

  const [prayer,setPrayer] =
    useState<{ title:string; content?:string; [k:string]:unknown } | null>(null)

  const [loading,setLoading] =
    useState(true)

  // Latim: sempre começa em português; só aparece se a pessoa clicar.
  const [showLatin,setShowLatin] =
    useState(false)

  const [completing,setCompleting] =
    useState(false)

  const [showGate,setShowGate] =
    useState(false)

  useEffect(()=>{

    if(!id){
      return
    }

    loadPrayer(id)

  },[id])

  async function loadPrayer(
    prayerId:string
  ){

    try{

      const data =
        await getPrayer(prayerId)

      setPrayer(data)

    }catch{

      console.log(
        "Erro ao carregar oração"
      )

      toast.error("Não foi possível carregar a oração.")

    }finally{

      setLoading(false)

    }

  }

  async function handleComplete(){

    if(!isLoggedIn()){
      setShowGate(true)
      return
    }

    try{

      setCompleting(true)

      await completePrayer()

      navigate("/oratio/prayers")

    }catch{

      console.log(
        "Erro ao registrar oração"
      )

      toast.error("Não foi possível registrar a oração. Tente de novo.")

    }finally{

      setCompleting(false)

    }

  }

  /*
  =========================
  LOADING
  =========================
  */

  if(loading){

    return(

      <main className={`${styles.page} page-enter`}>

        <section className={styles.container}>

          <button className={styles.backButton} onClick={()=>navigate("/oratio/prayers")}>
            <ChevronLeft size={18}/>
            <span>Voltar</span>
          </button>

          <div style={{display:"flex",flexDirection:"column",gap:14,paddingTop:16}}>
            <div className="skeleton" style={{height:28,width:"55%",borderRadius:8}}/>
            <div className="skeleton" style={{height:18,width:"35%",borderRadius:6}}/>
            <div className="skeleton" style={{height:160,width:"100%",borderRadius:16}}/>
            <div className="skeleton" style={{height:120,width:"100%",borderRadius:16}}/>
            <div className="skeleton" style={{height:120,width:"100%",borderRadius:16}}/>
          </div>

        </section>

      </main>

    )

  }

  /*
  =========================
  NOT FOUND
  =========================
  */

  if(!prayer){

    return(

      <div className={styles.loadingPage}>

        <div className={styles.loadingCard}>

          <BookOpen size={42}/>

          <p>
            Oração não encontrada
          </p>

          <button
            type="button"
            className={styles.errorRetry}
            onClick={()=>{ if(id){ setLoading(true); loadPrayer(id) } }}
          >
            Tentar novamente
          </button>

        </div>

      </div>

    )

  }

  return(

    <main className={`${styles.page} page-enter`}>

      <section className={styles.container}>

        <button
          className={styles.backButton}
          onClick={()=>navigate("/oratio/prayers")}
        >

          <ChevronLeft size={18}/>

          <span>
            Voltar
          </span>

        </button>

        {/* =========================
        HEADER
        ========================= */}

        <div className={styles.header}>

          <div className={styles.iconBox}>

            <BookOpen size={24}/>

          </div>

          <div>

            <h1>
              {prayer.title}
            </h1>

            <p>
              Momento de oração
              e espiritualidade
            </p>

          </div>

          <div className={styles.shareWrap}>
            <ShareReadingButton
              compact
              label="oração"
              buildText={()=>
                buildPrayerShareText(
                  prayer.title,
                  `${window.location.origin}/oratio/prayer/${encodeURIComponent(id!)}`
                )
              }
            />
          </div>

        </div>

        {/* =========================
        PRAYER
        ========================= */}

        <div className={styles.prayerBox}>

          {latim[prayer.title] && (
            <button
              type="button"
              className={styles.langToggle}
              aria-pressed={showLatin}
              onClick={()=>setShowLatin(v=>!v)}
            >
              {showLatin ? "Ver em português" : "Ver em latim"}
            </button>
          )}

          <pre
            className={styles.text}
            lang={showLatin && latim[prayer.title] ? "la" : undefined}
          >

            {showLatin && latim[prayer.title]
              ? latim[prayer.title].texto
              : prayer.content || ""}

          </pre>

        </div>

        {/* =========================
        COMPLETE
        ========================= */}

        <button
          className={styles.completeButton}
          onClick={handleComplete}
          disabled={completing}
        >

          {completing ? (

            <>
              <LoaderCircle
                size={20}
                className={styles.buttonSpinner}
              />

              <span>
                Registrando...
              </span>
            </>

          ) : (

            <>
              <Check size={20}/>

              <span>
                Concluir oração
              </span>
            </>

          )}

        </button>

      </section>

      <div className={styles.pageSpacer}/>

      <GuestGateModal
        open={showGate}
        message="Crie uma conta para concluir suas orações e acompanhar seu progresso espiritual."
        onClose={()=>setShowGate(false)}
      />

    </main>

  )

}