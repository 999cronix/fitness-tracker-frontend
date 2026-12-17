<script setup lang="ts">
// Zeigt eine Trainingseinheit als Listenpunkt: Datum, Notiz und die Sätze.
import { computed } from 'vue'
import { groupSets, volume } from '@/composables/workoutList'
import type { Workout } from '@/types/workout'

// "workout" ist die Eingabe, die der Elternteil (WorkoutList) mitgibt.
const props = defineProps<{
  workout: Workout
}>()

const groups = computed(() => groupSets(props.workout.sets))
const total = computed(() => volume(props.workout.sets))

// Meldet nach oben, dass diese Einheit bearbeitet oder gelöscht werden soll (mit ihrer id).
const emit = defineEmits<{
  edit: [id: number]
  delete: [id: number]
  savePlan: [id: number]
}>()

// "2026-10-05" wird zu "Mo., 05.10.2026". Mit T00:00 gilt die Zeit am Ort, der Tag verschiebt sich nicht.
function formatDate(iso: string): string {
  return new Date(`${iso}T00:00`).toLocaleDateString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// Deutsche Schreibweise mit Komma, z. B. 62,5
const formatWeight = (kg: number) => kg.toLocaleString('de-DE')
</script>

<template>
  <v-card tag="li" color="surface" class="workout pa-4">
    <h3 class="workout-date">
      <time :datetime="workout.date">{{ formatDate(workout.date) }}</time>
    </h3>
    <p v-if="workout.note" class="workout-note">{{ workout.note }}</p>
    <ul class="sets">
      <li v-for="group in groups" :key="group.exerciseId">
        <strong>{{ group.name }}</strong>
        <div class="values">
          <span v-for="set in group.sets" :key="set.id">
            {{ formatWeight(set.weightKg) }} kg × {{ set.reps
            }}{{ set.warmup ? ' (Aufwärmen)' : '' }}
          </span>
        </div>
      </li>
    </ul>
    <p class="volume">Volumen {{ formatWeight(total) }} kg</p>
    <div class="actions">
      <v-btn variant="outlined" @click="emit('edit', workout.id)">Bearbeiten</v-btn>
      <v-btn variant="text" color="error" @click="emit('delete', workout.id)">Löschen</v-btn>
    </div>
    <v-btn variant="text" block @click="emit('savePlan', workout.id)">Als Plan speichern</v-btn>
  </v-card>
</template>

<style scoped>
.workout-date {
  margin: 0;
}

.workout-note {
  margin: var(--space-1) 0 0;
  color: var(--text-muted);
}

.sets {
  margin: var(--space-3) 0;
  padding: 0;
  list-style: none;
}

.sets li {
  padding: var(--space-2) 0;
  border-bottom: 1px solid var(--border);
}

.values {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-4);
}

.volume {
  color: var(--text-muted);
  font-size: 0.875rem;
}

.actions {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
}
</style>
