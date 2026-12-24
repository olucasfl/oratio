import { toast } from "sonner"
import {
  useState,
  useEffect
} from "react"

import styles from "./RosaryHome.module.css"

import { useNavigate }
from "react-router-dom"

import {
  ChevronLeft,
  Sparkles,
  Church,
  Shield,
  Heart,
  Flame,
  Stars,
  Cross,
  Search,
  RotateCcw
} from "lucide-react"


import { ROSARY_DAYS, rosaryOfTheDay, WEEKDAY_NAMES }
from "../../utils/rosaryDays"

import { getRosaryProgress }
from "../../services/rosaryService"

import { ROSARIES }
from "../../utils/rosaryList"

import { usePullToRefresh }
from "../../hooks/usePullToRefresh"

import { buildRosaryShareText }
from "../../utils/rosaryShareText"

import ShareReadingButton
from "../../components/ShareReadingButton/ShareReadingButton"

import useBackOrHome from "../../hooks/useBackOrHome"
/* =========================
NORMALIZAR TEXTO
========================= */

function normalizeText(
  text:string
){

  return text
    .normalize("NFD")
    .replace(
      /\p{Diacritic}/gu,
      ""
    )
    .toLowerCase()

}

export default function RosaryHome(){

  const navigate = useNavigate()

  const goBack = useBackOrHome("/oratio/home")

  const [search,setSearch] =
    useState("")

  const [progressMap,setProgressMap] =
    useState<Record<string,{
      currentStep:number
      totalSteps:number
    }>>({})

  async function loadProgress(){

    try{

      const data =
        await getRosaryProgress()

      const map:Record<string,{
        currentStep:number
        totalSteps:number
      }> = {}

      for(const p of data || []){
        map[p.type] = {
          currentStep:p.currentStep,
          totalSteps:p.totalSteps
        }
      }

      setProgressMap(map)

    }catch{

      console.log(
        "Erro ao carregar progresso dos terços"
      )

      toast.error("Não foi possível carregar o seu progresso nos terços.")

    }

  }

  useEffect(()=>{

    // carga inicial: o setState acontece só depois do await
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadProgress()

  },[])

  usePullToRefresh(loadProgress)

  function goToRosary(
    slug:string
  ){

    navigate(
      `/oratio/rosary/${slug}`
    )

  }

  function getIcon(slug:string){

    if(
      slug === "gozosos" ||
      slug === "gloriosos"
    ){
      return <Sparkles size={22}/>
    }

    if(slug === "dolorosos"){
      return <Heart size={22}/>
    }

    if(slug === "luminosos"){
      return <Stars size={22}/>
    }

    if(
      slug.includes("miguel") ||
      slug.includes("bento")
    ){
      return <Shield size={22}/>
    }

    if(
      slug.includes("espirito")
    ){
      return <Flame size={22}/>
    }

    if(slug === "via-sacra"){
      return <Cross size={22}/>
    }

    return <Church size={22}/>

  }

  /*
  =========================
  FILTRO
  =========================
  */

  const searchText =
    normalizeText(search.trim())

  const filteredRosaries =
    !searchText
      ? ROSARIES
      : ROSARIES.filter((r)=>

          normalizeText(r.name)
            .includes(searchText)

        )

  /*
  Atalho do dia: só sugere (nada some nem muda de ordem na lista abaixo) e
  sai de cena enquanto a pessoa busca outro terço.
  */
  const todaySlug = rosaryOfTheDay()
  const todayRosary =
    ROSARIES.find((r)=>r.slug === todaySlug)
  const todayProgress =
    progressMap[todaySlug]

  return(

    <main className={`${styles.page} page-enter`}>

      <section className={styles.container}>

        <button
          className={styles.backButton}
          onClick={()=>goBack()}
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

          <div className={styles.badge}>

            <Sparkles size={17}/>

            <span>
              Espiritualidade Católica
            </span>

          </div>

          <h1>
            Terços
          </h1>

          <p>
            Escolha um terço para
            meditar, rezar e viver
            momentos profundos de
            espiritualidade.
          </p>

        </div>

        {/* =========================
        BUSCA
        ========================= */}

        <div className={styles.searchWrapper}>

          <div className={styles.searchBox}>

            <Search size={18}/>

            <input
              type="text"
              placeholder="Pesquisar terço..."
              value={search}
              onChange={(e)=>
                setSearch(
                  e.target.value
                )
              }
            />

          </div>

        </div>

        {/* =========================
        HOJE
        ========================= */}

        {todayRosary && !searchText && (

          <section
            className={styles.today}
            aria-label="Terço sugerido para hoje"
          >

            <div className={styles.todayText}>

              <span className={styles.todayLabel}>
                Hoje · {WEEKDAY_NAMES[new Date().getDay()]}
              </span>

              <strong>
                {todayRosary.name}
              </strong>

              <small>
                Sugerido para hoje
              </small>

            </div>

            <button
              type="button"
              className={styles.todayButton}
              onClick={()=>
                goToRosary(todayRosary.slug)
              }
            >
              {todayProgress
                ? "Continuar"
                : "Rezar o de hoje"}
            </button>

          </section>

        )}

        {/* =========================
        LIST
        ========================= */}

        <div className={styles.list}>

          {filteredRosaries.length === 0 && (

            <div className={styles.empty}>

              <Church size={34}/>

              <p>
                Nenhum terço
                encontrado.
              </p>

            </div>

          )}

          {filteredRosaries.map((r)=>(

            <div
              key={r.slug}
              className={styles.card}
              onClick={()=>
                goToRosary(r.slug)
              }
            >

              {/* o controle acessível é só a parte esquerda: o botão de compartilhar
                  fica ao lado, não dentro de outro botão */}
              <div
                className={styles.cardLeft}
                role="button"
                tabIndex={0}
                onKeyDown={(e)=>{
                  if(e.key === "Enter" || e.key === " "){
                    e.preventDefault()
                    goToRosary(r.slug)
                  }
                }}
              >

                <div
                  className={styles.iconBox}
                >

                  {getIcon(r.slug)}

                </div>

                <div
                  className={styles.cardInfo}
                >

                  <strong>
                    {r.name}
                    {r.slug === todaySlug && (
                      <em className={styles.todayBadge}>
                        Hoje
                      </em>
                    )}
                  </strong>

                  {ROSARY_DAYS[r.slug] && (

                    <span>
                      {ROSARY_DAYS[r.slug]}
                    </span>

                  )}

                  {progressMap[r.slug] && (

                    <span className={styles.resumeBadge}>

                      <RotateCcw size={12}/>

                      Continuar · {" "}
                      {progressMap[r.slug].currentStep + 1}
                      /
                      {progressMap[r.slug].totalSteps}

                    </span>

                  )}

                </div>

              </div>

              <div className={styles.cardRight}>

                <ShareReadingButton
                  compact
                  onStopPropagation
                  label={r.name}
                  buildText={()=>
                    buildRosaryShareText(
                      r.name,
                      `${window.location.origin}/oratio/rosary/${encodeURIComponent(r.slug)}`
                    )
                  }
                />

                <div className={styles.arrow}>
                  →
                </div>

              </div>

            </div>

          ))}

        </div>

      </section>

      <div className={styles.pageSpacer}/>

    </main>

  )

}