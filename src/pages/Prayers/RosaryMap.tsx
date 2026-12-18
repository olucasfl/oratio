import { useEffect, useRef, useState } from "react"
import { X } from "lucide-react"
import styles from "./RosaryMap.module.css"

/*
 Desenho do terço: uma conta por passo, na ordem em que se reza.
 Os passos antes do primeiro mistério formam a "ponta" (cruz, Credo,
 Pai-Nosso, Ave-Marias, Glória) e os demais formam o círculo das
 dezenas. Contas de Ave-Maria são pequenas; mistérios, Pai-Nosso e
 outras orações são contas grandes. Ao redor do desenho ficam as
 legendas que guiam a pessoa (onde começa, cada mistério, sentido).
*/

interface Step { type?:string; title?:string }

interface Bead { i:number; x:number; y:number; r:number }
/* legenda: (x,y) é o ponto junto da conta; (lx,ly) a ponta do traço-guia; (tx,ty) onde o texto começa.
   `lines` = texto já quebrado (1 ou 2 linhas). Sem `lines`, é uma legenda simples em (x,y). */
interface Guide { x:number; y:number; text:string; anchor:"start" | "end" | "middle"; lx?:number; ly?:number; tx?:number; ty?:number; lines?:string[] }
interface Decade { from:number; to:number } // índices de conta (no círculo), inclusive

const TAIL_GAP = 34
/* tamanho máximo de fonte das legendas (ver guideFs no componente): o layout reserva espaço pra ele */
const FS = 18
/* distância do centro do círculo até onde o texto pode começar: faixa (13) + conta grande (8) + folga */
const LABEL_PAD = 27
/* acima disso o mapa vira "estações" (Via Sacra): legenda só com o número, senão não cabe */
const MANY_DECADES = 10

/*
 Início de dezena/mistério. O terço tradicional marca com type:"mystery", mas os terços do
 Sagrado Coração, da Misericórdia, das Lágrimas de Maria e do Espírito Santo mandam a dezena
 como type:"prayer" com título "1ª Dezena" — sem isso eles caíam no desenho em linha.
*/
export function isDecadeStart(s:Step){
  return s.type === "mystery" || /^\s*\d+\s*[ºª°]\s*dezena\b/i.test(s.title || "")
}

function baseTitle(t:string){
  return (t || "").replace(/\s\d+\/\d+$/, "").replace(/\d+/g, "").trim().toLowerCase()
}

/*
 Contas pequenas = sequências de 3 ou mais passos com o mesmo título
 (Ave-Marias, invocações da Misericórdia, saudações a São Miguel...).
 Vale para qualquer terço, sem lista fixa de orações.
*/
function smallFlags(steps:Step[]){
  const flags = steps.map(()=>false)
  let i = 0
  while(i < steps.length){
    let j = i
    while(j + 1 < steps.length && !isDecadeStart(steps[j + 1]) && !isDecadeStart(steps[i]) &&
          baseTitle(steps[j + 1].title || "") === baseTitle(steps[i].title || "")) j++
    if(j - i + 1 >= 3) for(let k = i; k <= j; k++) flags[k] = true
    i = j + 1
  }
  return flags
}

const CONNECTORS = new Set(["de","da","do","das","dos","ao","a","e","o"])

/*
 Rótulo-guia: só o "nomezinho" inicial. "1º Mistério - A Anunciação" vira "1º Mistério",
 "Glória ao Pai" vira "Glória", "Pai Nosso" continua "Pai Nosso".
*/
function shortTitle(t:string){
  const clean = t.replace(/\s\d+\/\d+$/, "").trim()
  const ord = clean.match(/^(\d+\s*[ºª°])\s+([^\s–—-]+)/)
  if(ord) return `${ord[1].replace(/\s/g, "")} ${ord[2]}`
  const w = clean.split(/\s+/).filter(Boolean)
  if(w.length === 0) return ""
  const out = [w[0]]
  if(w[0].length <= 4 && w[1]){
    out.push(w[1])
    if(CONNECTORS.has(w[1].toLowerCase()) && w[2]) out.push(w[2])
  }
  const r = out.join(" ")
  return r.length > 18 ? r.slice(0,17) + "…" : r
}

