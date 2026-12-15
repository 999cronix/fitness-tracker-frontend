<script setup lang="ts">
// Zeigt eine Trainingseinheit als Listenpunkt: Datum, Notiz und die Sätze.
import type { Workout } from '@/types/workout'

// "workout" ist die Eingabe, die der Elternteil (WorkoutList) mitgibt.
defineProps<{
  workout: Workout
}>()

// Meldet nach oben, dass diese Einheit bearbeitet oder gelöscht werden soll (mit ihrer id).
const emit = defineEmits<{
  edit: [id: number]
  delete: [id: number]
}>()
</script>

<template>
  <li class="workout">
    <strong>{{ workout.date }}</strong>
    <span v-if="workout.note"> – {{ workout.note }}</span>
    <ol class="sets">
      <li v-for="set in workout.sets" :key="set.id">
        {{ set.exerciseName }}: {{ set.weightKg }} kg × {{ set.reps }}
      </li>
    </ol>
    <button type="button" @click="emit('edit', workout.id)">Bearbeiten</button>
    <button type="button" @click="emit('delete', workout.id)">Löschen</button>
  </li>
</template>
