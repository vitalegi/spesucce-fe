import { createRouter, createWebHistory, type RouterHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { useAuthStore } from '@/stores/auth'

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

  // Al primo ingresso si tenta di rigenerare la sessione dal cookie di refresh, poi si decide.
  let bootstrap: Promise<boolean> | null = null
  router.beforeEach(async (to) => {
    const auth = useAuthStore()
    if (!bootstrap) bootstrap = auth.refresh()
    await bootstrap
    if (to.meta.requiresAuth && !auth.isAuthenticated) {
      return { name: 'home' }
    }
  })

  return router
}

const router = createAppRouter()

export default router
