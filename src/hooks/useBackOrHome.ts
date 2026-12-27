import { useCallback } from "react"
import { useLocation, useNavigate } from "react-router-dom"

/*
 "Voltar" do app — padronizado. Duas regras:

 1) Com `parent` (toda tela do app passa o seu pai): o voltar vai SEMPRE ao pai, não à página anterior do
    histórico. Cada tela tem um caminho só: Home → Bíblia → Livro → Capítulo volta Capítulo → Livro → Bíblia → Home,
    venha a pessoa de onde vier (aba de baixo, botão do Vox, link, outro atalho). Usa `replace` para o voltar
    não empilhar entradas e a pessoa não ficar presa num vai-e-volta entre duas telas.
 2) Sem `parent` (páginas legais abertas por link externo/cadastro — Termos e Política): volta no histórico
    (`navigate(-1)`), e se a página é a primeira entrada (`location.key === "default"` no react-router 7: link externo
    ou URL digitada, onde `navigate(-1)` não faz nada) vai à Home.
*/
export default function useBackOrHome(parent?: string){

  const navigate = useNavigate()
  const location = useLocation()

  return useCallback(()=>{
    if(parent){
      navigate(parent, { replace: true })
    }else if(location.key === "default"){
      navigate("/oratio/home", { replace: true })
    }else{
      navigate(-1)
    }
  },[location.key, navigate, parent])

}
