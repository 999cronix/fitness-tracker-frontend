<script setup lang="ts">
// Musterseite für Farben und Bausteine. Nur im Entwicklungsmodus erreichbar (/design).
import { useTheme } from 'vuetify'

const theme = useTheme()

function toggleTheme() {
  theme.change(theme.global.current.value.dark ? 'light' : 'dark')
}
</script>

<template>
  <h1>Design-Muster</h1>
  <v-btn color="primary" class="mr-2" @click="toggleTheme">Hell / Dunkel</v-btn>
  <v-btn variant="outlined">Zweiter Knopf</v-btn>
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
