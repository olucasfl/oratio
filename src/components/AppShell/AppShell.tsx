import { Outlet, useLocation } from "react-router-dom"

import MenuDrawer from "../MenuDrawer/MenuDrawer"
import BottomNavbar from "../BottomNavbar/BottomNavbar"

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
  return (
    <>
      {MENU_FAB_PATHS.includes(pathname) && <MenuDrawer />}
      <Outlet />
      <BottomNavbar />
    </>
  )
}
