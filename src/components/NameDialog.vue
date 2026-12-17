<script setup lang="ts">
// Fragt nach einem Namen, zum Beispiel für einen Plan.
import { ref, watch } from 'vue'

const props = defineProps<{ modelValue: boolean; title: string; initial?: string }>()

const emit = defineEmits<{
  'update:modelValue': [open: boolean]
  confirm: [name: string]
}>()

const name = ref('')
const error = ref('')

// Bei jedem Öffnen neu befüllen
watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    name.value = props.initial ?? ''
    error.value = ''
  },
  { immediate: true },
)

function save() {
  if (name.value.trim() === '') {
    error.value = 'Bitte einen Namen eingeben.'
    return
  }
  emit('confirm', name.value.trim())
}
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    max-width="400"
    :aria-label="title"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <v-card color="surface-2" :title="title" class="pa-2">
      <form class="px-4" novalidate @submit.prevent="save">
        <label for="plan-name">Name</label>
        <input id="plan-name" v-model="name" type="text" maxlength="100" autocomplete="off" />
        <p v-if="error" role="alert">{{ error }}</p>
        <div class="actions">
          <v-btn data-test="abbrechen" @click="$emit('update:modelValue', false)">Abbrechen</v-btn>
          <v-btn type="submit" color="primary" data-test="name-speichern">Speichern</v-btn>
        </div>
      </form>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  padding-bottom: var(--space-3);
}
</style>
