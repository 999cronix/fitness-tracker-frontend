// Zustand der Oberfläche: die Einblendung unten und der Hinweis, dass der Server aufwacht.
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', () => {
  const message = ref('')
  const visible = ref(false)
  // So viele Anfragen warten gerade ungewöhnlich lange
  const slowRequests = ref(0)
  const waking = computed(() => slowRequests.value > 0)

  function notify(text: string) {
    message.value = text
    visible.value = true
  }

  return { message, visible, slowRequests, waking, notify }
})
