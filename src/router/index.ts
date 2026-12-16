// Router-Setup. Legt fest, welche Seite zu welcher Adresse (URL) gehört.
import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import LoginView from '@/views/LoginView.vue'
import LoginCallbackView from '@/views/LoginCallbackView.vue'
import { CALLBACK_PATH, isAuthenticated } from '@/auth/okta'

// "meta" erweitert die Routen-Angaben um unser eigenes Feld requiresAuth.
declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Startseite mit den Trainings, nur für angemeldete Nutzer
    { path: '/', name: 'home', component: HomeView, meta: { requiresAuth: true } },
    // Seite mit dem Anmelde-Button
    { path: '/login', name: 'login', component: LoginView },
    // Hierhin leitet Okta nach der Anmeldung zurück
    { path: CALLBACK_PATH, name: 'login-callback', component: LoginCallbackView },
    // Musterseite für das Design, landet nicht im fertigen Build
    ...(import.meta.env.DEV
      ? [{ path: '/design', name: 'design', component: () => import('@/views/DesignView.vue') }]
      : []),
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

export default router
