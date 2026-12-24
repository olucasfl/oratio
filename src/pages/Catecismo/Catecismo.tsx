import { useState, useEffect, useRef, useCallback } from "react"
import OpeningState from "../../components/OpeningState/OpeningState"
import ErrorState from "../../components/ErrorState/ErrorState"
import { useSearchParams  } from "react-router-dom"
import { ChevronLeft, ChevronRight } from "lucide-react"

import styles from "./Catecismo.module.css"
import { Document, Page } from "react-pdf"
import type { DocumentProps, TextItem } from "react-pdf"
import "../../utils/pdfConfig"
import "react-pdf/dist/Page/TextLayer.css"
import "react-pdf/dist/Page/AnnotationLayer.css"
import { usePdfZoom, safePdfDpr } from "../../hooks/usePdfZoom"
import { usePublishHeightVar } from "../../hooks/usePublishHeightVar"
import { saveReadingProgress } from "../../services/readingProgressService"

import useBackOrHome from "../../hooks/useBackOrHome"
const PAGE_KEY  = "catecismo_page"
const ZOOM_KEY  = "catecismo_zoom"

/*
 O documento vem tipado pelo próprio react-pdf, via o `onLoadSuccess` do
 `<Document>` — derivar daqui em vez de importar de `pdfjs-dist` é de propósito:
 uma dependência direta ao `pdfjs-dist` é exatamente o que já causou o bug de
 "API version does not match Worker version" e obrigou o pin sem `^`
 (ver ARCHITECTURE §7).
*/
type PdfDocument = Parameters<NonNullable<DocumentProps["onLoadSuccess"]>>[0]

/* Resultado da busca por número de artigo do Catecismo. */
type ArtigoResultado = { pagina: number; preview: string }

