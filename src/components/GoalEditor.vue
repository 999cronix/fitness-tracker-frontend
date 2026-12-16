<script setup lang="ts">
// Wiederholungsbereich einer Übung ansehen und ändern. Er steuert die Empfehlung.
import { ref } from 'vue'
import { deleteGoal, saveGoal } from '@/api/exercises'
import { parseNumber } from '@/composables/numbers'
import type { Exercise } from '@/types/workout'

const props = defineProps<{ exercise: Exercise }>()

const emit = defineEmits<{
  changed: [goal: { repsMin: number; repsMax: number; goalCustom: boolean }]
}>()

// Wie im Backend
const STANDARD = { repsMin: 8, repsMax: 12 }
const LIMIT = 30

const presets = [
  { label: 'Standard 8 bis 12', min: 8, max: 12 },
  { label: 'Kraft 1 bis 6', min: 1, max: 6 },
  { label: 'Muskelaufbau breit 6 bis 15', min: 6, max: 15 },
]

const editing = ref(false)
const min = ref('')
const max = ref('')
const error = ref('')
const sending = ref(false)

function start() {
  min.value = ''
  max.value = ''
  error.value = ''
  editing.value = true
}

function choose(preset: (typeof presets)[number]) {
  min.value = String(preset.min)
  max.value = String(preset.max)
  error.value = ''
}

async function send(action: () => Promise<void>) {
  error.value = ''
  sending.value = true
  try {
    await action()
    editing.value = false
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Unbekannter Fehler'
  } finally {
    sending.value = false
  }
}

async function save() {
  const low = parseNumber(min.value)
  const high = parseNumber(max.value)
  if (
    low === null ||
    high === null ||
    !Number.isInteger(low) ||
    !Number.isInteger(high) ||
    low < 1 ||
    high > LIMIT ||
    low >= high
  ) {
    error.value = `Ganze Zahlen von 1 bis ${LIMIT}, unten kleiner als oben.`
    return
  }
  await send(async () => {
    const saved = await saveGoal(props.exercise.id, low, high)
    emit('changed', { repsMin: saved.repsMin, repsMax: saved.repsMax, goalCustom: saved.custom })
  })
}

async function reset() {
  await send(async () => {
    await deleteGoal(props.exercise.id)
    emit('changed', { ...STANDARD, goalCustom: false })
  })
}
</script>

<template>
  <div class="goal">
    <div class="summary">
      <span>
        {{ exercise.repsMin }} bis {{ exercise.repsMax }} Wiederholungen<template
          v-if="exercise.goalCustom"
        >
          · eigener Bereich</template
        >
      </span>
      <v-btn
        v-if="!editing"
        variant="text"
        size="small"
        :aria-label="`Wiederholungsbereich für ${exercise.name} ändern`"
        @click="start"
      >
        Ändern
      </v-btn>
    </div>

    <form v-if="editing" novalidate @submit.prevent="save">
      <div class="presets">
        <v-btn
          v-for="preset in presets"
          :key="preset.label"
          variant="outlined"
          size="small"
          @click="choose(preset)"
        >
          {{ preset.label }}
        </v-btn>
      </div>
      <div class="range">
        <div>
          <label :for="`goal-${exercise.id}-min`">Von</label>
          <input :id="`goal-${exercise.id}-min`" v-model="min" type="text" inputmode="numeric" />
        </div>
        <div>
          <label :for="`goal-${exercise.id}-max`">Bis</label>
          <input :id="`goal-${exercise.id}-max`" v-model="max" type="text" inputmode="numeric" />
        </div>
      </div>
      <p v-if="error" role="alert" class="error">{{ error }}</p>
      <v-btn type="submit" color="primary" size="small" :disabled="sending">Speichern</v-btn>
      <v-btn
        v-if="exercise.goalCustom"
        variant="text"
        size="small"
        :disabled="sending"
        @click="reset"
      >
        Zurücksetzen
      </v-btn>
      <v-btn variant="text" size="small" @click="editing = false">Abbrechen</v-btn>
    </form>
  </div>
</template>

<style scoped>
.goal {
  color: var(--text-muted);
  font-size: 0.875rem;
}

.summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.presets {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.range {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-3);
}

.range input {
  min-width: 0;
  width: 100%;
}

.error {
  color: var(--bad);
}
</style>
