import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, it, expect, vi } from 'vitest'

const script = readFileSync(resolve(process.cwd(), 'public/color-mode.js'), 'utf8')

function run(systemDark: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: systemDark && query === '(prefers-color-scheme: dark)',
  }))
  new Function(script)()
}

describe('color mode script', () => {
  afterEach(() => {
    document.documentElement.classList.remove('dark')
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  describe('given no saved preference', () => {
    it('then the dark class follows the system theme', () => {
      run(true)
      expect(document.documentElement.classList.contains('dark')).toBe(true)

      document.documentElement.classList.remove('dark')
      run(false)
      expect(document.documentElement.classList.contains('dark')).toBe(false)
    })
  })

  describe('given a saved preference', () => {
    it('then it wins over the system theme', () => {
      localStorage.setItem('vueuse-color-scheme', 'light')
      run(true)
      expect(document.documentElement.classList.contains('dark')).toBe(false)

      localStorage.setItem('vueuse-color-scheme', 'dark')
      run(false)
      expect(document.documentElement.classList.contains('dark')).toBe(true)
    })
  })
})
