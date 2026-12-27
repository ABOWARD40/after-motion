/** El MCP en la nube: sus órdenes y su protocolo, sin Cloudflare (en su motor de verdad lo prueba nube/probar.mjs). */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { ROOT } from './core.ts'
import type { Idioma } from './idioma.ts'
import { ejecutar, lista, ORDENES, type Guias } from './nube/ordenes.ts'
import { codigoDe, CREAN, nombreDeArchivo, responder, type Taller } from './nube/protocolo.ts'

const leer = (nombre: string) => readFileSync(join(ROOT, 'agent', 'nube', 'guias', nombre), 'utf8').replace(/\r\n/g, '\n')
const guias: Guias = { es: { empezar: leer('empezar.md'), capas: 'Capas' }, en: { empezar: leer('empezar.en.md') } }
const CODIGO = 'abcdefghijklmnopqrstuv'

/** Un taller de mentira: guarda los proyectos en memoria, como los guardaría Cloudflare. */
function taller(): Taller & { guardados: Map<string, string> } {
  const guardados = new Map<string, string>()
  return {
    guardados,
    lista: async (idioma) => lista(idioma),
    orden: async (orden, datos, idioma, codigo) => {
      const suyo = CREAN.includes(orden) ? randomUUID().replaceAll('-', '').slice(0, 22) : (codigo ?? '')
      const hecho = ejecutar({ orden, datos, idioma, codigo: suyo, contenido: guardados.get(suyo) }, guias)
      if (hecho.contenido !== undefined) guardados.set(suyo, hecho.contenido)
      return hecho.fallo ? { texto: String(hecho.resultado), fallo: true } : { texto: JSON.stringify({ hecho: hecho.resultado, proyecto: suyo }) }
    },
  }
}

