<script setup lang="ts">
// Formular für eine Trainingseinheit mit mehreren Sätzen.
// Ohne Prop "workout" legt es eine neue Einheit an (POST), mit Prop bearbeitet es diese Einheit (PUT).
// Nach dem Speichern meldet es die gespeicherte Einheit per "emit" an die Elternseite (HomeView).
import { computed, onMounted, ref, watch } from 'vue'
import RecommendationCard from './RecommendationCard.vue'
import SetRow from './SetRow.vue'
import type { PlanDraft } from '@/api/plans'
import { createWorkout, updateWorkout } from '@/api/workouts'
import { getUserId } from '@/auth/okta'
import { clearDraft, loadDraft, saveDraft, type DraftSet } from '@/composables/draft'
import { formatNumber, parseNumber } from '@/composables/numbers'
import type { Exercise, Workout, WorkoutInput } from '@/types/workout'

// Grenzen wie im Backend
const MAX_SETS = 50
const MAX_NOTE_LENGTH = 500

const props = defineProps<{
  // Übungen für das Auswahlfeld
  exercises: Exercise[]
  // Die Einheit, die bearbeitet wird. Fehlt sie, wird eine neue angelegt.
  workout?: Workout | null
  // Vorbereitete Sätze aus einem gestarteten Plan
  prefill?: PlanDraft | null
}>()

const emit = defineEmits<{
  // created: neue Einheit gespeichert, updated: bestehende Einheit geändert
  created: [workout: Workout]
  updated: [workout: Workout]
  // Bearbeiten abgebrochen
  cancel: []
  // Im Formular wurde eine eigene Übung angelegt
  exerciseCreated: [exercise: Exercise]
}>()

