<script setup lang="ts">
// Eine Zeile im Formular: Übung, Gewicht und Wiederholungen mit Plus- und Minus-Knöpfen.
import ExerciseSelect from './ExerciseSelect.vue'
import { formatNumber, parseNumber } from '@/composables/numbers'
import type { DraftSet } from '@/composables/draft'
import type { Exercise } from '@/types/workout'

const props = defineProps<{
  row: DraftSet & { key: number }
  index: number
  exercises: Exercise[]
  removable: boolean
  addable: boolean
  errors: { exercise?: string; weight?: string; reps?: string }
}>()

const emit = defineEmits<{
  // Die Zeile selbst ändert nur das Formular
  update: [patch: Partial<DraftSet>]
  remove: []
  duplicate: []
  exerciseCreated: [exercise: Exercise]
}>()

const toggleWarmup = (event: Event) =>
  emit('update', { warmup: (event.target as HTMLInputElement).checked })

const fields = [
  { name: 'weight', label: 'Gewicht in kg', title: 'Gewicht', step: 2.5, min: 0, mode: 'decimal' },
  {
    name: 'reps',
    label: 'Wiederholungen',
    title: 'Wiederholungen',
    step: 1,
    min: 1,
    mode: 'numeric',
  },
] as const

function change(field: (typeof fields)[number], direction: 1 | -1) {
  const current = parseNumber(props.row[field.name])
  const next = (current ?? 0) + direction * field.step
  emit('update', { [field.name]: formatNumber(Math.min(1000, Math.max(field.min, next))) })
}

const type = (name: 'weight' | 'reps', event: Event) =>
  emit('update', { [name]: (event.target as HTMLInputElement).value })

const select = (event: FocusEvent) => (event.target as HTMLInputElement).select()
</script>

<template>
  <fieldset class="set-row">
    <legend>Satz {{ index + 1 }}</legend>
    <ExerciseSelect
      :id="`set-${row.key}-exercise`"
      :model-value="row.exerciseId"
      :exercises="exercises"
      :context="`Satz ${index + 1}`"
      @update:model-value="$emit('update', { exerciseId: $event })"
      @created="$emit('exerciseCreated', $event)"
    />
    <p v-if="errors.exercise" class="field-error">{{ errors.exercise }}</p>
    <!-- Platz für die Empfehlung -->
    <slot />

    <div class="numbers">
      <div v-for="field in fields" :key="field.name">
        <label :for="`set-${row.key}-${field.name}`">{{ field.label }}</label>
        <div class="stepper">
          <v-btn
            variant="outlined"
            :aria-label="`Satz ${index + 1}: ${field.title} verringern`"
            @click="change(field, -1)"
          >
            −
          </v-btn>
          <!-- type="text" statt "number", damit auch ein Komma ankommt -->
          <input
            :id="`set-${row.key}-${field.name}`"
            :value="row[field.name]"
            type="text"
            :inputmode="field.mode"
            autocomplete="off"
            :aria-invalid="errors[field.name] ? 'true' : undefined"
            @focus="select"
            @input="type(field.name, $event)"
          />
          <v-btn
            variant="outlined"
            :aria-label="`Satz ${index + 1}: ${field.title} erhöhen`"
            @click="change(field, 1)"
          >
            +
          </v-btn>
        </div>
        <p v-if="errors[field.name]" class="field-error">{{ errors[field.name] }}</p>
      </div>
    </div>

    <label class="warmup">
      <input type="checkbox" :checked="row.warmup" @change="toggleWarmup" />
      Aufwärmsatz
    </label>

    <v-btn
      variant="text"
      size="small"
      :disabled="!addable"
      :aria-label="`Satz ${index + 1} duplizieren`"
      @click="$emit('duplicate')"
    >
      Duplizieren
    </v-btn>
    <v-btn
      variant="text"
      size="small"
      :disabled="!removable"
      :aria-label="`Satz ${index + 1} entfernen`"
      @click="$emit('remove')"
    >
      Entfernen
    </v-btn>
  </fieldset>
</template>

<style scoped>
.set-row {
  min-width: 0;
  margin: 0 0 var(--space-3);
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.set-row legend {
  padding: 0 var(--space-2);
  font-weight: 700;
}

.numbers {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--space-3);
}

.stepper {
  display: flex;
  gap: var(--space-2);
  align-items: center;
  margin: var(--space-1) 0 var(--space-3);
}

.stepper input {
  min-width: 0;
  margin: 0;
  text-align: center;
}

.stepper .v-btn {
  min-width: var(--touch);
  padding: 0;
  font-size: 1.25rem;
}

.warmup {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--touch);
}

.warmup input {
  width: 1.25rem;
  height: 1.25rem;
  margin: 0;
}

.field-error {
  margin: calc(-1 * var(--space-2)) 0 var(--space-3);
  color: var(--bad);
  font-size: 0.875rem;
}
</style>
