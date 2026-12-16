// Anmeldung mit Okta. Alle Zugriffe auf das Okta-SDK laufen über diese Datei,
// damit die übrigen Dateien (und die Tests) nur diese kleinen Funktionen kennen.
//
// Ablauf: signIn schickt den Browser zur Anmeldeseite von Okta. Nach der Anmeldung kommt er zurück auf
// /login/callback, dort tauscht handleLoginCallback den Code gegen Tokens. Das Access-Token
// schicken wir bei jeder Anfrage ans Backend mit (siehe api/http.ts).
//
// Wir nutzen @okta/okta-auth-js direkt statt @okta/okta-vue, weil okta-vue nur mit vue-router 4 funktioniert.
import { OktaAuth } from '@okta/okta-auth-js'

// Pfad, auf den Okta nach der Anmeldung zurückleitet. Muss in Okta als "Sign-in redirect URI" eingetragen sein.
export const CALLBACK_PATH = '/login/callback'

// Das SDK-Objekt wird erst beim ersten Gebrauch erzeugt. So startet die App auch ohne Okta-Einstellungen
// (z.B. in den Tests oder im CI-Build) und meldet den Fehler erst, wenn jemand sich anmelden will.
let oktaAuth: OktaAuth | null = null

function getOktaAuth(): OktaAuth {
  if (oktaAuth) {
    return oktaAuth
  }
  const issuer = import.meta.env.VITE_OKTA_ISSUER
  const clientId = import.meta.env.VITE_OKTA_CLIENT_ID
  if (!issuer || !clientId) {
    throw new Error('Okta ist nicht eingerichtet: VITE_OKTA_ISSUER und VITE_OKTA_CLIENT_ID fehlen.')
  }
  oktaAuth = new OktaAuth({
    issuer,
    clientId,
    redirectUri: `${window.location.origin}${CALLBACK_PATH}`,
    // openid: Anmeldung, profile und email: Name für die Anzeige
    scopes: ['openid', 'profile', 'email'],
    // PKCE: der sichere Ablauf für Single-Page-Apps ohne Client-Secret
    pkce: true,
  })
  // start() erneuert die Tokens automatisch, bevor sie ablaufen
  void oktaAuth.start()
  return oktaAuth
}

// Erlaubt nach der Anmeldung nur Pfade innerhalb der App (z.B. "/"), keine fremden Adressen.
// Sonst könnte ein Link wie /login?redirect=https://boese.example nach der Anmeldung dorthin weiterleiten.
export function safeRedirectPath(path: unknown): string {
  if (
    typeof path === 'string' &&
    path.startsWith('/') &&
    !path.startsWith('//') &&
    !path.includes('\\')
  ) {
    return path
  }
  return '/'
}

// true, wenn gültige Tokens da sind. Ist Okta nicht eingerichtet, gilt der Nutzer als nicht angemeldet.
export async function isAuthenticated(): Promise<boolean> {
  try {
    return await getOktaAuth().isAuthenticated()
  } catch {
    return false
  }
}

// Leitet zur Anmeldeseite von Okta. Danach geht es zurück zu returnTo.
export async function signIn(returnTo: string): Promise<void> {
  await getOktaAuth().signInWithRedirect({ originalUri: safeRedirectPath(returnTo) })
}

// Meldet bei Okta ab und kommt danach auf die Startseite zurück.
export async function signOut(): Promise<void> {
  await getOktaAuth().signOut({ postLogoutRedirectUri: window.location.origin })
}

// Wird auf /login/callback aufgerufen: tauscht den Code aus der Adresse gegen Tokens und
// leitet dann auf die Seite weiter, die der Nutzer ursprünglich öffnen wollte.
export async function handleLoginCallback(): Promise<void> {
  await getOktaAuth().handleLoginRedirect()
}

// Das Access-Token für das Backend, oder undefined, wenn niemand angemeldet ist.
export function getAccessToken(): string | undefined {
  try {
    return getOktaAuth().getAccessToken()
  } catch {
    return undefined
  }
}

// Name zum Anzeigen: Name aus dem Okta-Profil, sonst die E-Mail.
export async function getUserName(): Promise<string | null> {
  const user = await getOktaAuth().getUser()
  return user.name ?? user.email ?? null
}

// Feste Kennung des Nutzers, z. B. um Entwürfe je Nutzer getrennt zu speichern.
export async function getUserId(): Promise<string> {
  const user = await getOktaAuth().getUser()
  return user.sub
}
