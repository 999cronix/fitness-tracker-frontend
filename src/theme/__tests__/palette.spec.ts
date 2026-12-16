import { describe, expect, it } from 'vitest'
import { dark, light } from '../palette'

// Kontrast nach WCAG 2.1 (1 = gleich, 21 = Schwarz auf Weiß).
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high! + 0.05) / (low! + 0.05)
}

const surfaces = ['background', 'surface', 'surface-2'] as const
const textColors = [
  'on-surface',
  'text-muted',
  'text-soft',
  'brand-text',
  'success',
  'warning',
  'error',
] as const

describe.each([
  ['dunkel', dark],
  ['hell', light],
])('Farben %s', (_name, theme) => {
  it.each(textColors)('%s ist auf allen Flächen lesbar (mindestens 4,5:1)', (color) => {
    const worst = Math.min(...surfaces.map((surface) => contrast(theme[color], theme[surface])))
    expect(worst).toBeGreaterThanOrEqual(4.5)
  })

  it.each(['primary', 'success', 'warning', 'error'] as const)(
    'Schrift auf %s ist lesbar',
    (color) => {
      expect(contrast(theme[`on-${color}`], theme[color])).toBeGreaterThanOrEqual(4.5)
    },
  )

  it('der Fokusrahmen hebt sich ab (mindestens 3:1)', () => {
    for (const surface of surfaces) {
      expect(contrast(theme['brand-text'], theme[surface])).toBeGreaterThanOrEqual(3)
    }
  })
})
