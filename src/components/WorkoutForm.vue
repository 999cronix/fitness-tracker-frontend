<script setup lang="ts">
// Formular für eine Trainingseinheit mit mehreren Sätzen.
// Ohne Prop "workout" legt es eine neue Einheit an (POST), mit Prop bearbeitet es diese Einheit (PUT).
// Nach dem Speichern meldet es die gespeicherte Einheit per "emit" an die Elternseite (HomeView).
import { computed, ref } from 'vue'
import { createWorkout, updateWorkout } from '@/api/workouts'
import type { Exercise, Workout, WorkoutInput } from '@/types/workout'

// Grenzen wie im Backend
const MAX_SETS = 50
const MAX_NOTE_LENGTH = 500

const props = defineProps<{
  // Übungen für das Auswahlfeld
  exercises: Exercise[]
  // Die Einheit, die bearbeitet wird. Fehlt sie, wird eine neue angelegt.
  workout?: Workout | null
}>()

const emit = defineEmits<{
  // created: neue Einheit gespeichert, updated: bestehende Einheit geändert
  created: [workout: Workout]
  updated: [workout: Workout]
  // Bearbeiten abgebrochen
  cancel: []
}>()

// Eine Zeile im Formular. Leere Felder sind ein leerer Text, bis der Nutzer etwas einträgt.
interface SetRow {
  // Feste Nummer für :key, damit Vue beim Entfernen einer Zeile die richtigen Felder behält
  key: number
  exerciseId: number | ''
  weightKg: number | ''
  reps: number | ''
}

// Gibt das heutige Datum als Text "YYYY-MM-DD" zurück, passend zu <input type="date">.
// Wir nehmen das lokale Datum. toISOString() rechnet auf UTC um und liefert abends oft den falschen Tag.
function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

// Heute ist der Standardwert im Datumsfeld und zugleich der späteste erlaubte Tag.
const today = todayIso()
const isEdit = computed(() => props.workout != null)

let nextKey = 0
function newRow(
  exerciseId: number | '' = '',
  weightKg: number | '' = '',
  reps: number | '' = '',
): SetRow {
  nextKey += 1
  return { key: nextKey, exerciseId, weightKg, reps }
}

// Startwerte: beim Bearbeiten aus der Einheit, sonst ein leerer Satz.
// HomeView setzt beim Wechsel der Einheit ein neues :key, dann startet das Formular neu.
const date = ref(props.workout?.date ?? today)
const note = ref(props.workout?.note ?? '')
const sets = ref<SetRow[]>(
  props.workout
    ? props.workout.sets.map((s) => newRow(s.exerciseId, s.weightKg, s.reps))
    : [newRow()],
)

const successMessage = ref('')
const errorMessage = ref('')
// true, solange gerade gespeichert wird. Dann ist der Button gesperrt, damit nichts doppelt gesendet wird.
const sending = ref(false)

// Neuer Satz übernimmt Übung und Gewicht vom letzten Satz, das spart Tipparbeit.
function addSet() {
  const last = sets.value[sets.value.length - 1]
  sets.value.push(newRow(last?.exerciseId ?? '', last?.weightKg ?? '', last?.reps ?? ''))
}

function removeSet(key: number) {
  sets.value = sets.value.filter((row) => row.key !== key)
}

// Prüft, ob ein Wert eine echte Zahl im erlaubten Bereich ist.
function isNumberInRange(value: number | '', min: number, max: number): value is number {
  return typeof value === 'number' && !Number.isNaN(value) && value >= min && value <= max
}

function isRowValid(row: SetRow): boolean {
  return (
    typeof row.exerciseId === 'number' &&
    isNumberInRange(row.weightKg, 0, 1000) &&
    isNumberInRange(row.reps, 1, 1000) &&
    Number.isInteger(row.reps)
  )
}

// Prüft alle Eingaben vor dem Senden. Ausgabe: true, wenn alles passt.
function isInputValid(): boolean {
  return (
    date.value !== '' &&
    note.value.length <= MAX_NOTE_LENGTH &&
    sets.value.length >= 1 &&
    sets.value.length <= MAX_SETS &&
    sets.value.every(isRowValid)
  )
}

