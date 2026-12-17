# Fitness-Tracker Frontend

[![CI](https://github.com/999cronix/fitness-tracker-frontend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/999cronix/fitness-tracker-frontend/actions/workflows/ci.yml)

Ein Trainingstagebuch für das Gym: Sätze mit Gewicht und Wiederholungen erfassen, am Handy auch live während des Trainings. Die App sagt per nachvollziehbarer Formel, welches Gewicht beim nächsten Mal dran ist. Fortschritt, Wochenziel und Trainingspläne zeigen, ob man dranbleibt.

Projekt im Modul Webtechnologien (Prof. Dr. Arif Wider, Übungsgruppe 1, HTW Berlin).

## Online

- App: https://fitness-tracker-frontend-otf9.onrender.com
- Backend-API: https://fitness-tracker-backend-3hpk.onrender.com

Beide laufen auf Render. Nach einer Pause schläft der kostenlose Server; die erste Anfrage dauert dann rund eine Minute, die App zeigt so lange einen Hinweis.

## Bedienung

**Anmelden:** „Mit Okta anmelden“ führt zur Anmeldeseite von Okta, dort kann man sich auch registrieren. Abmelden geht über das Konto-Symbol oben rechts.

**Training eintragen** (Seite „Training“)

1. „Training starten“ oder direkt das Formular „Neues Training“ benutzen.
2. Je Satz Übung, Gewicht und Wiederholungen eintragen. „Duplizieren“ kopiert einen Satz, „Aufwärmsatz“ nimmt ihn aus Auswertung und Empfehlung heraus.
3. „Speichern“. Ein nicht gespeicherter Entwurf bleibt auch nach dem Neuladen erhalten.

In der Liste darunter kann man suchen, filtern, bearbeiten und löschen.

**Live-Modus:** „Live-Modus“ starten, Satz für Satz mit „Satz abschließen“ abhaken. Danach läuft der Pausentimer (30 bis 300 Sekunden). „Training beenden“ speichert alles als normales Training.

**Empfehlung:** Unter der gewählten Übung steht Gewicht und Wiederholungen für heute mit Begründung. „Übernehmen“ trägt beides ein.

**Pläne:** Auf „Pläne“ mit „Neuer Plan“ anlegen oder an einem Training „Als Plan speichern“ wählen. „Training starten“ füllt das Formular vor, „Im Live-Modus“ startet direkt live.

**Fortschritt:** Übung und Zeitraum wählen. Die Kacheln schalten das Diagramm um; zu einer Übung gibt es den Verlauf als Tabelle.

**Übungen:** Eigene Übungen anlegen und löschen und je Übung mit „Ändern“ den Wiederholungsbereich festlegen.

**Einstellungen:** Darstellung (Dunkel, Hell, wie das Gerät), Wochenziel (1 bis 7) und „Alle meine Daten löschen“.

Die Formel der Empfehlung mit Quellen und ehrlicher Einordnung steht im [README des Backends](https://github.com/999cronix/fitness-tracker#wie-die-empfehlung-berechnet-wird).

## Deine Daten

- **In der Datenbank:** die Nutzer-ID von Okta (kein Name, keine E-Mail, kein Passwort), das Wochenziel und was du selbst einträgst: Trainings, Pläne, eigene Übungen und Wiederholungsbereiche.
- **Im Browser:** die Anmeldung, der Entwurf eines Trainings, das laufende Live-Training, die Darstellung und die Pausenlänge.
- **Bei Okta:** das Konto mit E-Mail und Name.
- **Löschen:** Einstellungen → „Alle meine Daten löschen“ entfernt alle selbst eingetragenen Daten. Das Konto bei Okta bleibt.

Die App ist ein Studienprojekt. Die Empfehlung ersetzt keine Beratung durch Trainer oder Arzt.

## Architektur

```mermaid
flowchart LR
    B["Browser<br/>Vue 3 + Vuetify"] -- "Anmeldung" --> O["Okta"]
    B -- "JSON mit Token (HTTPS)" --> S["Spring Boot<br/>Controller → Service → Repository"]
    S -- "Token prüfen" --> O
    S --> D[("PostgreSQL<br/>Flyway")]
```

## Team

- [999cronix](https://github.com/999cronix)
- [JustinM27](https://github.com/JustinM27)

## Backend

Das Spring-Boot-Backend liegt in einem eigenen Repo: https://github.com/999cronix/fitness-tracker. Dort stehen die vollständige API, das Datenmodell und die Formel der Empfehlung mit Quellen.

Jede Anfrage schickt das Okta-Token im Header `Authorization: Bearer ...` mit (siehe `src/api/http.ts`). Ohne gültiges Token antwortet das Backend mit 401.

## Anmeldung mit Okta

1. Wer die Startseite ohne Anmeldung öffnet, landet auf `/login`.
2. Der Button „Mit Okta anmelden“ leitet zur Anmeldeseite von Okta.
3. Okta leitet zurück auf `/login/callback`. Dort werden die Tokens geholt, danach geht es zur ursprünglich gewünschten Seite.
4. „Abmelden“ meldet bei Okta ab und führt zurück zur Startseite.

Wir nutzen `@okta/okta-auth-js` direkt. Das Vue-Paket `@okta/okta-vue` funktioniert nur mit vue-router 4, wir nutzen vue-router 5.

**Einrichtung in Okta** (einmalig, im Okta-Admin-Bereich):

- App-Typ: *Single-Page Application*, Grant Type *Authorization Code* mit PKCE (kein Client-Secret)
- Sign-in redirect URIs: `http://localhost:5173/login/callback` und `https://fitness-tracker-frontend-otf9.onrender.com/login/callback`
- Sign-out redirect URIs: `http://localhost:5173` und `https://fitness-tracker-frontend-otf9.onrender.com`
- Trusted Origins (Security → API): beide Frontend-Adressen mit *CORS* eintragen

**Render:** Die Static Site braucht unter „Redirects/Rewrites“ die Regel `/*` → `/index.html` (Aktion *Rewrite*). Sonst antwortet Render auf `/login/callback` mit 404, weil es diese Datei nicht gibt.

## Umgebungsvariablen

Vorlage: `.env.example`. Lokal kopiert man sie nach `.env.local` (wird nicht committet). Auf Render setzt man die Werte im Frontend-Service unter „Environment“; sie werden beim Build fest eingebaut.

| Variable | Bedeutung |
|---|---|
| `VITE_API_URL` | Adresse des Backends. Ohne Variable: `http://localhost:8080` |
| `VITE_OKTA_ISSUER` | Okta-Autorisierungsserver, z.B. `https://<okta-domain>/oauth2/default` |
| `VITE_OKTA_CLIENT_ID` | Client-ID der Okta-App. Ist öffentlich und kein Geheimnis |

Fehlen die Okta-Werte, startet die App trotzdem; die Login-Seite zeigt dann „Okta ist nicht eingerichtet“.

Der Build setzt aus `VITE_API_URL` und `VITE_OKTA_ISSUER` eine Content-Security-Policy in die Seite (`build-tools/csp.ts`): Die App darf nur die eigene Seite, das Backend und Okta ansprechen. Kommt ein neuer Dienst dazu, muss er dort ergänzt werden. Alle Variablen beider Dienste stehen im README des Backends.

## Starten

Voraussetzungen: Node.js (24.x empfohlen), npm und git. Lokal muss das Backend laufen (im Repo `fitness-tracker` mit `./gradlew bootRun`).

```sh
git clone https://github.com/999cronix/fitness-tracker-frontend.git
cd fitness-tracker-frontend
npm install
cp .env.example .env.local   # Werte eintragen
npm run dev
```

Danach ist die App unter http://localhost:5173/ erreichbar.

## Befehle

| Befehl              | Wofür                                        |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | Entwicklungsserver                           |
| `npm run build`     | Typprüfung und Produktions-Build             |
| `npm run test:unit` | Unit-Tests mit Vitest (läuft im Watch-Modus) |
| `npm run lint`      | ESLint und Oxlint                            |
| `npm run format`    | Code formatieren mit Prettier                |

Bei jedem Push und Pull Request auf `main` laufen Lint, Tests und Build automatisch mit GitHub Actions (`.github/workflows/ci.yml`).

## Tests und Abdeckung

`npm run coverage` führt alle Tests aus und zeigt die Abdeckung. Die Musterseite `/design` und `main.ts` zählen nicht mit.

Stand 17.12.2026: 203 Tests, 93 % der Zeilen und 89 % der Verzweigungen abgedeckt.

## Aufbau

- `src/views/`: eine Datei je Seite (Training, Live, Pläne, Fortschritt, Übungen, Einstellungen, Anmeldung)
- `src/components/`: Bausteine wie Formular, Liste, Diagramm, Ring und Dialoge
- `src/composables/`: Logik ohne Oberfläche (Entwurf, Live-Training, Pausentimer, Filter)
- `src/api/`: alle Aufrufe ans Backend, gemeinsam über `http.ts`
- `src/stores/`: Pinia für das, was mehrere Seiten brauchen
- `src/auth/okta.ts`: Anmeldung; alle Zugriffe auf das Okta-SDK laufen hier
- `src/router/index.ts`: Routen; ein Guard schickt nicht angemeldete Nutzer zu `/login`
- `src/theme/palette.ts`: alle Farben, mit Kontrast-Test
