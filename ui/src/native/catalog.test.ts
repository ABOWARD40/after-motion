import assert from 'node:assert/strict'
import test from 'node:test'
import { GRAPHICS } from '../model/graphics.ts'
import { loadReady, READY } from '../model/ready.ts'

test('la portada original enseña las plantillas listas, no el catálogo de piezas', async () => {
  const before = READY.length
  await loadReady()
  assert.equal(before, 32)
  assert.equal(READY.length, 59)
  const mine = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../../public/mine/catalog.json', import.meta.url), 'utf8')) as { id: string }[]
  assert.equal(mine.length, 248)
  assert.equal(new Set(mine.map((item) => item.id)).size, 249)
  assert.equal(READY.filter((item) => item.id.startsWith('ig-')).length, 26)
  assert.equal(READY.filter((item) => item.id.startsWith('rv-')).length, 1)
  assert.equal(GRAPHICS.length, 1020)
})
