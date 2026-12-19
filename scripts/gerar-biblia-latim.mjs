#!/usr/bin/env node
/*
 Gera os dados da "Bíblia em latim" (docs/specs/biblia-latim.md) a partir das fontes
 publicadas. NUNCA escreve nem corrige texto: copia, valida e reformata.

 Uso:
   node scripts/gerar-biblia-latim.mjs \
     --latim VulgClementine.json --hetzenauer VulgHetzenauer.json \
     --figueiredo biblia.json --ave src/data/bibliaAveMaria.json

 Fontes (consultadas em 2026-12-19):
   latim        scrollmapper/bible_databases  formats/json/VulgClementine.json   (domínio público)
   2ª fonte     scrollmapper/bible_databases  formats/json/VulgHetzenauer.json   (domínio público)
   fiel ao latim revinsoftware/biblia-figueiredo  json/biblia.json   (CC BY 4.0)

 Saída:
   public/latim/vulgata-clementina.v1.json   carregado sob demanda (fetch)
   public/latim/figueiredo.v1.json           carregado sob demanda (fetch)
   src/data/bibliaLatimMeta.json             pequeno: livros, contagens e capítulos divergentes
*/
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { createHash } from "node:crypto"

const arg = (n) => { const i = process.argv.indexOf("--" + n); if (i < 0) throw new Error("falta --" + n); return process.argv[i + 1] }
const read = (p) => readFileSync(p)
const sha = (b) => createHash("sha256").update(b).digest("hex")

const latimRaw = read(arg("latim")), hetzRaw = read(arg("hetzenauer")), figRaw = read(arg("figueiredo")), aveRaw = read(arg("ave"))
const latim = JSON.parse(latimRaw).books.slice(0, 73)
const hetz = JSON.parse(hetzRaw).books.slice(0, 73)
const fig = JSON.parse(figRaw)
const ave = JSON.parse(aveRaw)

// Ave-Maria (nome em português) -> nome da Clementina (inglês). A ordem canônica de
// Clementina e Figueiredo é a mesma (conferido abaixo); a da Ave-Maria é diferente.
const AVE_TO_LA = {
  "Gênesis":"Genesis","Êxodo":"Exodus","Levítico":"Leviticus","Números":"Numbers","Deuteronômio":"Deuteronomy","Josué":"Joshua","Juízes":"Judges","Rute":"Ruth",
  "I Samuel":"I Samuel","II Samuel":"II Samuel","I Reis":"I Kings","II Reis":"II Kings","I Crônicas":"I Chronicles","II Crônicas":"II Chronicles","Esdras":"Ezra","Neemias":"Nehemiah",
  "Tobias":"Tobit","Judite":"Judith","Ester":"Esther","Jó":"Job","Salmos":"Psalms","I Macabeus":"I Maccabees","II Macabeus":"II Maccabees","Provérbios":"Proverbs",
  "Eclesiastes":"Ecclesiastes","Cântico dos Cânticos":"Song of Solomon","Sabedoria":"Wisdom","Eclesiástico":"Sirach","Isaías":"Isaiah","Jeremias":"Jeremiah","Lamentações":"Lamentations",
  "Baruc":"Baruch","Ezequiel":"Ezekiel","Daniel":"Daniel","Oséias":"Hosea","Joel":"Joel","Amós":"Amos","Abdias":"Obadiah","Jonas":"Jonah","Miquéias":"Micah","Naum":"Nahum",
  "Habacuc":"Habakkuk","Sofonias":"Zephaniah","Ageu":"Haggai","Zacarias":"Zechariah","Malaquias":"Malachi","São Mateus":"Matthew","São Marcos":"Mark","São Lucas":"Luke","São João":"John",
  "Atos dos Apóstolos":"Acts","Romanos":"Romans","I Coríntios":"I Corinthians","II Coríntios":"II Corinthians","Gálatas":"Galatians","Efésios":"Ephesians","Filipenses":"Philippians",
  "Colossenses":"Colossians","I Tessalonicenses":"I Thessalonians","II Tessalonicenses":"II Thessalonians","I Timóteo":"I Timothy","II Timóteo":"II Timothy","Tito":"Titus","Filêmon":"Philemon",
  "Hebreus":"Hebrews","São Tiago":"James","I São Pedro":"I Peter","II São Pedro":"II Peter","I São João":"I John","II São João":"II John","III São João":"III John","São Judas":"Jude","Apocalipse":"Revelation of John",
}

const falhas = [], fantasmas = []
const falha = (m) => falhas.push(m)

if (latim.length !== 73 || fig.livros.length !== 73 || hetz.length !== 73) falha("não são 73 livros em todas as fontes")

const aveBooks = [...ave.antigoTestamento, ...ave.novoTestamento]
const aveByLa = new Map(aveBooks.map((b) => [AVE_TO_LA[b.nome], b]))
if (aveByLa.size !== 73 || [...aveByLa.keys()].some((k) => !k)) falha("mapa Ave-Maria -> Clementina incompleto")

