import { useEffect, useState } from "react"

import { fetchSaintPhoto } from "../services/saintPhotoService"

/** URL da foto do santo, ou null (carregando, sem foto ou falha → bolinha com inicial). */
export function useSaintPhoto(nome: string | null | undefined): string | null {
  const [photo, setPhoto] = useState<{ nome: string; url: string | null } | null>(null)

  useEffect(() => {
    if (!nome) return
    let alive = true
    fetchSaintPhoto(nome).then((url) => { if (alive) setPhoto({ nome, url }) })
    return () => { alive = false }
  }, [nome])

  return photo && photo.nome === nome ? photo.url : null
}
