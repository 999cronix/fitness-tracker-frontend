# Fitness-Tracker Frontend

[![CI](https://github.com/999cronix/fitness-tracker-frontend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/999cronix/fitness-tracker-frontend/actions/workflows/ci.yml)

Das Frontend für unseren Fitness-Tracker, gebaut mit Vue 3 und TypeScript. Nach der Anmeldung mit Okta trägt man Trainingseinheiten mit mehreren Sätzen ein (Übung aus dem Katalog, Gewicht, Wiederholungen), sieht sie als Liste und kann sie bearbeiten und löschen. Jeder Nutzer sieht nur seine eigenen Trainings.

Projekt im Modul Webtechnologien (Prof. Dr. Arif Wider, Übungsgruppe 1, HTW Berlin).

## Team

- [999cronix](https://github.com/999cronix)
- [JustinM27](https://github.com/JustinM27)

## Online

- Frontend: https://fitness-tracker-frontend-otf9.onrender.com
- Backend-API: https://fitness-tracker-backend-3hpk.onrender.com

Beide laufen auf Render. Das Backend speichert die Daten in einer PostgreSQL-Datenbank auf Render.

## Backend

Das Spring-Boot-Backend liegt in einem eigenen Repo: https://github.com/999cronix/fitness-tracker. Dort steht auch die vollständige API.

Das Frontend nutzt:

| Aufruf | Wofür |
|---|---|
| `GET /workouts` | eigene Trainings mit Sätzen laden, neueste zuerst |
| `POST /workouts` | neues Training anlegen |
| `PUT /workouts/{id}` | Training bearbeiten (Datum, Notiz und alle Sätze werden ersetzt) |
| `DELETE /workouts/{id}` | Training löschen; es verschwindet erst aus der Liste, wenn das Backend zustimmt |
| `GET /exercises` | Übungen für das Auswahlfeld |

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

Stand 17.12.2026: 201 Tests, 93 % der Zeilen und 89 % der Verzweigungen abgedeckt.

## Aufbau

- `src/auth/okta.ts`: Anmeldung mit Okta (anmelden, abmelden, Token, Name). Alle Zugriffe auf das Okta-SDK laufen hier
- `src/router/index.ts`: Routen `/`, `/login` und `/login/callback`; ein Guard schickt nicht angemeldete Nutzer zu `/login`
- `src/api/http.ts`: gemeinsamer `fetch`-Aufruf mit Token und deutschen Fehlermeldungen
- `src/api/workouts.ts`, `src/api/exercises.ts`: die Aufrufe der einzelnen Routen
- `src/types/workout.ts`: Typen `Workout`, `WorkoutSet`, `Exercise` und die Eingabetypen
- `src/views/HomeView.vue`: Startseite; lädt Trainings und Übungen, zeigt Formular und Liste, steuert Bearbeiten und Löschen
- `src/views/LoginView.vue`, `src/views/LoginCallbackView.vue`: Anmeldung
- `src/components/WorkoutForm.vue`: Formular mit beliebig vielen Sätzen (bis 50); legt an oder bearbeitet
- `src/components/WorkoutList.vue`, `src/components/WorkoutItem.vue`: Liste der Trainings mit Buttons „Bearbeiten“ und „Löschen“
- `src/test/fixtures.ts`: Beispieldaten für die Tests

## Geplant

- Milestone 3 (erledigt): Daten per `GET /workouts` vom Backend laden, Deployment auf Render
- Milestone 4 (erledigt): Datenbank und `POST`-Route, Formular zum Anlegen neuer Einträge
- Erledigt: Löschen, GitHub Actions
- Erledigt (Branch `feature/accounts-datenmodell`): Anmeldung mit Okta, Trainings mit mehreren Sätzen, Bearbeiten, Übungsauswahl
- Als Nächstes: eigene Übungen anlegen, Körpergewicht, Cardio, Dashboard, Design
