/*
 Foto do santo do dia, vinda da Wikipédia em português (imagem principal do
 artigo, geralmente pintura sacra em domínio público). Sem chave de API.

 Segurança doutrinária: busca por nome pode devolver a pessoa errada. Só
 aceitamos a foto se (1) o título do artigo contém todas as palavras do nome
 do santo e (2) o resumo do artigo fala de santo/beato/mártir etc. Na dúvida,
 devolve null e a tela mostra a bolinha com a inicial.

 Cache: memória + sessionStorage (NÃO localStorage — não entra em
 KEEP_ON_LOGOUT nem no bump de APP_VERSION). Falha de rede não é cacheada.

 A CSP do vercel.json precisa liberar connect-src pt.wikipedia.org e
 img-src upload.wikimedia.org.
*/

const API = "https://pt.wikipedia.org/w/api.php"
const KEY = "saint_photo_v10:"

const HONORIFICS = new Set([
  "santo","santa","sao","beato","beata","venerável","veneravel","nossa","senhora","de","da","do","das","dos","e","a","o",
])

const STOPWORDS = new Set(["de","da","do","das","dos","e","a"])

const SAINT_WORDS = /\b(santo|santa|santidade|arcebispo|padre|sacerdote|frade|freira|abade|abadessa|fundador|fundadora|missionári|beatific|ordem d|congregação|dominican|franciscan|jesuít|carmelit|capuchinh|cristianismo|cristão|mariana|mãe de deus|aparições|beato|beata|mártir|martir|papa|bispo|presbítero|presbitero|diácono|diacono|diaconisa|virgem|doutor da igreja|padroeiro|padroeira|canonizad|venerad|igreja|cristã|cristão|católic|ortodox|teólog|monge|monja|freira|religios|apóstolo|apostolo|evangelista|profeta)/i

/*
 Nomes do calendário cujo artigo da Wikipédia tem outra grafia ou título
 (conferidos um a um). Chave: primeiro trecho do nome, sem acento, minúsculo.
 O título do artigo é aceito como está; o filtro de santo/lugar/construção continua valendo.
*/
/* Arquivos do Wikimedia Commons conferidos à mão (retrato, quadro ou estátua do
   próprio santo) para quem não tem artigo em português com imagem utilizável.
   A API em português resolve "Arquivo:" do Commons, então não precisa liberar
   outro host na CSP. Chave igual à de WIKI_TITLE_ALIASES. */
const FILE_ALIASES: Record<string, string> = {
  "sao raimundo de penyafort": "St._Raymond_of_Penyafort_(cropped).jpg",
  "sao bernardo de corleone": "Fortunat_Bergant_-_Sv._Bernard_Korleonski.jpg",
  "sao conrado confalonieri": "ConradPiacenza.jpg",
  "santos luis versiglia e calisto caravario": "Luigi_Versiglia_(1873-1930).jpg",
  "sao francisco e santa jacinta marto": "Saints_Francisco_and_Jacinta_Marto_double_portrait_(2).jpg",
  "sao rosendo": "Estatua_no_frontal_do_Mosteiro_de_San_Salvador_de_Celanova_-_Galiza.jpg",
  "sao bras de sebaste": "Św._Błażej_w_chwale_między_świętymi_Marią_Magdaleną_i_Janem_Nepomucenem.jpg",
  "santa jacinta mariscotti": "Santa_Giacinta_Marescotti.jpg",
  "sao tomas more e sao joao fisher": "Portrait_of_Thomas_More_by_Hans_Holbein_d._J._in_the_Frick_Collection.jpg",
  "imaculado coracao da bem-aventurada virgem maria": "Immaculate_Heart_of_Mary.jpg",
  "sao ranerio de pisa": "'Saint Rainerius' by Cecco di Pietro.jpg",
  "sao patricio": "Harry Clarke, Saint Patrick (detail) (1925).jpg",
  "santa maria josefina do coracao de jesus sancho de guerra": "MSanchodeGuerra.jpg",
  "apresentacao do senhor": "Ambrogio Lorenzetti - Presentazione di Gesù al tempio - Google Art Project.jpg",
  "sete santos fundadores da ordem dos servos de maria": "SetServitesFondatori.jpg",
  "sao casimiro": "Šventasis Kazimieras, 1520.jpg",
  "sao eulogio": "EulogioCordovamart.JPG",
  "santo inocencio": "40-St.Innocent I.jpg",
  "sao zacarias": "91-St.Zachary.jpg",
  "sao ruperto": "Rupert-Salzburg.jpg",
  "santa ludovina": "Heilige Liduina van Schiedam.jpg",
  "beata maria da encarnacao": "MmeAcarie.jpg",
  "sao matias": "Rubens_apostle_Matthias_grt.jpg",
  "sao bernardino de sena": "San_Bernardino_(El_Greco).jpg",
  "sao germano": "Saintgermanusofparis.jpg",
  "santo agostinho de cantuaria": "Augustinus_van_Canterbury.jpg",
  "sao simao stock": "Manoel da Costa Ataíde - Nossa Senhora do Carmo e São Simão Stock.jpg",
  "sao filipe e sao tiago": "Rubens_apostel_philippus.jpg",
  "santos nereu": "Nereusachilleusdomitilla_rubens.jpg",
  "sao paulo": "Paul_of_Thebes.jpg",
  "santa angela merici": "Saint_Angela_Merici.jpg",
  "santa helena": "Helena of Constantinople (Cima da Conegliano).jpg",
  "santos timoteo e tito": "Saint_Titus_(Kosovo,_14th_c._Pech_Patriarch.,_S._Nicholas_church).jpg",
}

