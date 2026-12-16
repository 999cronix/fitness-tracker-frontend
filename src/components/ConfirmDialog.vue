<script setup lang="ts">
// Rückfrage vor dem Löschen. Der gefährliche Knopf ist rot und nie der Hauptknopf.
defineProps<{
  modelValue: boolean
  title: string
  text: string
  confirmLabel: string
}>()

defineEmits<{
  'update:modelValue': [open: boolean]
  confirm: []
}>()
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    max-width="400"
    :aria-label="title"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <v-card color="surface-2" :title="title" :text="text">
      <v-card-actions>
        <v-spacer />
        <v-btn data-test="abbrechen" @click="$emit('update:modelValue', false)">Abbrechen</v-btn>
        <v-btn color="error" variant="outlined" data-test="bestaetigen" @click="$emit('confirm')">
          {{ confirmLabel }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
