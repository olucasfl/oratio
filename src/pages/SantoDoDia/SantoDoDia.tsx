import { useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { useState } from "react"
import { Maximize2 } from "lucide-react"
import OIcon from "../../components/OIcon/OIcon"
import PhotoLightbox from "../../components/PhotoLightbox/PhotoLightbox"

import styles from "./SantoDoDia.module.css"


import { useLiturgy } from "../../hooks/useLiturgy"
import type { LiturgyData } from "../../hooks/useLiturgy"
import { resolveSaintOfDay } from "../../utils/saintOfDay"
import { useSaintPhoto } from "../../hooks/useSaintPhoto"

import { dataValida } from "../../utils/voxLinks"
import useBackOrHome from "../../hooks/useBackOrHome"
import LoadingScreen from "../../components/LoadingScreen/LoadingScreen"
export default function SantoDoDia(){

  const navigate = useNavigate()

  const goBack = useBackOrHome("/oratio/home")
  const location = useLocation()

  const navState = location.state as { liturgy?: LiturgyData; dateOffset?: number } | null
  const stateLiturgy = navState?.liturgy
  const stateOffset = navState?.dateOffset

  /* ?data=AAAA-MM-DD (link do Vox: "o santo de amanhã"): dias de diferença para hoje, no calendário local */
  const [searchParams] = useSearchParams()
  const queryOffset = (()=>{
    const q = searchParams.get("data") ?? ""
    if(!dataValida(q)) return 0
    const alvo = Date.UTC(Number(q.slice(0,4)), Number(q.slice(5,7)) - 1, Number(q.slice(8,10)))
    const agora = new Date()
    const hoje = Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate())
    return Math.round((alvo - hoje) / 86400000)
  })()

  // fallback: se a página for aberta direto (sem vir do Home),
  // busca a liturgia do dia pedido (hoje, se não houver ?data=) do zero
  const {
    liturgy: fetchedLiturgy,
    loadingLiturgy
  } = useLiturgy(queryOffset, false)

  const liturgy = stateLiturgy ?? fetchedLiturgy
  const dateOffset = stateLiturgy ? (stateOffset ?? 0) : queryOffset

  const [zoom,setZoom] = useState(false)

  const info = resolveSaintOfDay(liturgy)
  const photo = useSaintPhoto(info?.nome)

  const loading = !stateLiturgy && loadingLiturgy && !liturgy

  const intro =
    dateOffset === 0 ? "Hoje" :
    dateOffset === -1 ? "Ontem" :
    dateOffset === 1 ? "Amanhã" :
    "Nesse dia"

  return(

    <main className={`${styles.page} page-enter`}>

      <header className={`${styles.hero} ${info && !loading ? "" : styles.heroSlim}`}>

        <span className={styles.ringA} aria-hidden="true"/>
        <span className={styles.ringB} aria-hidden="true"/>

        {photo && info && !loading && (
          <img className={styles.photo} src={photo} alt="" referrerPolicy="no-referrer" onError={(e)=>{ e.currentTarget.style.display = "none" }}/>
        )}

        {photo && info && !loading && (
          <button
            type="button"
            className={styles.zoomButton}
            onClick={()=>setZoom(true)}
            aria-label={`Ampliar foto de ${info.nome}`}
          >
            <Maximize2 size={18} aria-hidden="true"/>
          </button>
        )}

        <button className={styles.backButton} onClick={()=>goBack()}>
          <OIcon name="back" size={18}/>
          Voltar
        </button>

        {!loading && info && (

          <div className={styles.heroBody}>

            {!photo && (
              <span className={`o-cz ${styles.monogram}`} aria-hidden="true">
                {info.nome.trim().charAt(0).toUpperCase()}
              </span>
            )}

            <span
              className={styles.badge}
              style={{ background:info.corHexSoft, color:info.corHex }}
            >
              {info.grau}{info.cor ? ` · ${info.cor}` : ""}
            </span>

            <p className={`o-eb ${styles.intro}`}>
              {intro} {dateOffset === -1 ? "foi" : dateOffset === 1 ? "será" : "é"} dia de
            </p>

            <h1 className={`o-dp ${styles.nome}`}>
              {info.nome}
            </h1>

            {info.data && (
              <p className={styles.data}>{info.data}</p>
            )}

          </div>

        )}

      </header>

      <section className={styles.container}>

        {loading && <LoadingScreen embedded variant="santo"/>}

        {!loading && !info && (

          <div className={styles.empty}>

            <span className={styles.emptyIcon}><OIcon name="star" size={26}/></span>

            <p>
              {intro === "Hoje"
                ? "Hoje não há uma celebração de santo com nome próprio — é um dia comum do Tempo Litúrgico."
                : "Não há uma celebração de santo com nome próprio nesse dia."}
            </p>

          </div>

        )}

        {!loading && info && (

          <>

            {info.opcional && (
              <p className={styles.opcionalNote}>
                {info.grau === "Dia Comum"
                  ? "Não há confirmação de celebração oficial para esse dia no calendário litúrgico atual — o nome acima é uma referência devocional/tradicional, e a cor mostrada é a do dia comum."
                  : "É uma memória facultativa: a Igreja permite não celebrá-la, por isso a cor mostrada acima é a do dia comum, não a do santo."}
              </p>
            )}

            {info.bio ? (

              <article className={styles.bio}>

                <p className={styles.resumo}>
                  {info.bio.resumo}
                </p>

                {info.bio.texto.map((paragrafo, i)=>(
                  <p key={i} className={styles.paragrafo}>
                    {paragrafo}
                  </p>
                ))}

              </article>

            ) : (

              <div className={styles.semBio}>
                <p>
                  Ainda não escrevemos os detalhes sobre essa celebração —
                  mas o nome, o grau litúrgico e a cor acima já são
                  exatamente os do calendário oficial de hoje.
                </p>
              </div>

            )}

            <button
              className={styles.readingsButton}
              onClick={()=>
                navigate("/oratio/liturgia-completa")
              }
            >
              <OIcon name="biblia" size={20}/>
              Ver leituras do dia
            </button>

          </>

        )}

      </section>

      <div className={styles.pageSpacer}/>

      <PhotoLightbox
        open={zoom}
        src={photo}
        caption={info?.nome}
        onClose={()=>setZoom(false)}
      />

    </main>

  )

}