export default function Catecismo() {


  const goBack = useBackOrHome("/oratio/home")
  const [searchParams] = useSearchParams()
  const wrapRef      = useRef<HTMLDivElement>(null)
  const viewerRef    = useRef<HTMLDivElement>(null)
  const headerRef    = useRef<HTMLDivElement>(null)
  const footerRef    = useRef<HTMLDivElement>(null)

  // header/footer são position:fixed (controles de navegação/zoom
  // sempre alcançáveis) — o viewer precisa saber a altura real deles
  // pra reservar espaço e não esconder o PDF por baixo.
  usePublishHeightVar(headerRef, viewerRef, "--pdf-header-height")
  usePublishHeightVar(footerRef, viewerRef, "--pdf-footer-height")

  const [page,         setPage]         = useState(1)
  const [docKey,       setDocKey]       = useState(0)
  const [numPages,     setNumPages]     = useState(0)
  const [baseWidth,    setBaseWidth]    = useState<number | undefined>(undefined)
  const [zoomLevel,    setZoomLevel]    = useState(1.0)
  const [pdf,          setPdf]          = useState<PdfDocument | null>(null)
  const [loaded,       setLoaded]       = useState(false)
  const [pdfLoading,   setPdfLoading]   = useState(true)

  const [inputPagina,  setInputPagina]  = useState("")
  const [inputArtigo,  setInputArtigo]  = useState("")
  const [searchLoading,setSearchLoading]= useState(false)
  const [resultados,   setResultados]   = useState<ArtigoResultado[]>([])
  const [showResults,  setShowResults]  = useState(false)

  /* ── mede largura do wrapper ── */
  const computeWidth = useCallback(() => {
    if (!wrapRef.current) return
    setBaseWidth(wrapRef.current.clientWidth - 24)
  }, [])

  useEffect(() => {
    computeWidth()
    window.addEventListener("resize", computeWidth)
    return () => window.removeEventListener("resize", computeWidth)
  }, [computeWidth])

  /* ── largura final do Page ── */
  const pageWidth = baseWidth ? Math.round(baseWidth * zoomLevel) : undefined

  /* ── restaura estado salvo ── */
  function restoreState(doc: PdfDocument) {
    const savedZoom = localStorage.getItem(ZOOM_KEY)
    if (savedZoom) setZoomLevel(Number(savedZoom))

    // ?page= (vindo do "Continue no Catecismo" da Home) tem prioridade —
    // assim abre de onde parou mesmo em outro aparelho. Sem ele, cai no
    // último ponto salvo localmente.
    const queryPage = Number(searchParams.get("page"))
    if (queryPage >= 1 && queryPage <= doc.numPages) {
      setPage(queryPage)
      return
    }

    const savedPage = localStorage.getItem(PAGE_KEY)
    if (savedPage) {
      const p = Number(savedPage)
      if (p >= 1 && p <= doc.numPages) setPage(p)
    }
  }

  /* ── ?artigo=N (link do Vox): busca o § e abre a página, uma vez só ── */
  const artigoParam = searchParams.get("artigo")
  const artigoFeito = useRef(false)
  useEffect(() => {
    if (!loaded || !pdf || artigoFeito.current || !artigoParam) return
    const n = Number(artigoParam)
    if (!Number.isInteger(n) || n < 1 || n > 2865) return
    artigoFeito.current = true
    setInputArtigo(String(n))
    void irParaArtigo(String(n))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, pdf, artigoParam])

  /* ── persiste estado ── */
  useEffect(() => { if (loaded) localStorage.setItem(PAGE_KEY, String(page)) }, [page, loaded])
  useEffect(() => { if (loaded) localStorage.setItem(ZOOM_KEY, String(zoomLevel)) }, [zoomLevel, loaded])

  /* ── salva "onde parou" no backend (best-effort, com debounce) ──
     alimenta a seção "Para você hoje" da Home. Só quem tem conta. */
  useEffect(() => {
    if (!loaded) return
    const t = setTimeout(() => {
      saveReadingProgress("CATECHISM", String(page), `Catecismo · pág. ${page}`)
    }, 1500)
    return () => clearTimeout(t)
  }, [page, loaded])

  /* ── scroll para o topo ao trocar página ── */
  useEffect(() => {
    viewerRef.current?.scrollTo({ top: 0, behavior: "smooth" })
  }, [page])

  /* ── callbacks PDF ── */
  function onLoadSuccess(doc: PdfDocument) {
    setNumPages(doc.numPages)
    setPdf(doc)
    setPdfLoading(false)
    restoreState(doc)
    setLoaded(true)
  }

  /* ── navegar para página ── */
  function irParaPagina() {
    const p = Number(inputPagina)
    if (p >= 1 && p <= numPages) { setPage(p); setInputPagina("") }
  }

  /* ── busca por artigo ── */
  async function irParaArtigo(valor?: string) {
    if (!pdf) return
    const artigo = (valor ?? inputArtigo).trim()
    if (!artigo) return

    setSearchLoading(true)
    setResultados([])

    try {
      const encontrados: ArtigoResultado[] = []
      const regex = new RegExp(`(?<!\\d)${artigo}\\s*\\.`)

      for (let i = 1; i <= numPages; i++) {
        const p    = await pdf.getPage(i)
        const text = await p.getTextContent()
        const pageText = text.items
          /* items traz TextItem e TextMarkedContent misturados; só o primeiro tem `str`. */
          .map(item => ("str" in item ? (item as TextItem).str : ""))
          .join("")
          .replace(/\s+/g, " ")

        if (regex.test(pageText)) {
          const index   = pageText.indexOf(artigo)
          const preview = pageText.substring(index, index + 120)
          encontrados.push({ pagina: i, preview })
        }
      }

      setResultados(encontrados)
      setShowResults(true)

      if (encontrados.length === 1) {
        setPage(encontrados[0].pagina)
        setShowResults(false)
      }
    } catch (err) {
      console.error(err)
    }

    setSearchLoading(false)
  }

  function handleKey(e: React.KeyboardEvent<HTMLInputElement>, tipo: "artigo" | "pagina") {
    if (e.key !== "Enter") return
    if (tipo === "artigo") irParaArtigo()
    if (tipo === "pagina") irParaPagina()
  }

  function prevPage() { setPage(p => Math.max(p - 1, 1)) }
  function nextPage() { setPage(p => Math.min(p + 1, numPages)) }
  const { zoomTo, zoomBy, onRendered } = usePdfZoom(viewerRef, zoomLevel, setZoomLevel)
  function zoomOut()  { zoomBy(-0.25) }
  function zoomIn()   { zoomBy(0.25) }
  function resetZoom(){ zoomTo(1) }

  return (

    <div className={`${styles.container} page-enter`}>

      {/* HEADER */}
      <div className={styles.header} ref={headerRef}>

        <div className={styles.headerTop}>
          <button className={styles.backButton} onClick={() => goBack()}><ChevronLeft size={20} /></button>
          <span className={styles.title}>Catecismo da Igreja</span>
          <div style={{ width: 38 }} />
        </div>

        {/* BUSCA */}
        <div className={styles.searchBar}>
          <div className={styles.searchGroup}>
            <input
              placeholder="Artigo (ex: 1210)"
              value={inputArtigo}
              onChange={e => setInputArtigo(e.target.value)}
              onKeyDown={e => handleKey(e, "artigo")}
            />
            <button onClick={() => irParaArtigo()}>
              {searchLoading ? "..." : "Buscar"}
            </button>
          </div>

          <div className={styles.searchGroup}>
            <input
              placeholder="Página"
              value={inputPagina}
              onChange={e => setInputPagina(e.target.value)}
              onKeyDown={e => handleKey(e, "pagina")}
            />
            <button onClick={irParaPagina}>Ir</button>
          </div>
        </div>

        {/* ZOOM */}
        <div className={styles.zoomBar}>
          <button className={styles.zoomBtn} onClick={zoomOut}>−</button>
          <button className={styles.zoomReset} onClick={resetZoom}>
            {Math.round(zoomLevel * 100)}%
          </button>
          <button className={styles.zoomBtn} onClick={zoomIn}>+</button>
        </div>

      </div>

      {/* RESULTADOS DE BUSCA */}
      {showResults && (
        <div className={styles.results}>
          <div className={styles.resultsHeader}>
            <h3>Resultados ({resultados.length})</h3>
            <button onClick={() => setShowResults(false)}>✕</button>
          </div>

          {resultados.length === 0 && (
            <p className={styles.noResults}>Nenhum artigo encontrado.</p>
          )}

          {resultados.map((r, i) => (
            <div
              key={i}
              className={styles.resultItem}
              onClick={() => { setPage(r.pagina); setShowResults(false) }}
            >
              <strong>Página {r.pagina}</strong>
              <p>{r.preview}...</p>
            </div>
          ))}
        </div>
      )}

      {/* OVERLAY DE BUSCA */}
      {searchLoading && (
        <div className={styles.loadingOverlay}>
          <div className={styles.loader} />
          <p>Buscando artigo...</p>
        </div>
      )}

      {/* PDF */}
      <div ref={wrapRef} className={styles.wrapper}>
        <div ref={viewerRef} className={styles.viewer}>

          <Document
            key={docKey}
            file="/catecismo.pdf"
            onLoadSuccess={onLoadSuccess}
            loading={
              <OpeningState label="Abrindo o Catecismo…" />
            }
            error={
              <ErrorState
                kind={typeof navigator !== "undefined" && navigator.onLine === false ? "network" : "server"}
                title="Não foi possível abrir o Catecismo"
                onRetry={()=>setDocKey((k)=>k+1)}
              />
            }
          >
            {!pdfLoading && (
              <Page
                key={`${page}-${pageWidth}`}
                pageNumber={page}
                width={pageWidth}
                devicePixelRatio={safePdfDpr(pageWidth)}
                onRenderSuccess={onRendered}
                renderTextLayer={false}
                renderAnnotationLayer={false}
              />
            )}
          </Document>

        </div>
      </div>

      {/* FOOTER — navegação de páginas */}
      <div className={styles.footer} ref={footerRef}>

        <button
          className={styles.navBtn}
          onClick={prevPage}
          disabled={page <= 1}
        >
          <ChevronLeft size={18} />
        </button>

        <span className={styles.pageInfo}>{page} / {numPages || "—"}</span>

        <button
          className={styles.navBtn}
          onClick={nextPage}
          disabled={page >= numPages}
        >
          <ChevronRight size={18} />
        </button>

      </div>

    </div>

  )

}
