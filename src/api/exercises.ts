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
