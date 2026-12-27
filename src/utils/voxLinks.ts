import { getBook, getChapter, getNewTestament, getOldTestament } from "../services/bibliaService"
import { ROSARIES } from "./rosaryList"

/*
 Contrato de links do Vox (front ↔ back): `oratio:<alvo>[?params]`.
 O Vox escreve links Markdown com esse esquema; aqui eles viram uma rota do app.

 Regra de ouro: link inválido NUNCA quebra. `resolveVoxLink` devolve `null`
 e quem renderiza mostra só o texto. Quando dá, rebaixa (versículo
 inexistente → o capítulo).

 Mensagens antigas ganham links novos sem migração: a resolução acontece na hora
 de renderizar, não na hora de salvar.
*/

export type VoxLinkKind =
  | "catecismo" | "biblia" | "confissao" | "terco" | "oracao" | "liturgia"
  | "santo" | "consagracao" | "quaresma" | "tratado" | "carta"

export interface ResolvedVoxLink {
  kind: VoxLinkKind
  /** rota do app (com query) */
  to: string
  /** rótulo padrão, usado quando o texto do link vem vazio */
  label: string
}

export const VOX_SCHEME = "oratio:"
export const CATECISMO_MAX = 2865

export function isVoxHref(href: string | undefined | null): href is string {
  return !!href && href.trim().toLowerCase().startsWith(VOX_SCHEME)
}

/**
 * O modelo costuma escrever `[Jo 14,6](oratio:biblia?ref=Jo 14,6)` com espaço no destino, que o
 * Markdown não aceita como link. Aqui os espaços de destinos `oratio:` já fechados viram %20
 * (destinos entre < > ficam como estão). Link ainda aberto (streaming) não é tocado.
 */
export function repairVoxLinks(md: string): string {
  return md.replace(/\]\((?!<)(oratio:[^)\n]*)\)/gi, (_m, dest: string) => `](${dest.trim().replace(/ /g, "%20")})`)
}

const CATECISMO_NO_APP = 2557 // o PDF do app não tem a 4ª parte (2558+)
const ROTULO_CATECISMO = /(?:cat[eé]cismo[^§\n]*§\s*|\bcic\b\s*§?\s*)(\d{1,4})\b/i

/** Rótulo de citação ("Filipenses 4,6-7", "Catecismo da Igreja Católica §1818") → botão que abre o texto no app. */
function botaoDoRotulo(rotulo: string): { href: string; texto: string } | null {
  const t = rotulo.replace(/\*/g, "").trim()
  const c = t.match(ROTULO_CATECISMO)
  if (c) {
    const n = Number(c[1])
    return n >= 1 && n <= CATECISMO_NO_APP ? { href: `oratio:catecismo?n=${n}`, texto: "Abrir no Catecismo" } : null
  }
  const r = parseBibleRef(t)
  if (!r || r.de === undefined || r.livro === "Salmos" || !getBook(r.livro)) return null
  return { href: `oratio:biblia?ref=${t.replace(/ /g, "%20")}`, texto: "Ler na Bíblia" }
}

/**
 * Botão logo ABAIXO de cada citação do Vox. A citação vem como um rótulo em negrito ("**Filipenses 4,6-7**" ou
 * "**Catecismo da Igreja Católica §1818**"), antes do bloco `>` ou na primeira linha dele; quando o bloco termina,
 * entra um parágrafo com o botão que abre o texto no app. Só Bíblia (livro do app, com versículo, fora Salmos) e
 * Catecismo (1–2557). Não repete se o Vox já pôs um link logo depois. Funciona também em mensagens antigas.
 */
export function addQuoteButtons(md: string): string {
  const linhas = md.split("\n")
  const out: string[] = []
  const ehCitacao = (l: string | undefined) => l !== undefined && /^\s*>/.test(l)
  let i = 0
  while (i < linhas.length) {
    const linha = linhas[i]
    const antes = linha.match(/^\s*\*\*([^*\n]{3,60})\*\*\s*$/)
    const dentro = linha.match(/^\s*>\s*\*\*([^*\n]{3,60})\*\*\s*$/)
    let rotulo: string | null = null
    if (antes && ehCitacao(linhas[i + 1])) {
      rotulo = antes[1]
      out.push(linha)
      i++
    } else if (dentro) {
      rotulo = dentro[1]
    }
    if (rotulo === null) {
      out.push(linha)
      i++
      continue
    }
    while (i < linhas.length && ehCitacao(linhas[i])) {
      out.push(linhas[i])
      i++
    }
    const botao = botaoDoRotulo(rotulo)
    if (!botao || i >= linhas.length) continue // sem botão, ou bloco ainda aberto (streaming)
    const proxima = linhas.slice(i).find(l => l.trim() !== "")
    if (proxima && /\]\(oratio:/.test(proxima) && proxima === linhas[i + (linhas[i].trim() === "" ? 1 : 0)]) continue
    out.push("", `[${botao.texto}](${botao.href})`)
  }
  return out.join("\n")
}

