// Einstellungen des Nutzers im Backend.
import { apiRequest } from './http'

export interface Settings {
  weeklyGoal: number
}

export async function fetchSettings(): Promise<Settings> {
  const response = await apiRequest('/me/settings')
  return response.json()
}

export async function saveSettings(weeklyGoal: number): Promise<Settings> {
  const response = await apiRequest('/me/settings', 'PUT', { weeklyGoal })
  return response.json()
}

// Löscht Trainings, Pläne, eigene Übungen und Bereiche. Das Konto bleibt.
export async function deleteMyData(): Promise<void> {
  await apiRequest('/me/data', 'DELETE')
}
