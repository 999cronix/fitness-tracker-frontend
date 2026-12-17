// Pausentimer. Er merkt sich das Ende als Uhrzeit, damit er auch im Hintergrund stimmt.
import { computed, onScopeDispose, ref, type Ref } from 'vue'

export const MIN_REST = 30
export const MAX_REST = 300

export function useRestTimer(endsAt: Ref<number | null>) {
  const now = ref(Date.now())
  const tick = () => (now.value = Date.now())
  const interval = setInterval(tick, 250)
  document.addEventListener('visibilitychange', tick)
  onScopeDispose(() => {
    clearInterval(interval)
    document.removeEventListener('visibilitychange', tick)
  })

  const remaining = computed(() =>
    endsAt.value === null ? 0 : Math.max(0, Math.ceil((endsAt.value - now.value) / 1000)),
  )

  function start(seconds: number) {
    tick()
    endsAt.value = now.value + Math.min(MAX_REST, Math.max(MIN_REST, seconds)) * 1000
  }

  const stop = () => (endsAt.value = null)

  return { now, remaining, start, stop }
}
