import assert from 'node:assert/strict'
import test from 'node:test'
import { fontKind } from './localfonts.ts'

test('reconoce una letra TrueType y rechaza un archivo roto', () => {
  assert.equal(fontKind(Uint8Array.of(0, 1, 0, 0, 0)), 'ttf')
  assert.equal(fontKind(Uint8Array.of(0x4f, 0x54, 0x54, 0x4f)), 'otf')
  assert.equal(fontKind(Uint8Array.of(1, 2, 3)), null)
  assert.equal(fontKind(new TextEncoder().encode('not a font')), null)
})
