// Gemeinsamer Teil aller Aufrufe ans Backend: Adresse, Token und Fehlermeldungen.
import { getAccessToken } from '@/auth/okta'

// Adresse des Backends. Kommt aus der Umgebungsvariable VITE_API_URL (siehe README).
// Ohne Variable wird http://localhost:8080 benutzt, also das lokal laufende Spring-Boot-Backend.
// Der Schrägstrich am Ende fehlt absichtlich, sonst entstünde "//workouts".
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

// Übersetzt einen HTTP-Statuscode in eine Meldung für den Nutzer.
// Eingabe: der Statuscode (z.B. 400). Ausgabe: der deutsche Text für die Fehlermeldung.
export function errorMessage(status: number): string {
  if (status === 400) return 'Die Eingabe ist ungültig.'
  if (status === 401) return 'Du bist nicht mehr angemeldet. Bitte melde dich neu an.'
  if (status === 403) return 'Das ist nicht erlaubt.'
  if (status === 404) return 'Der Eintrag wurde nicht gefunden.'
  if (status === 409) return 'Das geht gerade nicht, es gibt einen Konflikt mit vorhandenen Daten.'
  if (status === 429) return 'Das Limit ist erreicht.'
  return `Backend antwortet mit Status ${status}`
}

// Schickt eine Anfrage ans Backend und hängt das Okta-Token an (Header "Authorization: Bearer ...").
// Wirft einen Fehler mit deutscher Meldung, wenn das Backend nicht mit 2xx antwortet.
// Eingabe: Pfad (z.B. "/workouts"), Methode und optional ein Body, der als JSON geschickt wird.
export async function apiRequest(path: string, method = 'GET', body?: unknown): Promise<Response> {
  const headers: Record<string, string> = {}
  const token = getAccessToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const init: RequestInit = { method, headers }
  if (body !== undefined) {
    // JSON.stringify macht aus dem JavaScript-Objekt einen JSON-Text.
    init.body = JSON.stringify(body)
  }
  const response = await fetch(`${API_URL}${path}`, init)

  // response.ok ist true bei Statuscodes 200 bis 299. Alles andere ist ein Fehler.
  if (!response.ok) {
    throw new Error(errorMessage(response.status))
  }
  return response
}
