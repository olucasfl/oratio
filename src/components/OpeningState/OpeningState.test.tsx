import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"

import OpeningState from "./OpeningState"

describe("OpeningState", () => {
  it("anuncia o texto como status", () => {
    render(<OpeningState label="Abrindo o Catecismo…" />)
    expect(screen.getByRole("status")).toHaveTextContent("Abrindo o Catecismo…")
  })
})
