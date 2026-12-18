import { Outlet, useLocation } from "react-router-dom"

import MenuDrawer from "../MenuDrawer/MenuDrawer"
import SearchFab from "../SearchSheet/SearchSheet"
import BottomNavbar from "../BottomNavbar/BottomNavbar"
import SideRail from "../SideRail/SideRail"

/**
 * Casca única das telas internas (docs/specs/novo-design.md, critério 3).
 * Antes, 17 páginas importavam <BottomNavbar/> e <MenuDrawer/> cada uma;
 * agora a casca é uma rota de layout e a página renderiza só o conteúdo.
 * Telas de entrada (login, consentimento, boas-vindas) ficam fora dela.
 */
/*
  O botão flutuante do menu hoje só existe na Home. Mantemos isso até a
  Fase 5 (menu no cabeçalho de todas as telas) para não mudar o layout das
  outras páginas de surpresa.
*/
const MENU_FAB_PATHS = ["/oratio/home"]

export default function AppShell() {
  const { pathname } = useLocation()
  /* telas que já têm a própria navegação (painel admin) ou são projetadas (telão) ficam sem a barra */
  const noRail = pathname.startsWith("/oratio/admin") || pathname.endsWith("/telao")
  return (
    <div className={noRail ? undefined : "o-with-rail"}>
      {!noRail && <SideRail />}
      {MENU_FAB_PATHS.includes(pathname) && <MenuDrawer />}
      {MENU_FAB_PATHS.includes(pathname) && <SearchFab />}
      <Outlet />
      <BottomNavbar />
    </div>
  )
}
