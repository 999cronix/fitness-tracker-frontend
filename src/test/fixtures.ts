// Beispieldaten für die Tests, so wie das Backend sie liefern würde.
import type { Exercise, Workout } from '@/types/workout'

export const exercises: Exercise[] = [
  { id: 1, name: 'Bankdrücken', category: 'CHEST', custom: false },
  { id: 2, name: 'Kniebeugen', category: 'LEGS', custom: false },
]

export function workout(id: number, date: string, overrides: Partial<Workout> = {}): Workout {
  return {
    id,
    date,
    note: null,
    sets: [
      {
        id: id * 10,
        setNumber: 1,
        exerciseId: 1,
        exerciseName: 'Bankdrücken',
        weightKg: 60,
        reps: 8,
      },
    ],
    ...overrides,
  }
}

// Baut eine gemockte fetch-Antwort mit Status und JSON-Inhalt.
export function jsonResponse(status: number, body?: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body }
}
