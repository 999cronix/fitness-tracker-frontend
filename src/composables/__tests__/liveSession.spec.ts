import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import { hasLiveSession, useLiveSession } from '../liveSession'
import { useRestTimer } from '../restTimer'

const plan = {
  note: '',
  sets: [1, 1, 2].map((id) => ({
    exerciseId: id,
    exerciseName: id === 1 ? 'Bankdrücken' : 'Rudern',
    weightKg: id === 1 ? 60 : null,
    reps: id === 1 ? 8 : null,
    warmup: false,
    recommended: id === 1,
  })),
}

describe('useLiveSession', () => {
  beforeEach(() => localStorage.clear())

  it('startet aus einem Plan mit vorbelegten Werten', () => {
    const live = useLiveSession('u1', plan)

    expect(live.sets.value.map((s) => [s.weight, s.reps])).toEqual([
      ['60', '8'],
      ['60', '8'],
      ['', ''],
    ])
    expect(live.current.value?.exerciseId).toBe(1)
  })

  it('schließt Sätze nur mit gültigen Werten ab und geht zum nächsten offenen', () => {
    const live = useLiveSession('u1', plan)

    expect(live.complete()).toBe(true)
    expect(live.current.value?.key).toBe(live.sets.value[1]!.key)
    live.complete()
    expect(live.current.value?.exerciseId).toBe(2)
    expect(live.complete()).toBe(false)
  })

  it('ist nach dem Neuladen wieder da', () => {
    useLiveSession('u1', plan).complete()

    const reloaded = useLiveSession('u1', null)

    expect(reloaded.sets.value.map((s) => s.done)).toEqual([true, false, false])
    expect(hasLiveSession('u1')).toBe(true)
    expect(hasLiveSession('u2')).toBe(false)
  })

  it('übergibt nur abgeschlossene Sätze und nichts ohne Satz', () => {
    const live = useLiveSession('u1', plan)
    expect(live.toInput('2026-12-17')).toBeNull()

    live.current.value!.warmup = true
    live.complete()

    expect(live.toInput('2026-12-17')).toEqual({
      date: '2026-12-17',
      note: null,
      sets: [{ exerciseId: 1, weightKg: 60, reps: 8, warmup: true }],
    })
  })

  it('hängt Sätze an und übernimmt Werte vom letzten Satz der Übung', () => {
    const live = useLiveSession('u1', null)
    live.addExercise(2, 'Rudern')
    Object.assign(live.current.value!, { weight: '40', reps: '10' })
    live.complete()
    live.addSet()

    expect(live.current.value).toMatchObject({ exerciseId: 2, weight: '40', done: false })
  })

  it('verwirft alles', () => {
    useLiveSession('u1', plan).discard()

    expect(hasLiveSession('u1')).toBe(false)
  })
})

describe('useRestTimer', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('rechnet mit der Uhrzeit, auch nach einem Tabwechsel', () => {
    vi.setSystemTime(0)
    const scope = effectScope()
    const timer = scope.run(() => useRestTimer(ref<number | null>(null)))!
    timer.start(90)
    expect(timer.remaining.value).toBe(90)

    // Im Hintergrund laufen keine Intervalle, nur die Uhr
    vi.setSystemTime(60_000)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(timer.remaining.value).toBe(30)

    vi.advanceTimersByTime(31_000)
    expect(timer.remaining.value).toBe(0)
    scope.stop()
  })
})
