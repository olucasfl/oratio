import { useEffect, useRef, useState } from "react"
import type { ReactNode, CSSProperties } from "react"
import { useNavigate } from "react-router-dom"
import { motion, useReducedMotion } from "motion/react"
import { toast } from "sonner"
import styles from "./LiturgiaFull.module.css"
import { ChevronLeft, ChevronRight, Calendar, RotateCcw } from "lucide-react"
import { getLiturgiaFull } from "../../services/liturgiaService"
import { useOffline } from "../../hooks/useOffline"
import { usePullToRefresh } from "../../hooks/usePullToRefresh"
import { getFerialColor } from "../../utils/liturgicalCelebration"

/* cor do dia → degradê do herói (igual ao canvas: o folheto veste a cor litúrgica) */
const HERO: Record<string,{ hero:string, deep:string, soft:string }> = {
  roxo:     { hero:"#6a4c93", deep:"#35204f", soft:"#efe8f5" },
  verde:    { hero:"#2f6b4b", deep:"#12301f", soft:"#e6f1ea" },
  branco:   { hero:"#a47c22", deep:"#5a3f0c", soft:"#f6ecd2" },
  dourado:  { hero:"#a47c22", deep:"#5a3f0c", soft:"#f6ecd2" },
  vermelho: { hero:"#9a2846", deep:"#4a0f20", soft:"#fbe9ee" },
  rosa:     { hero:"#b25f81", deep:"#6b2a45", soft:"#fbeef3" },
}

function cacheKey(date:Date){

  const dia = String(date.getDate()).padStart(2,"0")
  const mes = String(date.getMonth()+1).padStart(2,"0")
  const ano = date.getFullYear()

  return `oratio-liturgia-${ano}-${mes}-${dia}`

}

/* Forma (parcial) do folheto da Missa devolvido pela API. O conteúdo das seções
   é heterogêneo (texto, falas padre/assembleia/todos, salmo com refrão…), por
   isso o valor é um `Valor` recursivo e é estreitado em cada render. */
interface Fala { padre?:string; assembleia?:string; todos?:string }
type Valor = string | Fala | Valor[] | { [k:string]: Valor | null | undefined } | null | undefined
interface Secao { titulo:string; conteudo:{ [k:string]: Valor | null | undefined } }
interface Missa {
  data?:string; tipo?:string; liturgia?:string; cor?:string
  secoes: Secao[]
}
interface Refrao { refrao:string; referencia?:string; texto?:string }
interface EvangelhoValor { abertura?:Fala[]; final?:Fala[]; referencia?:string; texto?:string }

