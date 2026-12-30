// Each plugin installs on its own, so what they share is copied. The copies must not drift apart.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (plugin, file) => readFileSync(new URL(`../packages/${plugin}/${file}`, import.meta.url), 'utf8')
test('shared code is the same in both plugins', () => {
  const card = source => source.split('// ↓')[1].split('// ↑')[0]
  assert.equal(read('comfyui', 'files.js'), read('stable-diffusion', 'files.js'))
  assert.equal(card(read('comfyui', 'client.js')), card(read('stable-diffusion', 'client.js')))
})