/* mistério: "1º Mistério" (ou o ordinal do próprio título, ex.: "1ª Dor") */
function mysteryLabel(t:string, n:number){
  const short = shortTitle(t)
  return /^\d+[ºª°]/.test(short) ? short : `${n}º Mistério`
}

export function describeFormation(steps:Step[]){
  const mysteries = steps.filter(isDecadeStart).length
  const small = smallFlags(steps)
  const smallCount = small.filter(Boolean).length
  if(mysteries === 0) return `${steps.length} passos em sequência`
  const per = Math.round(smallCount / mysteries)
  const dezenas = steps.some(s => s.type !== "mystery" && isDecadeStart(s))
  const estacoes = steps.some(st => /^\s*\d+\s*[ºª°]\s*esta[çc][ãa]o\b/i.test(st.title || ""))
  const noun = estacoes ? (mysteries === 1 ? "estação" : "estações")
    : dezenas ? (mysteries === 1 ? "dezena" : "dezenas")
    : (mysteries === 1 ? "mistério" : "mistérios")
  return `${mysteries} ${noun}` + (per ? ` · ${per} contas pequenas em cada` : "")
}

function layoutRosary(steps:Step[]){

  const small = smallFlags(steps)
  const isBig = (i:number) => !small[i]

  const firstMystery = steps.findIndex(isDecadeStart)

  const beads:Bead[] = []
  const guides:Guide[] = []
  const decades:Decade[] = []

  /* sem mistérios (ex.: Via Sacra, São Bento): caminho em ziguezague */
  if(firstMystery < 0){
    const W = 540, CX = 270, GAP = 38
    const top = 40
    steps.forEach((s, k)=>{
      const x = CX + 90*Math.sin(k*0.75)
      const y = top + k*GAP
      beads.push({ i:k, x, y, r:isBig(k) ? 8 : 4.5 })
      if(isBig(k)){
        const right = Math.sin(k*0.75) <= 0.2
        guides.push({ x:x + (right ? 16 : -16), y:y + 4, text:shortTitle(s.title || ""), anchor:right ? "start" : "end" })
      }
    })
    const crossY = top + Math.max(steps.length - 1, 0)*GAP + 56
    return { kind:"path" as const, W, CX, CY:0, R:0, beads, guides, decades,
      cross:{ x:CX, y:crossY }, height:crossY + 36, tailCount:0, loopCount:0, pathD:beads.map((b,n)=>`${n ? "L" : "M"} ${b.x} ${b.y}`).join(" ") }
  }

  const tailCount = firstMystery
  const loopCount = steps.length - tailCount

  /* o círculo cresce com o número de contas (terço de 7 mistérios etc.) */
  const R = Math.max(150, Math.ceil(loopCount*15/(2*Math.PI)))
  const W = Math.max(520, 2*(R + 118))
  const CX = W/2
  const CY = R + 50

  // círculo: começa embaixo (junto da medalha), sobe pela DIREITA e termina na esquerda
  // (sentido anti-horário na tela)
  let openDecade = -1
  let mysteryN = 0
  const pendingLabels:{ x:number; y:number; a:number; title:string; n:number }[] = []
  for(let k = 0; k < loopCount; k++){
    const a = Math.PI/2 - (2*Math.PI*(k + 0.5))/Math.max(loopCount,1)
    const s = steps[tailCount + k]
    const x = CX + R*Math.cos(a)
    const y = CY + R*Math.sin(a)
    beads.push({ i:tailCount + k, x, y, r:isBig(tailCount + k) ? 8 : 4.5 })

    if(isDecadeStart(s)){
      mysteryN++
      if(openDecade >= 0) decades[openDecade].to = k - 1
      decades.push({ from:k, to:loopCount - 1 })
      openDecade = decades.length - 1
      pendingLabels.push({ x, y, a, title:s.title || "", n:mysteryN })
    }
  }

  /* legendas das dezenas: fora do círculo, sempre afastadas das contas */
  const many = decades.length >= MANY_DECADES
  for(const m of pendingLabels){
    const c = Math.cos(m.a)
    const sn = Math.sin(m.a)
    let label = mysteryLabel(m.title, m.n)
    if(many) label = label.split(" ")[0]
    const words = label.split(" ")
    const lines = words.length > 1 && !many && Math.abs(c) > 0.25 ? [words[0], words.slice(1).join(" ")] : [label]
    const px0 = m.x + 12*c
    const py0 = m.y + 12*sn

    if(sn > 0.8 && m.n === 1){
      // junto da ponta (embaixo): fora do círculo, à direita da ponta, abaixo das contas
      const tx = CX + 34
      const ty = CY + Math.sqrt(Math.max(R*R - 34*34, 0)) + LABEL_PAD - 2 + FS*0.8
      guides.push({ x:m.x + 5, y:m.y + 11, lx:tx - 4, ly:ty - FS*0.35, tx, ty, anchor:"start", lines, text:label })
    } else if(Math.abs(c) > 0.25){
      const dir = c > 0 ? 1 : -1
      const yc = CY + (R + 16)*sn
      const ty = yc + FS*0.3 - (lines.length > 1 ? FS*0.45 : 0)
      const top = ty - FS*0.8
      const bot = ty + (lines.length - 1)*FS*0.95 + FS*0.3
      // a linha do texto mais próxima do eixo horizontal é a que mais encosta no círculo
      const dyMin = top <= CY && bot >= CY ? 0 : Math.min(Math.abs(top - CY), Math.abs(bot - CY))
      const edge = Math.sqrt(Math.max((R + LABEL_PAD)*(R + LABEL_PAD) - dyMin*dyMin, 0))
      const tx = CX + dir*edge
      guides.push({ x:px0, y:py0, lx:tx - dir*3, ly:ty - FS*0.3, tx, ty, anchor:dir > 0 ? "start" : "end", lines, text:label })
    } else {
      // em cima: centralizada, acima do círculo
      const ty = CY + (R + LABEL_PAD)*sn - 6
      guides.push({ x:px0, y:py0, tx:CX + (R + LABEL_PAD)*c, ty, anchor:"middle", lines, text:label })
    }
  }

  // ponta: do medalhão (em cima) até a cruz (embaixo)
  // a legenda da 1ª dezena fica logo abaixo do círculo, à direita da ponta: a ponta começa mais embaixo
  const top = CY + R + 66
  const bottom = top + Math.max(tailCount - 1, 0)*TAIL_GAP
  for(let k = 0; k < tailCount; k++){
    beads.push({ i:k, x:CX, y:bottom - k*TAIL_GAP, r:isBig(k) ? 8 : 4.5 })
  }

  // legendas da ponta: orações grandes têm nome; Ave-Marias seguidas viram um grupo
  let k = 0
  while(k < tailCount){
    const s = steps[k]
    if(isBig(k)){
      guides.push({ x:CX + 18, y:bottom - k*TAIL_GAP + 5, text:shortTitle(s.title || ""), anchor:"start" })
      k++
    } else {
      let j = k
      while(j + 1 < tailCount && !isBig(j + 1)) j++
      const n = j - k + 1
      const mid = (bottom - k*TAIL_GAP + bottom - j*TAIL_GAP)/2
      guides.push({ x:CX + 18, y:mid + 5, text:n === 1 ? shortTitle(steps[k].title || "") : `${n}× ${shortTitle(steps[k].title || "")}`, anchor:"start" })
      k = j + 1
    }
  }

  const crossY = bottom + 46
  return {
    kind:"ring" as const,
    W, CX, CY, R,
    beads:beads.sort((a,b)=>a.i-b.i),
    guides,
    decades,
    cross:{ x:CX, y:crossY },
    height:crossY + 36,
    tailCount,
    loopCount,
    pathD:""
  }

}