/** Quebra `oratio:alvo?a=1&b=2` (aceita espaços, %20 e +, e o alvo em qualquer caixa). */
export function parseVoxHref(href: string): { target: string; params: URLSearchParams } | null {
  const raw = href.trim()
  if (!isVoxHref(raw)) return null
  const rest = raw.slice(VOX_SCHEME.length).replace(/^\/+/, "")
  const q = rest.indexOf("?")
  const target = (q === -1 ? rest : rest.slice(0, q)).trim().toLowerCase()
  if (!target) return null
  return { target, params: new URLSearchParams(q === -1 ? "" : rest.slice(q + 1)) }
}

/* ───────── Bíblia: nomes, abreviações e aliases ───────── */

const NOMES_LIVROS = (): string[] =>
  [...getOldTestament(), ...getNewTestament()].map(b => b.nome)

/* Abreviações da Bíblia (Ave-Maria / CNBB) → nome do livro no JSON do app. */
const ABREVIACOES: Record<string, string> = {
  gn: "Gênesis", ex: "Êxodo", lv: "Levítico", nm: "Números", dt: "Deuteronômio",
  js: "Josué", jz: "Juízes", rt: "Rute", "1sm": "I Samuel", "2sm": "II Samuel",
  "1rs": "I Reis", "2rs": "II Reis", "1cr": "I Crônicas", "2cr": "II Crônicas",
  esd: "Esdras", ne: "Neemias", tb: "Tobias", jt: "Judite", est: "Ester",
  sl: "Salmos", "1mc": "I Macabeus", "2mc": "II Macabeus", pr: "Provérbios",
  ecl: "Eclesiastes", ct: "Cântico dos Cânticos", sb: "Sabedoria", eclo: "Eclesiástico",
  sr: "Eclesiástico", is: "Isaías", jr: "Jeremias", lm: "Lamentações", br: "Baruc",
  ez: "Ezequiel", dn: "Daniel", os: "Oséias", jl: "Joel", am: "Amós", ab: "Abdias",
  jn: "Jonas", mq: "Miquéias", na: "Naum", hab: "Habacuc", sf: "Sofonias", ag: "Ageu",
  zc: "Zacarias", ml: "Malaquias",
  mt: "São Mateus", mc: "São Marcos", lc: "São Lucas", jo: "São João",
  at: "Atos dos Apóstolos", rm: "Romanos", "1cor": "I Coríntios", "2cor": "II Coríntios",
  gl: "Gálatas", ef: "Efésios", fl: "Filipenses", cl: "Colossenses",
  "1ts": "I Tessalonicenses", "2ts": "II Tessalonicenses", "1tm": "I Timóteo",
  "2tm": "II Timóteo", tt: "Tito", fm: "Filêmon", hb: "Hebreus", tg: "São Tiago",
  "1pd": "I São Pedro", "2pd": "II São Pedro", "1jo": "I São João", "2jo": "II São João",
  "3jo": "III São João", jd: "São Judas", ap: "Apocalipse",
}

/* "I Coríntios", "1 Cor.", "São João" → chave comparável ("1corintios", "joao"). */
function chaveLivro(texto: string): string {
  let t = texto
    .normalize("NFD").replace(/\p{Diacritic}/gu, "")
    .toLowerCase().replace(/\./g, "").trim()
  t = t.replace(/\bsao\b/g, " ").trim() // antes do numeral: "I São Pedro" e "1 Pedro" dão a mesma chave
  t = t.replace(/^(iii|ii|i)\s+/, (_, r: string) => String(r.length))
  return t.replace(/\s+/g, "")
}

let indice: Map<string, string> | null = null

function indiceDeLivros(): Map<string, string> {
  if (indice) return indice
  const m = new Map<string, string>()
  const nomes = NOMES_LIVROS()
  for (const nome of nomes) m.set(chaveLivro(nome), nome)
  for (const [abrev, nome] of Object.entries(ABREVIACOES)) {
    if (nomes.includes(nome)) m.set(abrev, nome)
  }
  // "Jo" (e "Jó" sem acento) é o Evangelho, o uso mais comum; o livro de Jó só com o acento (ver resolverLivro).
  m.set("jo", "São João")
  m.set("joao", "São João")
  m.set("cantares", "Cântico dos Cânticos")
  m.set("cantico", "Cântico dos Cânticos")
  m.set("atos", "Atos dos Apóstolos")
  m.set("siracida", "Eclesiástico")
  indice = m
  return m
}

export function resolverLivro(texto: string): string | null {
  if (texto.trim().toLowerCase() === "jó") return "Jó"
  return indiceDeLivros().get(chaveLivro(texto)) ?? null
}

export interface BibleRef { livro: string; capitulo: number; de?: number; ate?: number }

