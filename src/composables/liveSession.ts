// Ein laufendes Live-Training. Jede Änderung wird sofort im Browser gesichert.
import { computed, ref, watch } from 'vue'
import { formatNumber, parseNumber } from './numbers'
import type { PlanDraft } from '@/api/plans'
import type { WorkoutInput } from '@/types/workout'

export interface LiveSet {
  key: number
  exerciseId: number
  exerciseName: string
  // Zahlen bleiben Text, bis gespeichert wird.
  weight: string
  reps: string
  warmup: boolean
  done: boolean
}

interface Saved {
  startedAt: number
  currentKey: number | null
  restEndsAt: number | null
  sets: LiveSet[]
}

// Grenze wie im Backend
export const MAX_SETS = 50

const storageKey = (userId: string) => `fitness-live:v1:${userId}`

function load(userId: string): Saved | null {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey(userId)) ?? 'null') as Saved | null
    return typeof value?.startedAt === 'number' && Array.isArray(value.sets) ? value : null
  } catch {
    return null
  }
}

export function clearLiveSession(userId: string): void {
  try {
    localStorage.removeItem(storageKey(userId))
  } catch {
    // Ohne Speicher gibt es nichts zu löschen.
  }
}

export const hasLiveSession = (userId: string) => (load(userId)?.sets.length ?? 0) > 0

export function isValidSet(set: LiveSet): boolean {
  const weight = parseNumber(set.weight)
  const reps = parseNumber(set.reps)
  if (weight === null || reps === null) return false
  return weight <= 1000 && Number.isInteger(reps) && reps >= 1 && reps <= 1000
}

function fromPlan(plan: PlanDraft): LiveSet[] {
  return plan.sets.slice(0, MAX_SETS).map((s, index) => ({
    key: index + 1,
    exerciseId: s.exerciseId,
    exerciseName: s.exerciseName,
    weight: s.weightKg === null ? '' : formatNumber(s.weightKg),
    reps: s.reps === null ? '' : String(s.reps),
    warmup: s.warmup,
    done: false,
  }))
}

// Mit "plan" beginnt ein neues Training, ohne wird das gesicherte fortgesetzt.
export function useLiveSession(userId: string, plan: PlanDraft | null) {
  const saved = plan ? null : load(userId)
  const startedAt = saved?.startedAt ?? Date.now()
  const sets = ref<LiveSet[]>(saved?.sets ?? (plan ? fromPlan(plan) : []))
  const currentKey = ref<number | null>(saved?.currentKey ?? sets.value[0]?.key ?? null)
  const restEndsAt = ref<number | null>(saved?.restEndsAt ?? null)
  let nextKey = Math.max(0, ...sets.value.map((s) => s.key))
  let discarded = false

  const current = computed(() => sets.value.find((s) => s.key === currentKey.value) ?? null)

  function keep() {
    if (discarded) return
    const value: Saved = {
      startedAt,
      currentKey: currentKey.value,
      restEndsAt: restEndsAt.value,
      sets: sets.value,
    }
    try {
      localStorage.setItem(storageKey(userId), JSON.stringify(value))
    } catch {
      // Ohne Speicher überlebt das Training das Neuladen nicht.
    }
  }

  watch([sets, currentKey, restEndsAt], keep, { deep: true })
  keep()

  // Hakt den aktuellen Satz ab und geht zum nächsten offenen. false, wenn Werte fehlen.
  function complete(): boolean {
    const set = current.value
    if (!set || !isValidSet(set)) return false
    set.done = true
    const next = sets.value.find((s) => !s.done)
    if (next) {
      // Ohne Empfehlung gilt der letzte Satz derselben Übung.
      if (next.exerciseId === set.exerciseId) {
        next.weight ||= set.weight
        next.reps ||= set.reps
      }
      currentKey.value = next.key
    }
    keep()
    return true
  }

  function add(exerciseId: number, exerciseName: string, weight: string, reps: string) {
    if (sets.value.length >= MAX_SETS) return
    nextKey += 1
    const set = { key: nextKey, exerciseId, exerciseName, weight, reps, warmup: false, done: false }
    const last = sets.value.map((s) => s.exerciseId).lastIndexOf(exerciseId)
    sets.value.splice(last === -1 ? sets.value.length : last + 1, 0, set)
    currentKey.value = set.key
  }

  // Noch ein Satz der aktuellen Übung
  function addSet() {
    const set = current.value
    if (set) add(set.exerciseId, set.exerciseName, set.weight, set.reps)
  }

  // Zu einer Übung wechseln; kommt sie noch nicht vor, bekommt sie ihren ersten Satz.
  function addExercise(exerciseId: number, exerciseName: string) {
    const existing =
      sets.value.find((s) => s.exerciseId === exerciseId && !s.done) ??
      sets.value.find((s) => s.exerciseId === exerciseId)
    if (existing) currentKey.value = existing.key
    else add(exerciseId, exerciseName, '', '')
  }

  function removeCurrent() {
    const index = sets.value.findIndex((s) => s.key === currentKey.value)
    if (index === -1) return
    sets.value.splice(index, 1)
    currentKey.value = (sets.value[index] ?? sets.value[index - 1])?.key ?? null
  }

  // Die abgeschlossenen Sätze als normales Training; null, wenn es keinen gibt.
  function toInput(date: string): WorkoutInput | null {
    const done = sets.value.filter((s) => s.done && isValidSet(s))
    if (done.length === 0) return null
    return {
      date,
      note: null,
      sets: done.map((s) => ({
        exerciseId: s.exerciseId,
        weightKg: parseNumber(s.weight)!,
        reps: parseNumber(s.reps)!,
        ...(s.warmup && { warmup: true }),
      })),
    }
  }

  function discard() {
    discarded = true
    try {
      localStorage.removeItem(storageKey(userId))
    } catch {
      // siehe oben
    }
  }

  return {
    startedAt,
    sets,
    currentKey,
    current,
    restEndsAt,
    complete,
    addSet,
    addExercise,
    removeCurrent,
    toInput,
    discard,
  }
}
