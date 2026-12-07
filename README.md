# Fitness-Tracker Frontend

Das Frontend für unseren Fitness-Tracker, gebaut mit Vue 3 und TypeScript. Man kann Trainingseinträge (Übung, Gewicht, Wiederholungen, Datum) anlegen, sieht sie als Liste und kann sie wieder löschen.

Projekt im Modul Webtechnologien (Prof. Dr. Arif Wider, Übungsgruppe 1, HTW Berlin).

## Team

- [999cronix](https://github.com/999cronix)
- [JustinM27](https://github.com/JustinM27)

## Online

- Frontend: https://fitness-tracker-frontend-otf9.onrender.com
- Backend-API: https://fitness-tracker-backend-3hpk.onrender.com/workouts

Beide laufen auf Render. Das Backend speichert die Einträge in einer PostgreSQL-Datenbank auf Render.

## Backend

Das Spring-Boot-Backend liegt in einem eigenen Repo: https://github.com/999cronix/fitness-tracker

Das Frontend ruft `GET /workouts` auf und zeigt die Einträge als Liste an. Das Formular schickt neue Einträge per `POST /workouts` als JSON an das Backend. Dort werden sie geprüft und in der Datenbank gespeichert. Der Button „Löschen“ an einem Eintrag schickt `DELETE /workouts/{id}`; erst wenn das Backend zustimmt, verschwindet der Eintrag aus der Liste. Schlägt das Löschen fehl, erscheint eine Fehlermeldung und die Liste bleibt unverändert.

Die Adresse des Backends kommt aus der Umgebungsvariable `VITE_API_URL`. Ohne diese Variable wird `http://localhost:8080` benutzt. Lokal muss das Backend laufen, im Repo `fitness-tracker` mit `./gradlew bootRun`. Eine andere Adresse setzt man z.B. in einer Datei `.env.local` im Frontend-Ordner: `VITE_API_URL=http://...`.

## Starten

Voraussetzungen: Node.js (24.x empfohlen), npm und git.

```sh
git clone https://github.com/999cronix/fitness-tracker-frontend.git
cd fitness-tracker-frontend
npm install
npm run dev
```

Danach ist die App unter http://localhost:5173/ erreichbar.

## Befehle

| Befehl              | Wofür                                    |
| ------------------- | ---------------------------------------- |
| `npm run dev`       | Entwicklungsserver                       |
| `npm run build`     | Typprüfung und Produktions-Build         |
| `npm run test:unit` | Unit-Tests mit Vitest (läuft im Watch-Modus) |
| `npm run lint`      | ESLint und Oxlint                        |
| `npm run format`    | Code formatieren mit Prettier            |

## Aufbau

- `src/types/WorkoutEntry.ts`: Typ für einen Eintrag (`id`, `date`, `exercise`, `weightKg`, `reps`)
- `src/components/WorkoutList.vue`: bekommt die Einträge als Prop `entries`, zeigt sie mit `v-for` an und reicht das Ereignis `delete` an die Startseite weiter
- `src/components/WorkoutItem.vue`: eine Zeile in der Liste mit Button „Löschen“, meldet die `id` per Ereignis `delete`
- `src/components/WorkoutForm.vue`: Formular zum Anlegen eines Eintrags, schickt `POST /workouts` und meldet den gespeicherten Eintrag an die Startseite
- `src/views/HomeView.vue`: Startseite, lädt die Einträge per `GET /workouts`, zeigt Formular und Liste, fügt neue Einträge oben ein und entfernt gelöschte Einträge
- `src/api/workouts.ts`: die `fetch`-Aufrufe ans Backend (`fetchWorkouts`, `createWorkout`, `deleteWorkout`)
- `src/App.vue`: Rahmen der App, zeigt die Seiten über den Router an

## Geplant

- Milestone 3 (erledigt): Daten per `GET /workouts` vom Backend laden, Deployment auf Render
- Milestone 4 (erledigt): Datenbank und `POST`-Route, Formular zum Anlegen neuer Einträge
- Erledigt: Einträge per `DELETE /workouts/{id}` löschen
- Finalabgabe: Frontend- und Backend-Tests mit GitHub Actions, Design, weitere Funktionen
