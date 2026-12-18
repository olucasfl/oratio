import { render } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, it, expect, beforeEach, vi } from "vitest"

const success = vi.fn()
vi.mock("sonner", () => ({ toast: { success: (...a: unknown[]) => success(...a) } }))

import FlashToast from "./FlashToast"
import { setFlash } from "../../utils/flash"

function renderToast() {
  return render(<MemoryRouter><FlashToast /></MemoryRouter>)
}

beforeEach(() => {
  sessionStorage.clear()
  success.mockClear()
})

describe("FlashToast", () => {

  it("não dispara nada quando não há flash pendente", () => {
    const { container } = renderToast()
    expect(container).toBeEmptyDOMElement()
    expect(success).not.toHaveBeenCalled()
  })

  it("dispara o toast com a mensagem pendente e a consome", () => {
    setFlash("Sua conta Google foi conectada à sua conta Oratio.")
    renderToast()
    expect(success).toHaveBeenCalledWith("Sua conta Google foi conectada à sua conta Oratio.")
    expect(sessionStorage.getItem("oratio_flash")).toBeNull()
  })

})
