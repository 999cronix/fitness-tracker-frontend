<script setup lang="ts">
// Zeigt eine Liste von Trainingseinheiten an. Jede Einheit wird mit WorkoutItem gerendert.
import WorkoutItem from './WorkoutItem.vue'
import type { Workout } from '@/types/workout'

defineProps<{
  workouts: Workout[]
}>()

// Die Ereignisse der einzelnen Einheiten werden nur nach oben weitergereicht.
const emit = defineEmits<{
  edit: [id: number]
  delete: [id: number]
}>()
</script>

<template>
  <ul class="workouts">
    <!-- :key gibt jeder Einheit eine feste ID, damit Vue die Punkte beim Umsortieren richtig zuordnet. -->
    <WorkoutItem
      v-for="workout in workouts"
      :key="workout.id"
      :workout="workout"
      @edit="emit('edit', $event)"
      @delete="emit('delete', $event)"
    />
  </ul>
</template>
