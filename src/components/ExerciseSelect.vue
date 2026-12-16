<script setup lang="ts">
// Auswahl der Übung. Über "Neue Übung" lässt sich eine eigene anlegen, ohne das Formular zu verlassen.
import { ref } from 'vue'
import { RequestError } from '@/api/http'
import { useExercisesStore } from '@/stores/exercises'
import { categories } from '@/types/categories'
import type { Exercise, ExerciseCategory } from '@/types/workout'

defineProps<{
  id: string
  exercises: Exercise[]
  // Für die Beschriftung des Knopfes, z. B. "Satz 1"
  context: string
}>()

const selected = defineModel<number | ''>({ required: true })
const emit = defineEmits<{ created: [exercise: Exercise] }>()

const open = ref(false)
const name = ref('')
const category = ref<ExerciseCategory | ''>('')
const error = ref('')
const sending = ref(false)

async function create() {
  error.value = ''
  if (name.value.trim() === '' || category.value === '') {
    error.value = 'Bitte Name und Kategorie angeben.'
    return
  }
  sending.value = true
  try {
    const exercise = await useExercisesStore().add(name.value.trim(), category.value)
    emit('created', exercise)
    selected.value = exercise.id
    name.value = ''
    open.value = false
  } catch (err) {
    error.value =
      err instanceof RequestError && err.status === 409
        ? 'Eine Übung mit diesem Namen gibt es schon.'
        : err instanceof Error
          ? err.message
          : 'Unbekannter Fehler'
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <label :for="id">Übung</label>
  <select :id="id" v-model="selected" required>
    <option value="" disabled>Übung wählen</option>
    <option v-for="exercise in exercises" :key="exercise.id" :value="exercise.id">
      {{ exercise.name }}
    </option>
  </select>
  <v-btn variant="text" size="small" :aria-label="`${context}: Neue Übung`" @click="open = true">
    Neue Übung
  </v-btn>

  <v-dialog v-model="open" max-width="400" aria-label="Neue Übung">
    <v-card tag="form" color="surface-2" class="pa-4" novalidate @submit.prevent="create">
      <h2 class="mt-0">Neue Übung</h2>
      <label for="new-exercise-name">Name</label>
      <input id="new-exercise-name" v-model="name" type="text" maxlength="100" autocomplete="off" />
      <label for="new-exercise-category">Kategorie</label>
      <select id="new-exercise-category" v-model="category">
        <option value="" disabled>Kategorie wählen</option>
        <option v-for="(label, key) in categories" :key="key" :value="key">{{ label }}</option>
      </select>
      <p v-if="error" role="alert">{{ error }}</p>
      <v-btn type="submit" color="primary" block :disabled="sending">Anlegen</v-btn>
      <v-btn variant="text" block class="mt-2" @click="open = false">Abbrechen</v-btn>
    </v-card>
  </v-dialog>
</template>
