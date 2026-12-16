<script setup lang="ts">
// Platzhalter, während etwas geladen wird.
defineProps<{ text: string }>()
</script>

<template>
  <div role="status">
    <p>{{ text }}</p>
    <v-skeleton-loader type="list-item-two-line@3" />
  </div>
</template>
