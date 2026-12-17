// Router-Setup. Legt fest, welche Seite zu welcher Adresse (URL) gehört.
import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import LoginView from '@/views/LoginView.vue'
import LoginCallbackView from '@/views/LoginCallbackView.vue'
import PlansView from '@/views/PlansView.vue'
import ExercisesView from '@/views/ExercisesView.vue'
import SettingsView from '@/views/SettingsView.vue'
import { CALLBACK_PATH, isAuthenticated } from '@/auth/okta'

// "meta" erweitert die Routen-Angaben um unser eigenes Feld requiresAuth.
declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    // Vollbild ohne Navigation
    bare?: boolean
    // Überschrift in der oberen Leiste
    title?: string
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Startseite mit den Trainings, nur für angemeldete Nutzer
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { requiresAuth: true, title: 'Training' },
    },
    {
      path: '/training/live',
      name: 'live',
      component: () => import('@/views/LiveView.vue'),
      meta: { requiresAuth: true, bare: true, title: 'Live-Training' },
    },
    {
      path: '/plans',
      name: 'plans',
      component: PlansView,
      meta: { requiresAuth: true, title: 'Pläne' },
    },
    {
      path: '/progress',
      name: 'progress',
      // erst beim Öffnen laden, die Diagramm-Bibliothek ist groß
      component: () => import('@/views/ProgressView.vue'),
      meta: { requiresAuth: true, title: 'Fortschritt' },
    },
    {
      path: '/exercises',
      name: 'exercises',
      component: ExercisesView,
      meta: { requiresAuth: true, title: 'Übungen' },
    },
    {
      path: '/settings',
      name: 'settings',
      component: SettingsView,
      meta: { requiresAuth: true, title: 'Einstellungen' },
    },
    // Seite mit dem Anmelde-Button
    { path: '/login', name: 'login', component: LoginView },
    // Hierhin leitet Okta nach der Anmeldung zurück
    { path: CALLBACK_PATH, name: 'login-callback', component: LoginCallbackView },
    // Musterseite für das Design, landet nicht im fertigen Build
    ...(import.meta.env.DEV
      ? [{ path: '/design', name: 'design', component: () => import('@/views/DesignView.vue') }]
      : []),
    // Unbekannte Adressen führen zur Startseite
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// Läuft vor jedem Seitenwechsel. Wer nicht angemeldet ist, landet auf /login.
// Die gewünschte Seite merken wir uns in ?redirect=..., damit es nach der Anmeldung dort weitergeht.
router.beforeEach(async (to) => {
  if (!to.meta.requiresAuth || (await isAuthenticated())) {
    return true
  }
  return { name: 'login', query: { redirect: to.fullPath } }
})

// Jede Seite bekommt ihren Namen in den Browser-Tab, auch für Screenreader.
router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · Fitness-Tracker` : 'Fitness-Tracker'
})

export default router
