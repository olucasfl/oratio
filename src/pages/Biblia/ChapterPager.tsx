import { ChevronLeft, ChevronRight } from "lucide-react"
import { getBook } from "../../services/bibliaService"
import { OT_BOOKS, NT_BOOKS } from "../../data/bibleBookOrder"
import styles from "./ChapterPager.module.css"

const ORDEM: string[] = [...OT_BOOKS, ...NT_BOOKS]

export interface Destino { book: string; chapter: number; mudaLivro: boolean }

function totalCapitulos(book: string): number {
  return getBook(book)?.capitulos.length ?? 0
}

/** capítulo anterior/seguinte na ordem da Bíblia, atravessando de um livro para o outro */
export function vizinhos(book: string, chapter: number): { prev: Destino | null; next: Destino | null } {
  const i = ORDEM.indexOf(book)
  const total = totalCapitulos(book)

  let prev: Destino | null = null
  if (chapter > 1) prev = { book, chapter: chapter - 1, mudaLivro: false }
  else if (i > 0) {
    const b = ORDEM[i - 1]
    prev = { book: b, chapter: totalCapitulos(b), mudaLivro: true }
  }

  let next: Destino | null = null
  if (chapter < total) next = { book, chapter: chapter + 1, mudaLivro: false }
  else if (i >= 0 && i < ORDEM.length - 1) next = { book: ORDEM[i + 1], chapter: 1, mudaLivro: true }

  return { prev, next }
}

/**
 * Rodapé do capítulo: quem leu até o fim segue (ou volta) sem precisar subir.
 * Mostra onde a pessoa está no livro e, na virada de livro, avisa o nome do próximo.
 */
export default function ChapterPager({ book, chapter, onGo }: {
  book: string
  chapter: number
  onGo: (book: string, chapter: number) => void
}) {
  const total = totalCapitulos(book)
  const { prev, next } = vizinhos(book, chapter)
  const pct = total > 0 ? Math.round((chapter / total) * 100) : 0
  const fimDoLivro = !!next?.mudaLivro || (!next && total > 0)

  return (
    <nav className={styles.pager} aria-label="Navegação entre capítulos">
      <div className={styles.fim}>
        <span className={styles.ornamento} aria-hidden="true">✠</span>
        <p className={styles.fimTitulo}>
          {fimDoLivro ? `Fim de ${book}` : `Fim do capítulo ${chapter}`}
        </p>
        <p className={styles.fimSub}>Capítulo {chapter} de {total} · {book}</p>
        <div
          className={styles.barra}
          role="progressbar"
          aria-label={`Progresso em ${book}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <span className={styles.barraFill} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className={styles.botoes}>
        {prev ? (
          <button type="button" className={styles.btn} onClick={() => onGo(prev.book, prev.chapter)}>
            <ChevronLeft size={20} aria-hidden="true" />
            <span className={styles.txt}>
              <small>{prev.mudaLivro ? "Livro anterior" : "Voltar"}</small>
              <strong>{prev.mudaLivro ? `${prev.book} ${prev.chapter}` : `Capítulo ${prev.chapter}`}</strong>
            </span>
          </button>
        ) : <span />}

        {next ? (
          <button type="button" className={`${styles.btn} ${styles.btnNext}`} onClick={() => onGo(next.book, next.chapter)}>
            <span className={`${styles.txt} ${styles.txtNext}`}>
              <small>{next.mudaLivro ? "Próximo livro" : "Continuar"}</small>
              <strong>{next.mudaLivro ? `${next.book} ${next.chapter}` : `Capítulo ${next.chapter}`}</strong>
            </span>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        ) : (
          <p className={styles.fimBiblia}>Você chegou ao fim da Bíblia. Deo gratias.</p>
        )}
      </div>
    </nav>
  )
}
