/*
O Salmo chega da API como um texto só: cada estrofe começa com "–" e os versos
da estrofe vêm separados por quebra de linha. Separamos em estrofes para poder
dar número e respiro a cada uma. Sem nenhum "–" (formato inesperado), devolve
lista vazia e quem chama cai no texto corrido de antes.
*/
export function splitStanzas(text:string): string[][]{

 const parts = (text || "")
  .split(/(?:^|\n)\s*[–—]\s+/)
  .map((p)=>p.trim())
  .filter(Boolean)

 // sem marcador de estrofe → não dá para dividir com segurança
 if(!/(^|\n)\s*[–—]\s/.test(text || "")) return []

 return parts.map((p)=>p.split(/\n+/).map((l)=>l.trim()).filter(Boolean))

}
