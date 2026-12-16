// Tests für Gruppierung, Volumen, Suche, Filter, Sortierung und "Mehr laden".
import { describe, it, expect } from 'vitest'
import { nextTick, ref } from 'vue'
import { groupSets, volume, useWorkoutFilters, PAGE_SIZE } from '../workoutList'
import { workout } from '@/test/fixtures'
import type { WorkoutSet } from '@/types/workout'

const set = (id: number, exerciseId: number, weightKg: number, reps: number): WorkoutSet => ({
  id,
  setNumber: id,
  exerciseId,
  exerciseName: exerciseId === 1 ? 'Bankdrücken' : 'Kniebeugen',
  weightKg,
  reps,
})

describe('groupSets und volume', () => {
  it('fasst die Sätze je Übung zusammen, in der Reihenfolge des ersten Auftretens', () => {
    const groups = groupSets([set(1, 2, 100, 5), set(2, 1, 60, 8), set(3, 2, 100, 4)])
    expect(groups.map((g) => [g.name, g.sets.length])).toEqual([
      ['Kniebeugen', 2],
      ['Bankdrücken', 1],
    ])
  })

  it('rechnet Gewicht mal Wiederholungen ohne Aufwärmsätze', () => {
    expect(volume([set(1, 1, 60, 10), { ...set(2, 1, 20, 10), warmup: true }])).toBe(600)
  })
})

describe('useWorkoutFilters', () => {
  const list = [
    workout(1, '2026-01-10', { note: 'Beintag', sets: [set(1, 2, 100, 5)] }),
    workout(2, '2026-11-30', { note: 'Push' }),
    workout(3, '2026-12-15'),
  ]
  const setup = (items = list) => useWorkoutFilters(ref(items), '2026-12-16')
  const ids = (filters: ReturnType<typeof setup>) => filters.shown.value.map((w) => w.id)

  it('zeigt standardmäßig die neuesten zuerst und kann umsortieren', () => {
    const filters = setup()
    expect(ids(filters)).toEqual([3, 2, 1])
    filters.oldestFirst.value = true
    expect(ids(filters)).toEqual([1, 2, 3])
  })

  it('sucht in Notiz und Übungsname', () => {
    const filters = setup()
    filters.search.value = ' push '
    expect(ids(filters)).toEqual([2])
    filters.search.value = 'knie'
    expect(ids(filters)).toEqual([1])
  })

  it('filtert nach Übung und Zeitraum', () => {
    const filters = setup()
    expect(filters.exerciseOptions.value.map((e) => e.name)).toEqual(['Bankdrücken', 'Kniebeugen'])
    filters.exerciseId.value = 1
    expect(ids(filters)).toEqual([3, 2])
    filters.days.value = 7
    expect(ids(filters)).toEqual([3])
  })

  it('zeigt erst 20 und lädt dann mehr; ein neuer Filter beginnt wieder vorn', async () => {
    const many = Array.from({ length: PAGE_SIZE + 5 }, (_, i) => workout(i + 1, '2026-12-01'))
    const filters = setup(many)
    expect(filters.shown.value).toHaveLength(PAGE_SIZE)
    expect(filters.hasMore.value).toBe(true)

    filters.showMore()
    expect(filters.shown.value).toHaveLength(PAGE_SIZE + 5)
    expect(filters.hasMore.value).toBe(false)

    filters.search.value = 'bank'
    await nextTick()
    expect(filters.shown.value).toHaveLength(PAGE_SIZE)
  })
})
