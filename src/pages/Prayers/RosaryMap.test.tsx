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

})
