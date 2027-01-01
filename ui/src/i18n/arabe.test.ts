import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const en = JSON.parse(readFileSync(new URL('./en.json', import.meta.url), 'utf8')) as Record<string, string>
const ar = JSON.parse(readFileSync(new URL('./ar.json', import.meta.url), 'utf8')) as Record<string, string>

/** Nombres de archivo, formatos y marcas: no son frases de la interfaz. */
const CODIGO = /^(\.[\w]+|[A-Z0-9]{2,}|FFmpeg|JSON|SVG|VHS|MKV|MXF|After Motion|PrimeCut|VS Code|\{0\}agentes\.md|Narración\.wav|nuevaCapa)$/
const LETRA = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{3}/
const ARABE = /\p{Script=Arabic}/u
const holes = (text: string) => new Set(text.match(/\{[\da-dp]\}/g) ?? [])

/** Lo que se ve al abrir la app, el editor y los ajustes. */
export const PANTALLAS = [
  'Configuración',
  'Video en blanco',
  'Usar una plantilla',
  'Ver cómo se usa',
  'Video nuevo',
  'Plantillas listas para usar',
  'Dale vida a tus ideas',
  'Efectos',
  'Transiciones',
  'Subtítulos',
  'Texto',
  'Audio',
  'Medios',
  'Exportar',
  'Ajustes',
  'Letras',
  'Agentes',
  'Ayuda',
]

test('cada texto de la interfaz tiene su árabe y conserva los huecos', () => {
  const missing = Object.keys(en).filter((key) => !ar[key])
  assert.deepEqual(missing.slice(0, 8), [])
  const broken = Object.keys(en).filter((key) => [...holes(key)].some((hole) => !(ar[key] ?? '').includes(hole)))
  assert.deepEqual(broken.slice(0, 8), [])
})

test('las pantallas principales están en árabe', () => {
  const bad = PANTALLAS.filter((key) => !ARABE.test(ar[key] ?? ''))
  assert.deepEqual(bad, [])
})

test('ninguna frase de la interfaz se queda en español', () => {
  const bad = Object.keys(en).filter((key) => {
    if (!LETRA.test(key) || CODIGO.test(key)) return false
    const value = ar[key] ?? ''
    return value === key || !ARABE.test(value)
  })
  assert.deepEqual(bad.slice(0, 15), [], `${bad.length} textos siguen sin árabe`)
})
