// Auswertungen des Backends. weeks: 4, 12, 26 oder 0 für alles.
import { apiRequest } from './http'

export interface WeekVolume {
  weekStart: string
  volumeKg: number
}

export interface WeekWorkouts {
  weekStart: string
  workouts: number
}

export interface E1rmPoint {
  date: string
  e1rmKg: number
  weightKg: number
  reps: number
}

export interface Summary {
  workoutsThisWeek: number
  weeklyGoal: number
  volumeThisWeekKg: number
  volumeAvg4WeeksKg: number
  setsThisWeek: number
  bestE1rmKg: number | null
}

const filter = (exerciseId?: number) => (exerciseId ? `&exerciseId=${exerciseId}` : '')

export async function fetchVolume(weeks: number, exerciseId?: number): Promise<WeekVolume[]> {
  const response = await apiRequest(`/stats/volume?weeks=${weeks}${filter(exerciseId)}`)
  return (await response.json()).weeks
}

export async function fetchFrequency(weeks: number): Promise<WeekWorkouts[]> {
  const response = await apiRequest(`/stats/frequency?weeks=${weeks}`)
  return (await response.json()).weeks
}

export async function fetchE1rm(exerciseId: number, weeks: number): Promise<E1rmPoint[]> {
  const response = await apiRequest(`/stats/e1rm?exerciseId=${exerciseId}&weeks=${weeks}`)
  return (await response.json()).points
}

export async function fetchSummary(exerciseId?: number): Promise<Summary> {
  const query = exerciseId ? `?exerciseId=${exerciseId}` : ''
  const response = await apiRequest(`/stats/summary${query}`)
  return response.json()
}
