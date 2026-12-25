import { Link, useInRouterContext } from "react-router-dom"
import type { ReactNode } from "react"
import {
  BookOpen, Library, Church, Sparkles, Heart, Sun, Star, Flame, Shield, ScrollText, Mail, ArrowUpRight
} from "lucide-react"

import { resolveVoxLink } from "../../utils/voxLinks"
import { areaOf, setVoxReturn } from "../../utils/voxReturn"
import type { VoxReturn } from "../../utils/voxReturn"
import type { VoxLinkKind } from "../../utils/voxLinks"
import styles from "./VoxLink.module.css"

const ICONES: Record<VoxLinkKind, typeof BookOpen> = {
  catecismo: Library, biblia: BookOpen, confissao: Church, terco: Sparkles, oracao: Heart,
  liturgia: Sun, santo: Star, consagracao: Flame, quaresma: Shield, tratado: ScrollText, carta: Mail,
}

export type VoxReturnTarget = Omit<VoxReturn, "at">

interface Props {
  href: string
  children?: ReactNode
  /** conversa/mensagem de onde o link saiu; sem isso (exemplos de perfil) não há "voltar" */
  returnTo?: VoxReturnTarget
}

/*
 Botão-link de um recurso do Oratio dentro da resposta do Vox. Link inválido
 (ou fora do Router, como nos exemplos de perfil) vira só o texto: nunca quebra.
*/
export default function VoxLink({ href, children, returnTo }: Props) {
  const inRouter = useInRouterContext()
  const link = resolveVoxLink(href)

  if (!link || !inRouter) return <>{children}</>

  const Icon = ICONES[link.kind] ?? ArrowUpRight
  return (
    <Link
      to={link.to}
      className={styles.link}
      data-vox-link={link.kind}
      onClick={() => { if (returnTo) setVoxReturn({ ...returnTo, area: areaOf(link.to) }) }}
    >
      <Icon size={15} aria-hidden="true" className={styles.icon} />
      <span className={styles.text}>{children || link.label}</span>
    </Link>
  )
}