// Eine Zeile im Formular. Zahlen bleiben Text, bis gespeichert wird.
type Row = DraftSet & {
  // Feste Nummer für :key, damit Vue beim Entfernen einer Zeile die richtigen Felder behält
  key: number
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
function newRow(exerciseId: number | '' = '', weight = '', reps = '', warmup = false): Row {
  nextKey += 1
  return { key: nextKey, exerciseId, weight, reps, warmup }
}

// Startwerte: beim Bearbeiten aus der Einheit, sonst ein leerer Satz.
// HomeView setzt beim Wechsel der Einheit ein neues :key, dann startet das Formular neu.
const date = ref(props.workout?.date ?? today)
const note = ref(props.workout?.note ?? '')
const sets = ref<Row[]>(
  props.workout
    ? props.workout.sets.map((s) =>
        newRow(s.exerciseId, formatNumber(s.weightKg), String(s.reps), s.warmup),
      )
    : props.prefill
      ? props.prefill.sets.map((s) =>
          newRow(
            s.exerciseId,
            s.weightKg === null ? '' : formatNumber(s.weightKg),
            s.reps === null ? '' : String(s.reps),
          ),
        )
      : [newRow()],
)

const successMessage = ref('')
const errorMessage = ref('')
// true, solange gerade gespeichert wird. Dann ist der Button gesperrt, damit nichts doppelt gesendet wird.
const sending = ref(false)

// Neuer Satz übernimmt Übung, Gewicht und Wiederholungen vom letzten Satz, das spart Tipparbeit.
function addSet() {
  const last = sets.value[sets.value.length - 1]
  sets.value.push(newRow(last?.exerciseId, last?.weight, last?.reps))
}

function duplicateSet(index: number) {
  const row = sets.value[index]!
  sets.value.splice(index + 1, 0, newRow(row.exerciseId, row.weight, row.reps, row.warmup))
}

function removeSet(key: number) {
  sets.value = sets.value.filter((row) => row.key !== key)
}

// Die Empfehlung steht einmal je Übung, beim ersten Satz. Beim Bearbeiten alter Trainings fehlt sie.
function hintFor(row: Row): number | null {
  if (isEdit.value || row.exerciseId === '') return null
  const first = sets.value.find((other) => other.exerciseId === row.exerciseId)
  return first === row ? row.exerciseId : null
}

function applyRecommendation(exerciseId: number, values: { weightKg: number; reps: number }) {
  for (const row of sets.value) {
    if (row.exerciseId === exerciseId && !row.warmup) {
      row.weight = formatNumber(values.weightKg)
      row.reps = String(values.reps)
    }
  }
}

// Hinweise je Feld; sie erscheinen erst nach dem ersten Speicherversuch.
const submitted = ref(false)

function errorsFor(row: Row) {
  if (!submitted.value) return {}
  const weight = parseNumber(row.weight)
  const reps = parseNumber(row.reps)
  return {
    exercise: row.exerciseId === '' ? 'Bitte eine Übung wählen.' : undefined,
    weight: weight === null || weight > 1000 ? 'Gewicht von 0 bis 1000 kg.' : undefined,
    reps:
      reps === null || !Number.isInteger(reps) || reps < 1 || reps > 1000
        ? 'Ganze Zahl von 1 bis 1000.'
        : undefined,
  }
}

// Prüft alle Eingaben vor dem Senden. Ausgabe: true, wenn alles passt.
function isInputValid(): boolean {
  submitted.value = true
  return (
    date.value !== '' &&
    note.value.length <= MAX_NOTE_LENGTH &&
    sets.value.length >= 1 &&
    sets.value.length <= MAX_SETS &&
    sets.value.every((row) => Object.values(errorsFor(row)).every((e) => e === undefined))
  )
}

// Baut aus den Feldern die Daten für das Backend. Nur aufrufen, nachdem isInputValid() true war.
function toInput(): WorkoutInput {
  return {
    date: date.value,
    note: note.value.trim() === '' ? null : note.value.trim(),
    sets: sets.value.map((row) => ({
      exerciseId: Number(row.exerciseId),
      weightKg: parseNumber(row.weight)!,
      reps: parseNumber(row.reps)!,
      ...(row.warmup && { warmup: true }),
    })),
  }
}

// ---------- Entwurf: nur für neue Trainings ----------

const userId = ref<string | null>(null)

// true, solange noch nichts eingetragen wurde
const pristine = computed(() => {
  const first = sets.value[0]
  return (
    note.value === '' &&
    date.value === today &&
    sets.value.length === 1 &&
    first?.exerciseId === '' &&
    first.weight === '' &&
    first.reps === ''
  )
})

function keepDraft() {
  if (isEdit.value || !userId.value) return
  if (pristine.value) {
    clearDraft(userId.value)
    return
  }
  saveDraft(userId.value, {
    date: date.value,
    note: note.value,
    sets: sets.value.map(({ exerciseId, weight, reps, warmup }) => ({
      exerciseId,
      weight,
      reps,
      warmup,
    })),
  })
}

watch([date, note, sets], keepDraft, { deep: true })

function reset() {
  date.value = today
  note.value = ''
  sets.value = [newRow()]
  submitted.value = false
}

onMounted(async () => {
  if (isEdit.value) return
  try {
    userId.value = await getUserId()
  } catch {
    // Ohne Kennung gibt es keinen Entwurf.
    return
  }
  const draft = loadDraft(userId.value)
  // Wer schon tippt, wird nicht überschrieben.
  if (draft && pristine.value) {
    date.value = draft.date
    note.value = draft.note
    sets.value = draft.sets.map((s) => newRow(s.exerciseId, s.weight, s.reps, s.warmup))
  } else {
    keepDraft()
  }
})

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
    // Nach dem Anlegen: Formular leeren, Datum bleibt, ein leerer Satz. Der Entwurf ist erledigt.
    note.value = ''
    sets.value = [newRow()]
    submitted.value = false
    if (userId.value) clearDraft(userId.value)
    date.value = date.value || today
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
  <v-card tag="form" color="surface" class="workout-form pa-4" @submit.prevent="save">
    <h2 class="form-title">{{ isEdit ? 'Training bearbeiten' : 'Neues Training' }}</h2>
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

    <SetRow
      v-for="(row, index) in sets"
      :key="row.key"
      :row="row"
      :index="index"
      :exercises="exercises"
      :removable="sets.length > 1"
      :addable="sets.length < MAX_SETS"
      :errors="errorsFor(row)"
      @update="Object.assign(row, $event)"
      @remove="removeSet(row.key)"
      @duplicate="duplicateSet(index)"
      @exercise-created="emit('exerciseCreated', $event)"
    >
      <RecommendationCard
        v-if="hintFor(row) !== null"
        :exercise-id="hintFor(row)!"
        @apply="applyRecommendation(hintFor(row)!, $event)"
      />
    </SetRow>

    <v-btn variant="outlined" block :disabled="sets.length >= MAX_SETS" @click="addSet">
      Satz hinzufügen
    </v-btn>
    <!-- Der Button ist gesperrt, solange gerade gespeichert wird. -->
    <v-btn type="submit" color="primary" size="large" block class="mt-3" :disabled="sending">
      {{ sending ? 'Speichere...' : 'Speichern' }}
    </v-btn>
    <v-btn v-if="isEdit" variant="text" block class="mt-2" @click="emit('cancel')">
      Abbrechen
    </v-btn>
    <v-btn v-if="!isEdit && !pristine" variant="text" block class="mt-2" @click="reset">
      Entwurf verwerfen
    </v-btn>
    <!-- role="status" wird von Bildschirmlesern beim Erscheinen vorgelesen (Erfolg). -->
    <p v-if="successMessage" role="status">{{ successMessage }}</p>
    <!-- role="alert" meldet Fehler sofort und laut an Bildschirmleser. -->
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
  </v-card>
</template>

<style scoped>
.form-title {
  margin-top: 0;
}
</style>