export default function LiturgiaFull(){

  const [missa, setMissa] = useState<Missa | null>(null)
  const [dataSelecionada, setDataSelecionada] = useState(new Date())
  const [showAviso, setShowAviso] = useState(true)
  const [erro, setErro] = useState(false)
  const [parte, setParte] = useState(0)

  const reduce = useReducedMotion()
  const isOffline = useOffline()
  const navigate = useNavigate()

  const secoesRef = useRef<(HTMLElement | null)[]>([])

  /* clique na barra: rola até a parte escolhida */
  function irParaParte(i:number){
    setParte(i)
    secoesRef.current[i]?.scrollIntoView({ behavior:"smooth", block:"start" })
  }

  /* ao rolar, a barra acompanha em que parte da Missa a pessoa está */
  useEffect(()=>{
    const total = missa?.secoes?.length ?? 0
    if(!total) return
    function onScroll(){
      const marca = Math.min(260, window.innerHeight * 0.4)
      let atual = 0
      secoesRef.current.forEach((el, i)=>{
        if(el && el.getBoundingClientRect().top <= marca) atual = i
      })
      // no fim da página a última parte pode não alcançar o topo: conta como atual
      if(window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) atual = total - 1
      setParte(atual)
    }
    window.addEventListener("scroll", onScroll, { passive:true })
    onScroll()
    return ()=>window.removeEventListener("scroll", onScroll)
  },[missa])

  async function loadMissa(date: Date){

    setErro(false)

    const key = cacheKey(date)

    const cached = localStorage.getItem(key)

    if(cached){
      setMissa(JSON.parse(cached))
    }else{
      setMissa(null)
    }

    if(isOffline || !navigator.onLine){

      if(!cached){
        setErro(true)
      }

      return

    }

    const dia = String(date.getDate()).padStart(2,"0")
    const mes = String(date.getMonth()+1).padStart(2,"0")
    const ano = date.getFullYear()

    try{

      const data = await getLiturgiaFull(dia, mes, ano)

      setMissa(data)

      localStorage.setItem(key, JSON.stringify(data))

    }catch(err){

      console.log("Erro ao carregar liturgia", err)

      if(!cached){
        setErro(true)
      }else{
        toast.error("Não foi possível atualizar. Mostrando a última liturgia salva.")
      }

    }

  }

  useEffect(() => {
    // carrega ao trocar de dia (busca de dados; o setState acontece após o cache/rede)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMissa(dataSelecionada)
  }, [dataSelecionada])

  usePullToRefresh(() => loadMissa(dataSelecionada), !isOffline)

  const dateInputRef = useRef<HTMLInputElement>(null)

  function toISODate(d:Date){
    const m = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${d.getFullYear()}-${m}-${day}`
  }

  function openCalendar(){
    const el = dateInputRef.current
    if(!el) return
    try{ el.showPicker() }catch{ el.focus(); el.click() }
  }

  function pickDate(e:React.ChangeEvent<HTMLInputElement>){
    const [y, m, d] = e.target.value.split("-").map(Number)
    if(!y || !m || !d) return
    setParte(0)
    window.scrollTo({ top:0 })
    setDataSelecionada(new Date(y, m - 1, d))
  }

  function changeDay(offset:number){
    const newDate = new Date(dataSelecionada)
    newDate.setDate(newDate.getDate() + offset)
    setParte(0)
    window.scrollTo({ top:0 })
    setDataSelecionada(newDate)
  }

  function fecharAviso(){
    setShowAviso(false)
    }

  if(erro){
    return(
      <div className={styles.loading}>
        <div className={styles.errorState}>

          <p>
            Não foi possível carregar a liturgia
            {isOffline ? " — você está offline." : "."}
          </p>

          <button
            className={styles.retryButton}
            onClick={()=>loadMissa(dataSelecionada)}
          >
            <RotateCcw size={16}/>
            Tentar novamente
          </button>

          <button
            className={styles.backButton}
            onClick={()=>navigate("/oratio/home")}
          >
            <ChevronLeft size={18}/>
            Voltar
          </button>

        </div>
      </div>
    )
  }

  if(!missa) return (
    <div className={styles.loading} role="status" aria-label="Carregando liturgia">
      <span className="o-sk" style={{ display:"block", height:18, width:"42%", margin:"0 auto 16px" }} />
      <span className="o-sk" style={{ display:"block", height:46, width:"88%", margin:"0 auto 12px", borderRadius:16 }} />
      <span className="o-sk" style={{ display:"block", height:14, width:"70%", margin:"0 auto 22px" }} />
      <span className="o-sk" style={{ display:"block", height:120, width:"88%", margin:"0 auto", borderRadius:22 }} />
    </div>
  )

  const corNome = (missa.cor || getFerialColor(dataSelecionada) || "verde").toString().trim().toLowerCase()
  const tema = HERO[corNome] || HERO.verde

  return(
    <>
    <div
      className={`${styles.container} page-enter`}
      style={{ "--hero":tema.hero, "--heroDeep":tema.deep, "--heroSoft":tema.soft } as CSSProperties}
    >

      {/* BOTÃO VOLTAR */}
      <button className={styles.backButton} onClick={()=>navigate("/oratio/home")}>
        <ChevronLeft size={18}/>
        Voltar
      </button>

      {isOffline && (
        <div className={styles.offlineBanner}>
          Você está offline. Mostrando a última liturgia salva.
        </div>
      )}

      {/* CAPA — nome da celebração, data e cor do dia */}
      <motion.div
        className={styles.header}
        key={`capa-${missa.data}`}
        initial={reduce ? false : { opacity:0, y:22, scale:.985 }}
        animate={{ opacity:1, y:0, scale:1 }}
        transition={{ duration:.6, ease:[.16,1,.3,1] }}
      >

        <div className={styles.coverNav}>
          <button
            className={styles.navButton}
            onClick={()=>changeDay(-1)}
            aria-label="Dia anterior"
          >
            <ChevronLeft size={20} />
          </button>

          <button
            type="button"
            className={styles.datePill}
            onClick={openCalendar}
            aria-label="Escolher outro dia no calendário"
          >
            <Calendar size={16} />
            {missa.data}
            <input
              ref={dateInputRef}
              type="date"
              className={styles.dateInput}
              value={toISODate(dataSelecionada)}
              onChange={pickDate}
              tabIndex={-1}
              aria-hidden="true"
            />
          </button>

          <button
            className={styles.navButton}
            onClick={()=>changeDay(1)}
            aria-label="Próximo dia"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className={styles.eyebrow}>
          Folheto da Missa · <span>{missa.tipo === "domingo" ? "Dominical" : "Ferial"}</span>
        </div>

        <h2 className={styles.coverTitle}>{missa.liturgia}</h2>

        <span className={styles.corPill}>
          <i/>Cor: {corNome}
        </span>

      </motion.div>

      {/* 🔥 AVISO */}
      {showAviso && (
        <div className={styles.aviso}>
          <p>
            Esta liturgia segue a estrutura padrão da Santa Missa da Igreja Católica.
            Em celebrações específicas, solenidades ou variações locais, podem ocorrer
            diferenças nos textos ou na ordem. Utilize este conteúdo como apoio para
            acompanhamento da Missa.
          </p>

          <button onClick={fecharAviso}>×</button>
        </div>
      )}

      {/* ACOMPANHAMENTO — em que parte da Missa estamos */}
      <nav className={styles.stepper} aria-label="Partes da Missa">
        {missa.secoes.map((secao, i)=>(
          <button
            key={i}
            type="button"
            className={`${styles.step} ${i <= parte ? styles.stepOn : ""} ${i === parte ? styles.stepNow : ""}`}
            onClick={()=>irParaParte(i)}
            aria-current={i === parte ? "step" : undefined}
          >
            <i>
              <motion.b
                initial={false}
                animate={{ scaleX: i <= parte ? 1 : 0 }}
                transition={reduce ? { duration:0 } : { type:"spring", stiffness:220, damping:26 }}
              />
            </i>
            <span className={styles.stepName}>{secao.titulo}</span><span className={styles.stepNum}>{i + 1}</span>
          </button>
        ))}
      </nav>

      {/* FOLHETO — todas as partes numa folha só, com rolagem */}
      <div className={styles.folheto}>
        {missa.secoes.map((secao, i)=>(
          <motion.section
            key={i}
            ref={(el:HTMLElement | null)=>{ secoesRef.current[i] = el }}
            className={styles.section}
            initial={reduce ? false : { opacity:0, y:28 }}
            whileInView={{ opacity:1, y:0 }}
            viewport={{ once:true, margin:"0px 0px -12% 0px" }}
            transition={{ duration:.55, ease:[.16,1,.3,1] }}
          >

            <span className={styles.partEyebrow}>
              Parte {i + 1} de {missa.secoes.length}
            </span>

            <h3 className={styles.sectionTitle}>
              {secao.titulo}
            </h3>

            <div className={styles.sectionContent}>
              {renderConteudo(secao.conteudo, secao.titulo)}
            </div>

          </motion.section>
        ))}
      </div>

    <div className={styles.pageSpacer}></div>
    </div>

  </>
  )
}

/* ========================= */
/* RENDER */
/* ========================= */

const ORDEM_SECOES: Record<string, string[]> = {
  "Ritos Iniciais": [
    "entrada","sinalDaCruz","saudacao","atoPenitencial","gloria","coleta"
  ],
  "Liturgia da Palavra": [
    "primeiraLeitura","salmo","segundaLeitura","aclamacao","evangelho","credo"
  ],
  "Liturgia Eucarística": [
    "tituloOracaoEucaristica","ofertorio","convite","oracaoSobreOferendas","prefacio","santo","inicioOracaoEucaristica","epicleseAntesConsagracao","consagracao","misterioDaFe","posConsagracao","doxologia"
  ],
  "Ritos da Comunhão": [
    "convitePaiNosso","paiNosso","embolo","ritoDaPaz","cordeiro","convite","antifona","depois"
  ]
}

/*
Retorna nós React (texto puro + <span> pontuais), nunca uma string HTML —
o texto vem da API pública de liturgia (terceiro, fora do nosso controle);
montar HTML bruto e injetar via dangerouslySetInnerHTML abriria XSS pra
todo mundo que abrisse a liturgia do dia caso essa API um dia devolva algo
malicioso. Renderizando como filhos normais do React, tudo que não é
número de versículo/capitular é sempre tratado como texto, nunca marcação.
*/
export function formatVerses(text:string): ReactNode[]{

  const value = text || ""
  const nodes: ReactNode[] = []
  let key = 0
  let lastIndex = 0

  const versePattern = /(\d+)(?=[A-Za-zÀ-ÿ“])/g
  let match: RegExpExecArray | null

  while((match = versePattern.exec(value)) !== null){

    if(match.index > lastIndex){
      nodes.push(value.slice(lastIndex, match.index))
    }

    nodes.push(<span key={key++} className="verse">{match[1]}</span>)

    lastIndex = match.index + match[1].length

  }

  if(lastIndex < value.length){
    nodes.push(value.slice(lastIndex))
  }

  // Capitular: só se aplica quando o primeiro trecho ainda é texto puro
  // começando por letra — se um versículo já tomou a posição 0 (texto
  // começando com número seguido de letra), o padrão original também não
  // aplicava o capitular, então mantemos o mesmo comportamento aqui.
  if(typeof nodes[0] === "string" && /^[A-Za-zÀ-ÿ]/.test(nodes[0])){

    const first = nodes[0]

    nodes[0] = (
      <span key={`capitular-${key++}`}>
        <span className="capitular">{first[0]}</span>
        {first.slice(1)}
      </span>
    )

  }

  return nodes

}

function renderConteudo(conteudo:{ [k:string]: Valor | null | undefined }, tituloSecao:string){

  const ordem: string[] = ORDEM_SECOES[tituloSecao] || Object.keys(conteudo)

  return ordem.map((key, i) => {
    const value = conteudo[key]
    if(value === null || value === undefined) return null

    // 🔥 EVANGELHO ESPECIAL
    if(key === "evangelho"){
      return renderEvangelho(value as EvangelhoValor, i)
    }

    const isLeitura =
      key.toLowerCase().includes("leitura") ||
      key === "salmo"

    return(
      <div
        key={i}
        className={
          isLeitura
            ? styles.blockLeitura
            : styles.block
        }
      >
        {![
            "inicioOracaoEucaristica",
            "epicleseAntesConsagracao",
            "consagracao",
            "misterioDaFe",
            "posConsagracao",
            "doxologia"
            ].includes(key) && (
            <h4 className={styles.blockTitle}>
                {formatTitulo(key)}
            </h4>
            )}

        {renderValor(value, isLeitura)}
      </div>
    )
  })
}

function renderEvangelho(evangelho:EvangelhoValor, keyIndex:number){
  return(
    <div key={keyIndex} className={styles.blockEvangelho}>

      <h4 className={styles.blockTitle}>Evangelho</h4>

      {evangelho.abertura?.map((item,i)=>(
        <p key={i} className={styles.text}>
          {item.padre && <span className={styles.padre}>Padre: </span>}
          {item.assembleia && <span className={styles.assembleia}>Assembleia: </span>}
          <span>
            {formatVerses(item.padre || item.assembleia || "")}
          </span>
        </p>
      ))}

      <p className={styles.refrao}>
        {evangelho.referencia}
      </p>

      <p className={styles.text}>
        {formatVerses(evangelho.texto ?? "")}
      </p>

      {evangelho.final?.map((item,i)=>(
        <p key={i} className={styles.text}>
          {item.padre && <span className={styles.padre}>Padre: </span>}
          {item.assembleia && <span className={styles.assembleia}>Assembleia: </span>}
          <span>
            {formatVerses(item.padre || item.assembleia || "")}
          </span>
        </p>
      ))}

    </div>
  )
}

function renderValor(valor:Valor, isLeitura:boolean = false):ReactNode{

  if(valor === null || valor === undefined) return null

  if(typeof valor === "string"){
    return (
      <p className={styles.text}>
        {isLeitura ? formatVerses(valor) : valor}
      </p>
    )
  }

  if(Array.isArray(valor)){
    return valor.map((raw,i)=>{

      if(Array.isArray(raw)){
        return (raw as Fala[]).map((subItem, j)=>(
          <p key={`${i}-${j}`} className={styles.text}>
            {subItem.padre && <span className={styles.padre}>Padre: </span>}
            {subItem.assembleia && <span className={styles.assembleia}>Assembleia: </span>}
            {subItem.todos && <span className={styles.todos}>Todos: </span>}

            <span>
              {isLeitura
                ? formatVerses(subItem.padre || subItem.assembleia || subItem.todos || "")
                : (subItem.padre || subItem.assembleia || subItem.todos || "")}
            </span>
          </p>
        ))
      }

      const item = (raw ?? {}) as Fala

      return(
        <p key={i} className={styles.text}>
          {item.padre && <span className={styles.padre}>Padre: </span>}
          {item.assembleia && <span className={styles.assembleia}>Assembleia: </span>}
          {item.todos && <span className={styles.todos}>Todos: </span>}

          <span>
            {isLeitura
              ? formatVerses(item.padre || item.assembleia || item.todos || "")
              : (item.padre || item.assembleia || item.todos || "")}
          </span>
        </p>
      )
    })
  }

  if(typeof valor === "object" && valor !== null && "refrao" in valor && valor.refrao){
    const v = valor as unknown as Refrao
    return (
      <div>

        {v.referencia && (
          <p className={styles.subTitle}>
            {v.referencia}
          </p>
        )}

        <p className={styles.refrao}>
          ℟. {v.refrao}
        </p>

        <p className={styles.text}>
          {isLeitura ? formatVerses(v.texto ?? "") : v.texto}
        </p>

      </div>
    )
  }

  if(typeof valor === "object"){
    return Object.entries(valor as { [k:string]: Valor | null | undefined }).map(([k,v],i)=>{

        if(v === null || v === undefined) return null // 🔥 ESSA LINHA

        return(
        <div key={i} className={styles.subBlock}>
            {!["abertura","final","texto","titulo","referencia"].includes(k) && (
            <h5 className={styles.subTitle}>{formatTitulo(k)}</h5>
            )}
            {renderValor(v, isLeitura)}
        </div>
        )
    })
    }

  return null
}

function formatTitulo(text:string){
  return text
    .replace(/([A-Z])/g," $1")
    .replace(/^./, str => str.toUpperCase())
    .replace("Pai Nosso", "Pai-Nosso")
    .replace("Rito Da Paz", "Rito da Paz")
    .replace("Pos Consagracao", "Pós-consagração")
    .replace("Antifona", "Antífona")
    .replace("Bencao", "Bênção")
    .replace("Convite Pai Nosso", "Convite ao Pai-Nosso")
    .replace("Anamnese_oblacao", "Anamnese e Oblação")
    .replace("Epiclese", "Epíclese")
    .replace("Intercessoes", "Intercessões")
    .replace("Titulo", "Título")
    .replace("Referencia", "Referência")
    .replace("Misterio Da Fe", "Mistério da fé")
    .replace("Ofertorio", "Ofertório")
    .replace("Prefacio", "Prefácio")
    .replace("Consagracao", "Consagração")
    .replace("Saudacao", "Saudação")
    .replace("Embolo", "Êmbolo")
    .replace("Cordeiro", "Cordeiro de Deus")
}