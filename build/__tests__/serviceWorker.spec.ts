import { describe, it, expect } from 'vitest'
import { precacheList, renderServiceWorker } from '../serviceWorker'

describe('service worker build (FE-19)', () => {
  describe('given the files of a build', () => {
    describe('when the precache list is made', () => {
      it('then it holds the app shell and every asset, but not the worker itself nor source maps', () => {
        const list = precacheList(
          ['assets/index-abc.js', 'assets/index-abc.css', 'assets/index-abc.js.map', 'index.html'],
          ['manifest.webmanifest', 'icons/icon-192.png', 'sw.js'],
        )

        expect(list).toEqual([
          '/',
          '/assets/index-abc.css',
          '/assets/index-abc.js',
          '/icons/icon-192.png',
          '/index.html',
          '/manifest.webmanifest',
        ])
      })
    })
  })

  describe('given a template with placeholders', () => {
    describe('when the worker is rendered', () => {
      it('then the list is injected and the version changes with the files', () => {
        const template = '// commento che cita __PRECACHE__\nconst PRECACHE = __PRECACHE__\nconst VERSION = __VERSION__'

        const first = renderServiceWorker(template, ['/', '/assets/a.js'])
        const second = renderServiceWorker(template, ['/', '/assets/b.js'])

        expect(first).toContain('const PRECACHE = ["/","/assets/a.js"]')
        expect(first).toContain('// commento che cita __PRECACHE__')
        expect(first).toMatch(/const VERSION = "[0-9a-f]{12}"/)
        expect(first).not.toEqual(second)
      })
    })
  })
})
