<script setup lang="ts">
// Musterseite für Farben und Bausteine. Nur im Entwicklungsmodus erreichbar (/design).
import { useTheme } from 'vuetify'
import ArcGauge from '@/components/ArcGauge.vue'
import ChartCard from '@/components/ChartCard.vue'
import RingGauge from '@/components/RingGauge.vue'
import StatCard from '@/components/StatCard.vue'

const theme = useTheme()

function toggleTheme() {
  theme.change(theme.global.current.value.dark ? 'light' : 'dark')
}
</script>

<template>
  <h1>Design-Muster</h1>
  <v-btn color="primary" class="mr-2" @click="toggleTheme">Hell / Dunkel</v-btn>
  <v-btn variant="outlined">Zweiter Knopf</v-btn>
  <h2>Anzeigen</h2>
  <RingGauge :value="2" :max="3" label="Trainings" />
  <ArcGauge :value="8200" :average="9100" label="Wochenvolumen" />
  <StatCard label="Sätze" value="28" :change="4" class="mb-3" />
  <ChartCard
    title="Volumen pro Woche"
    type="bar"
    color="data-strain"
    unit="kg"
    :labels="['23.11.', '30.11.', '07.12.', '14.12.']"
    :values="[7400, 9100, 0, 8200]"
  />
  <ChartCard
    title="1RM-Verlauf"
    type="line"
    color="primary"
    unit="kg"
    :labels="['23.11.', '30.11.', '07.12.', '14.12.']"
    :values="[82, 84, 84, 87.5]"
  />
  <h2>Signalfarben</h2>
  <v-chip color="success" variant="flat" class="mr-2">▲ Erhöhen</v-chip>
  <v-chip color="warning" variant="flat" class="mr-2">● Halten</v-chip>
  <v-chip color="error" variant="flat">▼ Senken</v-chip>
  <h2>Karte und Feld</h2>
  <v-card color="surface-2" class="pa-4">
    <p>Nächstes Mal: 62,5 kg × 8</p>
    <v-text-field label="Gewicht in kg" inputmode="decimal" />
  </v-card>
  <h2>Einfache Elemente</h2>
  <label for="muster">Notiz</label>
  <input id="muster" type="text" />
  <button type="button">Speichern</button>
</template>
