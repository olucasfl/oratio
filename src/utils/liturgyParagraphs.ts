/*
Divide o texto de uma leitura em parágrafos, só pra dar respiro na tela.

A API devolve a leitura como um bloco só (versículos colados: "1Livro da
origem… 2Abraão gerou…"). Se vier com quebras de linha, respeitamos. Se não,
cortamos num limite de versículo — nunca no meio de uma frase — quando o
trecho já tem tamanho de parágrafo e termina em pontuação final.
O texto em si não é alterado: só decidimos onde começa cada parágrafo.
*/

const MIN_PARAGRAPH = 240
const MIN_TAIL = 90
const VERSE_START = /\d+(?=[A-Za-zÀ-ÿ“])/g
const SENTENCE_END = /[.!?…”"’)]$/

function splitLong(block: string): string[]{

 const out: string[] = []
 let start = 0
 let match: RegExpExecArray | null

 VERSE_START.lastIndex = 0

 while((match = VERSE_START.exec(block)) !== null){

  const at = match.index

  if(at <= start) continue
  if(at - start < MIN_PARAGRAPH) continue
  if(block.length - at < MIN_TAIL) continue
  if(!SENTENCE_END.test(block.slice(start, at).trimEnd())) continue

  out.push(block.slice(start, at).trim())
  start = at

 }

 out.push(block.slice(start).trim())

 return out.filter(Boolean)

}

export function splitParagraphs(text: string): string[]{

 const blocks = (text || "")
  .split(/\n+/)
  .map((b)=>b.trim())
  .filter(Boolean)

 return blocks.flatMap(splitLong)

}
