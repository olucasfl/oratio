import { useEffect, useLayoutEffect, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { CornerUpLeft, X } from "lucide-react"

import { clearVoxReturn, getVoxReturn, VOX_RETURN_EVENT } from "../../utils/voxReturn"
import type { VoxReturn } from "../../utils/voxReturn"
import styles from "./VoxReturnBar.module.css"

/* telas com rodapé fixo próprio (sem a navbar): a barra sobe para não cobri-lo */
const OWN_FOOTER = ["/oratio/catecismo", "/oratio/tratado", "/oratio/consecration/carta"]

/* teclado aberto = a barra sai da frente do campo de texto */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const vv = window.visualViewport
    const check = () => {
      const shrunk = !!vv && window.innerHeight - vv.height > 150
      setOpen(shrunk)
    }
    vv?.addEventListener("resize", check)
    window.addEventListener("focusin", check)
    window.addEventListener("focusout", check)
    check()
    return () => {
      vv?.removeEventListener("resize", check)
      window.removeEventListener("focusin", check)
      window.removeEventListener("focusout", check)
    }
  }, [])
  return open
}

/*
 "↩ Voltar à conversa com o Vox": aparece em qualquer tela fora do Vox enquanto houver um
 retorno guardado (a pessoa seguiu um link de uma resposta) e a pessoa continua na tela do
 destino. Navegar dentro dela (capítulo → capítulo) não apaga; sair para outra tela apaga de vez
 (voltar depois não traz a barra). Também some ao voltar ao Vox, dispensar (✕), sair da conta ou
 fechar a aba.
*/
export default function VoxReturnBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [ret, setRet] = useState<VoxReturn | null>(() => getVoxReturn())
  const keyboardOpen = useKeyboardOpen()

  useEffect(() => {
    const sync = () => setRet(getVoxReturn())
    window.addEventListener(VOX_RETURN_EVENT, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(VOX_RETURN_EVENT, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  /* saiu da tela do destino → o retorno acaba (só vale onde o link levou) */
  useEffect(() => {
    if (!ret?.area || !pathname.startsWith("/oratio/") || pathname.startsWith("/oratio/vox")) return
    if (!pathname.startsWith(ret.area)) clearVoxReturn()
  }, [pathname, ret])

  const shown = !!ret && !keyboardOpen && !pathname.startsWith("/oratio/vox") && pathname.startsWith("/oratio/")
  const ownFooter = OWN_FOOTER.some(p => pathname.startsWith(p))

  /* enquanto a barra está na tela, reserva o espaço dela na borda de baixo (variables.css: --vox-bar-space) */
  const reserve = shown && !ownFooter
  useLayoutEffect(() => {
    if (!reserve) return
    const root = document.documentElement
    root.setAttribute("data-vox-bar", "")
    return () => root.removeAttribute("data-vox-bar")
  }, [reserve])

  if (!shown) return null

  return (
    <div
      className={`${styles.wrap} ${ownFooter ? styles.aboveFooter : ""}`}
      role="region"
      aria-label="Voltar ao Vox"
    >
      <button type="button" className={styles.back} onClick={() => navigate("/oratio/vox")}>
        <CornerUpLeft size={16} aria-hidden="true" />
        <span>Voltar à conversa com o Vox</span>
      </button>
      <button type="button" className={styles.close} onClick={clearVoxReturn} aria-label="Dispensar">
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  )
}
