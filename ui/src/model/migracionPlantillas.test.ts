import { test } from 'node:test'
import assert from 'node:assert/strict'
import { esPlantillaSembrada, sinPlantillasSembradas } from './migracionPlantillas.ts'

test('solo reconoce los ids de las plantillas sembradas en 1.1.0', () => {
  assert.equal(esPlantillaSembrada('mine-0001'), true)
  assert.equal(esPlantillaSembrada('mine-0248'), true)
  assert.equal(esPlantillaSembrada('mi-ne-0007'), true)
  assert.equal(esPlantillaSembrada('mi-mi-plantilla'), false)
  assert.equal(esPlantillaSembrada('tpl-lanzamiento'), false)
  assert.equal(esPlantillaSembrada('a1b2c3d4-e5f6-7890-abcd-ef1234567890'), false)
})

test('la migración quita las sembradas y deja las plantillas de la persona', () => {
  const raw = {
    version: 2,
    proyectos: [
      { id: 'mine-0001', name: 'Sembrada' },
      { id: 'mi-ne-0002', name: 'Sembrada ya leída' },
      { id: 'mi-mi-plantilla', name: 'La mía' },
    ],
  }
  const limpia = sinPlantillasSembradas(raw) as { proyectos: { id: string }[] }
  assert.deepEqual(
    limpia.proyectos.map((p) => p.id),
    ['mi-mi-plantilla'],
  )
})
