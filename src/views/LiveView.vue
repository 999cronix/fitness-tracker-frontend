<script setup lang="ts">
// Live-Modus: ein Satz im Fokus, abhaken, Pause, am Ende als normales Training speichern.
import { computed, effectScope, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { fetchRecommendation } from '@/api/recommendations'
import { createWorkout } from '@/api/workouts'
import { getUserId } from '@/auth/okta'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import ErrorState from '@/components/ErrorState.vue'
import ExerciseSelect from '@/components/ExerciseSelect.vue'
import LoadingState from '@/components/LoadingState.vue'
import RestTimer from '@/components/RestTimer.vue'
import { MAX_SETS, useLiveSession, type LiveSet } from '@/composables/liveSession'
import { formatNumber, parseNumber } from '@/composables/numbers'
import { MAX_REST, MIN_REST, useRestTimer } from '@/composables/restTimer'
import { useExercisesStore } from '@/stores/exercises'
import { usePlanStartStore } from '@/stores/planStart'
import { useUiStore } from '@/stores/ui'
import type { Exercise } from '@/types/workout'

const router = useRouter()
const ui = useUiStore()
const exercisesStore = useExercisesStore()
const plan = usePlanStartStore().take()

const session = shallowRef<ReturnType<typeof useLiveSession> | null>(null)
const timer = shallowRef<ReturnType<typeof useRestTimer> | null>(null)
// Intervall und Beobachter enden mit der Seite.
const scope = effectScope()
onUnmounted(() => scope.stop())

// Einstellung der Pause, bleibt über die Trainings erhalten
const REST_KEY = 'fitness-rest'
function loadRest() {
  try {
    const value = JSON.parse(localStorage.getItem(REST_KEY) ?? 'null')
    return { on: value?.on !== false, seconds: Number(value?.seconds) || 90 }
  } catch {
    return { on: true, seconds: 90 }
  }
}
const rest = ref(loadRest())
watch(rest, (value) => localStorage.setItem(REST_KEY, JSON.stringify(value)), { deep: true })

const failed = ref('')

onMounted(async () => {
  try {
    const userId = await getUserId()
    scope.run(() => {
      const live = useLiveSession(userId, plan)
      timer.value = useRestTimer(live.restEndsAt)
      session.value = live
    })
  } catch (err) {
    failed.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
    return
  }
  await exercisesStore.load()
})

const sets = computed(() => session.value?.sets.value ?? [])
const current = computed(() => session.value?.current.value ?? null)
const ofExercise = computed(() =>
  sets.value.filter((s) => s.exerciseId === current.value?.exerciseId),
)
const setNumber = computed(() => ofExercise.value.findIndex((s) => s === current.value) + 1)

const minutes = computed(() => {
  if (!session.value || !timer.value) return 0
  return Math.max(0, Math.floor((timer.value.now.value - session.value.startedAt) / 60_000))
})

const fields = [
  { name: 'weight', label: 'Gewicht in kg', step: 2.5, min: 0, mode: 'decimal' },
  { name: 'reps', label: 'Wiederholungen', step: 1, min: 1, mode: 'numeric' },
] as const

function change(set: LiveSet, field: (typeof fields)[number], direction: 1 | -1) {
  const next = (parseNumber(set[field.name]) ?? 0) + direction * field.step
  set[field.name] = formatNumber(Math.min(1000, Math.max(field.min, next)))
}

const message = ref('')

function complete() {
  message.value = ''
  const wasDone = current.value?.done
  if (!session.value?.complete()) {
    message.value = 'Bitte Gewicht (0 bis 1000 kg) und ganze Wiederholungen eintragen.'
    return
  }
  // Beim Korrigieren eines fertigen Satzes beginnt keine neue Pause.
  if (rest.value.on && !wasDone) timer.value?.start(rest.value.seconds)
}

// Auswahl einer Übung; neue Übungen bekommen die Empfehlung als Startwert.
const chosen = ref<number | ''>('')
watch(chosen, async (id) => {
  if (id === '' || !session.value) return
  const exercise = exercisesStore.exercises.find((e) => e.id === id)
  chosen.value = ''
  if (!exercise) return
  session.value.addExercise(exercise.id, exercise.name)
  const set = current.value
  if (!set || set.weight !== '' || set.reps !== '') return
  try {
    const next = await fetchRecommendation(exercise.id)
    if (next.weightKg !== null && set.weight === '') set.weight = formatNumber(next.weightKg)
    if (next.targetReps !== null && set.reps === '') set.reps = String(next.targetReps)
  } catch {
    // Ohne Empfehlung bleiben die Felder leer.
  }
})

// Eine neu angelegte Übung steht schon im Store; nur falls nicht, wird sie ergänzt.
function onExerciseCreated(exercise: Exercise) {
  if (!exercisesStore.exercises.some((e) => e.id === exercise.id)) {
    exercisesStore.exercises.push(exercise)
  }
}

const sending = ref(false)

async function finish() {
  message.value = ''
  // "sv-SE" schreibt das örtliche Datum als YYYY-MM-DD
  const input = session.value?.toInput(new Date().toLocaleDateString('sv-SE'))
  if (!input) {
    message.value = 'Bitte schließe mindestens einen Satz ab.'
    return
  }
  sending.value = true
  try {
    await createWorkout(input)
    session.value?.discard()
    ui.notify('Training gespeichert.')
    router.push('/')
  } catch (err) {
    message.value = `Nicht gespeichert: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}`
  } finally {
    sending.value = false
  }
}

const confirming = ref(false)

function abort() {
  confirming.value = false
  session.value?.discard()
  router.push('/')
}
</script>

<template>
  <div v-if="failed">
    <p role="alert">{{ failed }}</p>
    <v-btn variant="outlined" @click="router.push('/')">Zurück</v-btn>
  </div>
  <LoadingState v-else-if="!session" text="Lade Training..." />
  <div v-else>
    <header class="row">
      <v-btn variant="text" @click="router.push('/')">Zurück</v-btn>
      <span>{{ minutes }} min</span>
      <v-btn variant="text" color="error" @click="confirming = true">Abbrechen</v-btn>
    </header>

    <RestTimer
      v-if="timer && timer.remaining.value > 0"
      :remaining="timer.remaining.value"
      :total="rest.seconds"
      @skip="timer.stop()"
    />

    <template v-if="current">
      <h1 class="name">{{ current.exerciseName }}</h1>
      <p class="number">
        Satz {{ setNumber }} von {{ ofExercise.length }}{{ current.done ? ' · fertig' : '' }}
      </p>

      <div v-for="field in fields" :key="field.name">
        <label :for="`live-${field.name}`">{{ field.label }}</label>
        <div class="stepper">
          <v-btn
            variant="outlined"
            :aria-label="`${field.label} verringern`"
            @click="change(current, field, -1)"
          >
            −
          </v-btn>
          <input
            :id="`live-${field.name}`"
            v-model="current[field.name]"
            type="text"
            :inputmode="field.mode"
            autocomplete="off"
          />
          <v-btn
            variant="outlined"
            :aria-label="`${field.label} erhöhen`"
            @click="change(current, field, 1)"
          >
            +
          </v-btn>
        </div>
      </div>

      <label class="check">
        <input v-model="current.warmup" type="checkbox" />
        Aufwärmsatz
      </label>

      <v-btn color="primary" size="x-large" block @click="complete">
        {{ current.done ? 'Änderung übernehmen' : 'Satz abschließen' }}
      </v-btn>

      <ul class="chips" aria-label="Sätze dieser Übung">
        <li v-for="(set, index) in ofExercise" :key="set.key">
          <v-btn
            :variant="set === current ? 'flat' : 'outlined'"
            size="small"
            :aria-pressed="set === current"
            @click="session.currentKey.value = set.key"
          >
            {{ set.done ? `✓ ${set.weight} × ${set.reps}` : `Satz ${index + 1}` }}
          </v-btn>
        </li>
      </ul>
      <div class="row">
        <v-btn variant="text" :disabled="sets.length >= MAX_SETS" @click="session.addSet()">
          Satz hinzufügen
        </v-btn>
        <v-btn variant="text" @click="session.removeCurrent()">Satz entfernen</v-btn>
      </div>
    </template>
    <template v-else>
      <h1 class="name">Freies Training</h1>
      <p class="number">Wähle unten deine erste Übung.</p>
    </template>

    <ErrorState
      v-if="exercisesStore.error"
      class="block"
      :message="`Übungen nicht geladen: ${exercisesStore.error}`"
      @retry="exercisesStore.load"
    />
    <div v-else class="block">
      <ExerciseSelect
        id="live-exercise"
        v-model="chosen"
        :exercises="exercisesStore.exercises"
        context="Live-Training"
        @created="onExerciseCreated"
      />
    </div>

    <details class="block">
      <summary>Pause: {{ rest.on ? `${rest.seconds} s` : 'aus' }}</summary>
      <label class="check">
        <input v-model="rest.on" type="checkbox" />
        Pausentimer nach jedem Satz
      </label>
      <label for="live-rest">Pausenlänge in Sekunden</label>
      <input
        id="live-rest"
        v-model.number="rest.seconds"
        type="range"
        :min="MIN_REST"
        :max="MAX_REST"
        step="15"
      />
    </details>

    <p v-if="message" role="alert">{{ message }}</p>
    <v-btn variant="outlined" size="large" block :loading="sending" @click="finish">
      Training beenden
    </v-btn>

    <ConfirmDialog
      v-model="confirming"
      title="Training abbrechen?"
      text="Alle Sätze dieses Live-Trainings werden verworfen."
      confirm-label="Verwerfen"
      @confirm="abort"
    />
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.name {
  margin: 0;
  text-align: center;
}

.number {
  text-align: center;
  color: var(--text-muted);
}

.stepper {
  display: flex;
  gap: var(--space-2);
  align-items: center;
  margin: var(--space-1) 0 var(--space-3);
}

.stepper input {
  min-width: 0;
  height: 5rem;
  margin: 0;
  text-align: center;
  font-size: 2.5rem;
  font-weight: 800;
}

.stepper .v-btn {
  height: 5rem;
  min-width: 4rem;
  font-size: 1.5rem;
}

.check {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--touch);
}

.check input {
  width: 1.25rem;
  height: 1.25rem;
  margin: 0;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: var(--space-3) 0;
  padding: 0;
  list-style: none;
}

.block {
  margin-block: var(--space-4);
}

summary {
  min-height: var(--touch);
  cursor: pointer;
}
</style>
