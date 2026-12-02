import { afterEach } from 'vitest'
import { enableAutoUnmount } from '@vue/test-utils'

// Ogni componente montato si smonta dopo il test: modali e menu (teleport nel body) non restano tra un test e l'altro.
enableAutoUnmount(afterEach)

// Polyfill per API del browser non implementate da jsdom ma usate dai componenti.
const noop = () => {}

if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: noop,
        removeListener: noop,
        addEventListener: noop,
        removeEventListener: noop,
        dispatchEvent: () => false,
      }) as MediaQueryList,
  })
}
