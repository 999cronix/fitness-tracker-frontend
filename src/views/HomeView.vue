<script setup lang="ts">
import { useRouter } from 'vue-router'
// Startseite der App (Route "/"), nur für angemeldete Nutzer.
// Lädt die eigenen Trainings und den Übungskatalog vom Backend und zeigt Formular und Liste.
import { ref, onMounted } from 'vue'
import WorkoutList from '@/components/WorkoutList.vue'
import WorkoutForm from '@/components/WorkoutForm.vue'
import WeekOverview from '@/components/WeekOverview.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import NameDialog from '@/components/NameDialog.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import { usePlanStartStore } from '@/stores/planStart'
import { useUiStore } from '@/stores/ui'
import { createPlanFromWorkout } from '@/api/plans'
import { deleteWorkout, fetchWorkouts } from '@/api/workouts'
import { fetchExercises } from '@/api/exercises'
import type { Exercise, Workout } from '@/types/workout'

// ref macht den Wert reaktiv: Ändert sich der Wert, aktualisiert sich die Ansicht automatisch.
const workouts = ref<Workout[]>([])
const exercises = ref<Exercise[]>([])
// Solange true ist, zeigt die Seite "Lade Trainings...".
const loading = ref(true)
// Fehlermeldung, falls das Laden fehlschlägt. Sonst null.
const error = ref<string | null>(null)
// Eigene Fehlermeldung fürs Löschen, damit die Liste sichtbar bleibt.
const deleteError = ref<string | null>(null)
// Die Einheit, die gerade im Formular bearbeitet wird. null bedeutet: Formular legt ein neues Training an.
const editing = ref<Workout | null>(null)

const ui = useUiStore()
const router = useRouter()
// Sätze eines gerade gestarteten Plans; nach dem Speichern oder Bearbeiten erledigt
const prefill = ref(usePlanStartStore().take())
// Training, aus dem gerade ein Plan gespeichert wird
const planSource = ref<number | null>(null)

async function savePlan(name: string) {
  const id = planSource.value
  if (id === null) return
  planSource.value = null
  deleteError.value = null
  planError.value = ''
  try {
    await createPlanFromWorkout(id, name)
    ui.notify(`Plan „${name}“ gespeichert.`)
  } catch (err) {
    planError.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
  }
}
const planError = ref('')
// Die Einheit, für die gerade nach dem Löschen gefragt wird
const deleteId = ref<number | null>(null)

// Trainings und Übungen laden gleichzeitig (Promise.all). Auch für "Erneut versuchen".
async function load() {
  loading.value = true
  error.value = null
  try {
    const [loadedWorkouts, loadedExercises] = await Promise.all([fetchWorkouts(), fetchExercises()])
    workouts.value = loadedWorkouts
    exercises.value = loadedExercises
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
  } finally {
    loading.value = false
  }
}

// onMounted läuft, sobald die Seite angezeigt wird.
onMounted(load)

function focusForm() {
  const field = document.getElementById('workout-date')
  field?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
  field?.focus({ preventScroll: true })
}

// Sortiert wie das Backend: neuestes Datum zuerst, bei gleichem Datum die zuletzt angelegte Einheit.
function sortNewestFirst(list: Workout[]): Workout[] {
  return [...list].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
}

// Im Formular angelegte Übung sofort in die Auswahl aufnehmen
function onExerciseCreated(exercise: Exercise) {
  exercises.value = [...exercises.value, exercise].sort((a, b) =>
    a.name.localeCompare(b.name, 'de'),
  )
}

function onCreated(workout: Workout) {
  prefill.value = null
  workouts.value = sortNewestFirst([workout, ...workouts.value])
}

function onUpdated(workout: Workout) {
  workouts.value = sortNewestFirst(workouts.value.map((w) => (w.id === workout.id ? workout : w)))
  editing.value = null
}

function onEdit(id: number) {
  prefill.value = null
  editing.value = workouts.value.find((w) => w.id === id) ?? null
  // Das Formular steht oben. Ohne Scrollen sähe man nach dem Klick nichts passieren.
  window.scrollTo?.({ top: 0, behavior: 'smooth' })
}

// Erst im Backend löschen, dann aus der angezeigten Liste entfernen.
async function confirmDelete() {
  const id = deleteId.value
  if (id === null) return
  deleteId.value = null
  deleteError.value = null
  try {
    await deleteWorkout(id)
    workouts.value = workouts.value.filter((w) => w.id !== id)
    if (editing.value?.id === id) {
      editing.value = null
    }
    ui.notify('Training gelöscht.')
  } catch (err) {
    deleteError.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
  }
}
</script>

<template>
  <WeekOverview v-if="!loading && !error" :version="workouts" />
  <v-btn
    v-if="!loading && !error"
    variant="outlined"
    block
    class="mb-4"
    @click="router.push('/training/live')"
  >
    Live-Modus
  </v-btn>
  <!-- Das Formular erscheint erst nach dem Laden, weil es die Übungen für das Auswahlfeld braucht. -->
  <!-- :key startet das Formular neu, wenn eine andere Einheit bearbeitet wird oder das Bearbeiten endet. -->
  <WorkoutForm
    v-if="!loading && !error"
    :key="editing?.id ?? 'neu'"
    :exercises="exercises"
    :workout="editing"
    :prefill="prefill"
    @created="onCreated"
    @updated="onUpdated"
    @exercise-created="onExerciseCreated"
    @cancel="editing = null"
  />
  <!-- Eigene Zeile vor der v-if-Kette, damit v-else unten weiter zur Kette gehört. -->
  <p v-if="deleteError" role="alert">Fehler beim Löschen: {{ deleteError }}</p>
  <p v-if="planError" role="alert">Plan nicht gespeichert: {{ planError }}</p>
  <LoadingState v-if="loading" text="Lade Trainings..." />
  <ErrorState v-else-if="error" :message="error" @retry="load" />
  <EmptyState
    v-else-if="workouts.length === 0"
    text="Noch keine Trainings."
    action="Erstes Training eintragen"
    @action="focusForm"
  />
  <WorkoutList
    v-else
    :workouts="workouts"
    @edit="onEdit"
    @delete="deleteId = $event"
    @save-plan="planSource = $event"
  />

  <!-- Am Handy immer erreichbar, auch wenn man weit unten in der Liste ist -->
  <div v-if="!loading && !error && !editing" class="start">
    <v-btn color="primary" size="large" block @click="focusForm">Training starten</v-btn>
  </div>

  <NameDialog
    :model-value="planSource !== null"
    title="Als Plan speichern"
    @update:model-value="planSource = null"
    @confirm="savePlan"
  />

  <ConfirmDialog
    :model-value="deleteId !== null"
    title="Training löschen?"
    text="Das Training und alle seine Sätze werden gelöscht."
    confirm-label="Löschen"
    @update:model-value="deleteId = null"
    @confirm="confirmDelete"
  />
</template>

<style scoped>
.start {
  position: sticky;
  /* über der unteren Navigation */
  bottom: calc(var(--v-layout-bottom, 0px) + var(--space-3));
  z-index: 1;
  padding-block: var(--space-3);
}

@media (width >= 600px) {
  .start {
    display: none;
  }
}
</style>
