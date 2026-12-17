<script setup lang="ts">
// Plan anlegen oder bearbeiten: Name, Übungen mit Satzanzahl und deren Reihenfolge.
import { ref } from 'vue'
import ExerciseSelect from './ExerciseSelect.vue'
import type { Plan, PlanItemInput } from '@/api/plans'
import type { Exercise } from '@/types/workout'

// Grenzen wie im Backend
const MAX_ITEMS = 30
const MAX_SETS = 20

const props = defineProps<{
  plan: Plan | null
  exercises: Exercise[]
  saving: boolean
  error: string
}>()

const emit = defineEmits<{
  close: []
  save: [name: string, items: PlanItemInput[]]
  exerciseCreated: [exercise: Exercise]
}>()

let nextKey = 0
const newItem = (exerciseId: number | '' = '', sets = '3') => ({
  key: nextKey++,
  exerciseId,
  sets,
})

const name = ref(props.plan?.name ?? '')
const items = ref(
  props.plan ? props.plan.items.map((i) => newItem(i.exerciseId, String(i.sets))) : [newItem()],
)
const submitted = ref(false)

const validSets = (value: string) => /^\d+$/.test(value) && +value >= 1 && +value <= MAX_SETS

function move(index: number, direction: 1 | -1) {
  const list = [...items.value]
  const [item] = list.splice(index, 1)
  list.splice(index + direction, 0, item!)
  items.value = list
}

function submit() {
  submitted.value = true
  if (name.value.trim() === '') return
  if (items.value.some((i) => i.exerciseId === '' || !validSets(i.sets))) return
  emit(
    'save',
    name.value.trim(),
    items.value.map((i) => ({ exerciseId: i.exerciseId as number, sets: Number(i.sets) })),
  )
}
</script>

<template>
  <v-dialog
    :model-value="true"
    max-width="560"
    scrollable
    persistent
    :aria-label="plan ? 'Plan bearbeiten' : 'Neuer Plan'"
  >
    <v-card color="surface-2" :title="plan ? 'Plan bearbeiten' : 'Neuer Plan'">
      <v-card-text>
        <form id="plan-form" novalidate @submit.prevent="submit">
          <label for="plan-name">Name</label>
          <input id="plan-name" v-model="name" type="text" maxlength="100" autocomplete="off" />
          <p v-if="submitted && !name.trim()" class="field-error">Bitte einen Namen eingeben.</p>

          <fieldset v-for="(item, index) in items" :key="item.key" class="item">
            <legend>Übung {{ index + 1 }}</legend>
            <ExerciseSelect
              :id="`plan-item-${index}`"
              v-model="item.exerciseId"
              :exercises="exercises"
              :context="`Übung ${index + 1}`"
              @created="emit('exerciseCreated', $event)"
            />
            <p v-if="submitted && item.exerciseId === ''" class="field-error">
              Bitte eine Übung wählen.
            </p>
            <label :for="`plan-sets-${index}`">Sätze</label>
            <input :id="`plan-sets-${index}`" v-model="item.sets" type="text" inputmode="numeric" />
            <p v-if="submitted && !validSets(item.sets)" class="field-error">1 bis 20 Sätze.</p>
            <div class="row-actions">
              <v-btn
                variant="text"
                size="small"
                :disabled="index === 0"
                :aria-label="`Übung ${index + 1} nach oben`"
                @click="move(index, -1)"
              >
                ↑
              </v-btn>
              <v-btn
                variant="text"
                size="small"
                :disabled="index === items.length - 1"
                :aria-label="`Übung ${index + 1} nach unten`"
                @click="move(index, 1)"
              >
                ↓
              </v-btn>
              <v-btn
                variant="text"
                size="small"
                :disabled="items.length === 1"
                :aria-label="`Übung ${index + 1} entfernen`"
                @click="items.splice(index, 1)"
              >
                Entfernen
              </v-btn>
            </div>
          </fieldset>

          <v-btn
            variant="outlined"
            block
            data-test="position-neu"
            :disabled="items.length >= MAX_ITEMS"
            @click="items.push(newItem())"
          >
            Übung hinzufügen
          </v-btn>
          <p v-if="error" role="alert">{{ error }}</p>
        </form>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn data-test="abbrechen" @click="emit('close')">Abbrechen</v-btn>
        <v-btn
          color="primary"
          variant="flat"
          data-test="plan-speichern"
          :loading="saving"
          @click="submit"
        >
          Speichern
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.item {
  min-width: 0;
  margin: 0 0 var(--space-3);
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.item legend {
  padding: 0 var(--space-2);
  font-weight: 700;
}

/* eigene Zeile, sonst rutscht "Sätze" neben den Knopf "Neue Übung" */
.item label {
  display: block;
}

.row-actions {
  display: flex;
  justify-content: flex-end;
}

.field-error {
  color: var(--bad);
  font-size: 0.875rem;
}
</style>
