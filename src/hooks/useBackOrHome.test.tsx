import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom"
import { describe, it, expect } from "vitest"

import useBackOrHome from "./useBackOrHome"

function LocationDisplay(){
  const location = useLocation()
  return <div data-testid="loc">{location.pathname}</div>
}

function LegalPage(){
  const goBack = useBackOrHome()
  return <button onClick={goBack}>voltar</button>
}

function ChildPage(){
  const goBack = useBackOrHome("/oratio/biblia")
  return <button onClick={goBack}>voltar-pai</button>
}

function OtherPage(){
  const navigate = useNavigate()
  return <button onClick={() => navigate("/termos-de-uso")}>abrir-termos</button>
}

function renderAt(initial: string){
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route path="/termos-de-uso" element={<LegalPage />} />
        <Route path="/oratio/biblia/Joao/3" element={<ChildPage />} />
        <Route path="*" element={<OtherPage />} />
      </Routes>
      <LocationDisplay />
    </MemoryRouter>,
  )
}

describe("useBackOrHome", () => {

  it("aberta por link direto (sem histórico do app): voltar leva para /oratio/home", async () => {
    renderAt("/termos-de-uso")

    fireEvent.click(screen.getByText("voltar"))

    await waitFor(() => expect(screen.getByTestId("loc")).toHaveTextContent("/oratio/home"))
  })

  it("aberta de dentro do app: voltar volta para a tela anterior", async () => {
    renderAt("/oratio/profile")

    fireEvent.click(screen.getByText("abrir-termos"))
    await waitFor(() => expect(screen.getByTestId("loc")).toHaveTextContent("/termos-de-uso"))

    fireEvent.click(screen.getByText("voltar"))

    await waitFor(() => expect(screen.getByTestId("loc")).toHaveTextContent("/oratio/profile"))
  })


  it("com pai: vai SEMPRE ao pai, ignorando o histórico (veio do Santo do dia, do Vox, de onde for)", async () => {
    renderAt("/oratio/santo-do-dia")
    expect(screen.getByTestId("loc")).toHaveTextContent("/oratio/santo-do-dia")
    // navega para a tela-filha por um caminho qualquer
    render(
      <MemoryRouter initialEntries={["/oratio/santo-do-dia", "/oratio/vox", "/oratio/biblia/Joao/3"]} initialIndex={2}>
        <Routes>
          <Route path="/oratio/biblia/Joao/3" element={<ChildPage />} />
          <Route path="*" element={<div>qualquer</div>} />
        </Routes>
        <LocationDisplay />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByText("voltar-pai"))
    await waitFor(() => expect(screen.getAllByTestId("loc").some(e => e.textContent === "/oratio/biblia")).toBe(true))
  })

})
