// Übergibt den Entwurf eines gestarteten Plans von der Seite "Pläne" an das Formular.
import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { PlanDraft } from '@/api/plans'

export const usePlanStartStore = defineStore('planStart', () => {
  const pending = shallowRef<PlanDraft | null>(null)

  function put(draft: PlanDraft) {
    pending.value = draft
  }

  // Liefert den Entwurf genau einmal.
  function take(): PlanDraft | null {
    const draft = pending.value
    pending.value = null
    return draft
  }

  return { put, take }
})
