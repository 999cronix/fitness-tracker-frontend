// Typen für die Daten, die zwischen Frontend und Backend hin- und hergehen.

// Muskelgruppe einer Übung, so wie das Backend sie schickt.
export type ExerciseCategory =
  'CHEST' | 'BACK' | 'LEGS' | 'SHOULDERS' | 'ARMS' | 'CORE' | 'FULL_BODY' | 'OTHER'

// Eine Übung aus dem Katalog. custom ist true bei einer eigenen Übung, false bei einer Standardübung.
export interface Exercise {
  id: number
  name: string
  category: ExerciseCategory
  custom: boolean
  // Wiederholungsbereich des Nutzers; fehlt, solange das Backend ihn noch nicht schickt
  repsMin?: number
  repsMax?: number
  goalCustom?: boolean
}

// Ein Satz innerhalb einer Trainingseinheit, wie ihn das Backend liefert.
export interface WorkoutSet {
  id: number
  // Reihenfolge in der Einheit, beginnt bei 1
  setNumber: number
  exerciseId: number
  exerciseName: string
  weightKg: number
  reps: number
  // Aufwärmsatz; fehlt, solange das Backend das Feld noch nicht schickt
  warmup?: boolean
}

// Eine Trainingseinheit an einem Tag mit ihren Sätzen.
export interface Workout {
  id: number
  // Datum im ISO-Format, z.B. "2026-10-05"
  date: string
  note?: string | null
  sets: WorkoutSet[]
}

// Ein Satz, den wir ans Backend schicken. id und setNumber vergibt das Backend.
export interface WorkoutSetInput {
  exerciseId: number
  weightKg: number
  reps: number
  // nur mitschicken, wenn es ein Aufwärmsatz ist
  warmup?: boolean
}

// Eine Einheit zum Anlegen (POST) oder Bearbeiten (PUT).
export interface WorkoutInput {
  date: string
  note: string | null
  sets: WorkoutSetInput[]
}

// Ergebnis der Formel. Ohne Verlauf (NO_DATA) sind Gewicht, Wiederholungen und Datum null.
export interface Recommendation {
  action: 'INCREASE_WEIGHT' | 'INCREASE_REPS' | 'HOLD' | 'DECREASE' | 'NO_DATA' | 'AFTER_BREAK'
  weightKg: number | null
  targetReps: number | null
  repsMin: number
  repsMax: number
  reason: string
  basedOnDate: string | null
}
