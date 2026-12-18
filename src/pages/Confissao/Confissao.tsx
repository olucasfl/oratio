import { useEffect, useRef, useState, Fragment } from "react"
import { useNavigate } from "react-router-dom"
import {
  ChevronDown, ChevronUp, ChevronLeft, ChevronRight, ArrowRight,
  Cross, BookOpen, Heart, ListChecks, TriangleAlert, HandHeart, Scale, Church, Flame,
} from "lucide-react"

import {
  COMO_CONFESSAR_INTRO,
  COMO_CONFESSAR_PASSOS,
  COMO_CONFESSAR_OBSERVACOES,
  ORACAO_ANTES_EXAME,
  EXAME_SECTIONS,
  ATO_DE_CONTRICAO,
  FORMULA_ABSOLVICAO,
} from "./confissaoData"
import type { ExameSection } from "./confissaoData"

import styles from "./Confissao.module.css"

type Tab = "como" | "exame" | "ato"

/*
 As três partes do guia. O número, o ícone e a frase de apoio existem para
 a pessoa saber, sem precisar rolar nem adivinhar, o que há em cada parte
 e em que ordem ela costuma ser usada: aprender → examinar → rezar.
*/
const PARTES: { id:Tab; n:number; titulo:string; curto:string; apoio:string; Icon:typeof BookOpen }[] = [
  { id:"como",  n:1, titulo:"Como confessar",       curto:"Como confessar", apoio:"Os passos, a fórmula da absolvição e o que observar", Icon:BookOpen },
  { id:"exame", n:2, titulo:"Exame de consciência", curto:"Exame",          apoio:"Os pecados, por mandamento e por pecado capital",     Icon:ListChecks },
  { id:"ato",   n:3, titulo:"Ato de contrição",     curto:"Ato de contrição", apoio:"A oração para rezar diante do confessor",           Icon:Heart },
]

const PROXIMA: Record<Tab, { texto:string; destino:Tab } > = {
  como:  { texto:"Próximo: fazer o exame de consciência", destino:"exame" },
  exame: { texto:"Próximo: rezar o ato de contrição",     destino:"ato" },
  ato:   { texto:"Rever os passos da confissão",           destino:"como" },
}

type Grupo = "preparo" | "mandamentos" | "preceitos" | "capitais"

/* agrupa as seções do exame pelo que elas são (sem depender da posição na lista) */
function grupoDe(s:ExameSection):Grupo {
  if(s.badgeVariant === "capital") return "capitais"
  if(/mandamento/i.test(s.titulo) && /^[IVX]+\s/.test(s.titulo)) return "mandamentos"
  if(/preceitos/i.test(s.titulo)) return "preceitos"
  return "preparo"
}

const GRUPO_ROTULO:Record<Grupo, string> = {
  preparo:"Para começar",
  mandamentos:"Os 10 Mandamentos",
  preceitos:"Preceitos da Igreja",
  capitais:"Os 7 Pecados Capitais",
}

const ATALHOS:{ grupo:Grupo; rotulo:string; Icon:typeof Scale }[] = [
  { grupo:"mandamentos", rotulo:"Mandamentos",     Icon:Scale },
  { grupo:"preceitos",   rotulo:"Preceitos",       Icon:Church },
  { grupo:"capitais",    rotulo:"Pecados capitais", Icon:Flame },
]

