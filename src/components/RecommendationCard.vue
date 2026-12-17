<script setup lang="ts">
// Zeigt unter der gewählten Übung, was beim nächsten Satz dran ist. Überschrieben wird nie von selbst.
import { computed, ref, watch } from 'vue'
import { fetchRecommendation } from '@/api/recommendations'
import type { Recommendation } from '@/types/workout'

// readonly: nur anzeigen, ohne "Übernehmen"
const props = defineProps<{ exerciseId: number; readonly?: boolean }>()

const emit = defineEmits<{
  apply: [values: { weightKg: number; reps: number }]
}>()

const labels: Record<Recommendation['action'], string> = {
  INCREASE_WEIGHT: 'Gewicht erhöhen',
  INCREASE_REPS: 'Wiederholungen steigern',
  HOLD: 'Gewicht halten',
  DECREASE: 'Gewicht senken',
  AFTER_BREAK: 'Nach der Pause',
  NO_DATA: '',
}

const result = ref<Recommendation | null>(null)

watch(
  () => props.exerciseId,
  async (id) => {
    result.value = null
    try {
      const loaded = await fetchRecommendation(id)
      // Inzwischen kann eine andere Übung gewählt sein.
      if (id === props.exerciseId) result.value = loaded
    } catch {
      // Die Empfehlung ist nur ein Hinweis. Ohne sie bleibt das Formular voll benutzbar.
    }
  },
  { immediate: true },
)

const date = computed(() =>
  result.value?.basedOnDate
    ? new Date(`${result.value.basedOnDate}T00:00`).toLocaleDateString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : '',
)

function apply() {
  const { weightKg, targetReps } = result.value ?? {}
  if (weightKg != null && targetReps != null) emit('apply', { weightKg, reps: targetReps })
}
</script>

<template>
  <aside v-if="result" class="recommendation" aria-label="Empfehlung">
    <template v-if="result.weightKg != null">
      <p class="headline">
        Empfehlung: {{ result.weightKg.toLocaleString('de-DE') }} kg × {{ result.targetReps }},
        {{ labels[result.action] }}
      </p>
      <p class="reason">
        {{ result.reason }} <span v-if="date">Stand: {{ date }}</span>
      </p>
      <v-btn v-if="!readonly" variant="outlined" size="small" @click="apply">Übernehmen</v-btn>
    </template>
    <p v-else class="reason">{{ result.reason }}</p>
  </aside>
</template>

<style scoped>
.recommendation {
  margin-bottom: var(--space-3);
  padding: var(--space-3);
  border-left: 3px solid var(--border);
}

.headline {
  margin: 0;
  font-weight: 700;
}

.reason {
  margin: var(--space-1) 0 var(--space-2);
  color: var(--text-muted);
  font-size: 0.875rem;
}
</style>
