<script setup lang="ts">
// Fortschritt: Kacheln, darunter das Diagramm zur gewählten Kachel, bei gewählter Übung
// zusätzlich Verlaufstabelle und Empfehlung.
import { computed, onMounted, ref, watch } from 'vue'
import { fetchExercises } from '@/api/exercises'
import {
  fetchE1rm,
  fetchFrequency,
  fetchSummary,
  fetchVolume,
  type E1rmPoint,
  type Summary,
  type WeekVolume,
  type WeekWorkouts,
} from '@/api/stats'
import ChartCard from '@/components/ChartCard.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import RecommendationCard from '@/components/RecommendationCard.vue'
import StatCard from '@/components/StatCard.vue'
import type { Exercise } from '@/types/workout'

type Chart = 'volume' | 'frequency' | 'e1rm'

const exercises = ref<Exercise[]>([])
const exerciseId = ref<number | ''>('')
const range = ref(12)
const chart = ref<Chart>('volume')

const summary = ref<Summary | null>(null)
const volume = ref<WeekVolume[]>([])
const frequency = ref<WeekWorkouts[]>([])
const points = ref<E1rmPoint[]>([])
const loading = ref(true)
const error = ref('')
// Noch nie trainiert
const empty = ref(false)

// Nur die Antwort zur neuesten Auswahl zählt.
let request = 0

async function load() {
  const current = ++request
  const id = exerciseId.value === '' ? undefined : exerciseId.value
  error.value = ''
  try {
    const [nextSummary, nextVolume, nextFrequency, nextPoints] = await Promise.all([
      fetchSummary(id),
      fetchVolume(range.value, id),
      fetchFrequency(range.value),
      id ? fetchE1rm(id, range.value) : Promise.resolve([]),
    ])
    // Ein leerer Zeitraum ist möglich; "alles" ist nur ohne jedes Training leer.
    const nothing = nextFrequency.every((w) => w.workouts === 0)
    const never = nothing && (await fetchFrequency(0)).length === 0
    if (current !== request) return
    summary.value = nextSummary
    volume.value = nextVolume
    frequency.value = nextFrequency
    points.value = nextPoints
    empty.value = never
  } catch (err) {
    if (current !== request) return
    error.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
  } finally {
    if (current === request) loading.value = false
  }
}

watch([exerciseId, range], () => {
  if (exerciseId.value === '' && chart.value === 'e1rm') chart.value = 'volume'
  load()
})

onMounted(async () => {
  load()
  try {
    exercises.value = await fetchExercises()
  } catch {
    // Ohne Liste bleibt die Gesamtansicht nutzbar.
  }
})

const day = (iso: string, withYear = false) =>
  new Date(`${iso}T00:00`).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    ...(withYear && { year: 'numeric' }),
  })

const kg = (value: number) => `${value.toLocaleString('de-DE')} kg`

const change = computed(() => {
  const s = summary.value
  if (!s || s.volumeAvg4WeeksKg <= 0) return null
  return Math.round((s.volumeThisWeekKg / s.volumeAvg4WeeksKg - 1) * 100)
})

const tiles = computed(() => {
  const s = summary.value
  if (!s) return []
  return [
    {
      key: 'frequency' as const,
      label: 'Trainings diese Woche',
      value: `${s.workoutsThisWeek} von ${s.weeklyGoal}`,
      change: null,
    },
    {
      key: 'volume' as const,
      label: 'Volumen diese Woche',
      value: kg(s.volumeThisWeekKg),
      // Der Schnitt gilt für alle Übungen, bei einer gewählten Übung passt der Vergleich nicht.
      change: exerciseId.value === '' ? change.value : null,
    },
    ...(exerciseId.value === ''
      ? []
      : [
          {
            key: 'e1rm' as const,
            label: 'Bestes geschätztes 1RM',
            value: s.bestE1rmKg === null ? '–' : kg(s.bestE1rmKg),
            change: null,
          },
        ]),
  ]
})

const shown = computed(() => {
  if (chart.value === 'frequency') {
    return {
      title: 'Trainings pro Woche',
      type: 'bar' as const,
      color: 'data-sleep' as const,
      unit: '',
      labels: frequency.value.map((w) => day(w.weekStart)),
      values: frequency.value.map((w) => w.workouts),
    }
  }
  if (chart.value === 'e1rm') {
    return {
      title: 'Geschätztes 1RM',
      type: 'line' as const,
      color: 'primary' as const,
      unit: 'kg',
      labels: points.value.map((p) => day(p.date)),
      values: points.value.map((p) => p.e1rmKg),
    }
  }
  return {
    title: 'Volumen pro Woche',
    type: 'bar' as const,
    color: 'data-strain' as const,
    unit: 'kg',
    labels: volume.value.map((w) => day(w.weekStart)),
    values: volume.value.map((w) => w.volumeKg),
  }
})

const history = computed(() => [...points.value].reverse())
</script>

<template>
  <LoadingState v-if="loading" text="Lade Fortschritt..." />
  <ErrorState v-else-if="error" :message="error" @retry="load" />
  <v-card v-else-if="empty" color="surface" class="pa-6 text-center">
    <p>Sobald du trainierst, siehst du hier deinen Fortschritt.</p>
    <RouterLink to="/">Erstes Training anlegen</RouterLink>
  </v-card>
  <template v-else>
    <label for="progress-exercise">Übung</label>
    <select id="progress-exercise" v-model="exerciseId">
      <option value="">Alle Übungen</option>
      <option v-for="exercise in exercises" :key="exercise.id" :value="exercise.id">
        {{ exercise.name }}
      </option>
    </select>
    <label for="progress-range">Zeitraum</label>
    <select id="progress-range" v-model.number="range">
      <option :value="4">4 Wochen</option>
      <option :value="12">12 Wochen</option>
      <option :value="26">26 Wochen</option>
      <option :value="0">Alles</option>
    </select>

    <div class="tiles">
      <button
        v-for="item in tiles"
        :key="item.key"
        type="button"
        class="tile"
        :aria-pressed="chart === item.key"
        @click="chart = item.key"
      >
        <StatCard :label="item.label" :value="item.value" :change="item.change" />
      </button>
    </div>

    <ChartCard :key="chart" v-bind="shown" class="mb-4" />

    <template v-if="exerciseId !== ''">
      <v-card v-if="history.length" color="surface" class="history pa-4 mb-4">
        <h2 class="card-title">Verlauf</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">Datum</th>
              <th scope="col">Gewicht</th>
              <th scope="col">Wdh.</th>
              <th scope="col">1RM</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="point in history" :key="point.date">
              <td>{{ day(point.date, true) }}</td>
              <td>{{ kg(point.weightKg) }}</td>
              <td>{{ point.reps }}</td>
              <td>{{ kg(point.e1rmKg) }}</td>
            </tr>
          </tbody>
        </table>
      </v-card>
      <RecommendationCard :exercise-id="exerciseId" readonly />
    </template>
  </template>
</template>

<style scoped>
.tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.tile {
  display: block;
  min-width: 0;
  padding: 0;
  border: 2px solid transparent;
  border-radius: var(--radius);
  background: none;
  color: inherit;
  text-align: left;
  text-transform: none;
  letter-spacing: normal;
}

.tile[aria-pressed='true'] {
  border-color: var(--brand);
}

.tile > * {
  height: 100%;
}

.card-title {
  margin-top: 0;
  font-size: 1rem;
}

.history table {
  width: 100%;
  font-variant-numeric: tabular-nums;
}

.history th,
.history td {
  padding: var(--space-1) 0;
  text-align: left;
}
</style>
