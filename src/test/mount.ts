import { DOMWrapper, mount, type ComponentMountingOptions } from '@vue/test-utils'
import ui from '@nuxt/ui/vue-plugin'
import type { Router } from 'vue-router'
import type { Pinia } from 'pinia'
import type { Component } from 'vue'

/**
 * Monta un componente con il plugin di Nuxt UI, router e pinia indicati. Modali e menu vanno nel body
 * (teleport reale): per leggerli si usa `inBody()`.
 * `stubs` sostituisce componenti figli (es. i grafici, che in jsdom non hanno un canvas).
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
  const plugins: unknown[] = [pinia, ui]
  if (router) plugins.push(router)
  return mount(component, {
    props,
    global: { plugins, stubs },
  } as ComponentMountingOptions<C>)
}

/** Il body del documento, dove Nuxt UI monta modali, menu e toast. */
export function inBody() {
  return new DOMWrapper(document.body)
}
