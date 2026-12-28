/*
 Preferência de aparelho da barra de conversas do Vox no PC (recolhida? qual largura?).

 Chave `vox_sidebar` (decisão explícita, ver pwa-cache-guardrail):
 - sobrevive ao logout: está no KEEP_ON_LOGOUT (api.ts) — é preferência do aparelho, não dado de conta;
 - sobrevive ao bump de APP_VERSION: o nome NÃO contém "oratio", "stage_" nem "consecration", que são os
   padrões que a limpeza do App.tsx varre.
*/
export const VOX_SIDEBAR_KEY = "vox_sidebar"
export const VOX_SIDEBAR_MIN = 220
export const VOX_SIDEBAR_MAX = 420
export const VOX_SIDEBAR_DEFAULT = 280

export type VoxSidebarPref = { collapsed: boolean; width: number }

export function clampSidebarWidth(width: number): number {
  if (!Number.isFinite(width)) return VOX_SIDEBAR_DEFAULT
  return Math.min(VOX_SIDEBAR_MAX, Math.max(VOX_SIDEBAR_MIN, Math.round(width)))
}

export function readVoxSidebar(): VoxSidebarPref {
  try {
    const parsed = JSON.parse(localStorage.getItem(VOX_SIDEBAR_KEY) || "{}")
    return {
      collapsed: parsed?.collapsed === true,
      width: clampSidebarWidth(Number(parsed?.width) || VOX_SIDEBAR_DEFAULT),
    }
  } catch {
    return { collapsed: false, width: VOX_SIDEBAR_DEFAULT }
  }
}

export function saveVoxSidebar(pref: VoxSidebarPref): void {
  try {
    localStorage.setItem(
      VOX_SIDEBAR_KEY,
      JSON.stringify({ collapsed: pref.collapsed, width: clampSidebarWidth(pref.width) }),
    )
  } catch {
    /* armazenamento indisponível: vale só nesta sessão */
  }
}
