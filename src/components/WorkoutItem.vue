<script setup lang="ts">
// Zeigt genau einen Trainingseintrag als Listenpunkt (<li>) an.
import type { WorkoutEntry } from '@/types/WorkoutEntry'

// defineProps legt fest, welche Daten die Komponente von außen bekommt.
// "entry" ist die Eingabe, die der Elternteil (WorkoutList) mitgibt.
defineProps<{
  entry: WorkoutEntry
}>()

// Meldet nach oben, dass dieser Eintrag gelöscht werden soll (mit seiner id).
const emit = defineEmits<{
  delete: [id: number]
}>()
</script>

<template>
  <li>
    {{ entry.exercise }}: {{ entry.weightKg }} kg, {{ entry.reps }} Wdh. ({{ entry.date }})
    <button type="button" @click="emit('delete', entry.id)">Löschen</button>
  </li>
</template>
