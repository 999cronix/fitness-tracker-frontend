// Logik der Trainingsliste: Sätze gruppieren, Volumen rechnen, suchen, filtern, sortieren, nachladen.
// Alles passiert im Browser; das Backend wird dafür nicht erneut gefragt.
import { computed, ref, watch, type Ref } from 'vue'
import type { Workout, WorkoutSet } from '@/types/workout'

export const PAGE_SIZE = 20

export interface SetGroup {
  exerciseId: number
  name: string
  sets: WorkoutSet[]
}

export function groupSets(sets: WorkoutSet[]): SetGroup[] {
  const groups = new Map<number, SetGroup>()
  for (const set of sets) {
    const group = groups.get(set.exerciseId) ?? {
      exerciseId: set.exerciseId,
      name: set.exerciseName,
      sets: [],
    }
    group.sets.push(set)
    groups.set(set.exerciseId, group)
  }
  return [...groups.values()]
}

// Gewicht mal Wiederholungen der Arbeitssätze
export function volume(sets: WorkoutSet[]): number {
  return sets.filter((s) => !s.warmup).reduce((sum, s) => sum + s.weightKg * s.reps, 0)
}

// Datum "days" Tage vor today, als YYYY-MM-DD
function daysBefore(today: string, days: number): string {
  const date = new Date(`${today}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() - days)
  return date.toISOString().slice(0, 10)
}

export function useWorkoutFilters(workouts: Ref<Workout[]>, today: string) {
  const search = ref('')
  const exerciseId = ref<number | ''>('')
  // 0 bedeutet: alle Trainings
  const days = ref(0)
  const oldestFirst = ref(false)
  const limit = ref(PAGE_SIZE)

  // Nur Übungen, die wirklich vorkommen
  const exerciseOptions = computed(() => {
    const names = new Map<number, string>()
    for (const workout of workouts.value) {
      for (const set of workout.sets) names.set(set.exerciseId, set.exerciseName)
    }
    return [...names]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'de'))
  })

  const matches = computed(() => {
    const text = search.value.trim().toLocaleLowerCase('de')
    const from = days.value ? daysBefore(today, days.value) : ''
    return workouts.value
      .filter(
        (w) =>
          w.date >= from &&
          (exerciseId.value === '' || w.sets.some((s) => s.exerciseId === exerciseId.value)) &&
          [w.note ?? '', ...w.sets.map((s) => s.exerciseName)].some((value) =>
            value.toLocaleLowerCase('de').includes(text),
          ),
      )
      .sort((a, b) => {
        const newestFirst = b.date.localeCompare(a.date) || b.id - a.id
        return oldestFirst.value ? -newestFirst : newestFirst
      })
  })

  const shown = computed(() => matches.value.slice(0, limit.value))
  const hasMore = computed(() => matches.value.length > limit.value)

  function showMore() {
    limit.value += PAGE_SIZE
  }

  watch([search, exerciseId, days, oldestFirst], () => (limit.value = PAGE_SIZE))

  return { search, exerciseId, days, oldestFirst, exerciseOptions, shown, hasMore, showMore }
}