export default function Confissao() {

  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>("como")
  const [openSection, setOpenSection] = useState<number | null>(null)
  const [oracaoOpen, setOracaoOpen] = useState(false)
  const [dock, setDock] = useState(false)

  const guideRef = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  /*
   Quando o seletor das três partes sai da tela, uma barra compacta fica presa
   no topo: a pessoa sempre sabe em qual parte está e pode trocar sem voltar ao início.
  */
  useEffect(()=>{
    const el = guideRef.current
    if(!el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(([entry])=>{
      setDock(!entry.isIntersecting && entry.boundingClientRect.top < 0)
    }, { threshold:0 })
    io.observe(el)
    return ()=>io.disconnect()
  },[])

  function irPara(newTab: Tab) {
    setTab(newTab)
    setOpenSection(null)
    // leva o começo do conteúdo para o topo da tela (abaixo da barra presa)
    requestAnimationFrame(()=>{
      panelRef.current?.scrollIntoView?.({ block:"start", behavior:"smooth" })
    })
  }

  function toggleSection(i: number) {
    setOpenSection(prev => prev === i ? null : i)
  }

  function irParaGrupo(g:Grupo) {
    document.getElementById(`grupo-${g}`)?.scrollIntoView?.({ block:"start", behavior:"smooth" })
  }

  const parte = PARTES.find(p => p.id === tab)!
  const proxima = PROXIMA[tab]
  const proximaParte = PARTES.find(p => p.id === proxima.destino)!

  return (

    <div className={`${styles.container} page-enter`}>

      {/* barra presa no topo: aparece depois que o seletor sai da tela */}

      <div className={`${styles.dock} ${dock ? styles.dockOn : ""}`} aria-hidden={!dock}>
        <div className={styles.dockInner}>
          {PARTES.map(p => (
            <button
              key={p.id}
              type="button"
              tabIndex={dock ? 0 : -1}
              className={`${styles.dockBtn} ${tab === p.id ? styles.dockBtnOn : ""}`}
              aria-label={`Ir para ${p.titulo}`}
              aria-current={tab === p.id ? "true" : undefined}
              onClick={() => irPara(p.id)}
            >
              <span className={styles.dockNum}>{p.n}</span>
              {p.curto}
            </button>
          ))}
        </div>
      </div>

      {/* VOLTAR */}

      <button className={styles.backBtn} onClick={() => navigate("/oratio/home")}>
        <ChevronLeft size={18}/>
        Voltar
      </button>

      {/* HERO */}

      <header className={styles.hero}>

        <div className={styles.heroIcon}>
          <Cross size={28} />
        </div>

        <span className={styles.badge}>Sacramento da Penitência</span>

        <h1 className={styles.title}>Guia para a Confissão</h1>

        <p className={styles.subtitle}>
          Exame de consciência completo, como se confessar e ato de contrição.
        </p>

      </header>

      {/* AS TRÊS PARTES DO GUIA */}

      <nav className={styles.guide} ref={guideRef} aria-label="Partes do guia">

        <p className={styles.guideHint}>O guia tem 3 partes. Toque para abrir:</p>

        <div className={styles.guideList} role="tablist" aria-label="Partes do guia">
          {PARTES.map(p => {
            const on = tab === p.id
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                id={`tab-${p.id}`}
                aria-selected={on}
                aria-controls="painel-guia"
                className={`${styles.guideCard} ${on ? styles.guideCardOn : ""}`}
                onClick={() => irPara(p.id)}
              >
                <span className={styles.guideNum} aria-hidden="true">{p.n}</span>
                <span className={styles.guideText}>
                  <strong>{p.titulo}</strong>
                  <span>{p.apoio}</span>
                </span>
                <span className={styles.guideIcon} aria-hidden="true"><p.Icon size={20}/></span>
              </button>
            )
          })}
        </div>

      </nav>

      <div
        className={styles.panel}
        ref={panelRef}
        id="painel-guia"
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
      >

        <h2 className={styles.panelTitle}>
          <span className={styles.panelNum} aria-hidden="true">{parte.n}</span>
          {parte.titulo}
        </h2>

      {/* ================================
       PARTE 1: COMO CONFESSAR
      ================================ */}

      {tab === "como" && (

        <div className={styles.content}>

          <div className={styles.intro}>
            <p className={styles.introText}>{COMO_CONFESSAR_INTRO}</p>
          </div>

          <div className={styles.card}>

            <h3 className={styles.cardTitle}>
              <span className={styles.cardTitleIcon}><ListChecks size={18}/></span>
              Passos da Confissão
            </h3>

            <ol className={styles.stepsList}>
              {COMO_CONFESSAR_PASSOS.map((passo, i) => (
                <li key={i} className={styles.step}>
                  <span className={styles.stepNumber}>{i + 1}</span>
                  <p>{passo}</p>
                </li>
              ))}
            </ol>

          </div>

          <div className={`${styles.card} ${styles.cardObservacoes}`}>

            <h3 className={styles.cardTitle}>
              <span className={`${styles.cardTitleIcon} ${styles.iconWarn}`}><TriangleAlert size={18}/></span>
              Observações importantes
            </h3>

            <ul className={styles.obsList}>
              {COMO_CONFESSAR_OBSERVACOES.map((obs, i) => (
                <li key={i} className={styles.obsItem}>
                  <span className={styles.obsDot} />
                  <p>{obs}</p>
                </li>
              ))}
            </ul>

          </div>

          <div className={`${styles.card} ${styles.cardFormula}`}>

            <h3 className={styles.cardTitle}>
              <span className={styles.cardTitleIcon}><Cross size={18}/></span>
              Fórmula da Absolvição
            </h3>

            <p className={styles.formulaText}>"{FORMULA_ABSOLVICAO}"</p>

            <p className={styles.formulaNote}>
              Caso o padre esqueça, é permitido lembrá-lo da fórmula correta.
            </p>

          </div>

        </div>

      )}

      {/* ================================
       PARTE 2: EXAME DE CONSCIÊNCIA
      ================================ */}

      {tab === "exame" && (

        <div className={styles.content}>

          <div className={styles.intro}>
            <p className={styles.introText}>
              Este exame de consciência tem como objetivo ajudar os fiéis a fazer uma boa confissão.
              Ele é indicado para adultos, servindo como guia para esclarecer a consciência a partir
              das leis objetivas da moral.
            </p>
          </div>

          {/* ORAÇÃO ANTES DO EXAME */}

          <div className={styles.oracaoBox}>
            <button
              type="button"
              className={styles.oracaoToggle}
              aria-expanded={oracaoOpen}
              onClick={() => setOracaoOpen(o => !o)}
            >
              <span className={styles.oracaoIcon}><HandHeart size={20}/></span>
              <span className={styles.oracaoLabel}>
                <small>Reze antes de começar</small>
                <span>Oração antes do Exame de Consciência</span>
              </span>
              {oracaoOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>

            {oracaoOpen && (
              <div className={styles.oracaoCard}>
                <p className={styles.oracaoText}>{ORACAO_ANTES_EXAME}</p>
              </div>
            )}
          </div>

          {/* ATALHOS: pular direto para uma lista */}

          <div className={styles.jump}>
            <p className={styles.jumpHint}>Ir direto para:</p>
            <div className={styles.jumpList}>
              {ATALHOS.map(a => (
                <button key={a.grupo} type="button" className={styles.jumpBtn} onClick={() => irParaGrupo(a.grupo)}>
                  <a.Icon size={16}/> {a.rotulo}
                </button>
              ))}
            </div>
          </div>

          <p className={styles.accordionHint}>Toque em um tema para ver as perguntas do exame.</p>

          {/* SEÇÕES DO EXAME */}

          <div className={styles.accordionList}>

            {EXAME_SECTIONS.map((section, i) => {

              const grupo = grupoDe(section)
              const anterior = i > 0 ? grupoDe(EXAME_SECTIONS[i - 1]) : null
              const novoGrupo = grupo !== anterior
              const rotuloGrupo = section.grupoCabecalho ?? GRUPO_ROTULO[grupo]

              return (

              <Fragment key={i}>

                {novoGrupo && (
                  <div className={styles.groupHeader} id={`grupo-${grupo}`}>
                    <div className={styles.groupHeaderLine} />
                    <span className={styles.groupHeaderText}>{rotuloGrupo}</span>
                    <div className={styles.groupHeaderLine} />
                  </div>
                )}

                <div className={`${styles.accordion} ${openSection === i ? styles.accordionOpen : ""}`}>

                  <button
                    type="button"
                    aria-expanded={openSection === i}
                    className={`${styles.accordionHeader} ${openSection === i ? styles.accordionHeaderOpen : ""}`}
                    onClick={() => toggleSection(i)}
                  >
                    <div className={styles.accordionTitle}>
                      <span className={`${styles.accordionNum} ${section.badgeVariant === 'capital' ? styles.accordionNumCapital : ""}`}>
                        {section.tag ?? (i === 0 ? "✦" : String(i))}
                      </span>
                      <div>
                        <strong>{section.titulo}</strong>
                        {section.subtitulo && (
                          <span className={styles.accordionSub}>{section.subtitulo}</span>
                        )}
                      </div>
                    </div>
                    <span className={styles.accordionChevron} aria-hidden="true">
                      {openSection === i ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </span>
                  </button>

                  {openSection === i && (

                    <div className={styles.accordionBody}>

                      {section.intro && (
                        <p className={styles.sectionIntro}>{section.intro}</p>
                      )}

                      <ul className={styles.itemList}>
                        {section.itens.map((item, j) => (
                          <li key={j} className={styles.item}>
                            <span className={styles.itemCross}>✦</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                    </div>

                  )}

                </div>

              </Fragment>

              )

            })}

          </div>

        </div>

      )}

      {/* ================================
       PARTE 3: ATO DE CONTRIÇÃO
      ================================ */}

      {tab === "ato" && (

        <div className={styles.content}>

          <div className={styles.intro}>
            <p className={styles.introText}>
              O Ato de Contrição deve ser rezado em voz audível ao confessor após receber a penitência.
              É expressão do arrependimento sincero e do firme propósito de não mais pecar.
            </p>
          </div>

          <div className={`${styles.card} ${styles.cardAto}`}>

            <div className={styles.atoHeader}>
              <Cross size={22} />
              <h3>Ato de Contrição</h3>
            </div>

            <p className={styles.atoText}>
              {ATO_DE_CONTRICAO.split("\n").map((line, i) => (
                <span key={i}>{line}<br/></span>
              ))}
            </p>

          </div>

          <div className={styles.card}>

            <h3 className={styles.cardTitle}>
              <span className={styles.cardTitleIcon}><Heart size={18}/></span>
              O que é o Ato de Contrição?
            </h3>

            <div className={styles.infoList}>

              <div className={styles.infoItem}>
                <strong>Contrição perfeita</strong>
                <p>É o arrependimento motivado pelo amor a Deus e pela ofensa que se fez a Ele. Este tipo de contrição perdoa os pecados mortais mesmo antes da confissão, mas com o propósito de se confessar.</p>
              </div>

              <div className={styles.infoItem}>
                <strong>Contrição imperfeita (atrição)</strong>
                <p>É o arrependimento motivado pelo horror do pecado ou pelo temor das penas eternas. É suficiente para receber validamente o Sacramento da Penitência.</p>
              </div>

              <div className={styles.infoItem}>
                <strong>Firme propósito de emenda</strong>
                <p>Não basta estar arrependido — é necessário ter a firme intenção de não pecar mais e de evitar as ocasiões próximas de pecado. Sem esse propósito, a absolvição é inválida.</p>
              </div>

            </div>

          </div>

        </div>

      )}

      {/* PRÓXIMA PARTE */}

      <button type="button" className={styles.next} onClick={() => irPara(proxima.destino)}>
        <span className={styles.nextIcon} aria-hidden="true"><proximaParte.Icon size={20}/></span>
        <span className={styles.nextText}>
          <small>{tab === "ato" ? "Voltar ao início" : `Parte ${proximaParte.n} de 3`}</small>
          <strong>{proxima.texto}</strong>
        </span>
        {tab === "ato" ? <ChevronRight size={20} aria-hidden="true"/> : <ArrowRight size={20} aria-hidden="true"/>}
      </button>

      </div>

      <div className={styles.spacer} />

    </div>

  )

}
