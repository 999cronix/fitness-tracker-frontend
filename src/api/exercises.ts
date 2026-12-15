// Aufrufe an die Route /exercises des Backends.
import { apiRequest } from './http'
import type { Exercise } from '@/types/workout'

// Lädt Standardübungen und eigene Übungen (alphabetisch) per GET /exercises.
export async function fetchExercises(): Promise<Exercise[]> {
  const response = await apiRequest('/exercises')
  return response.json()
}
