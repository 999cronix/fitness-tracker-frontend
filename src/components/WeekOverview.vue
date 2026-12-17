<script setup lang="ts">
// Die laufende Woche auf der Startseite: Wochenziel-Ring, Volumen-Bogen und vier Kennzahlen.
import { ref, watch } from 'vue'
import ArcGauge from './ArcGauge.vue'
import RingGauge from './RingGauge.vue'
import StatCard from './StatCard.vue'
import { fetchSummary, type Summary } from '@/api/stats'

// Ändert sich "version", haben sich die Trainings geändert.
const props = defineProps<{ version: unknown }>()

const summary = ref<Summary | null>(null)
let request = 0

watch(
  () => props.version,
  async () => {
    const current = ++request
    try {
      const loaded = await fetchSummary()
      if (current === request) summary.value = loaded
    } catch {
      // Die Übersicht ist eine Zugabe. Ohne sie bleiben Formular und Liste benutzbar.
    }
  },
  { immediate: true },
)

const kg = (value: number) => `${value.toLocaleString('de-DE')} kg`
</script>

<template>
  <section v-if="summary" class="week mb-4" aria-label="Diese Woche">
    <p v-if="summary.workoutsThisWeek === 0" class="hint">
      Diese Woche noch kein Training. Los geht's.
    </p>
    <div class="gauges">
      <RingGauge :value="summary.workoutsThisWeek" :max="summary.weeklyGoal" label="Wochenziel" />
      <ArcGauge
        :value="summary.volumeThisWeekKg"
        :average="summary.volumeAvg4WeeksKg"
        label="Wochenvolumen"
      />
    </div>
    <div class="tiles">
      <StatCard label="Trainings" :value="String(summary.workoutsThisWeek)" />
      <StatCard label="Volumen" :value="kg(summary.volumeThisWeekKg)" />
      <StatCard label="Sätze" :value="String(summary.setsThisWeek)" />
      <StatCard
        label="Bestes 1RM"
        :value="summary.bestE1rmKg === null ? '–' : kg(summary.bestE1rmKg)"
      />
    </div>
  </section>
</template>

<style scoped>
.hint {
  color: var(--text-muted);
}

.gauges {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--space-4);
  align-items: center;
  margin-bottom: var(--space-4);
}

/* kleiner als auf der Musterseite, damit das Formular nicht zu weit nach unten rutscht */
.gauges > * {
  max-width: 180px;
}

.tiles {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-3);
}
</style>
