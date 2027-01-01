import assert from 'node:assert/strict'
import test from 'node:test'
import { GRAPHICS } from '../model/graphics.ts'
import { loadReady, READY } from '../model/ready.ts'

test('la portada original enseña las plantillas listas, no el catálogo de piezas', async () => {
  const before = READY.length
  await loadReady()
  assert.equal(before, 32)
  assert.equal(READY.length, 59)
  assert.equal(READY.filter((item) => item.id.startsWith('ig-')).length, 26)
  assert.equal(READY.filter((item) => item.id.startsWith('rv-')).length, 1)
  assert.equal(GRAPHICS.length, 1020)
})
