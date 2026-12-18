import { toast } from "sonner"
import { useEffect,useState } from "react"
import { motion } from "motion/react"
import { enterProps } from "../../components/Motion/enter"
import { useNavigate } from "react-router-dom"

import {
  ChevronLeft,
  Sparkles,
  Heart,
  BookOpen,
  ShieldCheck
} from "lucide-react"

import styles from "./PrayersCategories.module.css"

import { getPrayerCategories }
from "../../services/prayersService"

import { usePullToRefresh }
from "../../hooks/usePullToRefresh"


import useBackOrHome from "../../hooks/useBackOrHome"
type Category = {

  id:string
  name:string
  slug:string

}

export default function PrayersCategories(){

  const navigate = useNavigate()

  const goBack = useBackOrHome("/oratio/home")

  const [categories,setCategories] =
    useState<Category[]>([])

  const [loading,setLoading] =
    useState(true)

  const [failed,setFailed] =
    useState(false)

  useEffect(()=>{

    loadCategories()

  },[])

  usePullToRefresh(loadCategories)

  async function loadCategories(){

    setFailed(false)

    try{

      const data =
        await getPrayerCategories()

      setCategories(data || [])

    }catch{

      console.log(
        "Erro ao carregar categorias"
      )

      setFailed(true)
      toast.error("Não foi possível carregar as orações.")

    }finally{

      setLoading(false)

    }

  }

  function handleNavigate(
    slug:string
  ){

    if(slug === "tercos"){

      navigate("/oratio/rosary")

      return

    }

    navigate(
      `/oratio/prayers/${slug}`
    )

  }

  function getIcon(slug:string){

    if(slug === "tercos"){
      return <Sparkles size={22}/>
    }

    if(slug.includes("cura")){
      return <Heart size={22}/>
    }

    if(slug.includes("prote")){
      return <ShieldCheck size={22}/>
    }

    return <BookOpen size={22}/>

  }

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

          <div className={styles.badge}>

            <Sparkles size={18}/>

            <span>
              Orações Católicas
            </span>

          </div>

          <h1>
            Categorias
          </h1>

          <p>
            Escolha uma categoria
            para encontrar orações,
            terços e devoções da
            tradição católica.
          </p>

        </div>

        <div className={styles.categories}>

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
                onClick={()=>{ setLoading(true); loadCategories() }}
              >
                Tentar novamente
              </button>

            </div>

          )}

          {!loading &&
          !failed &&
          categories.length === 0 && (

            <div className={styles.empty}>

              <BookOpen size={34}/>

              <p>
                Nenhuma categoria
                disponível.
              </p>

            </div>

          )}

          {!loading &&
          categories.map((cat,i)=>(

            <motion.button {...enterProps(i)} key={cat.id}
              className={styles.card}
              onClick={()=>
                handleNavigate(cat.slug)
              }
            >

              <div className={styles.cardLeft}>

                <div className={styles.iconBox}>

                  {getIcon(cat.slug)}

                </div>

                <div
                  className={styles.cardInfo}
                >

                  <strong>
                    {cat.name}
                  </strong>

                  <span>
                    Abrir categoria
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