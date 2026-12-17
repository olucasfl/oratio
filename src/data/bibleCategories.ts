/*
 Categorias tradicionais dos livros da Bíblia (só metadado de navegação —
 não é conteúdo devocional). Cada categoria tem uma cor fixa, usada nos
 cartões de livro e no filtro da Bíblia.
*/

export type BibleCategoryId =
  | "lei" | "historicos" | "sapienciais" | "profetas" | "evangelhos" | "cartas"

export interface BibleCategory { id:BibleCategoryId; label:string; color:string }

export const BIBLE_CATEGORIES: BibleCategory[] = [
  { id:"lei",         label:"Lei",         color:"#7d1113" },
  { id:"historicos",  label:"Históricos",  color:"#6b4a1f" },
  { id:"sapienciais", label:"Sapienciais", color:"#1f4a39" },
  { id:"profetas",    label:"Profetas",    color:"#5f3d82" },
  { id:"evangelhos",  label:"Evangelhos",  color:"#a47c22" },
  { id:"cartas",      label:"Cartas e Apocalipse", color:"#2f5d62" },
]

const LEI = ["Gênesis","Êxodo","Levítico","Números","Deuteronômio"]
const HISTORICOS = ["Josué","Juízes","Rute","I Samuel","II Samuel","I Reis","II Reis","I Crônicas","II Crônicas","Esdras","Neemias","Tobias","Judite","Ester","I Macabeus","II Macabeus","Atos dos Apóstolos"]
const SAPIENCIAIS = ["Jó","Salmos","Provérbios","Eclesiastes","Cântico dos Cânticos","Sabedoria","Eclesiástico"]
const PROFETAS = ["Isaías","Jeremias","Lamentações","Baruc","Ezequiel","Daniel","Oséias","Joel","Amós","Abdias","Jonas","Miquéias","Naum","Habacuc","Sofonias","Ageu","Zacarias","Malaquias"]
const EVANGELHOS = ["São Mateus","São Marcos","São Lucas","São João"]

export function bookCategory(nome:string): BibleCategory {
  const id: BibleCategoryId =
    LEI.includes(nome) ? "lei"
    : HISTORICOS.includes(nome) ? "historicos"
    : SAPIENCIAIS.includes(nome) ? "sapienciais"
    : EVANGELHOS.includes(nome) ? "evangelhos"
    : PROFETAS.includes(nome) ? "profetas"
    : "cartas"
  return BIBLE_CATEGORIES.find(c=>c.id===id)!
}


/* Antigo ou Novo Testamento (só para o rótulo da tela do livro). */
export function bookTestament(nome:string): "Antigo Testamento" | "Novo Testamento" {
  const id = bookCategory(nome).id
  return id === "evangelhos" || id === "cartas" || nome === "Atos dos Apóstolos"
    ? "Novo Testamento"
    : "Antigo Testamento"
}
