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

})
