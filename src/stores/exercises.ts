// Übungskatalog: Standardübungen und eigene Übungen des angemeldeten Nutzers.
import { ref } from 'vue'
import { defineStore } from 'pinia'
import { createExercise, deleteExercise, fetchExercises } from '@/api/exercises'
import type { Exercise, ExerciseCategory } from '@/types/workout'

export const useExercisesStore = defineStore('exercises', () => {
  const exercises = ref<Exercise[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const byName = (a: Exercise, b: Exercise) => a.name.localeCompare(b.name, 'de')

  async function load() {
    loading.value = true
    error.value = null
    try {
      exercises.value = [...(await fetchExercises())].sort(byName)
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
    } finally {
      loading.value = false
    }
  }

  async function add(name: string, category: ExerciseCategory) {
    const created = await createExercise(name, category)
    exercises.value = [...exercises.value, created].sort(byName)
    return created
  }

  async function remove(id: number) {
    await deleteExercise(id)
    exercises.value = exercises.value.filter((e) => e.id !== id)
  }

  return { exercises, loading, error, load, add, remove }
})