interface Resultado {
  result: { content: { text: string }[]; isError?: boolean }
}
const pedir = async (t: Taller, name: string, args: object, idioma: Idioma = 'es') => {
  const { result } = (await responder({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, idioma, t)) as Resultado
  return { texto: result.content[0].text, fallo: result.isError === true }
}

test('la lista solo trae lo que se puede hacer sin el equipo, en los dos idiomas', () => {
  for (const idioma of ['es', 'en'] as const) {
    const ordenes = lista(idioma) as { name: string; title: string; description: string; inputSchema: { properties: Record<string, { description?: string }>; required?: string[] }; annotations: { readOnlyHint: boolean } }[]
    assert.deepEqual(ordenes.map((o) => o.name), ORDENES)
    for (const o of ordenes) {
      assert.ok(o.title && o.description, o.name)
      assert.ok(!/abierto|Ruta del archivo|Path of the/.test(o.inputSchema.properties.proyecto?.description ?? ''), `${o.name}: «proyecto» es un código, no una ruta`)
      for (const dato of o.inputSchema.required ?? []) assert.ok(dato in o.inputSchema.properties, `${o.name}: pide ${dato}`)
    }
    assert.equal(ordenes.find((o) => o.name === 'primecut_nuevo')?.inputSchema.properties.proyecto, undefined)
    assert.equal(ordenes.find((o) => o.name === 'primecut_capas')?.annotations.readOnlyHint, false)
  }
})

test('el ejemplo de la guía crea un proyecto que se abre', async () => {
  for (const [idioma, titulo] of [['es', 'Título'], ['en', 'Title']] as const) {
    const t = taller()
    const nuevo = await pedir(t, 'primecut_nuevo', { nombre: 'Hola', formato: '16:9', segundos: 4 }, idioma)
    assert.ok(!nuevo.fallo, nuevo.texto)
    const { proyecto } = JSON.parse(nuevo.texto) as { proyecto: string }
    const ejemplo = JSON.parse(guias[idioma].empezar.match(/```json\n([\s\S]*?)```/)![1]) as { capas: object[] }
    const puesto = await pedir(t, 'primecut_capas', { ...ejemplo, proyecto }, idioma)
    assert.ok(!puesto.fallo, puesto.texto)
    assert.ok(!/primecut-nube-|avisos?"/.test(puesto.texto), puesto.texto)
    const cambio = await pedir(t, 'primecut_capas', { proyecto, capas: [{ editar: titulo, texto: 'Adiós' }] }, idioma)
    assert.ok(!cambio.fallo, cambio.texto)
    const visto = await pedir(t, 'primecut_ver', { proyecto }, idioma)
    assert.match(visto.texto, /Adiós/)
    const guardado = JSON.parse(t.guardados.get(proyecto)!) as { name: string; duration: number; media: unknown[] }
    assert.deepEqual([guardado.name, guardado.duration, guardado.media], ['Hola', 4, []])
  }
})

test('una plantilla sale entera, y sus capas se quitan', async () => {
  const t = taller()
  const { proyecto } = JSON.parse((await pedir(t, 'primecut_desde_plantilla', { id: 'tpl-lanzamiento' })).texto) as { proyecto: string }
  const antes = t.guardados.get(proyecto)!
  const quitada = await pedir(t, 'primecut_quitar', { proyecto, capa: 1 })
  assert.ok(!quitada.fallo, quitada.texto)
  assert.notEqual(t.guardados.get(proyecto), antes)
})

test('no se sale de lo suyo: ni otras órdenes, ni rutas, ni proyectos que no existen', async () => {
  const t = taller()
  for (const orden of ['primecut_exportar', 'primecut_mas', 'primecut_crear_pieza', 'nuevo', '']) assert.ok((await pedir(t, orden, {})).fallo, orden)
  assert.match((await pedir(t, 'primecut_ver', { proyecto: CODIGO })).texto, /caducó/)
  const { proyecto } = JSON.parse((await pedir(t, 'primecut_nuevo', { proyecto: 'C:/otro.primecut' })).texto) as { proyecto: string }
  const foto = await pedir(t, 'primecut_capas', { proyecto, capas: [{ tipo: 'foto', archivo: '/no/existe.png', en: 0, hasta: 1 }] })
  assert.ok(foto.fallo)
  assert.match(foto.texto, /en la aplicación/)
})

test('las guías: «empezar» por defecto, las demás avisan de lo que aquí no está', async () => {
  const t = taller()
  assert.match((await pedir(t, 'primecut_guia', {})).texto, /desde la nube/)
  assert.match((await pedir(t, 'primecut_guia', {}, 'en')).texto, /from the cloud/)
  assert.match((await pedir(t, 'primecut_guia', { tema: 'capas' })).texto, /solo sus propias órdenes/)
  assert.ok((await pedir(t, 'primecut_guia', { tema: '../../.env' })).fallo)
  assert.ok(!(await pedir(t, 'primecut_guia', { tema: 'piezas', buscar: 'orbe' })).fallo)
})

test('el protocolo: saluda, calla ante los avisos y rechaza lo que no entiende', async () => {
  const t = taller()
  const saludo = (await responder({ jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: '2025-03-26' } }, 'en', t)) as { result: { protocolVersion: string; instructions: string } }
  assert.equal(saludo.result.protocolVersion, '2025-03-26')
  assert.match(saludo.result.instructions, /^Creates motion graphics/)
  assert.equal(await responder({ jsonrpc: '2.0', method: 'notifications/initialized' }, 'es', t), null)
  assert.match(JSON.stringify(await responder({ jsonrpc: '2.0', id: 2, method: 'otra' }, 'es', t)), /-32601/)
  assert.match(JSON.stringify(await responder('hola', 'es', t)), /-32600/)
})

test('códigos y nombres de archivo', () => {
  assert.equal(codigoDe(CODIGO), CODIGO)
  assert.equal(codigoDe(`https://mcp.primecutpro.app/p/${CODIGO}.primecut`), CODIGO)
  for (const malo of ['abierto', '../x', '', 3, `${CODIGO}x`]) assert.equal(codigoDe(malo), undefined)
  assert.equal(nombreDeArchivo('Mi: video/1\n'), 'Mi video 1.primecut')
  assert.equal(nombreDeArchivo('???'), 'video.primecut')
})
