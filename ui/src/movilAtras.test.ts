import { test } from 'node:test'
import assert from 'node:assert/strict'
import { destinoDeAtras } from './movilAtrasDestino.ts'

test('atrás cierra el diálogo abierto antes que nada', () => {
  assert.equal(destinoDeAtras({ exportando: false, dialogo: true, home: false, biblioteca: true }), 'dialogo')
})

test('mientras se exporta, atrás no hace nada', () => {
  assert.equal(destinoDeAtras({ exportando: true, dialogo: true, home: false, biblioteca: false }), 'nada')
})

test('en la portada, atrás deja la app en segundo plano y no la cierra de golpe', () => {
  assert.equal(destinoDeAtras({ exportando: false, dialogo: false, home: true, biblioteca: false }), 'fondo')
})

test('con la biblioteca abierta, atrás la cierra', () => {
  assert.equal(destinoDeAtras({ exportando: false, dialogo: false, home: false, biblioteca: true }), 'biblioteca')
})

test('en el editor, atrás vuelve a la portada', () => {
  assert.equal(destinoDeAtras({ exportando: false, dialogo: false, home: false, biblioteca: false }), 'portada')
})
