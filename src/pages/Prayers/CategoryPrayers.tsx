import { toast } from "sonner"
import { useEffect,useState } from "react"
import { motion } from "motion/react"
import { enterProps } from "../../components/Motion/enter"
import {
  useParams,
  useNavigate
} from "react-router-dom"

import {
  ChevronLeft,
  Search,
  BookOpen
} from "lucide-react"

import styles from "./CategoryPrayers.module.css"

import {
  getPrayersByCategory
} from "../../services/prayersService"

import { usePullToRefresh }
from "../../hooks/usePullToRefresh"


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
      /[\u0300-\u036f]/g,
      ""
    )
    .toLowerCase()

}

export default function CategoryPrayers(){

  const { slug } = useParams()
  const categoryTitle =
    slug && /^[a-z-]+$/.test(slug)
      ? slug.replace(/-/g, " ").replace(/^./, (c)=>c.toUpperCase())
      : "Orações"

  const navigate = useNavigate()

  const goBack = useBackOrHome("/oratio/prayers")

  const [prayers,setPrayers] =
    useState<{ id?:string; title?:string; [k:string]:unknown }[]>([])

  const [loading,setLoading] =
    useState(true)

  const [failed,setFailed] =
    useState(false)

  const [search,setSearch] =
    useState("")

  useEffect(()=>{

    load()

  },[slug])

  usePullToRefresh(load)

  async function load(){

    if(!slug){
      return
    }

    setFailed(false)

    try{

      const data =
        await getPrayersByCategory(slug)

      setPrayers(data || [])

    }catch{

      console.log(
        "Erro ao carregar orações"
      )

      setFailed(true)
      toast.error("Não foi possível carregar as orações.")

    }finally{

      setLoading(false)

    }

  }

  /*
  =========================
  FILTRO
  =========================
  */

  const searchText =
    normalizeText(search.trim())

  const filteredPrayers =
    !searchText
      ? prayers
      : prayers.filter((p)=>{

          const title =
            normalizeText(
              p?.title || ""
            )

          return title.includes(
            searchText
          )

        })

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

        <div className={styles.header}>

          <span className={styles.eyebrow}>
            Categoria
          </span>

          <h1>
            {categoryTitle}
          </h1>

        </div>

        {/* =========================
        BUSCA
        ========================= */}

        <div className={styles.searchWrapper}>

          <div className={styles.searchBox}>

            <Search size={18}/>

            <input
              type="text"
              placeholder="Pesquisar oração..."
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
        LISTA
        ========================= */}

        <div className={styles.list}>

          {loading && (

            <>
              {[1,2,3,4].map(item=>(

                <div
                  key={item}
                  className={`skeleton ${styles.skeletonItem}`}
                />

              ))}
            </>

          )}

          {!loading &&
          failed && (

            <div className={styles.errorBox} role="alert">

              <BookOpen size={34}/>

              <p>
                Não foi possível
                carregar as orações.
              </p>

              <button
                type="button"
                className={styles.errorRetry}
                onClick={()=>{ setLoading(true); load() }}
              >
                Tentar novamente
              </button>

            </div>

          )}

          {!loading &&
          !failed &&
          filteredPrayers.length === 0 && (

            <div className={styles.empty}>

              <BookOpen size={34}/>

              <p>
                Nenhuma oração
                encontrada.
              </p>

            </div>

          )}

          {!loading &&
          filteredPrayers.map((p,i)=>(

            <motion.button {...enterProps(i)} key={p.id}
              className={styles.card}
              onClick={()=>
                navigate(
                  `/oratio/prayer/${p.id}`
                )
              }
            >

              <div className={styles.cardLeft}>

                <div
                  className={styles.iconBox}
                >

                  <BookOpen size={20}/>

                </div>

                <div
                  className={styles.cardInfo}
                >

                  <strong>
                    {p.title}
                  </strong>

                  <span>
                    Abrir oração
                  </span>

                </div>

              </div>

              <div className={styles.arrow}>
                →
              </div>

            </motion.button>

          ))}

        </div>

      </section>

      <div className={styles.pageSpacer}/>

    </main>

  )

}