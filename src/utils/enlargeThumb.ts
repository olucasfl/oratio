/* A foto do santo vem como miniatura (…/480px-Arquivo.jpg). Pedimos uma
   maior ao abrir; se o Wikimedia recusar o tamanho, cai na original. */
export function enlargeThumb(src: string, width = 1000){
  return /\/\d+px-/.test(src) ? src.replace(/\/\d+px-/, `/${width}px-`) : src
}
