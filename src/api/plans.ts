// Trainingspläne im Backend.
import { apiRequest } from './http'

export interface PlanItem {
  exerciseId: number
  exerciseName: string
  position: number
  sets: number
}

export interface Plan {
  id: number
  name: string
  items: PlanItem[]
}

// Vorbereitete Sätze für ein Training. Ohne Empfehlung sind Gewicht und Wiederholungen null.
export interface PlanDraft {
  note: string
  sets: {
    exerciseId: number
    exerciseName: string
    weightKg: number | null
    reps: number | null
    warmup: boolean
    recommended: boolean
  }[]
}

export async function fetchPlans(): Promise<Plan[]> {
  const response = await apiRequest('/plans')
  return response.json()
}

export async function createPlanFromWorkout(workoutId: number, name: string): Promise<Plan> {
  const response = await apiRequest(`/plans/from-workout/${workoutId}`, 'POST', { name })
  return response.json()
}

// Das Backend ersetzt den ganzen Plan, deshalb gehen die Positionen unverändert mit.
export async function renamePlan(plan: Plan, name: string): Promise<Plan> {
  const items = plan.items.map(({ exerciseId, sets }) => ({ exerciseId, sets }))
  const response = await apiRequest(`/plans/${plan.id}`, 'PUT', { name, items })
  return response.json()
}

export async function deletePlan(id: number): Promise<void> {
  await apiRequest(`/plans/${id}`, 'DELETE')
}

export async function startPlan(id: number): Promise<PlanDraft> {
  const response = await apiRequest(`/plans/${id}/start`)
  return response.json()
}
