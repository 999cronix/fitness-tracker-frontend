// Die Empfehlung des Backends für das nächste Training einer Übung.
import { apiRequest } from './http'
import type { Recommendation } from '@/types/workout'

export async function fetchRecommendation(exerciseId: number): Promise<Recommendation> {
  const response = await apiRequest(`/exercises/${exerciseId}/recommendation`)
  return response.json()
}
