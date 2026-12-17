import { useEffect, useRef } from "react"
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
interface Guide { x:number; y:number; text:string; anchor:"start" | "end" | "middle"; lx?:number; ly?:number; stack?:boolean }

const W = 620
const CX = 310
const CY = 200
const R = 150
const TAIL_GAP = 34

const isBig = (s:Step) =>
  s.type === "mystery" || !/^\s*ave/i.test(s.title || "")

function shortTitle(t:string){
  const clean = t.replace(/\s\d+\/\d+$/, "").trim()
  return clean.length > 16 ? clean.slice(0,15) + "…" : clean
}

function layoutRosary(steps:Step[]){

  const firstMystery = steps.findIndex(s => s.type === "mystery")
  const tailCount = firstMystery > 0 ? firstMystery : 0
  const loopCount = steps.length - tailCount

  const beads:Bead[] = []
  const guides:Guide[] = []

  // círculo: começa embaixo (junto da medalha) e segue no sentido horário
  for(let k = 0; k < loopCount; k++){
    const a = Math.PI/2 + (2*Math.PI*(k + 0.5))/Math.max(loopCount,1)
    const s = steps[tailCount + k]
    const x = CX + R*Math.cos(a)
    const y = CY + R*Math.sin(a)
    beads.push({ i:tailCount + k, x, y, r:isBig(s) ? 8 : 4.5 })

    if(s.type === "mystery"){
      const c = Math.cos(a)
      const bottom = Math.sin(a) > 0.8
      // junto da ponta (embaixo) a legenda vai para o lado, longe das orações da ponta
      const lx = bottom ? x - 26 : CX + (R + 16)*c
      const ly = bottom ? y + 6 : CY + (R + 16)*Math.sin(a)
      guides.push({
        x:x + 12*c,
        y:y + 12*Math.sin(a),
        lx,
        ly,
        text:shortTitle(s.title || "Mistério"),
        stack:!bottom && Math.abs(c) > 0.25,
        anchor:bottom ? "end" : c > 0.25 ? "start" : c < -0.25 ? "end" : "middle"
      })
    }
  }

  // ponta: do medalhão (em cima) até a cruz (embaixo)
  const top = CY + R + 34
  const bottom = top + Math.max(tailCount - 1, 0)*TAIL_GAP
  for(let k = 0; k < tailCount; k++){
    beads.push({ i:k, x:CX, y:bottom - k*TAIL_GAP, r:isBig(steps[k]) ? 8 : 4.5 })
  }

  // legendas da ponta: orações grandes têm nome; Ave-Marias seguidas viram um grupo
  let k = 0
  while(k < tailCount){
    const s = steps[k]
    if(isBig(s)){
      guides.push({ x:CX + 18, y:bottom - k*TAIL_GAP + 5, text:shortTitle(s.title || ""), anchor:"start" })
      k++
    } else {
      let j = k
      while(j + 1 < tailCount && !isBig(steps[j + 1])) j++
      const n = j - k + 1
      const mid = (bottom - k*TAIL_GAP + bottom - j*TAIL_GAP)/2
      guides.push({ x:CX + 18, y:mid + 5, text:n === 1 ? "Ave-Maria" : `${n} Ave-Marias`, anchor:"start" })
      k = j + 1
    }
  }

  const crossY = bottom + 46
  return {
    beads:beads.sort((a,b)=>a.i-b.i),
    guides,
    cross:{ x:CX, y:crossY },
    height:crossY + 36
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
  const { beads, cross, height } = layoutRosary(steps)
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

  const { beads, guides, cross, height } = layoutRosary(steps)
  const here = steps[current]
  const scrollRef = useRef<HTMLDivElement>(null)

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
            <span>Toque em uma conta para ir até ela</span>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Fechar mapa do terço">
            <X size={20}/>
          </button>
        </header>

        <div className={styles.scroll} ref={scrollRef}>
        <svg viewBox={`0 0 ${W} ${height}`} className={styles.map}>
          <defs>
            <marker id="rmArrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M1 1 L9 5 L1 9 z" fill="#a04a68"/>
            </marker>
          </defs>

          <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(122,53,80,.25)" strokeWidth={2}/>
          <line x1={CX} y1={CY + R} x2={CX} y2={cross.y - 18} stroke="rgba(122,53,80,.25)" strokeWidth={2}/>

          {/* sentido da oração: setas por dentro do círculo */}
          {[0.12, 0.37, 0.62, 0.87].map((t, n)=>{
            const a0 = Math.PI/2 + 2*Math.PI*t
            const a1 = a0 + 0.22
            const r = R - 30
            return (
              <path
                key={n}
                d={`M ${CX + r*Math.cos(a0)} ${CY + r*Math.sin(a0)} A ${r} ${r} 0 0 1 ${CX + r*Math.cos(a1)} ${CY + r*Math.sin(a1)}`}
                fill="none"
                stroke="#a04a68"
                strokeOpacity={0.5}
                strokeWidth={2}
                markerEnd="url(#rmArrow)"
              />
            )
          })}

          {/* centro: onde você está */}
          <text x={CX} y={CY - 26} textAnchor="middle" className={styles.cEyebrow}>VOCÊ ESTÁ EM</text>
          <text x={CX} y={CY + 6} textAnchor="middle" className={styles.cTitle}>
            {shortTitle(here?.title || "")}
          </text>
          <text x={CX} y={CY + 34} textAnchor="middle" className={styles.cCount}>
            {current + 1} / {steps.length}
          </text>

          {/* legendas ao redor */}
          {guides.map((g, n)=>(
            <g key={n} className={styles.guide}>
              {g.lx !== undefined && g.ly !== undefined && (
                <line x1={g.x - 10*Math.sign(g.x - CX || 1)*0} y1={g.y} x2={g.lx} y2={g.ly} stroke="#a04a68" strokeOpacity={0.4} strokeWidth={1.5}/>
              )}
              <text
                x={g.lx ?? g.x}
                y={(g.ly ?? g.y) + (g.anchor === "middle" ? (g.ly ?? 0) > CY ? 14 : -6 : 4)}
                textAnchor={g.anchor}
              >
                {g.stack && g.text.includes(" ")
                  ? (<>
                      <tspan x={g.lx ?? g.x} dy={-5}>{g.text.split(" ")[0]}</tspan>
                      <tspan x={g.lx ?? g.x} dy={12}>{g.text.split(" ").slice(1).join(" ")}</tspan>
                    </>)
                  : g.text}
              </text>
            </g>
          ))}

          <text x={cross.x + 24} y={cross.y + 5} className={styles.start}>↑ comece aqui</text>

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