// Baut aus den Feldern die Daten für das Backend. Nur aufrufen, nachdem isInputValid() true war.
function toInput(): WorkoutInput {
  return {
    date: date.value,
    note: note.value.trim() === '' ? null : note.value.trim(),
    sets: sets.value.map((row) => ({
      exerciseId: Number(row.exerciseId),
      weightKg: Number(row.weightKg),
      reps: Number(row.reps),
    })),
  }
}

// Speichert die Einheit. Bei Fehler bleiben die Eingaben stehen, damit der Nutzer sie korrigieren kann.
async function save() {
  successMessage.value = ''
  errorMessage.value = ''
  if (!isInputValid()) {
    errorMessage.value = 'Bitte alle Felder korrekt ausfüllen.'
    return
  }

  sending.value = true
  try {
    if (props.workout) {
      emit('updated', await updateWorkout(props.workout.id, toInput()))
      return
    }
    emit('created', await createWorkout(toInput()))
    // Nach dem Anlegen: Formular leeren, Datum bleibt, ein leerer Satz
    note.value = ''
    sets.value = [newRow()]
    successMessage.value = 'Training gespeichert.'
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
  } finally {
    // finally läuft immer, auch bei Fehlern. So ist der Button sicher wieder frei.
    sending.value = false
  }
}
</script>

<template>
  <!-- @submit.prevent: Beim Absenden ruft Vue "save" auf. .prevent verhindert, dass der Browser die Seite neu lädt. -->
  <form class="workout-form" @submit.prevent="save">
    <h2>{{ isEdit ? 'Training bearbeiten' : 'Neues Training' }}</h2>
    <div>
      <!-- for im label und id im Feld gehören zusammen. So ist die Beschriftung mit dem Feld verbunden. -->
      <label for="workout-date">Datum</label>
      <!-- :max="today" sperrt Tage in der Zukunft im Kalender. -->
      <input id="workout-date" v-model="date" type="date" :max="today" required />
    </div>
    <div>
      <label for="workout-note">Notiz (optional)</label>
      <input id="workout-note" v-model="note" type="text" :maxlength="MAX_NOTE_LENGTH" />
    </div>

    <fieldset v-for="(row, index) in sets" :key="row.key" class="set-row">
      <legend>Satz {{ index + 1 }}</legend>
      <label :for="`set-${row.key}-exercise`">Übung</label>
      <select :id="`set-${row.key}-exercise`" v-model="row.exerciseId" required>
        <option value="" disabled>Übung wählen</option>
        <option v-for="exercise in exercises" :key="exercise.id" :value="exercise.id">
          {{ exercise.name }}
        </option>
      </select>
      <label :for="`set-${row.key}-weight`">Gewicht in kg</label>
      <!-- .number bei v-model wandelt den Text des Feldes in eine Zahl um. -->
      <input
        :id="`set-${row.key}-weight`"
        v-model.number="row.weightKg"
        type="number"
        min="0"
        max="1000"
        step="0.5"
        required
      />
      <label :for="`set-${row.key}-reps`">Wiederholungen</label>
      <input
        :id="`set-${row.key}-reps`"
        v-model.number="row.reps"
        type="number"
        min="1"
        max="1000"
        step="1"
        required
      />
      <button
        type="button"
        :disabled="sets.length === 1"
        :aria-label="`Satz ${index + 1} entfernen`"
        @click="removeSet(row.key)"
      >
        Entfernen
      </button>
    </fieldset>

    <button type="button" :disabled="sets.length >= MAX_SETS" @click="addSet">
      Satz hinzufügen
    </button>
    <!-- Der Button ist gesperrt, solange gerade gespeichert wird. -->
    <button type="submit" :disabled="sending">
      {{ sending ? 'Speichere...' : 'Speichern' }}
    </button>
    <button v-if="isEdit" type="button" @click="emit('cancel')">Abbrechen</button>
    <!-- role="status" wird von Bildschirmlesern beim Erscheinen vorgelesen (Erfolg). -->
    <p v-if="successMessage" role="status">{{ successMessage }}</p>
    <!-- role="alert" meldet Fehler sofort und laut an Bildschirmleser. -->
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
  </form>
</template>
