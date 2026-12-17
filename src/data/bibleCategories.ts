/*
 Categorias tradicionais dos livros da Bíblia (só metadado de navegação —
 não é conteúdo devocional). Cada categoria tem uma cor fixa, usada nos
 cartões de livro e no filtro da Bíblia.
*/

export type BibleCategoryId =
  | "pentateuco" | "historicos" | "sapienciais" | "profetasMaiores" | "profetasMenores"
  | "evangelhos" | "atos" | "paulinas" | "catolicas" | "apocalipse"

export interface BibleCategory { id:BibleCategoryId; label:string; color:string; testament:"AT" | "NT" }

export const BIBLE_CATEGORIES: BibleCategory[] = [
  { id:"pentateuco",      label:"Pentateuco",                  color:"#7d1113", testament:"AT" },
  { id:"historicos",      label:"Históricos",                  color:"#6b4a1f", testament:"AT" },
  { id:"sapienciais",     label:"Poéticos e sapienciais",      color:"#1f4a39", testament:"AT" },
  { id:"profetasMaiores", label:"Profetas maiores",            color:"#5f3d82", testament:"AT" },
  { id:"profetasMenores", label:"Profetas menores",            color:"#8a5ca8", testament:"AT" },
  { id:"evangelhos",      label:"Evangelhos",                  color:"#a47c22", testament:"NT" },
  { id:"atos",            label:"Atos dos Apóstolos",          color:"#a63a2e", testament:"NT" },
  { id:"paulinas",        label:"Cartas paulinas",             color:"#2f5d62", testament:"NT" },
  { id:"catolicas",       label:"Cartas católicas",            color:"#3b6aa0", testament:"NT" },
  { id:"apocalipse",      label:"Apocalipse",                  color:"#44224f", testament:"NT" },
]

const GROUPS: Record<BibleCategoryId, string[]> = {
  pentateuco: ["Gênesis","Êxodo","Levítico","Números","Deuteronômio"],
  historicos: ["Josué","Juízes","Rute","I Samuel","II Samuel","I Reis","II Reis","I Crônicas","II Crônicas","Esdras","Neemias","Tobias","Judite","Ester","I Macabeus","II Macabeus"],
  sapienciais: ["Jó","Salmos","Provérbios","Eclesiastes","Cântico dos Cânticos","Sabedoria","Eclesiástico"],
  profetasMaiores: ["Isaías","Jeremias","Lamentações","Baruc","Ezequiel","Daniel"],
  profetasMenores: ["Oséias","Joel","Amós","Abdias","Jonas","Miquéias","Naum","Habacuc","Sofonias","Ageu","Zacarias","Malaquias"],
  evangelhos: ["São Mateus","São Marcos","São Lucas","São João"],
  atos: ["Atos dos Apóstolos"],
  paulinas: ["Romanos","I Coríntios","II Coríntios","Gálatas","Efésios","Filipenses","Colossenses","I Tessalonicenses","II Tessalonicenses","I Timóteo","II Timóteo","Tito","Filêmon","Hebreus"],
  catolicas: ["São Tiago","I São Pedro","II São Pedro","I São João","II São João","III São João","São Judas"],
  apocalipse: ["Apocalipse"],
}

export function bookCategory(nome:string): BibleCategory {
  const found = (Object.keys(GROUPS) as BibleCategoryId[]).find((id)=>GROUPS[id].includes(nome))
  return BIBLE_CATEGORIES.find(c=>c.id===(found ?? "historicos"))!
}


/* Antigo ou Novo Testamento (só para o rótulo da tela do livro). */
export function bookTestament(nome:string): "Antigo Testamento" | "Novo Testamento" {
  return bookCategory(nome).testament === "NT" ? "Novo Testamento" : "Antigo Testamento"
}
