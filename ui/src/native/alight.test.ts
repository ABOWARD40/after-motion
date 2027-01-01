import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import test from 'node:test'
import { importAlightXml, isAlightXml } from './alight.ts'

const fixtures = join(dirname(fileURLToPath(import.meta.url)), '../../../testdata/alight')

test('reconoce y convierte el fixture de transformación', () => {
  const xml = readFileSync(join(fixtures, 'move-transform.xml'), 'utf8')
  assert.equal(isAlightXml(xml), true)
  const imported = importAlightXml(xml)
  assert.equal(imported.project.version, 1)
  assert.equal(imported.report.layers, 1)
  assert.equal(imported.project.items?.[0]?.name, 'Test card')
  assert.equal(imported.project.items?.[0]?.title?.shape?.kind, 'rect')
  assert.equal(imported.report.dropped.length, 0)
})

test('el fixture de efectos deja informe de lo no convertido', () => {
  const xml = readFileSync(join(fixtures, 'effects-fixture.xml'), 'utf8')
  const imported = importAlightXml(xml)
  assert.ok(imported.report.layers >= 1)
  assert.ok(imported.project.clips[0]?.canvas)
})