/* Dias em que a busca achava imagem de OUTRA coisa/pessoa (manuscrito, outro
   Constantino) e não há retrato válido: ficam sem foto, só a inicial. */
const NO_PHOTO = new Set(["santas perpetua e felicidade", "sao constantino", "santo alberto", "santa juliana"])

const WIKI_TITLE_ALIASES: Record<string, string[]> = {
  "santa luzia": ["Luzia de Siracusa"],
  "sao joao bosco": ["Dom Bosco"],
  "santos cirilo": ["Cirilo e Metódio"],
  "santa catarina de sena": ["Catarina de Siena"],
  "santa teresa de jesus": ["Teresa de Ávila"],
  "santa catarina laboure": ["Catarina Labouré"],
  "sao jose": ["José de Nazaré"],
  "santa rafaela maria do sagrado coracao de jesus": ["Rafaela Maria"],
  "sao joao": ["João, o Apóstolo"],
  "natividade de sao joao batista": ["João Batista"],
  "martirio de sao joao batista": ["João Batista"],
  "santos cosme e damiao": ["Cosme e Damião"],
  "santa teresinha do menino jesus": ["Teresa de Lisieux"],
  "sao joao paulo ii": ["João Paulo II"],
  "beata maria vitoria de fornari strata": ["Maria Vittoria De Fornari Strata"],
  "sagrada familia de jesus": ["Tondo Doni"], // Michelangelo: Jesus, Maria e José
  // festas do Senhor e da Virgem: pintura clássica do artigo correspondente (conferida à mão)
  "natal do senhor": ["Nascimento de Jesus"],
  "natal de nosso senhor jesus cristo": ["Nascimento de Jesus"],
  "vigilia do natal": ["Nascimento de Jesus"],
  "dia da oitava do natal": ["Nascimento de Jesus"],
  "batismo do senhor": ["Batismo de Jesus"],
  "anunciacao do senhor": ["Anunciação"],
  "transfiguracao do senhor": ["Transfiguração de Jesus"],
  "visitacao de nossa senhora": ["Visitação"],
  "assuncao da virgem maria": ["Assunção de Maria"],
  "assuncao da nossa senhora": ["Assunção de Maria"],
  "assuncao de nossa senhora": ["Assunção de Maria"],
  "santa margarida da hungria": ["Margarida da Hungria"],
  "sao jose moscati": ["Giuseppe Moscati"],
  "santo afonso maria de ligorio": ["Afonso de Ligório"],
  "santa joana francisca de chantal": ["Joana de Chantal"],
  "beata alexandrina maria da costa": ["Alexandrina de Balazar"],
  "sao leao magno": ["Papa Leão I"],
  "sao josafa kuncewicz": ["Josafá Kuntsevytch"],
  "santa clotilde": ["Clotilde da Borgonha"],
  "santa dulce dos pobres": ["Irmã Dulce", "Dulce Lopes Pontes"],
  "sao carlos de foucauld": ["Charles de Foucauld"],
  "sao wilibrordo": ["Willibrord"],
  "santos basilio magno e gregorio nazianzeno": ["Basílio de Cesareia", "Gregório de Nazianzo"],
  "sao raimundo de penyafort": ["Raimundo de Penaforte"],
  "sao toribio de mogrovejo": ["Toríbio de Mongrovejo"],
  "santa luiza de marillac": ["Luísa de Marillac"],
  "santa bernadete soubirous": ["Bernadette Soubirous"],
  "sao fidelis de sigmaringa": ["Fiel de Sigmaringa"],
  "santa ines da boemia": ["Inês de Praga"],
  "frei goncalo de amarante": ["Gonçalo de Amarante"],
  "sao gabriel da virgem dolorosa": ["Gabriel Possenti"],
}

