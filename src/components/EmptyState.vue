<script setup lang="ts">
// Hinweis bei einer leeren Liste, mit Knopf zur nächsten sinnvollen Aktion.
defineProps<{ text: string; action?: string }>()
defineEmits<{ action: [] }>()
</script>

<template>
  <v-card color="surface" class="pa-6 text-center">
    <p>{{ text }}</p>
    <v-btn v-if="action" color="primary" @click="$emit('action')">{{ action }}</v-btn>
  </v-card>
</template>
