<script setup lang="ts">
// Seite "Übungen": Katalog ansehen, suchen und eigene Übungen anlegen oder löschen.
import { computed, onMounted, ref } from 'vue'
import { RequestError } from '@/api/http'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import ErrorState from '@/components/ErrorState.vue'
import GoalEditor from '@/components/GoalEditor.vue'
import LoadingState from '@/components/LoadingState.vue'
import { useExercisesStore } from '@/stores/exercises'
import { useUiStore } from '@/stores/ui'
import { categories } from '@/types/categories'
import type { Exercise, ExerciseCategory } from '@/types/workout'

const store = useExercisesStore()
const ui = useUiStore()

const search = ref('')
const filter = ref<ExerciseCategory | ''>('')
const shown = computed(() => {
  const text = search.value.trim().toLocaleLowerCase('de')
  return store.exercises.filter(
    (e) =>
      (filter.value === '' || e.category === filter.value) &&
      e.name.toLocaleLowerCase('de').includes(text),
  )
})

const name = ref('')
const category = ref<ExerciseCategory | ''>('')
const formError = ref('')
const sending = ref(false)

// Zu manchen Status passt hier ein genauerer Satz als die allgemeine Meldung.
function explain(err: unknown, texts: Record<number, string>): string {
  if (err instanceof RequestError && texts[err.status]) return texts[err.status]!
  return err instanceof Error ? err.message : 'Unbekannter Fehler'
}

async function save() {
  formError.value = ''
  if (name.value.trim() === '' || category.value === '') {
    formError.value = 'Bitte Name und Kategorie angeben.'
    return
  }
  sending.value = true
  try {
    const created = await store.add(name.value.trim(), category.value)
    name.value = ''
    ui.notify(`${created.name} angelegt.`)
  } catch (err) {
    formError.value = explain(err, {
      409: 'Eine Übung mit diesem Namen gibt es schon.',
      429: 'Du hast die Höchstzahl an eigenen Übungen erreicht.',
    })
  } finally {
    sending.value = false
  }
}

const toDelete = ref<Exercise | null>(null)
const deleteError = ref('')

async function confirmDelete() {
  const exercise = toDelete.value
  if (!exercise) return
  toDelete.value = null
  deleteError.value = ''
  try {
    await store.remove(exercise.id)
    ui.notify(`${exercise.name} gelöscht.`)
  } catch (err) {
    deleteError.value = explain(err, { 409: 'Die Übung wird noch in Trainings verwendet.' })
  }
}

onMounted(store.load)
</script>

<template>
  <LoadingState v-if="store.loading" text="Lade Übungen..." />
  <ErrorState v-else-if="store.error" :message="store.error" @retry="store.load" />
  <template v-else>
    <v-card tag="form" color="surface" class="pa-4 mb-4" novalidate @submit.prevent="save">
      <h2 class="card-title">Neue Übung</h2>
      <label for="exercise-name">Name</label>
      <input id="exercise-name" v-model="name" type="text" maxlength="100" autocomplete="off" />
      <label for="exercise-category">Kategorie</label>
      <select id="exercise-category" v-model="category">
        <option value="" disabled>Kategorie wählen</option>
        <option v-for="(label, key) in categories" :key="key" :value="key">{{ label }}</option>
      </select>
      <v-btn type="submit" color="primary" block :disabled="sending">Anlegen</v-btn>
      <p v-if="formError" role="alert" class="mt-3">{{ formError }}</p>
    </v-card>

    <label for="exercise-search">Suchen</label>
    <input id="exercise-search" v-model="search" type="search" />
    <label for="exercise-filter">Kategorie filtern</label>
    <select id="exercise-filter" v-model="filter">
      <option value="">Alle</option>
      <option v-for="(label, key) in categories" :key="key" :value="key">{{ label }}</option>
    </select>

    <p v-if="deleteError" role="alert">{{ deleteError }}</p>
    <p v-if="shown.length === 0">Keine Übung passt zur Suche.</p>
    <v-card v-else color="surface">
      <ul class="exercises">
        <li v-for="exercise in shown" :key="exercise.id">
          <div class="info">
            <strong data-test="name">{{ exercise.name }}</strong>
            <div class="meta">
              {{ categories[exercise.category]
              }}<template v-if="!exercise.custom"> · Standard</template>
            </div>
            <GoalEditor
              v-if="exercise.repsMin !== undefined"
              :exercise="exercise"
              @changed="Object.assign(exercise, $event)"
            />
          </div>
          <v-btn
            v-if="exercise.custom"
            variant="text"
            color="error"
            :aria-label="`${exercise.name} löschen`"
            @click="toDelete = exercise"
          >
            Löschen
          </v-btn>
        </li>
      </ul>
    </v-card>
  </template>

  <ConfirmDialog
    :model-value="toDelete !== null"
    title="Übung löschen?"
    :text="`${toDelete?.name ?? ''} wird gelöscht.`"
    confirm-label="Löschen"
    @update:model-value="toDelete = null"
    @confirm="confirmDelete"
  />
</template>

<style scoped>
.card-title {
  margin-top: 0;
}

.exercises {
  margin: 0;
  padding: 0;
  list-style: none;
}

.exercises li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: var(--touch);
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--border);
}

.info {
  flex: 1;
  min-width: 0;
}

.meta {
  color: var(--text-muted);
  font-size: 0.875rem;
}
</style>
