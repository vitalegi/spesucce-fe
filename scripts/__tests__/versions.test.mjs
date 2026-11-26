import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { compareVersions, isStable, pickUpdates } from '../lib/versions.mjs'

describe('versions', () => {
  describe('given release and pre-release version strings', () => {
    it('then only releases are stable', () => {
      const stable = ['3.40.1', '1.18.48', '3.0.0', '4.6.1', '3.27.7', '2.0.0.Final']
      const unstable = [
        '3.41.0.CR1',
        '3.41.0.Beta2',
        '1.18.49-SNAPSHOT',
        '4.0.0-alpha.1',
        '6.1.0-rc.2',
        '3.0.0-M7',
        '2.0.0.Alpha3',
        'edge-SNAPSHOT',
        '5.0.0-next.4',
        '10.0.0-dev.20261101',
        '2.0.0-preview',
      ]

      assert.deepEqual(stable.filter(isStable), stable)
      assert.deepEqual(unstable.filter(isStable), [])
    })
  })

  describe('given versions with a different number of parts', () => {
    it('then they are compared numerically part by part', () => {
      const sorted = ['3.9.0', '3.10.0', '3.40.1', '3.4.0', '3.40.1.1', '10.0.0'].sort(
        compareVersions,
      )

      assert.deepEqual(sorted, ['3.4.0', '3.9.0', '3.10.0', '3.40.1', '3.40.1.1', '10.0.0'])
    })
  })

  describe('given newer patch, minor and major releases', () => {
    it('then the newest same-major release is the update and the newest major is reported', () => {
      const result = pickUpdates('3.40.1', [
        '3.39.0',
        '3.40.1',
        '3.40.2',
        '3.41.0',
        '3.42.0.CR1',
        '4.0.0',
        '4.1.0',
        '4.2.0-beta1',
      ])

      assert.deepEqual(result, { update: '3.41.0', major: '4.1.0' })
    })
  })

  describe('given the current version is already the newest of its major', () => {
    it('then there is no update', () => {
      assert.deepEqual(pickUpdates('1.18.48', ['1.18.46', '1.18.48', '1.19.0-rc1']), {
        update: null,
        major: null,
      })
    })
  })

  describe('given a 0.x library', () => {
    it('then a new minor counts as a breaking (major) change', () => {
      assert.deepEqual(pickUpdates('0.9.1', ['0.9.2', '0.10.0']), {
        update: '0.9.2',
        major: '0.10.0',
      })
    })
  })
})
