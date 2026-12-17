<script setup lang="ts">
// Kennzahl-Kachel: Beschriftung, große Zahl und optional der Unterschied zum Schnitt in Prozent.
defineProps<{ label: string; value: string; change?: number | null }>()
</script>

<template>
  <v-card color="surface-2" class="stat pa-4">
    <p class="label">{{ label }}</p>
    <p class="value">{{ value }}</p>
    <p v-if="change != null" class="change">
      {{ change >= 0 ? '▲' : '▼' }} {{ Math.abs(change) }} % zum 4-Wochen-Schnitt
    </p>
  </v-card>
</template>

<style scoped>
p {
  margin: 0;
}

.label {
  color: var(--text-muted);
  font-size: 0.75rem;
  text-transform: uppercase;
}

.value {
  /* kleiner auf schmalen Kacheln, damit Zahl und Einheit in einer Zeile bleiben */
  font-size: clamp(1.375rem, 6.5vw, 2rem);
  font-weight: 800;
  overflow-wrap: anywhere;
}

.change {
  color: var(--text-muted);
  font-size: 0.875rem;
}
</style>