function Cross({ x, y }:{ x:number; y:number }){
  return (
    <g fill="#d9b255">
      <rect x={x - 3.5} y={y - 17} width={7} height={34} rx={2}/>
      <rect x={x - 13} y={y - 8} width={26} height={7} rx={2}/>
    </g>
  )
}

/* miniatura (cartão de progresso) */
export function RosaryMini({ steps, current }:{ steps:Step[]; current:number }){
  const { beads, cross, height, W } = layoutRosary(steps)
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className={styles.mini} aria-hidden="true">
      {beads.map(b=>(
        <circle
          key={b.i}
          cx={b.x}
          cy={b.y}
          r={b.r + 7}
          fill={b.i < current ? "#d9b255" : b.i === current ? "#fff" : "rgba(122,53,80,.28)"}
        />
      ))}
      <Cross x={cross.x} y={cross.y}/>
    </svg>
  )
}

interface MapProps {
  steps:Step[]
  current:number
  onPick:(index:number)=>void
  onClose:()=>void
}

/* terço grande: toque em qualquer conta para ir até ela */
export default function RosaryMap({ steps, current, onPick, onClose }:MapProps){

  const { beads, guides, cross, height, W, CX, CY, R, kind, decades, loopCount, pathD } = layoutRosary(steps)
  const here = steps[current]
  const scrollRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  // escala atual do desenho (px por unidade do viewBox). O mapa se ajusta à largura da tela;
  // as legendas crescem na mesma proporção em que o desenho encolhe, para não ficarem minúsculas.
  const [k, setK] = useState(1)
  useEffect(()=>{
    const el = svgRef.current
    if(!el) return
    const measure = () => {
      const w = el.getBoundingClientRect().width
      if(w > 0) setK(w / W)
    }
    measure()
    if(typeof ResizeObserver === "undefined"){
      window.addEventListener("resize", measure)
      return ()=>window.removeEventListener("resize", measure)
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return ()=>ro.disconnect()
  },[W])
  const px = (base:number, minPx:number, max:number) => Math.min(max, Math.max(base, minPx / k))
  const guideFs = px(13, 12.5, 18)
  const eyebrowFs = px(11, 10.5, 15)

  // abre já centralizado na conta em que a pessoa está
  useEffect(()=>{
    const el = scrollRef.current
    if(!el) return
    const bead = beads[Math.min(current, beads.length - 1)]
    const k = el.scrollWidth / W
    el.scrollLeft = (el.scrollWidth - el.clientWidth)/2
    if(bead) el.scrollTop = Math.max(0, bead.y*k - el.clientHeight/2)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[])

  useEffect(()=>{
    function onKey(e:KeyboardEvent){ if(e.key === "Escape") onClose() }
    window.addEventListener("keydown", onKey)
    return ()=>window.removeEventListener("keydown", onKey)
  },[onClose])

  return (
    <div className={styles.overlay} onClick={onClose} role="presentation">
      <div
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label="Mapa do terço"
        onClick={(e)=>e.stopPropagation()}
      >
        <header className={styles.head}>
          <div>
            <strong>O terço</strong>
            <span>{describeFormation(steps)} · toque em uma conta para ir até ela</span>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Fechar mapa do terço">
            <X size={20}/>
          </button>
        </header>

        <div className={styles.scroll} ref={scrollRef}>
        <svg ref={svgRef} viewBox={`0 0 ${W} ${height}`} className={styles.map}>
          <defs>
            <marker id="rmArrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M1 1 L9 5 L1 9 z" fill="#a04a68"/>
            </marker>
          </defs>

          {kind === "ring" ? (
            <>
              <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(122,53,80,.25)" strokeWidth={2}/>
              {/* cada mistério (dezena) ganha uma faixa, alternando o tom */}
              {decades.map((d, n)=>{
                const a0 = Math.PI/2 - (2*Math.PI*d.from)/loopCount
                const a1 = Math.PI/2 - (2*Math.PI*(d.to + 1))/loopCount
                const large = a0 - a1 > Math.PI ? 1 : 0
                return (
                  <path
                    key={n}
                    d={`M ${CX + R*Math.cos(a0)} ${CY + R*Math.sin(a0)} A ${R} ${R} 0 ${large} 0 ${CX + R*Math.cos(a1)} ${CY + R*Math.sin(a1)}`}
                    fill="none"
                    stroke={n % 2 ? "rgba(217,178,85,.22)" : "rgba(160,74,104,.16)"}
                    strokeWidth={26}
                    strokeLinecap="butt"
                  />
                )
              })}
              <line x1={CX} y1={CY + R} x2={CX} y2={cross.y - 18} stroke="rgba(122,53,80,.25)" strokeWidth={2}/>
            </>
          ) : (
            <path d={pathD} fill="none" stroke="rgba(122,53,80,.25)" strokeWidth={2}/>
          )}

          {/* sentido da oração: setas por dentro do círculo */}
          {kind === "ring" && [0.12, 0.37, 0.62, 0.87].map((t, n)=>{
            const a0 = Math.PI/2 - 2*Math.PI*t
            const a1 = a0 - 0.22
            const r = R - 30
            return (
              <path
                key={n}
                d={`M ${CX + r*Math.cos(a0)} ${CY + r*Math.sin(a0)} A ${r} ${r} 0 0 0 ${CX + r*Math.cos(a1)} ${CY + r*Math.sin(a1)}`}
                fill="none"
                stroke="#a04a68"
                strokeOpacity={0.5}
                strokeWidth={2}
                markerEnd="url(#rmArrow)"
              />
            )
          })}

          {/* centro: onde você está */}
          {kind === "ring" ? (
            <>
              <text x={CX} y={CY - 26} textAnchor="middle" className={styles.cEyebrow} style={{ fontSize:eyebrowFs }}>VOCÊ ESTÁ EM</text>
              <text x={CX} y={CY + 6} textAnchor="middle" className={styles.cTitle}>
                {shortTitle(here?.title || "")}
              </text>
              <text x={CX} y={CY + 34} textAnchor="middle" className={styles.cCount}>
                {current + 1} / {steps.length}
              </text>
            </>
          ) : (
            <text x={CX} y={20} textAnchor="middle" className={styles.cCount}>
              {current + 1} / {steps.length}
            </text>
          )}

          {/* legendas ao redor */}
          {guides.map((g, n)=>(
            <g key={n} className={styles.guide}>
              {g.lx !== undefined && g.ly !== undefined && (
                <line x1={g.x} y1={g.y} x2={g.lx} y2={g.ly} stroke="#a04a68" strokeOpacity={0.4} strokeWidth={1.5}/>
              )}
              {g.lines ? (
                <text x={g.tx} y={g.ty} textAnchor={g.anchor} style={{ fontSize:guideFs }}>
                  {g.lines.map((ln, i)=>(
                    <tspan key={i} x={g.tx} dy={i === 0 ? 0 : guideFs*0.95}>{ln}</tspan>
                  ))}
                </text>
              ) : (
                <text x={g.x} y={g.y + 4} textAnchor={g.anchor} style={{ fontSize:guideFs }}>{g.text}</text>
              )}
            </g>
          ))}

          <text x={cross.x + 24} y={cross.y + 5} className={styles.start} style={{ fontSize:guideFs }}>{kind === "ring" ? "↑ comece aqui" : "↑ fim"}</text>

          {beads.map(b=>{
            const done = b.i < current
            const now = b.i === current
            const label = steps[b.i]?.title || `Passo ${b.i + 1}`
            return (
              <g
                key={b.i}
                role="button"
                tabIndex={0}
                aria-label={`${label} (passo ${b.i + 1} de ${steps.length})`}
                aria-current={now ? "step" : undefined}
                className={styles.bead}
                onClick={()=>{ onPick(b.i); onClose() }}
                onKeyDown={(e)=>{ if(e.key === "Enter" || e.key === " "){ e.preventDefault(); onPick(b.i); onClose() } }}
              >
                <circle cx={b.x} cy={b.y} r={10} fill="transparent"/>
                <circle
                  cx={b.x}
                  cy={b.y}
                  r={b.r}
                  fill={done ? "#d9b255" : now ? "#7a3550" : "#fffdf9"}
                  stroke={now ? "#3a1226" : done ? "#a47c22" : "#a04a68"}
                  strokeWidth={now ? 3 : 1.5}
                />
              </g>
            )
          })}
          <Cross x={cross.x} y={cross.y}/>
        </svg>
        </div>

        <p className={styles.legend}>
          <i className={styles.dotDone}/> rezadas
          <i className={styles.dotHere}/> agora
          <i className={styles.dotTodo}/> a rezar
        </p>
      </div>
    </div>
  )
}
