// Tests für die wiederverwendbaren Bausteine: Laden, Leer, Fehler, Bestätigung und Einblendung.
import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import LoadingState from '../LoadingState.vue'
import EmptyState from '../EmptyState.vue'
import ErrorState from '../ErrorState.vue'
import ConfirmDialog from '../ConfirmDialog.vue'
import AppSnackbar from '../AppSnackbar.vue'
import { useUiStore } from '@/stores/ui'

const inBody = (selector: string) => document.body.querySelector<HTMLElement>(selector)!

describe('Zustände', () => {
  it('LoadingState sagt, was geladen wird', () => {
    const wrapper = mount(LoadingState, { props: { text: 'Lade Trainings...' } })
    expect(wrapper.get('[role="status"]').text()).toContain('Lade Trainings...')
  })

  it('EmptyState zeigt den Satz und meldet den Knopf', async () => {
    const wrapper = mount(EmptyState, { props: { text: 'Nichts da.', action: 'Anlegen' } })
    expect(wrapper.text()).toContain('Nichts da.')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('action')).toHaveLength(1)
  })

  it('ErrorState bietet "Erneut versuchen"', async () => {
    const wrapper = mount(ErrorState, { props: { message: 'Kaputt.' } })
    expect(wrapper.get('[role="alert"]').text()).toContain('Kaputt.')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })

  it('ConfirmDialog meldet Bestätigen und Abbrechen', async () => {
    const wrapper = mount(ConfirmDialog, {
      props: { modelValue: true, title: 'Löschen?', text: 'Wirklich?', confirmLabel: 'Löschen' },
    })
    await flushPromises()
    expect(document.body.textContent).toContain('Wirklich?')

    inBody('[data-test="bestaetigen"]').click()
    inBody('[data-test="abbrechen"]').click()

    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })

  it('AppSnackbar zeigt die Meldung aus dem ui-Store', async () => {
    mount(AppSnackbar)
    useUiStore().notify('Training gelöscht.')
    await flushPromises()
    expect(inBody('[role="status"]').textContent).toContain('Training gelöscht.')
  })
})
