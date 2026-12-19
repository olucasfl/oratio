import meta from "../data/bibliaLatimMeta.json"

/*
 Bíblia em latim (spec `docs/specs/biblia-latim.md`).

 - Latim: Vulgata Clementina. Português FIEL AO LATIM: Bíblia Figueiredo (traduzida da Vulgata,
   mesma numeração dela). Os dois textos são pesados (~4 MB cada) e NÃO entram no bundle: ficam
   em `public/latim/*.json` e são buscados só quando a pessoa pede o latim (o service worker os
   guarda em cache de runtime depois do 1º uso — não são pré-cacheados na instalação).
 - O pequeno `bibliaLatimMeta.json` (contagens por capítulo) é o que decide, SEM baixar os textos,
   se a numeração da Ave-Maria bate com a da Vulgata. Nunca se adivinha versículo: contagem
   diferente ⇒ o capítulo inteiro é mostrado.
*/

interface LivroMeta { osis: string; ave: string; nome: string; la: number[]; fig: number[]; av: number[] }
interface Meta {
  credito: string
  divergentes: { osis: string; cap: number }[]
  livros: LivroMeta[]
}
const M = meta as unknown as Meta

interface Texto {
  titulo: string
  livros: Record<string, string[][]>
  pendentes?: Record<string, Record<string, number[]>>
}

export interface LatimData { latim: Texto; fiel: Texto }

export const CREDITO_FIGUEIREDO = M.credito
/** crédito exigido pela CC BY 4.0 do Figueiredo — exibido num único lugar (rodapé da folha do latim) */
export const CREDITO_CURTO = "Vulgata Clementina · Figueiredo, ed. Toma e Lê (tomaele.com.br), CC BY 4.0"

const URL_LATIM = "/latim/vulgata-clementina.v1.json"
const URL_FIEL = "/latim/figueiredo.v1.json"

let cache: Promise<LatimData> | null = null

async function getJson(url: string): Promise<Texto> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${url}`)
  return (await res.json()) as Texto
}

/** Baixa (uma vez) os dois textos. Falhou ⇒ esquece, para "Tentar de novo" funcionar. */
export function loadLatim(): Promise<LatimData> {
  if (!cache) {
    cache = Promise.all([getJson(URL_LATIM), getJson(URL_FIEL)])
      .then(([latim, fiel]) => ({ latim, fiel }))
      .catch((e) => { cache = null; throw e })
  }
  return cache
}

export function __resetLatimCache() { cache = null }

function livroPorAve(nome: string): LivroMeta | undefined {
  return M.livros.find((l) => l.ave === nome)
}

export interface CapituloInfo {
  osis: string
  /** a numeração da Ave-Maria é a mesma da Vulgata neste capítulo (mesma contagem de versículos) */
  mesmaNumeracao: boolean
  /** latim e Figueiredo têm a mesma contagem (ligação verso a verso confiável) */
  fielAlinhado: boolean
  versiculosLatim: number
  /** este número de capítulo nem existe na Vulgata */
  semCapitulo?: boolean
  capitulosVulgata?: number
}

export function infoCapitulo(nomeAve: string, cap: number): CapituloInfo | null {
  const l = livroPorAve(nomeAve)
  if (!l || cap < 1) return null
  // a Ave-Maria tem mais capítulos que a Vulgata (ex.: Joel 4, Malaquias): sem par possível
  if (cap > l.la.length) return { osis: l.osis, mesmaNumeracao: false, fielAlinhado: false, versiculosLatim: 0, semCapitulo: true, capitulosVulgata: l.la.length }
  return {
    osis: l.osis,
    mesmaNumeracao: l.av[cap - 1] === l.la[cap - 1],
    fielAlinhado: !M.divergentes.some((d) => d.osis === l.osis && d.cap === cap),
    versiculosLatim: l.la[cap - 1],
    capitulosVulgata: l.la.length,
  }
}

export interface VersiculoLatim {
  numero: number
  latim: string
  /** `null` quando latim e Figueiredo não têm a mesma numeração neste capítulo */
  fiel: string | null
  /** a edição marca este versículo do Figueiredo como "em conferência" */
  pendente: boolean
}

/** Capítulo inteiro (para quando a numeração difere, ou para ler de ponta a ponta). */
export function getCapitulo(data: LatimData, nomeAve: string, cap: number): VersiculoLatim[] | null {
  const info = infoCapitulo(nomeAve, cap)
  if (!info) return null
  const la = data.latim.livros[info.osis]?.[cap - 1]
  const fg = data.fiel.livros[info.osis]?.[cap - 1]
  if (!la) return null
  const pend = new Set(data.fiel.pendentes?.[info.osis]?.[String(cap)] ?? [])
  return la.map((t, i) => ({
    numero: i + 1,
    latim: t,
    fiel: info.fielAlinhado && fg ? (fg[i] ?? null) : null,
    pendente: info.fielAlinhado && pend.has(i + 1),
  }))
}

/** Um versículo — só quando a numeração da Ave-Maria bate com a da Vulgata; senão `null`. */
export function getVersiculo(data: LatimData, nomeAve: string, cap: number, v: number): VersiculoLatim | null {
  const info = infoCapitulo(nomeAve, cap)
  if (!info || !info.mesmaNumeracao) return null
  return getCapitulo(data, nomeAve, cap)?.find((x) => x.numero === v) ?? null
}