/**
 * "Jo 14,6" · "Sl 23,1-3" · "Mc 4" · "São João 14:6" · "1Cor 13,4-7".
 * Devolve `null` se livro ou capítulo não existirem. Versículo inexistente
 * é descartado (rebaixa para o capítulo).
 */
export function parseBibleRef(ref: string): BibleRef | null {
  const m = ref.trim().match(/^(.+?)\s*(\d{1,3})(?:\s*[,:]\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?)?\s*$/)
  if (!m) return null
  const livro = resolverLivro(m[1])
  if (!livro) return null
  const capitulo = Number(m[2])
  const cap = getChapter(livro, capitulo)
  if (!cap) return null
  const total = cap.versiculos.length
  let de = m[3] ? Number(m[3]) : undefined
  let ate = m[4] ? Number(m[4]) : undefined
  if (de !== undefined && (de < 1 || de > total)) { de = undefined; ate = undefined }
  if (de !== undefined && ate !== undefined && (ate <= de || ate > total)) ate = undefined
  return { livro, capitulo, de, ate }
}

function rotuloBiblia(r: BibleRef): string {
  const v = r.de === undefined ? "" : `,${r.de}${r.ate ? `-${r.ate}` : ""}`
  return `${r.livro} ${r.capitulo}${v}`
}

/** "AAAA-MM-DD" que existe no calendário (2026-02-30 não passa) */
export function dataValida(iso: string): boolean {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return false
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const t = new Date(Date.UTC(y, mo - 1, d))
  return y >= 2000 && y <= 2100 && t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d
}

/* ───────── resolução ───────── */

const ROTAS_FIXAS: Partial<Record<VoxLinkKind, { to: string; label: string }>> = {
  confissao:   { to: "/oratio/confissao",         label: "Confissão" },
  liturgia:    { to: "/oratio/liturgia-completa", label: "Liturgia do dia" },
  santo:       { to: "/oratio/santo-do-dia",      label: "Santo do Dia" },
  consagracao: { to: "/oratio/consecration",      label: "Consagração" },
  quaresma:    { to: "/oratio/quaresma",          label: "Quaresma de São Miguel" },
  tratado:     { to: "/oratio/tratado",           label: "Tratado" },
  carta:       { to: "/oratio/consecration/carta", label: "Carta" },
}

export function resolveVoxLink(href: string | undefined | null): ResolvedVoxLink | null {
  if (!isVoxHref(href)) return null
  const p = parseVoxHref(href)
  if (!p) return null
  const { target, params } = p

  if (target === "catecismo") {
    const n = Number(params.get("n"))
    if (!Number.isInteger(n) || n < 1 || n > CATECISMO_MAX) return null
    return { kind: "catecismo", to: `/oratio/catecismo?artigo=${n}`, label: `Catecismo §${n}` }
  }

  if (target === "biblia") {
    const r = parseBibleRef(params.get("ref") ?? "")
    if (!r || !getBook(r.livro)) return null
    const verse = r.de === undefined ? "" : `?verse=${r.de}${r.ate ? `-${r.ate}` : ""}`
    return {
      kind: "biblia",
      to: `/oratio/biblia/${encodeURIComponent(r.livro)}/${r.capitulo}${verse}`,
      label: rotuloBiblia(r),
    }
  }

  if (target === "terco") {
    const tipo = params.get("tipo")
    if (!tipo) return { kind: "terco", to: "/oratio/rosary", label: "Terços" }
    const r = ROSARIES.find(x => x.slug === tipo)
    if (!r) return { kind: "terco", to: "/oratio/rosary", label: "Terços" } // tipo desconhecido: rebaixa para a lista
    return { kind: "terco", to: `/oratio/rosary/${encodeURIComponent(r.slug)}`, label: r.name }
  }

  if (target === "oracoes") return { kind: "oracao", to: "/oratio/prayers", label: "Orações" }

  if (target === "oracao") {
    const id = params.get("id") ?? ""
    if (id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null
      return { kind: "oracao", to: `/oratio/prayer/${id}`, label: "Oração" }
    }
    const slug = params.get("slug") ?? ""
    if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null
    return { kind: "oracao", to: `/oratio/prayers/${slug}`, label: "Oração" }
  }

  const fixa = (ROTAS_FIXAS as Record<string, { to: string; label: string } | undefined>)[target]
  if (fixa) {
    /* liturgia e santo aceitam ?data=AAAA-MM-DD: "a Missa de amanhã" leva à de amanhã, não à de hoje.
       Data inválida é descartada (vai para hoje), nunca quebra o link. */
    if (target === "liturgia" || target === "santo") {
      const data = params.get("data") ?? ""
      if (dataValida(data)) return { kind: target, to: `${fixa.to}?data=${data}`, label: fixa.label }
    }
    return { kind: target as VoxLinkKind, ...fixa }
  }

  return null
}
