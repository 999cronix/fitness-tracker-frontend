<script setup lang="ts">
// Löschen aller Daten: erst nach Eingabe des Wortes LÖSCHEN.
import { ref, watch } from 'vue'

const props = defineProps<{ modelValue: boolean }>()

defineEmits<{
  'update:modelValue': [open: boolean]
  confirm: []
}>()

const WORD = 'LÖSCHEN'
const typed = ref('')

watch(
  () => props.modelValue,
  () => (typed.value = ''),
)
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    max-width="400"
    aria-label="Alle Daten löschen?"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <v-card color="surface-2" title="Alle Daten löschen?">
      <v-card-text>
        <p>
          Trainings, Pläne, eigene Übungen und Wiederholungsbereiche werden unwiderruflich gelöscht.
          Dein Konto bei Okta bleibt.
        </p>
        <label for="delete-word">Zum Bestätigen {{ WORD }} eingeben</label>
        <input id="delete-word" v-model="typed" type="text" autocomplete="off" />
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn data-test="abbrechen" @click="$emit('update:modelValue', false)">Abbrechen</v-btn>
        <v-btn
          color="error"
          variant="outlined"
          data-test="bestaetigen"
          :disabled="typed !== WORD"
          @click="$emit('confirm')"
        >
          Löschen
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
