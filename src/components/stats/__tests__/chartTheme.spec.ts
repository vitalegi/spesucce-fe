import { afterEach, describe, it, expect } from 'vitest'
import { readChartTheme } from '../chartTheme'

describe('chart theme', () => {
  afterEach(() => {
    document.documentElement.style.removeProperty('--ui-text-muted')
    document.documentElement.style.removeProperty('--ui-border')
    document.documentElement.style.removeProperty('--ui-bg')
  })

  describe('given the page defines the Nuxt UI theme variables', () => {
    describe('when the chart theme is read', () => {
      it('then text, grid and slice border colors come from the variables', () => {
        document.documentElement.style.setProperty('--ui-text-muted', ' #a1a1aa ')
        document.documentElement.style.setProperty('--ui-border', '#27272a')
        document.documentElement.style.setProperty('--ui-bg', '#0f172a')

        const theme = readChartTheme(document.documentElement)

        expect(theme).toEqual({ text: '#a1a1aa', grid: '#27272a', slice: '#0f172a' })
      })
    })
  })

  describe('given the variables are not defined', () => {
    describe('when the chart theme is read', () => {
      it('then the Chart.js defaults are kept', () => {
        const theme = readChartTheme(document.documentElement)

        expect(theme).toEqual({ text: '#666', grid: 'rgba(0, 0, 0, 0.1)', slice: '#fff' })
      })
    })
  })
})
