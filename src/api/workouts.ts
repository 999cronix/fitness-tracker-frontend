// Aufrufe an die Routen /workouts des Backends. Das Token hängt apiRequest automatisch an.
import { apiRequest } from './http'
import type { Workout, WorkoutInput } from '@/types/workout'

// Lädt die eigenen Einheiten (neueste zuerst) per GET /workouts.
export async function fetchWorkouts(): Promise<Workout[]> {
  const response = await apiRequest('/workouts')
  return response.json()
}

// Legt eine Einheit per POST /workouts an. Antwort: die gespeicherte Einheit mit ids (Status 201).
export async function createWorkout(input: WorkoutInput): Promise<Workout> {
  const response = await apiRequest('/workouts', 'POST', input)
  return response.json()
}

// Ersetzt Datum, Notiz und alle Sätze einer Einheit per PUT /workouts/{id}.
export async function updateWorkout(id: number, input: WorkoutInput): Promise<Workout> {
  const response = await apiRequest(`/workouts/${id}`, 'PUT', input)
  return response.json()
}

// Löscht eine Einheit per DELETE /workouts/{id}. Antwort bei Erfolg: 204 ohne Inhalt.
export async function deleteWorkout(id: number): Promise<void> {
  await apiRequest(`/workouts/${id}`, 'DELETE')
}
