<script setup lang="ts">
// Trainingsliste mit Suche, Filtern, Sortierung und "Mehr laden". Jede Einheit zeigt ein WorkoutItem.
import { toRef } from 'vue'
import { useWorkoutFilters } from '@/composables/workoutList'
import WorkoutItem from './WorkoutItem.vue'
import type { Workout } from '@/types/workout'

const props = defineProps<{
  workouts: Workout[]
}>()

// Das heutige Datum am Ort als YYYY-MM-DD ("sv-SE" schreibt genau so)
const today = new Date().toLocaleDateString('sv-SE')

const { search, exerciseId, days, oldestFirst, exerciseOptions, shown, hasMore, showMore } =
  useWorkoutFilters(toRef(props, 'workouts'), today)

// Die Ereignisse der einzelnen Einheiten werden nur nach oben weitergereicht.
const emit = defineEmits<{
  edit: [id: number]
  delete: [id: number]
  savePlan: [id: number]
}>()
</script>

<template>
  <section class="history">
    <h2>Deine Trainings</h2>
    <div class="filters">
      <div>
        <label for="workout-search">Suchen</label>
        <input id="workout-search" v-model="search" type="search" />
      </div>
      <div>
        <label for="workout-exercise">Übung</label>
        <select id="workout-exercise" v-model="exerciseId">
          <option value="">Alle Übungen</option>
          <option v-for="option in exerciseOptions" :key="option.id" :value="option.id">
            {{ option.name }}
          </option>
        </select>
      </div>
      <div>
        <label for="workout-period">Zeitraum</label>
        <select id="workout-period" v-model="days">
          <option :value="0">Alle</option>
          <option :value="7">Letzte 7 Tage</option>
          <option :value="30">Letzte 30 Tage</option>
          <option :value="90">Letzte 90 Tage</option>
        </select>
      </div>
      <div>
        <label for="workout-sort">Sortierung</label>
        <select id="workout-sort" v-model="oldestFirst">
          <option :value="false">Neueste zuerst</option>
          <option :value="true">Älteste zuerst</option>
        </select>
      </div>
    </div>

    <p v-if="shown.length === 0">Kein Training passt zu den Filtern.</p>
    <ul v-else class="workouts">
      <!-- :key gibt jeder Einheit eine feste ID, damit Vue die Punkte beim Umsortieren richtig zuordnet. -->
      <WorkoutItem
        v-for="workout in shown"
        :key="workout.id"
        :workout="workout"
        @edit="emit('edit', $event)"
        @delete="emit('delete', $event)"
        @save-plan="emit('savePlan', $event)"
      />
    </ul>
    <v-btn v-if="hasMore" variant="outlined" block class="mt-3" @click="showMore">Mehr laden</v-btn>
  </section>
</template>

<style scoped>
.filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  column-gap: var(--space-3);
}

.workouts {
  display: grid;
  gap: var(--space-3);
  padding: 0;
  list-style: none;
}
</style>
