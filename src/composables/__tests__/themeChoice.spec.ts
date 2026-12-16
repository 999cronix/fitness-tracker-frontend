// Test für die gemerkte Themenwahl (System, Dunkel, Hell).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { readThemeChoice, saveThemeChoice } from '../themeChoice'

describe('Themenwahl', () => {
  // Neuere Node-Versionen bringen ein eigenes, unbrauchbares localStorage mit; deshalb ein Ersatz.
  let stored: Map<string, string>

  beforeEach(() => {
    stored = new Map()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('ist ohne gemerkte Wahl dunkel', () => {
    expect(readThemeChoice()).toBe('dark')
  })

  it('merkt sich die Wahl', () => {
    saveThemeChoice('light')
    expect(readThemeChoice()).toBe('light')
    saveThemeChoice('system')
    expect(readThemeChoice()).toBe('system')
  })

  it('ignoriert unbekannte Werte', () => {
    localStorage.setItem('fitness-theme', 'pink')
    expect(readThemeChoice()).toBe('dark')
  })

  it('funktioniert auch, wenn der Browser das Speichern verbietet', () => {
    const blocked = () => {
      throw new Error('gesperrt')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
    expect(() => saveThemeChoice('light')).not.toThrow()
    expect(readThemeChoice()).toBe('dark')
  })
})
