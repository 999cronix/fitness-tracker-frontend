<script setup lang="ts">
// Seite "Pläne": ansehen, umbenennen, löschen und ein Training daraus starten.
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { fetchExercises } from '@/api/exercises'
import {
  deletePlan,
  fetchPlans,
  savePlan,
  startPlan,
  type Plan,
  type PlanItemInput,
} from '@/api/plans'
import { getUserId } from '@/auth/okta'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import PlanEditor from '@/components/PlanEditor.vue'
import { loadDraft } from '@/composables/draft'
import { hasLiveSession } from '@/composables/liveSession'
import { usePlanStartStore } from '@/stores/planStart'
import { useUiStore } from '@/stores/ui'
import type { Exercise } from '@/types/workout'

const router = useRouter()
const planStart = usePlanStartStore()
const ui = useUiStore()

const plans = ref<Plan[]>([])
const loading = ref(true)
const error = ref('')
const actionError = ref('')

const message = (err: unknown) => (err instanceof Error ? err.message : 'Unbekannter Fehler')

async function load() {
  loading.value = true
  error.value = ''
  try {
    plans.value = await fetchPlans()
  } catch (err) {
    error.value = message(err)
  } finally {
    loading.value = false
  }
}

onMounted(load)

// Plan, bei dem erst wegen eines angefangenen Trainings gefragt wird
const toReplace = ref<{ plan: Plan; live: boolean } | null>(null)
const starting = ref(false)

async function start(plan: Plan, live = false) {
  try {
    const userId = await getUserId()
    if (live ? hasLiveSession(userId) : loadDraft(userId)) {
      toReplace.value = { plan, live }
      return
    }
  } catch {
    // Ohne Kennung gibt es nichts, was man verlieren könnte.
  }
  await run(plan, live)
}

async function run(plan: Plan, live: boolean) {
  toReplace.value = null
  actionError.value = ''
  starting.value = true
  try {
    planStart.put(await startPlan(plan.id))
    router.push(live ? '/training/live' : '/')
  } catch (err) {
    actionError.value = message(err)
  } finally {
    starting.value = false
  }
}

// null: Editor geschlossen, 'neu': neuer Plan, sonst der bearbeitete Plan
const editing = ref<Plan | 'neu' | null>(null)
const exercises = ref<Exercise[]>([])
const saving = ref(false)
const editorError = ref('')

async function edit(plan: Plan | 'neu') {
  actionError.value = ''
  editorError.value = ''
  try {
    exercises.value = await fetchExercises()
    editing.value = plan
  } catch (err) {
    actionError.value = message(err)
  }
}

async function save(name: string, items: PlanItemInput[]) {
  const target = editing.value
  if (target === null) return
  editorError.value = ''
  saving.value = true
  try {
    const saved = await savePlan(target === 'neu' ? null : target.id, name, items)
    plans.value = [...plans.value.filter((p) => p.id !== saved.id), saved].sort((a, b) =>
      a.name.localeCompare(b.name, 'de'),
    )
    editing.value = null
    ui.notify(`Plan „${saved.name}“ gespeichert.`)
  } catch (err) {
    // Der Editor bleibt offen, damit die Eingaben nicht verloren gehen.
    editorError.value = message(err)
  } finally {
    saving.value = false
  }
}

function onExerciseCreated(exercise: Exercise) {
  exercises.value = [...exercises.value, exercise]
}

const toDelete = ref<Plan | null>(null)

async function confirmDelete() {
  const plan = toDelete.value
  if (!plan) return
  toDelete.value = null
  actionError.value = ''
  try {
    await deletePlan(plan.id)
    plans.value = plans.value.filter((p) => p.id !== plan.id)
    ui.notify(`${plan.name} gelöscht.`)
  } catch (err) {
    actionError.value = message(err)
  }
}
</script>

<template>
  <LoadingState v-if="loading" text="Lade Pläne..." />
  <ErrorState v-else-if="error" :message="error" @retry="load" />
  <template v-else>
    <p v-if="actionError" role="alert">{{ actionError }}</p>
    <v-btn v-if="plans.length > 0" variant="outlined" block class="mb-3" @click="edit('neu')">
      Neuer Plan
    </v-btn>
    <EmptyState
      v-if="plans.length === 0"
      text="Noch keine Pläne. Lege einen neuen an oder speichere ein Training über „Als Plan speichern“."
      action="Neuer Plan"
      @action="edit('neu')"
    />
    <ul v-else class="plans">
      <v-card v-for="plan in plans" :key="plan.id" tag="li" color="surface" class="pa-4">
        <h2 class="name">{{ plan.name }}</h2>
        <ul class="items">
          <li v-for="item in plan.items" :key="item.position">
            {{ item.exerciseName }} · {{ item.sets }} {{ item.sets === 1 ? 'Satz' : 'Sätze' }}
          </li>
        </ul>
        <v-btn color="primary" block :disabled="starting" @click="start(plan)">
          Training starten
        </v-btn>
        <v-btn
          variant="outlined"
          block
          class="mt-2"
          :disabled="starting"
          @click="start(plan, true)"
        >
          Im Live-Modus
        </v-btn>
        <div class="actions">
          <v-btn variant="text" @click="edit(plan)">Bearbeiten</v-btn>
          <v-btn variant="text" color="error" @click="toDelete = plan">Löschen</v-btn>
        </div>
      </v-card>
    </ul>
  </template>

  <PlanEditor
    v-if="editing"
    :plan="editing === 'neu' ? null : editing"
    :exercises="exercises"
    :saving="saving"
    :error="editorError"
    @close="editing = null"
    @save="save"
    @exercise-created="onExerciseCreated"
  />
  <ConfirmDialog
    :model-value="toDelete !== null"
    title="Plan löschen?"
    :text="`${toDelete?.name ?? ''} wird gelöscht. Deine Trainings bleiben erhalten.`"
    confirm-label="Löschen"
    @update:model-value="toDelete = null"
    @confirm="confirmDelete"
  />
  <ConfirmDialog
    :model-value="toReplace !== null"
    title="Angefangenes Training ersetzen?"
    text="Du hast ein noch nicht gespeichertes Training. Es wird durch den Plan ersetzt."
    confirm-label="Ersetzen"
    @update:model-value="toReplace = null"
    @confirm="toReplace && run(toReplace.plan, toReplace.live)"
  />
</template>

<style scoped>
.plans {
  display: grid;
  gap: var(--space-3);
  padding: 0;
  list-style: none;
}

.name {
  margin: 0;
  font-size: 1.125rem;
}

.items {
  margin: var(--space-2) 0 var(--space-3);
  padding: 0;
  list-style: none;
  color: var(--text-muted);
}

.actions {
  display: flex;
  justify-content: space-between;
  margin-top: var(--space-2);
}
</style>
