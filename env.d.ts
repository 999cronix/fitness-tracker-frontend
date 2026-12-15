/// <reference types="vite/client" />

// Typen für die Umgebungsvariablen aus .env-Dateien. Nur Variablen mit VITE_ sind im Frontend sichtbar.
// Sie landen im ausgelieferten JavaScript, deshalb gehören hier keine Geheimnisse hinein.
interface ImportMetaEnv {
  // Adresse des Backends, z.B. http://localhost:8080. Optional, es gibt einen Standardwert.
  readonly VITE_API_URL?: string
  // Okta-Autorisierungsserver, z.B. https://<okta-domain>/oauth2/default
  readonly VITE_OKTA_ISSUER?: string
  // Client-ID der Okta-App (Typ Single-Page-App). Ist öffentlich, kein Geheimnis.
  readonly VITE_OKTA_CLIENT_ID?: string
}
