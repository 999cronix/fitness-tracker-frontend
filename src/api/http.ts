// Gemeinsamer Teil aller Aufrufe ans Backend: Adresse, Token, Fehlermeldungen und Aufwecken des Servers.
import { getAccessToken } from '@/auth/okta'
import { useUiStore } from '@/stores/ui'

// Adresse des Backends. Kommt aus der Umgebungsvariable VITE_API_URL (siehe README).
// Ohne Variable wird http://localhost:8080 benutzt, also das lokal laufende Spring-Boot-Backend.
// Der Schrägstrich am Ende fehlt absichtlich, sonst entstünde "//workouts".
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

// Der kostenlose Server schläft nach einer Pause und braucht rund eine Minute zum Aufwachen.
export const SLOW_AFTER_MS = 5000
export const RETRY_DELAY_MS = 5000
const MAX_RETRIES = 15
// Diese Antworten kommen, solange der Server noch nicht bereit ist
const NOT_READY = [502, 503, 504]

const TRY_LATER = 'Bitte später erneut versuchen.'

// Was bei abgelaufener Anmeldung passiert, legt main.ts fest (Weiterleitung zur Anmeldeseite).
let handleUnauthorized: () => void = () => {}
export function onUnauthorized(handler: () => void): void {
  handleUnauthorized = handler
}

// Übersetzt einen HTTP-Statuscode in eine Meldung für den Nutzer.
// Eingabe: der Statuscode (z.B. 400). Ausgabe: der deutsche Text für die Fehlermeldung.
export function errorMessage(status: number): string {
  if (status === 400) return 'Die Eingabe ist ungültig.'
  if (status === 401) return 'Du bist nicht mehr angemeldet. Bitte melde dich neu an.'
  if (status === 403) return 'Das ist nicht erlaubt.'
  if (status === 404) return 'Der Eintrag wurde nicht gefunden.'
  if (status === 409) return 'Das geht gerade nicht, es gibt einen Konflikt mit vorhandenen Daten.'
  if (status === 429) return 'Das Limit ist erreicht.'
  return TRY_LATER
}

// Fehler mit Statuscode, damit eine Seite eine genauere Meldung wählen kann.
export class RequestError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

// Bei diesen Status ist die Meldung des Backends genauer als unsere allgemeine.
async function messageFor(response: Response): Promise<string> {
  if ([403, 409, 429].includes(response.status)) {
    const body = await response.json().catch(() => undefined)
    if (typeof body?.message === 'string') return body.message
  }
  return errorMessage(response.status)
}

// Merkt sich, dass eine Anfrage lange dauert, damit die App den Aufwach-Hinweis zeigt.
function waitingIndicator() {
  const ui = useUiStore()
  let shown = false
  const show = () => {
    if (!shown) {
      shown = true
      ui.slowRequests += 1
    }
  }
  const timer = setTimeout(show, SLOW_AFTER_MS)
  return {
    show,
    done() {
      clearTimeout(timer)
      if (shown) ui.slowRequests -= 1
    },
  }
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Nur lesende Anfragen werden wiederholt. Beim Speichern könnte sonst ein Eintrag doppelt entstehen.
async function fetchWithRetry(
  url: string,
  init: RequestInit,
  showWaking: () => void,
): Promise<Response> {
  const retries = init.method === 'GET' ? MAX_RETRIES : 0
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, init)
      if (attempt >= retries || !NOT_READY.includes(response.status)) return response
    } catch {
      // Keine Verbindung: Der Server ist aus oder startet gerade
      if (attempt >= retries) throw new Error(TRY_LATER)
    }
    showWaking()
    await pause(RETRY_DELAY_MS)
  }
}

// Weckt den Server beim Start der App. Ohne Token und ohne Fehlermeldung.
export async function wakeServer(): Promise<void> {
  const indicator = waitingIndicator()
  try {
    await fetch(`${API_URL}/health`)
  } catch {
    // Macht nichts: Die eigentlichen Anfragen melden sich selbst.
  } finally {
    indicator.done()
  }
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

  const indicator = waitingIndicator()
  try {
    const response = await fetchWithRetry(`${API_URL}${path}`, init, indicator.show)
    // response.ok ist true bei Statuscodes 200 bis 299. Alles andere ist ein Fehler.
    if (!response.ok) {
      if (response.status === 401) handleUnauthorized()
      throw new RequestError(await messageFor(response), response.status)
    }
    return response
  } finally {
    indicator.done()
  }
}
