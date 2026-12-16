// Aufrufe an die Route /exercises des Backends.
import { apiRequest } from './http'
import type { Exercise, ExerciseCategory } from '@/types/workout'

// Lädt Standardübungen und eigene Übungen (alphabetisch) per GET /exercises.
export async function fetchExercises(): Promise<Exercise[]> {
  const response = await apiRequest('/exercises')
  return response.json()
}

// Legt eine eigene Übung an (POST /exercises). Antwort: die gespeicherte Übung.
export async function createExercise(name: string, category: ExerciseCategory): Promise<Exercise> {
  const response = await apiRequest('/exercises', 'POST', { name, category })
  return response.json()
}

// Löscht eine eigene Übung (DELETE /exercises/{id}).
export async function deleteExercise(id: number): Promise<void> {
  await apiRequest(`/exercises/${id}`, 'DELETE')
}

export interface Goal {
  repsMin: number
  repsMax: number
  custom: boolean
}

// Speichert den eigenen Wiederholungsbereich (PUT /exercises/{id}/goal).
export async function saveGoal(id: number, repsMin: number, repsMax: number): Promise<Goal> {
  const response = await apiRequest(`/exercises/${id}/goal`, 'PUT', { repsMin, repsMax })
  return response.json()
}

// Löscht den eigenen Bereich, danach gilt wieder der Standard.
export async function deleteGoal(id: number): Promise<void> {
  await apiRequest(`/exercises/${id}/goal`, 'DELETE')
}
