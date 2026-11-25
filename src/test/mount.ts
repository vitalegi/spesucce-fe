import { mount, type ComponentMountingOptions } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import ConfirmationService from 'primevue/confirmationservice'
import type { Router } from 'vue-router'
import type { Pinia } from 'pinia'
import type { Component } from 'vue'

/**
 * Monta un componente con PrimeVue e i suoi servizi (toast, conferme), router e pinia indicati.
 * `stubs` sostituisce componenti figli (es. `Chart`, che in jsdom non ha un canvas).
 */
export function mountWithApp<C extends Component>(
  component: C,
  {
    router,
    pinia,
    props,
    stubs = {},
  }: {
    router?: Router
    pinia: Pinia
    props?: Record<string, unknown>
    stubs?: Record<string, boolean | Component>
  },
) {
  const plugins: unknown[] = [pinia, PrimeVue, ToastService, ConfirmationService]
  if (router) plugins.push(router)
  return mount(component, {
    props,
    global: { plugins, stubs: { teleport: true, ...stubs } },
  } as ComponentMountingOptions<C>)
}
