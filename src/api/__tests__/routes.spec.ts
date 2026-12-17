// Jede API-Funktion ruft die richtige Route mit der richtigen Methode auf.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { apiRequest } from '../http'
import { createExercise, deleteExercise, deleteGoal, fetchExercises, saveGoal } from '../exercises'
import { createPlanFromWorkout, deletePlan, fetchPlans, savePlan, startPlan } from '../plans'
import { fetchRecommendation } from '../recommendations'
import { deleteMyData, fetchSettings, saveSettings } from '../settings'
import { fetchE1rm, fetchFrequency, fetchSummary, fetchVolume } from '../stats'
import { createWorkout, deleteWorkout, fetchWorkouts, updateWorkout } from '../workouts'

vi.mock('../http', () => ({ apiRequest: vi.fn<() => Promise<unknown>>() }))

const input = { date: '2026-12-17', note: null, sets: [] }
const items = [{ exerciseId: 1, sets: 3 }]

const cases: [string, () => Promise<unknown>, unknown[]][] = [
  ['Übungen laden', () => fetchExercises(), ['/exercises']],
  [
    'Übung anlegen',
    () => createExercise('A', 'LEGS'),
    ['/exercises', 'POST', { name: 'A', category: 'LEGS' }],
  ],
  ['Übung löschen', () => deleteExercise(4), ['/exercises/4', 'DELETE']],
  [
    'Bereich speichern',
    () => saveGoal(4, 5, 8),
    ['/exercises/4/goal', 'PUT', { repsMin: 5, repsMax: 8 }],
  ],
  ['Bereich löschen', () => deleteGoal(4), ['/exercises/4/goal', 'DELETE']],
  ['Empfehlung', () => fetchRecommendation(4), ['/exercises/4/recommendation']],
  ['Pläne laden', () => fetchPlans(), ['/plans']],
  ['Plan anlegen', () => savePlan(null, 'A', items), ['/plans', 'POST', { name: 'A', items }]],
  ['Plan ändern', () => savePlan(7, 'A', items), ['/plans/7', 'PUT', { name: 'A', items }]],
  [
    'Plan aus Training',
    () => createPlanFromWorkout(3, 'A'),
    ['/plans/from-workout/3', 'POST', { name: 'A' }],
  ],
  ['Plan löschen', () => deletePlan(7), ['/plans/7', 'DELETE']],
  ['Plan starten', () => startPlan(7), ['/plans/7/start']],
  ['Einstellungen laden', () => fetchSettings(), ['/me/settings']],
  ['Wochenziel speichern', () => saveSettings(4), ['/me/settings', 'PUT', { weeklyGoal: 4 }]],
  ['Daten löschen', () => deleteMyData(), ['/me/data', 'DELETE']],
  ['Trainings laden', () => fetchWorkouts(), ['/workouts']],
  ['Training anlegen', () => createWorkout(input), ['/workouts', 'POST', input]],
  ['Training ändern', () => updateWorkout(2, input), ['/workouts/2', 'PUT', input]],
  ['Training löschen', () => deleteWorkout(2), ['/workouts/2', 'DELETE']],
]

const called = () => vi.mocked(apiRequest).mock.lastCall!

describe('API-Routen', () => {
  beforeEach(() => {
    vi.mocked(apiRequest).mockReset()
    vi.mocked(apiRequest).mockResolvedValue({ json: async () => ({}) } as Response)
  })

  it.each(cases)('%s', async (_name, call, expected) => {
    await call()
    expect(called()).toEqual(expected)
  })

  it('hängt bei den Auswertungen Zeitraum und Übung an', async () => {
    await fetchVolume(4, 1)
    expect(called()[0]).toBe('/stats/volume?weeks=4&exerciseId=1')
    await fetchFrequency(12)
    expect(called()[0]).toBe('/stats/frequency?weeks=12')
    await fetchE1rm(1, 0)
    expect(called()[0]).toContain('/stats/e1rm?')
    expect(called()[0]).toContain('exerciseId=1')
    await fetchSummary()
    expect(called()[0]).toBe('/stats/summary')
    await fetchSummary(2)
    expect(called()[0]).toBe('/stats/summary?exerciseId=2')
  })
})
