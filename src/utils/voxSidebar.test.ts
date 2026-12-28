import { describe, it, expect, beforeEach } from "vitest"
import {
  VOX_SIDEBAR_KEY, VOX_SIDEBAR_MIN, VOX_SIDEBAR_MAX, VOX_SIDEBAR_DEFAULT,
  clampSidebarWidth, readVoxSidebar, saveVoxSidebar,
} from "./voxSidebar"

beforeEach(() => localStorage.clear())

describe("voxSidebar", () => {
  it("padrão: aberta, 280px", () => {
    expect(readVoxSidebar()).toEqual({ collapsed: false, width: VOX_SIDEBAR_DEFAULT })
  })

  it("limita a largura entre o mínimo e o máximo", () => {
    expect(clampSidebarWidth(10)).toBe(VOX_SIDEBAR_MIN)
    expect(clampSidebarWidth(9999)).toBe(VOX_SIDEBAR_MAX)
    expect(clampSidebarWidth(300.6)).toBe(301)
    expect(clampSidebarWidth(NaN)).toBe(VOX_SIDEBAR_DEFAULT)
  })

  it("grava e lê de volta", () => {
    saveVoxSidebar({ collapsed: true, width: 330 })
    expect(readVoxSidebar()).toEqual({ collapsed: true, width: 330 })
  })

  it("valor corrompido cai no padrão, sem quebrar", () => {
    localStorage.setItem(VOX_SIDEBAR_KEY, "{lixo")
    expect(readVoxSidebar()).toEqual({ collapsed: false, width: VOX_SIDEBAR_DEFAULT })
    localStorage.setItem(VOX_SIDEBAR_KEY, JSON.stringify({ collapsed: "sim", width: -5 }))
    expect(readVoxSidebar()).toEqual({ collapsed: false, width: VOX_SIDEBAR_MIN })
  })

  it("a chave não é varrida pelo bump de APP_VERSION (padrões oratio/stage_/consecration)", () => {
    expect(/oratio|stage_|consecration/.test(VOX_SIDEBAR_KEY)).toBe(false)
  })
})
