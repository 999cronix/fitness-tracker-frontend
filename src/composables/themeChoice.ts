// Themenwahl: wie das Gerät, dunkel oder hell. Der Browser merkt sie sich; Standard ist dunkel.
export type ThemeChoice = 'system' | 'dark' | 'light'

const STORAGE_KEY = 'fitness-theme'

export function readThemeChoice(): ThemeChoice {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'system' || value === 'light' ? value : 'dark'
  } catch {
    // Manche Browser verbieten das Speichern (z. B. im privaten Modus).
    return 'dark'
  }
}

export function saveThemeChoice(choice: ThemeChoice): void {
  try {
    localStorage.setItem(STORAGE_KEY, choice)
  } catch {
    // Dann gilt die Wahl nur bis zum Neuladen.
  }
}
