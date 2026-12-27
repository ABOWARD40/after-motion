// Prueba el MCP en la nube de punta a punta, en el motor de Cloudflare o ya publicado:
//
//   node agent/nube/probar.mjs https://mcp.primecutpro.app
import assert from 'node:assert/strict'

const base = (process.argv[2] ?? 'http://127.0.0.1:8787').replace(/\/$/, '')
let numero = 0
async function pedir(method, params, ruta = '/mcp') {
  const antes = Date.now()
  const respuesta = await fetch(base + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++numero, method, params }) })
  const texto = await respuesta.text()
  assert.equal(respuesta.status, 200, `${method}: ${respuesta.status} ${texto.slice(0, 300)}`)
  console.log(`${String(Date.now() - antes).padStart(5)} ms  ${params?.name ?? method}`)
  const { result, error } = JSON.parse(texto)
  assert.ok(result, JSON.stringify(error))
  return result
}
async function orden(name, args = {}, ruta) {
  const { content, isError } = await pedir('tools/call', { name, arguments: args }, ruta)
  assert.ok(!isError, `${name}: ${content[0].text}`)
  return JSON.parse(content[0].text)
}

assert.equal((await pedir('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'prueba', version: '1' } })).serverInfo.title, 'Prime Cut Pro')
const aviso = await fetch(`${base}/mcp`, { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) })
assert.equal(aviso.status, 202)
assert.equal((await fetch(`${base}/mcp`, { headers: { Accept: 'text/event-stream' } })).status, 405)
const { tools } = await pedir('tools/list')
assert.equal(tools.length, 10)
assert.match((await pedir('tools/list', {}, '/en/mcp')).tools[0].title, /guides/)

const ejemplo = async (ruta) => JSON.parse((await orden('primecut_guia', { tema: 'empezar' }, ruta)).empezar.match(/```json\n([\s\S]*?)```/)[1])
const { capas } = await ejemplo('/mcp')
await ejemplo('/en/mcp')
for (const que of ['piezas', 'filtros', 'formas', 'fotos', 'fuentes', 'animaciones', 'biblioteca']) await orden('primecut_catalogo', { que, ...(['piezas', 'formas'].includes(que) ? { buscar: 'burbuja' } : {}) })
await orden('primecut_plantillas')
await orden('primecut_pieza', { tipo: 'nt-stack' })

const nuevo = await orden('primecut_nuevo', { nombre: 'Prueba ñ', formato: '16:9', segundos: 4 })
// En local, wrangler cambia la dirección por la del dominio: se baja del mismo sitio que se prueba.
const bajar = ({ descarga }) => fetch(base + new URL(descarga).pathname)
await orden('primecut_capas', { proyecto: nuevo.proyecto, capas })
await orden('primecut_capas', { proyecto: nuevo.proyecto, capas: [{ tipo: 'forma', forma: 'circle', ancho: 0.2, alto: 0.2, x: 0.2, y: 0.2, foto: 'cara:c01', en: 1, hasta: 3 }, { tipo: 'pieza', pieza: 'nt-stack', en: 1, hasta: 4 }] })
await orden('primecut_ajustes', { proyecto: nuevo.descarga, fps: 30 })
await orden('primecut_quitar', { proyecto: nuevo.proyecto, capa: 'Tarjeta' })
assert.match(JSON.stringify(await orden('primecut_ver', { proyecto: nuevo.proyecto })), /Hola/)

const bajada = await bajar(nuevo)
assert.equal(bajada.status, 200)
assert.match(bajada.headers.get('content-disposition'), /Prueba%20%C3%B1\.primecut/)
const proyecto = await bajada.json()
assert.deepEqual([proyecto.name, proyecto.fps], ['Prueba ñ', 30])

const plantilla = await orden('primecut_desde_plantilla', { id: 'tpl-lanzamiento', nombre: 'Lanzamiento' })
assert.equal((await bajar(plantilla)).status, 200)
assert.equal((await fetch(`${base}/p/${'a'.repeat(22)}.primecut`)).status, 404)
assert.equal((await pedir('tools/call', { name: 'primecut_exportar', arguments: {} })).isError, true)
console.log('Todo bien.')
