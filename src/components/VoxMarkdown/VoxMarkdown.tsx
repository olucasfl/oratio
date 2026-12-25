import ReactMarkdown, { defaultUrlTransform } from "react-markdown"
import remarkGfm from "remark-gfm"

import styles from "./VoxMarkdown.module.css"
import VoxLink from "./VoxLink"
import type { VoxReturnTarget } from "./VoxLink"
import { isVoxHref, addQuoteButtons, repairVoxLinks } from "../../utils/voxLinks"

interface Props {
  children: string
  /** de onde as respostas com link saem (habilita a barra "Voltar ao Vox") */
  returnTo?: VoxReturnTarget
}

/*
Renderiza uma resposta do Vox em Markdown com os mesmos overrides de
parágrafo / lista / blockquote usados no chat. Extraído do Vox.tsx para ser
reusado nos exemplos de cada perfil (VoxProfileDetailsModal).
*/
export default function VoxMarkdown({ children, returnTo }: Props) {
  return (
    <div className={styles.content}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        /* o react-markdown descarta esquemas desconhecidos: libera só `oratio:` */
        urlTransform={(url)=> isVoxHref(url) ? url : defaultUrlTransform(url)}
        components={{
          a({ href, children }) {
            if (isVoxHref(href)) return <VoxLink href={href} returnTo={returnTo}>{children}</VoxLink>
            return <a href={href}>{children}</a>
          },
          p({ children }) {
            return <p className={styles.paragraph}>{children}</p>
          },
          ul({ children }) {
            return <ul className={styles.list}>{children}</ul>
          },
          ol({ children }) {
            return <ol className={styles.list}>{children}</ol>
          },
          li({ children }) {
            return <li className={styles.listItem}>{children}</li>
          },
          blockquote({ children }) {
            return <blockquote className={styles.quote}>{children}</blockquote>
          },
        }}
      >
        {addQuoteButtons(repairVoxLinks(children))}
      </ReactMarkdown>
    </div>
  )
}
