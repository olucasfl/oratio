/*
 Lista de TODOS os ícones do Google (Material Symbols Rounded) que o app usa.
 O `index.html` carrega a fonte já recortada para estes nomes
 (`icon_names=...`), então um ícone fora desta lista não aparece (a caixa fica
 vazia). `Icon.test.ts` garante que esta lista e a URL do `index.html` são o
 mesmo conjunto. Para usar um ícone novo: some aqui E em `index.html`.
*/
export const UI_ICONS = [
  "block",
  "cancel",
  "error",
  "favorite",
  "flag",
  "grain",
  "groups",
  "inbox",
  "info",
  "lock",
  "mail",
  "save",
  "search",
  "send",
  "timer",
  "warning",
] as const

/** Todos os ícones do app, sem repetição, em ordem alfabética. */
export const ALL_ICON_NAMES: string[] = [...new Set<string>(UI_ICONS)].sort()