const memory = new Map<string, string | null>()

export function normalize(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
}

/** "São Francisco de Assis, presbítero" → "Francisco Assis" (palavras que identificam). */
export function coreTokens(nome: string): string[] {
  const base = nome.split(/[,(–—-]/)[0].replace(/\s+e\s+(seus\s+)?(companheir[oa]s?|outros?|outras?)\b.*$/i, "")
  return normalize(base)
    .split(/[^a-z0-9]+/)
    .filter((t) => t && !HONORIFICS.has(t))
}

export function titleMatches(nome: string, title: string): boolean {
  return nameVariants(nome).some((v) => {
    let core = coreTokens(v)
    // Nomes só de honoríficos ("Nossa Senhora do Ó"): usa as palavras inteiras, sem as preposições.
    if (core.length === 0) {
      const base = v.split(/[,(–—-]/)[0]
      core = normalize(base).split(/[^a-z0-9]+/).filter((tok) => tok && !STOPWORDS.has(tok))
    }
    if (core.length === 0) return false
    const words = normalize(title).split(/[^a-z0-9]+/)
    return core.every((tok) => words.includes(tok) || (tok.length > 1 && words.some((w) => w.includes(tok))))
  })
}

/*
 Variantes do nome para procurar o artigo: o nome do calendário traz
 complementos que o artigo não tem ("e companheiros", "Martírio de…")
 e, às vezes, o nome pelo qual a pessoa é conhecida entre parênteses
 ("Beato João de Fiesole (Fra Angélico)"). Cada variante continua
 exigindo TODAS as suas palavras no título — não afrouxa a checagem.
*/
export function nameVariants(nomeOriginal: string): string[] {
  const nome = canonicalMarian(nomeOriginal)
  const out: string[] = []
  const paren = nome.match(/\(([^)]+)\)/)
  let base = nome.split(/[,(]/)[0].trim()
  base = base.replace(/^(martírio|martirio|memória|festa|solenidade)\s+d[eao]s?\s+/i, "").trim()
  const noCompanions = base.replace(/\s+e\s+(seus\s+)?(companheir[oa]s?|outros?|outras?)\b.*$/i, "").trim()
  for (const v of [base, noCompanions, paren?.[1]?.trim()]) {
    if (v && !out.includes(v)) out.push(v)
  }
  return out
}

interface WikiPage {
  title?: string
  missing?: unknown
  extract?: string
  thumbnail?: { source?: string }
  images?: { title?: string }[]
  imageinfo?: { thumburl?: string }[]
}

/* arquivos que não são retrato: logos, bandeiras, mapas, ícones, assinaturas */
const NOT_PORTRAIT = /(logo|flag|bandeira|icon|ícone|ambox|symbol|s[ií]mbolo|commons|wiki|stub|map|mapa|coat|bras[aã]o|signature|assinatura|firma|crest|escudo|cross|cruz|disambig|question|edit|padlock|crystal|farm-fresh|gloriole|emblem|app[ _]demo|nuvola|oxygen|tango|scale|vote|portal|ficheiro|file:)/i
/* só fotos/pinturas: PNG de lista de arquivos costuma ser ícone de programa */
const IMAGE_EXT = /\.jpe?g$/i

/* foto de construção/paisagem: não serve de retrato (santa, santo ou imagem de Nossa Senhora) */
const BUILDING_FILE = /(basilica|bas[ií]lica|cathedral|catedral|church|chiesa|igreja|santu[aá]rio|santuario|sanctuary|shrine|duomo|dom_|tower|torre|campanile|building|facade|fachada|exterior|interior|panoram|skyline|vista|view|mosteiro|monastery|convent|abbey|abadia|templo|temple|cidade|city|town|aerial|alto_|memoria|casa_de|santa_casa|esterno|interno|palace|pal[aá]cio|plaza|praca|pra[cç]a|cemetery|cemit)/i

/* o resumo do artigo abre descrevendo um lugar/edifício, não uma pessoa ou uma imagem sacra */
const PLACE_INTRO = /(pode referir-se|(?:^|\s)(é|foi|são)\s+(um|uma|o|a)\s+(\S+\s+){0,1}?(munic[ií]pio|freguesia|localidade|aldeia|bairro|distrito|vila|comuna|cidade|bas[ií]lica|santu[aá]rio|catedral|igreja|capela|mosteiro|convento|templo)\b)/i

/* Nossa Senhora / Virgem Maria: só aceita arquivo que parece imagem da Virgem */
const MARIAN_NAME = /^\s*(nossa senhora|imaculada|bem-aventurada virgem|visita[cç][aã]o de nossa|natividade da virgem|assun[cç][aã]o d[ae]|santa maria,? m[aã]e|santa maria rainha)/i
const MARIAN_FILE = /(virgen|virgem|nossa|senhora|madonna|our[_ ]lady|nuestra|notre[_ -]dame|mar[ií]a|mary|icon|ic[oô]ne|imagem|statue|est[aá]tua|escultura|sculpture|pintura|painting|image|immaculate|imaculada|conception|concepci|ns_|aparecida|fatima|f[aá]tima|lourdes|guadalupe|carmo|merc[eê]s|rosario|ros[aá]rio|dolorosa|piet[aà]|assun)/i

/* "Bem-aventurada Virgem Maria de Guadalupe, Padroeira…" (nome da liturgia) → "Nossa Senhora de Guadalupe" */
function canonicalMarian(nome: string): string {
  return nome.replace(/^\s*(bem-aventurada|bem aventurada)\s+virgem\s+maria\s+(d[eao]s?)\s+/i, "Nossa Senhora $2 ")
}

export async function fetchSaintPhoto(nome: string): Promise<string | null> {
  const key = normalize(nome).trim()
  if (!key) return null
  if (memory.has(key)) return memory.get(key) ?? null
  try {
    const cached = sessionStorage.getItem(KEY + key)
    if (cached !== null) {
      const v = JSON.parse(cached) as string | null
      memory.set(key, v)
      return v
    }
  } catch { /* sessionStorage indisponível */ }

  /* variantes do título: com e sem "São/Santa" (o artigo costuma ser "Francisco de Assis") */
  const titleList: string[] = []
  for (const v of nameVariants(nome)) {
    const bare = v.replace(/^(são|santo|santa|beato|beata|venerável)\s+/i, "").trim()
    for (const t of [v, bare]) if (t && !titleList.includes(t)) titleList.push(t)
  }
  const titles = titleList.slice(0, 6).join("|")

  const base = {
    action: "query",
    prop: "pageimages|extracts|images",
    imlimit: "12",
    format: "json",
    pithumbsize: "480",
    exintro: "1",
    explaintext: "1",
    exchars: "600",
    origin: "*",
  }

  async function query(extra: Record<string, string>): Promise<WikiPage[]> {
    const url = `${API}?${new URLSearchParams({ ...base, ...extra })}`
    let res = await fetch(url)
    // limite da Wikipédia (429): espera o tempo pedido e tenta de novo, até 3 vezes
    for (let attempt = 0; res.status === 429 && attempt < 3; attempt++) {
      const wait = Math.min(Number(res.headers.get("retry-after")) || 2, 6)
      await new Promise((r) => setTimeout(r, wait * 1000 + attempt * 500))
      res = await fetch(url)
    }
    if (!res.ok) throw new Error("http " + res.status)
    const data = await res.json() as { query?: { pages?: Record<string, WikiPage> } }
    return Object.values(data.query?.pages ?? {})
  }

  const marian = MARIAN_NAME.test(canonicalMarian(nome))

  /* nome do arquivo da miniatura: nunca construção; para Nossa Senhora, tem de parecer imagem da Virgem */
  function goodFile(src: string): boolean {
    let file = src
    try { file = decodeURIComponent(src.split("?")[0]) } catch { /* mantém */ }
    file = file.replace(/\/\d+px-/, "/").split("/").pop() ?? file
    if (BUILDING_FILE.test(file)) return false
    return !marian || MARIAN_FILE.test(file)
  }

  function accept(pages: WikiPage[]): string | null {
    for (const page of pages) {
      if (
        page && !page.missing && page.title &&
        titleMatches(nome, page.title) &&
        SAINT_WORDS.test(page.extract ?? "") &&
        !PLACE_INTRO.test(page.extract ?? "") &&
        page.thumbnail?.source &&
        goodFile(page.thumbnail.source)
      ) {
        // só https de upload.wikimedia.org (é o que a CSP libera)
        // a API devolve miniaturas em thumb.wikimedia.org ou upload.wikimedia.org;
        // o caminho é o mesmo nos dois, e a CSP só libera upload.wikimedia.org
        const url = page.thumbnail.source.replace(/^https:\/\/thumb\.wikimedia\.org\//, "https://upload.wikimedia.org/")
        if (url.startsWith("https://upload.wikimedia.org/")) return url
      }
    }
    return null
  }

  /* a página existe e é do santo, mas sem imagem de capa: pega o 1º retrato da lista de arquivos */
  function portraitFiles(pages: WikiPage[]): string[] {
    const files: string[] = []
    for (const page of pages) {
      if (!page || page.missing || !page.title || !titleMatches(nome, page.title) || !SAINT_WORDS.test(page.extract ?? "") || PLACE_INTRO.test(page.extract ?? "")) continue
      for (const im of page.images ?? []) {
        const t = im.title ?? ""
        const file = t.replace(/^[^:]+:/, "")
        if (IMAGE_EXT.test(t) && !NOT_PORTRAIT.test(file) && !BUILDING_FILE.test(file) && (!marian || MARIAN_FILE.test(file)) && !files.includes(t)) files.push(t)
      }
    }
    return files.slice(0, 6)
  }

  async function firstThumb(files: string[]): Promise<string | null> {
    if (files.length === 0) return null
    const pages = await query({ prop: "imageinfo", titles: files.join("|"), iiprop: "url", iiurlwidth: "480" })
    // mantém a ordem da página (o artigo costuma abrir com o retrato)
    const byTitle = new Map(pages.map((p) => [p.title ?? "", p]))
    for (const f of files) {
      const src = byTitle.get(f)?.imageinfo?.[0]?.thumburl
      const url = src?.replace(/^https:\/\/thumb\.wikimedia\.org\//, "https://upload.wikimedia.org/")
      if (url?.startsWith("https://upload.wikimedia.org/")) return url
    }
    return null
  }

  let result: string | null = null
  try {
    // 0) título conhecido por conferência manual
    const aliasKey = normalize(nome.split(/[,(]/)[0]).trim()
    if (NO_PHOTO.has(aliasKey)) {
      memory.set(key, null)
      return null
    }
    const fileAlias = FILE_ALIASES[aliasKey]
    if (fileAlias) {
      const pages = await query({ prop: "imageinfo", titles: "File:" + fileAlias, iiprop: "url", iiurlwidth: "480" })
      const thumb = pages[0]?.imageinfo?.[0]?.thumburl?.replace(/^https:\/\/thumb\.wikimedia\.org\//, "https://upload.wikimedia.org/")
      if (thumb?.startsWith("https://upload.wikimedia.org/")) result = thumb
    }
    const alias = result ? undefined : WIKI_TITLE_ALIASES[aliasKey]
    if (alias) {
      const pages = await query({ titles: alias.join("|"), redirects: "1" })
      const ok = pages.filter((p) => p.title && alias.includes(p.title))
      for (const page of ok) {
        if (page.missing || PLACE_INTRO.test(page.extract ?? "")) continue
        const src = page.thumbnail?.source?.replace(/^https:\/\/thumb\.wikimedia\.org\//, "https://upload.wikimedia.org/")
        // título conferido à mão: só recusa construção (o filtro de "imagem da Virgem" não vale aqui)
        if (src?.startsWith("https://upload.wikimedia.org/") && !BUILDING_FILE.test(decodeURIComponent(src.split("?")[0]).split("/").pop() ?? "")) { result = src; break }
      }
    }
    // 1) título direto (com redirecionamentos)
    const direct = result ? [] : await query({ titles, redirects: "1" })
    if (!result) result = accept(direct)
    let withFiles = portraitFiles(direct)
    // 2) busca — pega santos cujo artigo tem outro título ("Ambrósio de Milão")
    if (!result) {
      const core = coreTokens(nameVariants(nome)[0]).join(" ")
      if (core) {
        const found = await query({
          generator: "search",
          gsrsearch: `${core} santo católico`,
          gsrlimit: "6",
          gsrnamespace: "0",
        })
        result = accept(found)
        withFiles = withFiles.concat(portraitFiles(found))
      }
    }
    // 3) sem capa em nenhum artigo: usa o 1º retrato dentre os arquivos do artigo certo
    if (!result) result = await firstThumb(withFiles)
  } catch {
    return null // rede/CSP/limite: não cacheia
  }

  memory.set(key, result)
  try { sessionStorage.setItem(KEY + key, JSON.stringify(result)) } catch { /* ignora */ }
  return result
}

/** Só para testes. */
export function _resetSaintPhotoCache() {
  memory.clear()
  try {
    Object.keys(sessionStorage).filter((k) => k.startsWith(KEY)).forEach((k) => sessionStorage.removeItem(k))
  } catch { /* ignora */ }
}
