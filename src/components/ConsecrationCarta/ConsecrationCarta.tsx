import { useState, useEffect, useRef, useCallback } from "react"


import styles from "./ConsecrationCarta.module.css"

import { Document, Page } from "react-pdf"
import "react-pdf/dist/Page/TextLayer.css"
import "react-pdf/dist/Page/AnnotationLayer.css"
import "../../utils/pdfConfig"
import { usePdfZoom, safePdfDpr } from "../../hooks/usePdfZoom"
import { usePublishHeightVar } from "../../hooks/usePublishHeightVar"

import useBackOrHome from "../../hooks/useBackOrHome"
export default function ConsecrationCarta() {


  const goBack = useBackOrHome("/oratio/consecration/finalizacao")
  const containerRef  = useRef<HTMLDivElement>(null)
  const wrapRef       = useRef<HTMLDivElement>(null)
  const headerRef     = useRef<HTMLDivElement>(null)

  // header é position:fixed — o viewer (containerRef) precisa saber a
  // altura real dele pra reservar espaço e não esconder o PDF por baixo.
  usePublishHeightVar(headerRef, containerRef, "--pdf-header-height")

  /* largura base calculada pelo container — resolve o problema mobile */
  const [baseWidth,   setBaseWidth]   = useState<number | undefined>(undefined)
  const [zoomLevel,   setZoomLevel]   = useState(1.0)
  const [pdfLoading,  setPdfLoading]  = useState(true)

  /* calcula a largura ao montar e no resize */
  const computeWidth = useCallback(() => {
    if (!wrapRef.current) return
    const w = wrapRef.current.clientWidth - 24 // 12px padding cada lado
    setBaseWidth(Math.max(w, 200))
  }, [])

  useEffect(() => {
    computeWidth()
    window.addEventListener("resize", computeWidth)
    return () => window.removeEventListener("resize", computeWidth)
  }, [computeWidth])

  /* largura final aplicada ao Page */
  const pageWidth = baseWidth ? Math.round(baseWidth * zoomLevel) : undefined

  const { zoomTo, zoomBy, onRendered } = usePdfZoom(containerRef, zoomLevel, setZoomLevel)
  function zoomIn()  { zoomBy(0.25) }
  function zoomOut() { zoomBy(-0.25) }
  function resetZoom(){ zoomTo(1) }

  return (

    <div className={`${styles.container} page-enter`}>

      {/* HEADER */}
      <div className={styles.header} ref={headerRef}>

        <div className={styles.headerTop}>
          <button className={styles.backButton} onClick={() => goBack()}>←</button>
          <span className={styles.title}>Carta de Consagração</span>
          <div style={{ width: 38 }} />
        </div>

        {/* CONTROLES DE ZOOM */}
        <div className={styles.zoomBar}>
          <button className={styles.zoomBtn} onClick={zoomOut}>−</button>
          <button className={styles.zoomReset} onClick={resetZoom}>
            {Math.round(zoomLevel * 100)}%
          </button>
          <button className={styles.zoomBtn} onClick={zoomIn}>+</button>
        </div>

      </div>

      {/* ÁREA DO PDF */}
      <div ref={wrapRef} className={styles.wrapper}>
        <div
          ref={containerRef}
          className={styles.viewer}
        >
          <Document
            file="/modelo-carta-consagracao.pdf"
            onLoadSuccess={() => setPdfLoading(false)}
            loading={
              <div className={styles.pdfLoading}>
                <div className={styles.spinner} />
                <span>Carregando carta...</span>
              </div>
            }
            error={
              <div className={styles.pdfError}>
                Não foi possível carregar o PDF.
              </div>
            }
          >
            {!pdfLoading && (
              <Page
                pageNumber={1}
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

    </div>

  )

}
