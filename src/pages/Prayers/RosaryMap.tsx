import { useEffect } from "react"
import { X } from "lucide-react"
import styles from "./RosaryMap.module.css"

/*
 Desenho do terço: uma conta por passo, na ordem em que se reza.
 Os passos antes do primeiro mistério formam a "ponta" (cruz, Credo,
 Pai-Nosso, Ave-Marias, Glória) e os demais formam o círculo das
 dezenas. Contas de Ave-Maria são pequenas; mistérios, Pai-Nosso e
 outras orações são contas grandes.
*/

interface Step { type?:string; title?:string }

interface Bead { i:number; x:number; y:number; r:number }

const W = 300
const H = 430
const CX = 150
const CY = 142
const R = 108

function layoutRosary(steps:Step[]): { beads:Bead[]; cross:{ x:number; y:number } } {

  const firstMystery = steps.findIndex(s => s.type === "mystery")
  const tailCount = firstMystery > 0 ? firstMystery : 0
  const loopCount = steps.length - tailCount

  const isBig = (s:Step) =>
    s.type === "mystery" || !/^\s*ave/i.test(s.title || "")

  const beads:Bead[] = []

  // círculo: começa embaixo (junto da medalha) e segue no sentido horário
  for(let k = 0; k < loopCount; k++){
    const a = Math.PI/2 + (2*Math.PI*(k + 0.5))/Math.max(loopCount,1)
    const s = steps[tailCount + k]
    beads.push({
      i:tailCount + k,
      x:CX + R*Math.cos(a),
      y:CY + R*Math.sin(a),
      r:isBig(s) ? 8 : 5
    })
  }

  // ponta: sobe da cruz até a medalha, na ordem inversa do desenho
  const top = CY + R + 18
  const bottom = H - 48
  for(let k = 0; k < tailCount; k++){
    const t = tailCount === 1 ? 0.5 : k/(tailCount - 1)
    const s = steps[k]
    beads.push({
      i:k,
      x:CX,
      y:bottom - t*(bottom - top),
      r:isBig(s) ? 8 : 5
    })
  }

  return { beads:beads.sort((a,b)=>a.i-b.i), cross:{ x:CX, y:H - 18 } }

}

function Cross({ x, y }:{ x:number; y:number }){
  return (
    <g fill="#d9b255">
      <rect x={x - 3} y={y - 15} width={6} height={30} rx={2}/>
      <rect x={x - 11} y={y - 7} width={22} height={6} rx={2}/>
    </g>
  )
}


/* miniatura (barra de progresso) */
export function RosaryMini({ steps, current }:{ steps:Step[]; current:number }){
  const { beads, cross } = layoutRosary(steps)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={styles.mini} aria-hidden="true">
      {beads.map(b=>(
        <circle
          key={b.i}
          cx={b.x}
          cy={b.y}
          r={b.r + 6}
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

  const { beads, cross } = layoutRosary(steps)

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

        <svg viewBox={`0 0 ${W} ${H}`} className={styles.map}>
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(122,53,80,.25)" strokeWidth={2}/>
          <line x1={CX} y1={CY + R} x2={CX} y2={cross.y - 14} stroke="rgba(122,53,80,.25)" strokeWidth={2}/>
          {beads.map(b=>{
            const done = b.i < current
            const here = b.i === current
            const label = steps[b.i]?.title || `Passo ${b.i + 1}`
            return (
              <g
                key={b.i}
                role="button"
                tabIndex={0}
                aria-label={`${label} (passo ${b.i + 1} de ${steps.length})`}
                aria-current={here ? "step" : undefined}
                className={styles.bead}
                onClick={()=>{ onPick(b.i); onClose() }}
                onKeyDown={(e)=>{ if(e.key === "Enter" || e.key === " "){ e.preventDefault(); onPick(b.i); onClose() } }}
              >
                <circle cx={b.x} cy={b.y} r={b.r + 7} fill="transparent"/>
                <circle
                  cx={b.x}
                  cy={b.y}
                  r={b.r}
                  fill={done ? "#d9b255" : here ? "#7a3550" : "#fffdf9"}
                  stroke={here ? "#3a1226" : done ? "#a47c22" : "#a04a68"}
                  strokeWidth={here ? 3 : 1.5}
                />
              </g>
            )
          })}
          <Cross x={cross.x} y={cross.y}/>
        </svg>

        <p className={styles.legend}>
          <i className={styles.dotDone}/> rezadas
          <i className={styles.dotHere}/> agora
          <i className={styles.dotTodo}/> a rezar
        </p>
      </div>
    </div>
  )
}

