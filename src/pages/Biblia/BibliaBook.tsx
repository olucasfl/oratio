import styles from "./BibliaBook.module.css"

import {
 useParams,
 useNavigate
} from "react-router-dom"

import {
 useEffect,
 useState
} from "react"

import {
 getBook
} from "../../services/bibliaService"
import type { BibleChapter } from "../../services/bibliaService"


import {
 ChevronLeft,
 Search
} from "lucide-react"

import { motion, useReducedMotion } from "motion/react"
import { bookCategory, bookTestament } from "../../data/bibleCategories"

import useBackOrHome from "../../hooks/useBackOrHome"
export default function BibliaBook(){

 const { book } = useParams()

 const navigate = useNavigate()

 const goBack = useBackOrHome("/oratio/biblia")

 const reduce = useReducedMotion()

 const livro = getBook(book!)

 const [search,setSearch] = useState("")

 useEffect(()=>{

  window.scrollTo({
   top:0,
   behavior:"instant"
  })

 },[])

 if(!livro){

  return(
    <div className={styles.notFound}>
      Livro não encontrado
    </div>
  )

 }

 const capitulosFiltrados =
  livro.capitulos.filter((cap:BibleChapter)=>{

    if(!search) return true

    return cap.capitulo
      .toString()
      .includes(search)

  })

 const categoria = bookCategory(livro.nome)

 return(

  <div
    className={`${styles.container} page-enter`}
    style={{ "--cat":categoria.color } as React.CSSProperties}
  >

    <button
      className={styles.backButton}
      onClick={()=>goBack()}
    >
      <ChevronLeft size={18}/>
      Voltar
    </button>

    {/* CABEÇALHO DO LIVRO */}

    <motion.header
      className={styles.bookHead}
      initial={reduce ? false : { opacity:0, y:22 }}
      animate={{ opacity:1, y:0 }}
      transition={{ duration:.55, ease:[.16,1,.3,1] }}
    >

      <motion.i
        className={styles.bookSpine}
        initial={reduce ? false : { rotateY:-70, opacity:0 }}
        animate={{ rotateY:0, opacity:1 }}
        transition={{ duration:.7, delay:.15, ease:[.16,1,.3,1] }}
      />

      <div className={styles.bookInfo}>
        <span className={styles.bookEyebrow}>
          {bookTestament(livro.nome)} · {categoria.label}
        </span>
        <h1 className={styles.bookTitle}>
          {livro.nome}
        </h1>
        <div className={styles.infoBadge}>
          {livro.capitulos.length} capítulos
        </div>
      </div>

      <label className={styles.searchWrapper}>
        <Search size={16} className={styles.searchIcon}/>
        <input
          type="number"
          placeholder="Número do capítulo"
          value={search}
          onChange={(e)=>setSearch(e.target.value)}
          onWheel={(e)=>e.currentTarget.blur()}
          className={styles.searchInput}
        />
      </label>

    </motion.header>

    {/* CAPÍTULOS */}

    <div className={styles.chapterSection}>

      <span className={styles.chooseLabel}>
        Escolha o capítulo
      </span>

      <div className={styles.chapterGrid}>

        {capitulosFiltrados.length === 0 && (
          <p className={styles.noChapter}>
            Nenhum capítulo com esse número.
          </p>
        )}

        {capitulosFiltrados.map((cap:BibleChapter,index:number)=>(

          <motion.button
            key={cap.capitulo}
            className={styles.chapterButton}
            initial={reduce ? false : { opacity:0, scale:.86, y:10 }}
            animate={{ opacity:1, scale:1, y:0 }}
            transition={{ duration:.35, delay:Math.min(index, 30) * 0.018, ease:[.16,1,.3,1] }}
            whileHover={reduce ? undefined : { y:-3 }}
            whileTap={reduce ? undefined : { scale:.94 }}
            onClick={()=>
              navigate(
                `/oratio/biblia/${book}/${cap.capitulo}`
              )
            }
          >
            <span className={styles.chapterNumber}>
              {cap.capitulo}
            </span>
            <span className={styles.srOnly}>
              Capítulo {cap.capitulo}
            </span>
          </motion.button>

        ))}

      </div>

    </div>

    <div className={styles.pageSpacer}></div>

  </div>

 )

}
