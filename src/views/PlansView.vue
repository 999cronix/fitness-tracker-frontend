<script setup lang="ts">
// Seite "Pläne": ansehen, umbenennen, löschen und ein Training daraus starten.
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { deletePlan, fetchPlans, renamePlan, startPlan, type Plan } from '@/api/plans'
import { getUserId } from '@/auth/okta'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import NameDialog from '@/components/NameDialog.vue'
import { loadDraft } from '@/composables/draft'
import { usePlanStartStore } from '@/stores/planStart'
import { useUiStore } from '@/stores/ui'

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

// Plan, bei dem erst nach dem angefangenen Training gefragt wird
const toReplace = ref<Plan | null>(null)
const starting = ref(false)

async function start(plan: Plan) {
  try {
    if (loadDraft(await getUserId())) {
      toReplace.value = plan
      return
    }
  } catch {
    // Ohne Kennung gibt es keinen Entwurf, den man verlieren könnte.
  }
  await run(plan)
}

async function run(plan: Plan) {
  toReplace.value = null
  actionError.value = ''
  starting.value = true
  try {
    planStart.put(await startPlan(plan.id))
    router.push('/')
  } catch (err) {
    actionError.value = message(err)
  } finally {
    starting.value = false
  }
}

const toRename = ref<Plan | null>(null)

async function rename(name: string) {
  const plan = toRename.value
  if (!plan) return
  toRename.value = null
  actionError.value = ''
  try {
    const saved = await renamePlan(plan, name)
    plans.value = plans.value.map((p) => (p.id === saved.id ? saved : p))
  } catch (err) {
    actionError.value = message(err)
  }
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
    <v-card v-if="plans.length === 0" color="surface" class="pa-6 text-center">
      <p>Noch keine Pläne.</p>
      <p>Speichere ein Training über „Als Plan speichern“ auf der Seite „Training“.</p>
    </v-card>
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
        <div class="actions">
          <v-btn variant="text" @click="toRename = plan">Umbenennen</v-btn>
          <v-btn variant="text" color="error" @click="toDelete = plan">Löschen</v-btn>
        </div>
      </v-card>
    </ul>
  </template>

  <NameDialog
    :model-value="toRename !== null"
    title="Plan umbenennen"
    :initial="toRename?.name"
    @update:model-value="toRename = null"
    @confirm="rename"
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
    @confirm="toReplace && run(toReplace)"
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
