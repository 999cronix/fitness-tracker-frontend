<script setup lang="ts">
// Fehlerkarte mit "Erneut versuchen".
defineProps<{ message: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <v-card color="surface" class="pa-4" role="alert">
    <p>{{ message }}</p>
    <v-btn variant="outlined" @click="$emit('retry')">Erneut versuchen</v-btn>
  </v-card>
</template>
