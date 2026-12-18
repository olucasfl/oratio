import { render, screen, fireEvent } from "@testing-library/react"
import { describe, it, expect, beforeEach } from "vitest"

import NewDesignNotice from "./NewDesignNotice"
import { markReleaseNotice } from "../../utils/releaseNotice"

beforeEach(() => sessionStorage.clear())

describe("NewDesignNotice", () => {
  it("não aparece em abertura normal do app", () => {
    render(<NewDesignNotice />)
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("aparece depois de 'Atualizar', uma única vez, e fecha em 'Conhecer'", () => {
    markReleaseNotice()
    const { unmount } = render(<NewDesignNotice />)
    expect(screen.getByRole("dialog", { name: /novo design do Oratio/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Conhecer" }))
    expect(screen.queryByRole("dialog")).toBeNull()
    unmount()
    render(<NewDesignNotice />)
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("marca de outra novidade não mostra o aviso", () => {
    sessionStorage.setItem("oratio_release_notice", "outra-coisa")
    render(<NewDesignNotice />)
    expect(screen.queryByRole("dialog")).toBeNull()
  })
})
