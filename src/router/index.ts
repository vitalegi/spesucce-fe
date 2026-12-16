import { createRouter, createWebHistory, type RouterHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { installAuthGuard } from '@vitalegi/auth-cognito'
import { useAuthStore } from '@/stores/auth'
import { useSessionStore } from '@/stores/session'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
  }
}

export function createAppRouter(
  history: RouterHistory = createWebHistory(import.meta.env.BASE_URL),
) {
  const router = createRouter({
    history,
    routes: [
      { path: '/', name: 'home', component: HomeView },
      { path: '/callback', name: 'callback', component: () => import('../views/CallbackView.vue') },
      {
        path: '/boards',
        name: 'boards',
        component: () => import('../views/BoardsView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/boards/:boardId/entries',
        name: 'entries',
        component: () => import('../views/EntriesView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/boards/:boardId/recurrences',
        name: 'recurrences',
        component: () => import('../views/RecurrencesView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/boards/:boardId/transfers',
        name: 'transfers',
        component: () => import('../views/TransfersView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/boards/:boardId/stats',
        name: 'stats',
        component: () => import('../views/StatsView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/boards/:boardId/goals',
        name: 'goals',
        component: () => import('../views/GoalsView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/boards/:boardId/settings',
        name: 'board-settings',
        component: () => import('../views/BoardSettingsView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/profile',
        name: 'profile',
        component: () => import('../views/ProfileView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/invite/:token',
        name: 'invite',
        component: () => import('../views/InviteAcceptView.vue'),
        props: true,
      },
      {
        path: '/session-expired',
        name: 'session-expired',
        component: () => import('../views/SessionExpiredView.vue'),
      },
      {
        path: '/:pathMatch(.*)*',
        name: 'not-found',
        component: () => import('../views/NotFoundView.vue'),
      },
    ],
  })

  // Al primo ingresso ripristina la sessione dal cookie di refresh, poi protegge le rotte con
  // meta.requiresAuth (senza sessione -> home). Senza rete vale anche la modalita' offline dell'ultimo utente.
  installAuthGuard(router, () => {
    const auth = useAuthStore()
    const session = useSessionStore()
    return {
      get isAuthenticated() {
        return session.canUse
      },
      refresh: () => auth.refresh(),
    }
  })

  return router
}

const router = createAppRouter()

export default router
