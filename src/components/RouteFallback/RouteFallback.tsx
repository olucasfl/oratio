import LoadingScreen from "../LoadingScreen/LoadingScreen"

/*
 Fallback do <Suspense> das rotas: enquanto o JS da página baixa, mostra a tela
 de carregamento do Oratio (animação + Voltar) em vez de uma tela em branco.
*/
export default function RouteFallback() {
  return <LoadingScreen />
}
