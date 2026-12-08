<script setup lang="ts">
// Startseite der App (Route "/"), nur für angemeldete Nutzer.
// Lädt die eigenen Trainings und den Übungskatalog vom Backend und zeigt Formular und Liste.
import { ref, onMounted } from 'vue'
import WorkoutList from '@/components/WorkoutList.vue'
import WorkoutForm from '@/components/WorkoutForm.vue'
import { deleteWorkout, fetchWorkouts } from '@/api/workouts'
import { fetchExercises } from '@/api/exercises'
import { getUserName, signOut } from '@/auth/okta'
import type { Exercise, Workout } from '@/types/workout'

// ref macht den Wert reaktiv: Ändert sich der Wert, aktualisiert sich die Ansicht automatisch.
const workouts = ref<Workout[]>([])
const exercises = ref<Exercise[]>([])
const userName = ref<string | null>(null)
// Solange true ist, zeigt die Seite "Lade Trainings...".
const loading = ref(true)
// Fehlermeldung, falls das Laden fehlschlägt. Sonst null.
const error = ref<string | null>(null)
// Eigene Fehlermeldung fürs Löschen, damit die Liste sichtbar bleibt.
const deleteError = ref<string | null>(null)
// Die Einheit, die gerade im Formular bearbeitet wird. null bedeutet: Formular legt ein neues Training an.
const editing = ref<Workout | null>(null)

// onMounted läuft, sobald die Seite angezeigt wird. Trainings und Übungen laden gleichzeitig (Promise.all).
onMounted(async () => {
  // Der Name ist nur Anzeige. Klappt das nicht, geht es trotzdem weiter.
  getUserName()
    .then((name) => (userName.value = name))
    .catch(() => (userName.value = null))
  try {
    const [loadedWorkouts, loadedExercises] = await Promise.all([fetchWorkouts(), fetchExercises()])
    workouts.value = loadedWorkouts
    exercises.value = loadedExercises
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
  } finally {
    loading.value = false
  }
})

// Sortiert wie das Backend: neuestes Datum zuerst, bei gleichem Datum die zuletzt angelegte Einheit.
function sortNewestFirst(list: Workout[]): Workout[] {
  return [...list].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
}

function onCreated(workout: Workout) {
  workouts.value = sortNewestFirst([workout, ...workouts.value])
}

function onUpdated(workout: Workout) {
  workouts.value = sortNewestFirst(workouts.value.map((w) => (w.id === workout.id ? workout : w)))
  editing.value = null
}

function onEdit(id: number) {
  editing.value = workouts.value.find((w) => w.id === id) ?? null
  // Das Formular steht oben. Ohne Scrollen sähe man nach dem Klick nichts passieren.
  window.scrollTo?.({ top: 0, behavior: 'smooth' })
}

// Erst im Backend löschen, dann aus der angezeigten Liste entfernen.
async function onDelete(id: number) {
  deleteError.value = null
  try {
    await deleteWorkout(id)
    workouts.value = workouts.value.filter((w) => w.id !== id)
    if (editing.value?.id === id) {
      editing.value = null
    }
  } catch (err) {
    deleteError.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
  }
}
</script>

<template>
  <header class="app-header">
    <h1>Fitness-Tracker</h1>
    <span v-if="userName">Angemeldet als {{ userName }}</span>
    <button type="button" @click="signOut">Abmelden</button>
  </header>

  <!-- Das Formular erscheint erst nach dem Laden, weil es die Übungen für das Auswahlfeld braucht. -->
  <!-- :key startet das Formular neu, wenn eine andere Einheit bearbeitet wird oder das Bearbeiten endet. -->
  <WorkoutForm
    v-if="!loading && !error"
    :key="editing?.id ?? 'neu'"
    :exercises="exercises"
    :workout="editing"
    @created="onCreated"
    @updated="onUpdated"
    @cancel="editing = null"
  />
  <!-- Eigene Zeile vor der v-if-Kette, damit v-else unten weiter zur Kette gehört. -->
  <p v-if="deleteError" role="alert">Fehler beim Löschen: {{ deleteError }}</p>
  <p v-if="loading">Lade Trainings...</p>
  <p v-else-if="error" role="alert">Fehler beim Laden: {{ error }}</p>
  <p v-else-if="workouts.length === 0">Noch keine Trainings.</p>
  <WorkoutList v-else :workouts="workouts" @edit="onEdit" @delete="onDelete" />
</template>
