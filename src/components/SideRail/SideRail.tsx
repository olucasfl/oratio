import { useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"

import OIcon from "../OIcon/OIcon"
import type { OIconName } from "../OIcon/icons"
import Wordmark from "../Wordmark/Wordmark"
import Logo from "../Logo/Logo"
import GuestGateModal from "../GuestGateModal/GuestGateModal"
import { isLoggedIn } from "../../utils/auth"
import styles from "./SideRail.module.css"

interface Item {
  label: string
  path: string
  icon: OIconName
  gate?: string
  adminOnly?: boolean
}

const GROUPS: { label: string; items: Item[] }[] = [
  {
    label: "Oração diária",
    items: [
      { label: "Liturgia do dia", path: "/oratio/liturgia-completa", icon: "lit" },
      { label: "Santo do dia", path: "/oratio/santo-do-dia", icon: "santo", gate: "Crie uma conta para ver os detalhes do Santo do Dia." },
      { label: "Terço e Rosário", path: "/oratio/rosary", icon: "terco" },
      { label: "Orações", path: "/oratio/prayers", icon: "oracoes" },
    ],
  },
  {
    label: "Caminhos",
    items: [
      { label: "Consagração", path: "/oratio/consecration", icon: "consagracao", gate: "Crie uma conta para iniciar a Consagração de 33 dias e acompanhar seu progresso." },
      { label: "Quaresma", path: "/oratio/quaresma", icon: "quaresma" },
      { label: "Confissão", path: "/oratio/confissao", icon: "confissao", gate: "Crie uma conta para acessar o Guia de Confissão." },
      { label: "Dinâmicas · Pote", path: "/oratio/dinamicas", icon: "pote", adminOnly: true },
    ],
  },
  {
    label: "Estudo e conversa",
    items: [
      { label: "Bíblia de Estudo", path: "/oratio/biblia", icon: "biblia" },
      { label: "Catecismo", path: "/oratio/catecismo", icon: "catecismo", gate: "Crie uma conta para acessar o Catecismo completo." },
      { label: "VoxAI", path: "/oratio/vox", icon: "vox", gate: "Crie uma conta para conversar com o VoxAI, seu assistente espiritual católico." },
    ],
  },
  {
    label: "Conta",
    items: [
      { label: "Perfil", path: "/oratio/profile", icon: "perfil", gate: "Crie uma conta para acessar seu perfil e acompanhar seu progresso espiritual." },
      { label: "Ajustes", path: "/oratio/profile/settings", icon: "gear", gate: "Crie uma conta para ajustar sua conta." },
    ],
  },
]

function cachedIsAdmin(): boolean {
  try {
    return JSON.parse(localStorage.getItem("oratio-profile") || "{}").isAdmin === true
  } catch {
    return false
  }
}

/*
 Barra lateral do PC (≥1100px): só os ícones; ao passar o mouse (ou focar com o
 teclado) ela se abre por cima do conteúdo, com os nomes e os grupos. Mesma
 lista do menu do celular, na ordem do canvas. Não empurra a página.
*/
export default function SideRail() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [gate, setGate] = useState<string | null>(null)
  const admin = cachedIsAdmin()

  function go(item: Item) {
    if (item.gate && !isLoggedIn()) {
      setGate(item.gate)
      return
    }
    navigate(item.path)
  }

  const active = (p: string) => pathname === p || pathname.startsWith(p + "/")

  return (
    <>
      <nav className={styles.rail} aria-label="Navegação principal">
        <button type="button" className={styles.brand} onClick={() => navigate("/oratio/home")} aria-label="Ir para o início">
          <Logo size={34} className={styles.emblem} />
          <span className={styles.word}><Wordmark size={20} tone="light"/></span>
        </button>

        <div className={styles.scroll}>
          {GROUPS.map((g) => {
            const items = g.items.filter((i) => !i.adminOnly || admin)
            if (!items.length) return null
            return (
              <div key={g.label} className={styles.group}>
                <span className={`o-eb ${styles.groupLabel}`}>{g.label}</span>
                {items.map((i) => {
                  const on = active(i.path) && !(i.path === "/oratio/profile" && pathname.startsWith("/oratio/profile/settings"))
                  return (
                    <button
                      key={i.path}
                      type="button"
                      className={`${styles.item} ${on ? styles.on : ""}`}
                      aria-current={on ? "page" : undefined}
                      aria-label={i.label}
                      onClick={() => go(i)}
                    >
                      <span className={styles.icon}><OIcon name={i.icon} size={22} gold={on ? "#7d1113" : "#d9b255"} /></span>
                      <span className={styles.label}>{i.label}</span>
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </nav>

      <GuestGateModal open={gate !== null} message={gate ?? ""} onClose={() => setGate(null)} />
    </>
  )
}
