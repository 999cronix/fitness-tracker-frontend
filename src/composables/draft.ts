// Entwurf eines neuen Trainings im Browser, getrennt je Nutzer. Fehler beim Speichern sind egal.
export interface DraftSet {
  exerciseId: number | ''
  weight: string
  reps: string
  warmup?: boolean
}

export interface Draft {
  date: string
  note: string
  sets: DraftSet[]
}

const key = (userId: string) => `fitness-draft:${userId}`

function isDraft(value: unknown): value is Draft {
  const draft = value as Draft | null
  return (
    typeof draft?.date === 'string' &&
    typeof draft.note === 'string' &&
    Array.isArray(draft.sets) &&
    draft.sets.length > 0 &&
    draft.sets.every((s) => typeof s?.weight === 'string' && typeof s.reps === 'string')
  )
}

export function loadDraft(userId: string): Draft | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key(userId)) ?? 'null')
    return isDraft(value) ? value : null
  } catch {
    return null
  }
}

export function saveDraft(userId: string, draft: Draft): void {
  try {
    localStorage.setItem(key(userId), JSON.stringify(draft))
  } catch {
    // Ohne Speicher gibt es eben keinen Entwurf.
  }
}

export function clearDraft(userId: string): void {
  try {
    localStorage.removeItem(key(userId))
  } catch {
    // siehe oben
  }
}
