import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"

import { useLockBodyScroll } from "../../hooks/useLockBodyScroll"
import { enlargeThumb } from "../../utils/enlargeThumb"

import styles from "./PhotoLightbox.module.css"

interface Props {
  open: boolean
  src: string | null | undefined
  caption?: string
  onClose: () => void
}

export default function PhotoLightbox({ open, src, caption, onClose }: Props){

  const [failedSrc,setFailedSrc] = useState<string | null>(null)

  useLockBodyScroll(open)

  useEffect(()=>{
    if(!open) return
    const onKey = (e: KeyboardEvent)=>{ if(e.key === "Escape") onClose() }
    window.addEventListener("keydown", onKey)
    return ()=>window.removeEventListener("keydown", onKey)
  },[open,onClose])

  if(!open || !src) return null

  const big = failedSrc === src ? src : enlargeThumb(src)

  return createPortal(

    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={caption ? `Foto: ${caption}` : "Foto ampliada"}
      onClick={onClose}
    >

      <button
        type="button"
        className={styles.close}
        onClick={(e)=>{ e.stopPropagation(); onClose() }}
        aria-label="Fechar foto"
      >
        <X size={22} aria-hidden="true"/>
      </button>

      <figure className={styles.fig} onClick={(e)=>e.stopPropagation()}>
        <img
          className={styles.img}
          src={big}
          alt={caption ?? ""}
          referrerPolicy="no-referrer"
          onError={()=>setFailedSrc(src)}
        />
        {caption && <figcaption className={styles.cap}>{caption}</figcaption>}
      </figure>

    </div>,

    document.body

  )

}
