import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import RosaryMap from "./RosaryMap"

const steps = [
  { type:"prayer", title:"Sinal da Cruz" },
  { type:"prayer", title:"Pai-Nosso" },
  { type:"mystery", title:"1º Mistério" },
  { type:"prayer", title:"Ave-Maria 1/2" },
  { type:"prayer", title:"Ave-Maria 2/2" }
]

describe("RosaryMap", () => {

  it("draws one bead per step", () => {
    render(<RosaryMap steps={steps} current={1} onPick={()=>{}} onClose={()=>{}}/>)
    expect(screen.getAllByRole("button", { name: /passo \d de 5/i })).toHaveLength(5)
  })

  it("jumps to the tapped bead and closes", () => {
    const onPick = vi.fn()
    const onClose = vi.fn()
    render(<RosaryMap steps={steps} current={0} onPick={onPick} onClose={onClose}/>)
    fireEvent.click(screen.getByRole("button", { name: /Ave-Maria 2\/2/ }))
    expect(onPick).toHaveBeenCalledWith(4)
    expect(onClose).toHaveBeenCalled()
  })

  it("marks the current bead and closes with Escape", () => {
    const onClose = vi.fn()
    render(<RosaryMap steps={steps} current={2} onPick={()=>{}} onClose={onClose}/>)
    expect(screen.getByRole("button", { name: /1º Mistério/ })).toHaveAttribute("aria-current", "step")
    fireEvent.keyDown(window, { key:"Escape" })
    expect(onClose).toHaveBeenCalled()
  })

  it("draws seven decades for a seven-mystery rosary and describes it", () => {
    const sete:{type:string;title:string}[] = [{ type:"prayer", title:"Sinal da Cruz" }]
    for(let d = 1; d <= 7; d++){
      sete.push({ type:"mystery", title:`${d}ª Dor` })
      sete.push({ type:"prayer", title:"Pai-Nosso" })
      for(let a = 1; a <= 7; a++) sete.push({ type:"prayer", title:`Ave-Maria ${a}/7` })
    }
    const { container } = render(<RosaryMap steps={sete} current={0} onPick={()=>{}} onClose={()=>{}}/>)
    expect(screen.getByText(/7 mistérios · 7 contas pequenas em cada/)).toBeInTheDocument()
    expect(screen.getAllByRole("button", { name: /Dor/ })).toHaveLength(7)
    expect(container.querySelectorAll("path[stroke-width='26']")).toHaveLength(7)
  })

  it("draws a winding path (no ring) when there are no mysteries, e.g. Via Sacra", () => {
    const via = Array.from({ length:14 }, (_, i)=>({ type:"prayer", title:`${i + 1}ª Estação` }))
    const { container } = render(<RosaryMap steps={via} current={3} onPick={()=>{}} onClose={()=>{}}/>)
    expect(screen.getAllByRole("button", { name: /Estação/ })).toHaveLength(14)
    expect(container.querySelector("circle[r='150']")).toBeNull()
    expect(screen.getByText(/14 passos em sequência/)).toBeInTheDocument()
  })


  it("labels each mystery only as 'Nº Mistério' and keeps guide labels short", () => {
    const full = [
      { type:"prayer", title:"Sinal da Santa Cruz" },
      { type:"prayer", title:"Glória ao Pai" },
      { type:"mystery", title:"1º Mistério - A Anunciação do Anjo a Maria" },
      ...Array.from({ length:3 }, (_, i)=>({ type:"prayer", title:`Ave-Maria ${i + 1}/3` })),
      { type:"mystery", title:"2º Mistério - A Visitação" },
      ...Array.from({ length:3 }, (_, i)=>({ type:"prayer", title:`Ave-Maria ${i + 1}/3` }))
    ]
    const { container } = render(<RosaryMap steps={full} current={0} onPick={()=>{}} onClose={()=>{}}/>)
    const text = Array.from(container.querySelectorAll("svg text")).map(t=>t.textContent).join("|")
    expect(text).toMatch(/1º\s*Mistério/)
    expect(text).toMatch(/2º\s*Mistério/)
    expect(text).not.toMatch(/Anunciação|Visitação|Santa Cruz|Glória ao Pai/)
    expect(text).toContain("Glória")
  })

  it("runs counter-clockwise: the first decade starts on the right side", () => {
    const loop = [
      { type:"mystery", title:"1º Mistério" },
      ...Array.from({ length:11 }, (_, i)=>({ type:"prayer", title:`Ave-Maria ${i + 1}/11` })),
      { type:"mystery", title:"2º Mistério" },
      ...Array.from({ length:11 }, (_, i)=>({ type:"prayer", title:`Ave-Maria ${i + 1}/11` }))
    ]
    const { container } = render(<RosaryMap steps={loop} current={0} onPick={()=>{}} onClose={()=>{}}/>)
    const beads = Array.from(container.querySelectorAll("g[role='button'] circle:nth-child(2)"))
    const x = (n:number) => Number(beads[n].getAttribute("cx"))
    const cx = x(0)
    // a 1ª conta fica logo na base; a 6ª (um quarto do caminho) já está à direita do centro
    expect(x(5)).toBeGreaterThan(cx)
    // e a 18ª (três quartos) está à esquerda
    expect(x(17)).toBeLessThan(cx)
  })


  it("terço com dezenas type:prayer (Sagrado Coração etc.) também vira círculo", () => {
    const dez: { type: string; title: string }[] = [
      { type: "prayer", title: "Sinal da Cruz" }, { type: "prayer", title: "Credo" }, { type: "prayer", title: "Pai Nosso" },
    ]
    for (let d = 1; d <= 5; d++) {
      dez.push({ type: "prayer", title: `${d}ª Dezena` })
      for (let i = 0; i < 10; i++) dez.push({ type: "prayer", title: `Ave Maria ${i + 1}` })
      dez.push({ type: "prayer", title: "Glória ao Pai" })
    }
    const { container } = render(<RosaryMap steps={dez} current={0} onPick={()=>{}} onClose={()=>{}}/>)
    expect(screen.getByText(/5 dezenas/)).toBeInTheDocument()
    expect(container.querySelectorAll("path[stroke-width='26']")).toHaveLength(5)
    expect(screen.getAllByText("1ª Dezena").length).toBeGreaterThan(0)
  })
})
