<script setup lang="ts">
// Ring für das Wochenziel: Wert von Ziel, voll ab erreichtem Ziel.
import { computed } from 'vue'

const props = defineProps<{ value: number; max: number; label: string }>()

const share = computed(() =>
  props.max > 0 ? Math.min(100, Math.max(0, (props.value / props.max) * 100)) : 0,
)
</script>

<template>
  <div class="ring" role="img" :aria-label="`${label}: ${value} von ${max}`">
    <svg viewBox="0 0 240 240" aria-hidden="true">
      <circle class="track" cx="120" cy="120" r="113" />
      <!-- pathLength="100" macht die Strichlänge zu Prozenten -->
      <circle
        v-if="share > 0"
        class="fill"
        cx="120"
        cy="120"
        r="113"
        pathLength="100"
        :stroke-dasharray="`${share} 100`"
        transform="rotate(-90 120 120)"
      />
      <circle v-else class="fill empty" cx="120" cy="120" r="113" stroke-dasharray="0 100" />
    </svg>
    <div class="center">
      <span class="number">{{ value }} von {{ max }}</span>
      <span class="label">{{ label }}</span>
    </div>
  </div>
</template>

<style scoped>
.ring {
  position: relative;
  width: min(240px, 100%);
  margin-inline: auto;
}

svg {
  display: block;
  width: 100%;
}

circle {
  fill: none;
  stroke-width: 14;
}

.track {
  stroke: var(--border-strong);
}

.fill {
  stroke: var(--brand);
  stroke-linecap: round;
}

.empty {
  stroke: transparent;
}

.center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.number {
  font-size: 2rem;
  font-weight: 800;
}

.label {
  color: var(--text-muted);
}
</style>
