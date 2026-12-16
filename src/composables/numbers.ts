// Liest eine Zahl mit Komma oder Punkt. Ergibt null, wenn der Text keine Zahl ist.
export function parseNumber(text: string): number | null {
  const value = text.trim()
  return /^\d+([.,]\d+)?$/.test(value) ? Number(value.replace(',', '.')) : null
}

// Zahl in deutscher Schreibweise ohne Tausenderpunkt, z. B. 62,5
export const formatNumber = (value: number): string => String(value).replace('.', ',')