const norm = (s) => s.trim()
const livros = [], clem = {}, figOut = {}, divergentes = [], pendentes = {}
let totalLa = 0, totalFig = 0, vazios = 0

latim.forEach((lb, i) => {
  const fb = fig.livros[i], hb = hetz[i]
  const osis = fb.osis
  /* A Clementina do scrollmapper traz "versículos fantasma" VAZIOS no fim de alguns capítulos
     (Sl 15,11 · 42,6 · 125,7 · 135,27, Is 45,26, Jo 11,57, 2Cor 1,24, 3Jo 1,15): é a numeração de
     outras tradições. Só descartamos vazios no FIM do capítulo; vazio no meio é falha. */
  const la = lb.chapters.map((c) => {
    const t = c.verses.map((v) => norm(v.text))
    while (t.length && !t[t.length - 1]) { t.pop(); fantasmas.push(`${fb.osis} ${c.chapter ?? "?"}`) }
    return t
  })
  const fg = fb.capitulos.map((c) => c.versiculos.map((v) => norm(v.texto)))
  // versículos que a própria edição marca como "em conferência" (conferido:false)
  fb.capitulos.forEach((c) => c.versiculos.forEach((v) => { if (v.conferido === false) ((pendentes[osis] ??= {})[c.cap] ??= []).push(v.v) }))
  // a 2ª fonte precisa ter a MESMA estrutura (capítulos e nº de versículos)
  const hz = hb.chapters.map((c) => c.verses.length)
  const lbCont = lb.chapters.map((c) => c.verses.length)
  if (hz.length !== lbCont.length || hz.some((n, k) => n !== lbCont[k])) falha(`${osis}: Hetzenauer tem estrutura diferente da Clementina`)
  // numeração dos versículos tem de ser 1..n sem buracos
  lb.chapters.forEach((c, k) => c.verses.forEach((v, j) => { if (v.verse !== j + 1) falha(`${osis} ${k + 1}: versículo fora de ordem (${v.verse})`) }))
  const hzFull = hb.chapters.map((c) => c.verses.length)
  la.forEach((c) => c.forEach((t) => { if (!t) vazios++ }))
  fg.forEach((c) => c.forEach((t) => { if (!t) vazios++ }))
  totalLa += la.flat().length; totalFig += fg.flat().length

  const a = aveByLa.get(lb.name)
  if (!a) { falha(`${osis}: sem livro na Ave-Maria (${lb.name})`); return }
  const aveCont = a.capitulos.map((c) => c.versiculos.length)
  const laCont = la.map((c) => c.length), figCont = fg.map((c) => c.length)

  if (figCont.length !== laCont.length) divergentes.push({ osis, motivo: "capítulos", la: laCont.length, fig: figCont.length })
  else figCont.forEach((n, k) => { if (n !== laCont[k]) divergentes.push({ osis, cap: k + 1, la: laCont[k], fig: n }) })

  livros.push({ osis, ave: a.nome, nome: fb.nome, la: laCont, fig: figCont, av: aveCont })
  clem[osis] = la
  figOut[osis] = fg
})

if (vazios) falha(`${vazios} versículos vazios`)
if (falhas.length) { console.error("FALHOU:\n- " + falhas.join("\n- ")); process.exit(1) }

const hoje = "2026-12-19"
const base = {
  clementina: {
    versao: 1, titulo: "Vulgata Clementina", idioma: "la", consultadoEm: hoje, licenca: "Domínio público",
    fonte: "https://github.com/scrollmapper/bible_databases/blob/master/formats/json/VulgClementine.json", sha256Fonte: sha(latimRaw),
    conferidaCom: { fonte: "https://github.com/scrollmapper/bible_databases/blob/master/formats/json/VulgHetzenauer.json", sha256: sha(hetzRaw) },
  },
  figueiredo: {
    versao: 1, titulo: "Bíblia Figueiredo, edição Toma e Lê", idioma: "pt", consultadoEm: hoje, licenca: "CC BY 4.0",
    credito: fig.credito, fonte: "https://github.com/revinsoftware/biblia-figueiredo/blob/main/json/biblia.json", sha256Fonte: sha(figRaw),
  },
}

mkdirSync("public/latim", { recursive: true })
writeFileSync("public/latim/vulgata-clementina.v1.json", JSON.stringify({ ...base.clementina, livros: clem }))
writeFileSync("public/latim/figueiredo.v1.json", JSON.stringify({ ...base.figueiredo, pendentes, livros: figOut }))
writeFileSync("src/data/bibliaLatimMeta.json", JSON.stringify({
  versao: 1, geradoEm: hoje, totalLatim: totalLa, totalFigueiredo: totalFig,
  credito: fig.credito, divergentes, livros,
}))
console.log(`vazios finais descartados da Clementina: ${fantasmas.length}`)
console.log(`ok: ${livros.length} livros · latim ${totalLa} v. · Figueiredo ${totalFig} v. · ${divergentes.length} capítulos divergentes (Clementina × Figueiredo)`)
