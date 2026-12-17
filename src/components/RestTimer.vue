<script setup lang="ts">
// Die laufende Pause als Ring mit Restzeit.
import { computed } from 'vue'

const props = defineProps<{ remaining: number; total: number }>()
defineEmits<{ skip: [] }>()

const share = computed(() => Math.min(100, (props.remaining / props.total) * 100))
const time = computed(
  () => `${Math.floor(props.remaining / 60)}:${String(props.remaining % 60).padStart(2, '0')}`,
)
</script>

<template>
  <div class="rest">
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <circle class="track" cx="60" cy="60" r="54" />
      <circle
        class="fill"
        cx="60"
        cy="60"
        r="54"
        pathLength="100"
        :stroke-dasharray="`${share} 100`"
        transform="rotate(-90 60 60)"
      />
    </svg>
    <span class="time" role="timer" aria-label="Restliche Pause">{{ time }}</span>
    <v-btn class="skip" variant="text" size="small" @click="$emit('skip')">
      Pause überspringen
    </v-btn>
  </div>
</template>

<style scoped>
.rest {
  display: grid;
  justify-items: center;
  margin-bottom: var(--space-3);
}

svg,
.time {
  grid-area: 1 / 1;
  width: 120px;
}

.time {
  align-self: center;
  text-align: center;
  font-size: 2rem;
  font-weight: 800;
}

circle {
  fill: none;
  stroke-width: 8;
}

.track {
  stroke: var(--border-strong);
}

.fill {
  stroke: var(--brand);
}
</style>
