import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { auditKeys, formatSpec, newVulnerabilities, parseSpec } from '../lib/packages.mjs'

describe('packages', () => {
  describe('given version specs of package.json', () => {
    it('then caret, tilde and exact versions are read and non-registry specs are skipped', () => {
      assert.deepEqual(parseSpec('^4.6.1'), { prefix: '^', version: '4.6.1' })
      assert.deepEqual(parseSpec('~1.73.0'), { prefix: '~', version: '1.73.0' })
      assert.deepEqual(parseSpec('3.9.6'), { prefix: '', version: '3.9.6' })
      assert.equal(parseSpec('workspace:*'), null)
      assert.equal(parseSpec('github:user/repo'), null)
      assert.equal(parseSpec('latest'), null)
      assert.equal(parseSpec('>=1.0.0 <2'), null)
    })

    it('then a bumped spec keeps its range operator', () => {
      assert.equal(formatSpec(parseSpec('~1.73.0'), '1.74.2'), '~1.74.2')
      assert.equal(formatSpec(parseSpec('3.9.6'), '3.9.7'), '3.9.7')
    })
  })

  describe('given the JSON of pnpm audit', () => {
    it('then only HIGH and CRITICAL advisories are kept, keyed by module and advisory', () => {
      const audit = {
        advisories: {
          1: { module_name: 'glob', severity: 'moderate', github_advisory_id: 'GHSA-a' },
          2: { module_name: 'vite', severity: 'high', github_advisory_id: 'GHSA-b' },
          3: { module_name: 'tar', severity: 'critical', id: 3 },
        },
      }

      assert.deepEqual([...auditKeys(audit)].sort(), ['tar 3', 'vite GHSA-b'])
    })

    it('then an audit without advisories has no keys', () => {
      assert.equal(auditKeys({}).size, 0)
    })
  })

  describe('given the advisories before and after an update', () => {
    it('then only those introduced by the update are new', () => {
      const before = new Set(['vite GHSA-b', 'tar 3'])
      const after = new Set(['vite GHSA-b', 'esbuild GHSA-z'])

      assert.deepEqual(newVulnerabilities(before, after), ['esbuild GHSA-z'])
    })
  })
})
