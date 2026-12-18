import { render, screen, fireEvent } from "@testing-library/react"
import { describe, it, expect, vi } from "vitest"

import PhotoLightbox from "./PhotoLightbox"
import { enlargeThumb } from "../../utils/enlargeThumb"

describe("enlargeThumb", () => {
  it("pede uma miniatura maior", () => {
    expect(enlargeThumb("https://x/thumb/a/ab/F.jpg/480px-F.jpg")).toBe("https://x/thumb/a/ab/F.jpg/1000px-F.jpg")
  })
  it("deixa URL sem tamanho como está", () => {
    expect(enlargeThumb("https://x/F.jpg")).toBe("https://x/F.jpg")
  })
})

describe("PhotoLightbox", () => {

  it("não renderiza fechado ou sem foto", () => {
    const { rerender } = render(<PhotoLightbox open={false} src="a" onClose={() => {}} />)
    expect(screen.queryByRole("dialog")).toBeNull()
    rerender(<PhotoLightbox open src={null} onClose={() => {}} />)
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("fecha com Esc, com o botão e clicando no fundo — não clicando na foto", () => {
    const onClose = vi.fn()
    render(<PhotoLightbox open src="https://x/a.jpg" caption="São Bento" onClose={onClose} />)

    fireEvent.click(document.querySelector("img")!)
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.keyDown(window, { key: "Escape" })
    fireEvent.click(screen.getByRole("button", { name: "Fechar foto" }))
    fireEvent.click(screen.getByRole("dialog"))
    expect(onClose).toHaveBeenCalledTimes(3)
  })

  it("se a miniatura grande falhar, volta para a original", () => {
    render(<PhotoLightbox open src="https://x/t/480px-F.jpg" onClose={() => {}} />)
    const img = document.querySelector("img")!
    expect(img.getAttribute("src")).toContain("1000px-")
    fireEvent.error(img)
    expect(document.querySelector("img")!.getAttribute("src")).toBe("https://x/t/480px-F.jpg")
  })

})
