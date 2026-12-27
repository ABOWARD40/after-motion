/**
 * El MCP de Prime Cut Pro en Cloudflare (https://mcp.primecutpro.app): el Worker atiende la petición y cada proyecto
 * vive en su propio Durable Object, que lo guarda y lo borra solo a los siete días del último cambio.
 */
import { DurableObject } from 'cloudflare:workers'
import type { Idioma } from '../idioma.ts'
import { CADUCA_EN_DIAS, codigoDe, CONSULTAN, CREAN, nombreDeArchivo, responder, SOBRE_PROYECTO, type Taller } from './protocolo.ts'

const DIA = 86_400_000
/** Lo más que ocupa una petición. */
const MAS_GRANDE = 1_000_000
/** Las consultas no tienen proyecto: se reparten entre unos pocos objetos, que mantienen el catálogo cargado. */
const CONSULTAS = 4

interface Pedido {
  orden: string
  datos: Record<string, unknown>
  idioma: Idioma
  codigo: string
  origen: string
}
interface Respuesta {
  texto: string
  fallo?: boolean
}
interface ProyectoRemoto {
  lista(idioma: Idioma): Promise<string>
  encargo(pedido: Pedido): Promise<Respuesta>
  leer(): Promise<{ contenido: string; nombre: string } | undefined>
}
interface Entorno {
  PROYECTOS: { getByName(nombre: string): ProyectoRemoto }
  FRENO?: { limit(que: { key: string }): Promise<{ success: boolean }> }
}

export class Proyecto extends DurableObject<Entorno> implements ProyectoRemoto {
  async lista(idioma: Idioma): Promise<string> {
    const motor = await import('./motor.ts')
    return JSON.stringify(motor.lista(idioma))
  }

  async encargo({ orden, datos, idioma, codigo, origen }: Pedido): Promise<Respuesta> {
    const motor = await import('./motor.ts')
    const conProyecto = CREAN.includes(orden) || SOBRE_PROYECTO.includes(orden)
    const contenido = conProyecto ? await this.ctx.storage.get<string>('contenido') : undefined
    const hecho = motor.ejecutar({ orden, datos, idioma, codigo, contenido })
    if (hecho.fallo) return { texto: String(hecho.resultado), fallo: true }
    if (!conProyecto) return { texto: JSON.stringify(hecho.resultado) }
    if (hecho.contenido !== undefined) {
      await this.ctx.storage.put('contenido', hecho.contenido)
      await this.ctx.storage.setAlarm(Date.now() + CADUCA_EN_DIAS * DIA)
    }
    const resultado = typeof hecho.resultado === 'object' && hecho.resultado !== null ? hecho.resultado : { resultado: hecho.resultado }
    return { texto: JSON.stringify({ ...resultado, proyecto: codigo, descarga: `${origen}/p/${codigo}.primecut` }) }
  }

  async leer(): Promise<{ contenido: string; nombre: string } | undefined> {
    const contenido = await this.ctx.storage.get<string>('contenido')
    if (contenido === undefined) return undefined
    const { name } = JSON.parse(contenido) as { name?: unknown }
    return { contenido, nombre: typeof name === 'string' ? name : '' }
  }

  async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll()
  }
}

/** Un código nuevo: 128 bits al azar, que no se adivinan. */
function nuevoCodigo(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

/** Cloudflare falla por dentro alguna vez suelta: lo que da igual hacer dos veces se intenta otra vez. */
async function conReintento<T>(hacer: () => Promise<T>): Promise<T> {
  try {
    return await hacer()
  } catch (e) {
    console.warn('segundo intento', e)
    return hacer()
  }
}

function taller(env: Entorno, origen: string): Taller {
  const consulta = () => env.PROYECTOS.getByName(`consulta-${Math.floor(Math.random() * CONSULTAS)}`)
  return {
    lista: async (idioma) => JSON.parse(await conReintento(() => consulta().lista(idioma))) as object[],
    orden: async (orden, datos, idioma, codigo) => {
      const suyo = CREAN.includes(orden) ? nuevoCodigo() : SOBRE_PROYECTO.includes(orden) ? codigo : ''
      if (suyo === undefined)
        return { fallo: true, texto: idioma === 'en' ? 'Missing or invalid «proyecto»: it is the code returned by primecut_nuevo.' : 'Falta «proyecto» o no es válido: es el código que devolvió primecut_nuevo.' }
      try {
        const hacer = () => (suyo ? env.PROYECTOS.getByName(suyo) : consulta()).encargo({ orden, datos, idioma, codigo: suyo, origen })
        // Cambiar un proyecto dos veces repetiría las capas: eso no se reintenta.
        return await (CONSULTAN.includes(orden) || CREAN.includes(orden) ? conReintento(hacer) : hacer())
      } catch (e) {
        console.error(orden, e)
        return { fallo: true, texto: idioma === 'en' ? 'The server could not finish this. Try again, with fewer layers at once.' : 'El servidor no pudo terminarlo. Prueba otra vez, con menos capas de una vez.' }
      }
    },
  }
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': '*', 'Access-Control-Max-Age': '86400' }
const json = (valor: unknown, status = 200) => Response.json(valor, { status, headers: { ...CORS, 'Cache-Control': 'no-store' } })
const fallo = (status: number, code: number, message: string) => json({ jsonrpc: '2.0', id: null, error: { code, message } }, status)

async function mcp(peticion: Request, env: Entorno, url: URL): Promise<Response> {
  const quien = peticion.headers.get('CF-Connecting-IP') ?? 'nadie'
  if (env.FRENO && !(await env.FRENO.limit({ key: quien })).success) return fallo(429, -32000, 'Too many requests, try again in a minute')
  if (Number(peticion.headers.get('Content-Length') ?? 0) > MAS_GRANDE) return fallo(413, -32600, 'Request too large')
  const texto = await peticion.text()
  if (texto.length > MAS_GRANDE) return fallo(413, -32600, 'Request too large')
  let mensaje: unknown
  try {
    mensaje = JSON.parse(texto)
  } catch {
    return fallo(400, -32700, 'Parse error')
  }
  const idioma: Idioma = url.pathname.startsWith('/en') ? 'en' : 'es'
  const sinRespuesta = () => new Response(null, { status: 202, headers: CORS })
  if (!Array.isArray(mensaje)) {
    const respuesta = await responder(mensaje, idioma, taller(env, url.origin))
    return respuesta ? json(respuesta) : sinRespuesta()
  }
  // Los grupos de mensajes son de la versión 2025-03-26: se atienden en orden.
  if (!mensaje.length || mensaje.length > 20) return fallo(400, -32600, 'Invalid batch')
  const respuestas: object[] = []
  for (const uno of mensaje) {
    const respuesta = await responder(uno, idioma, taller(env, url.origin))
    if (respuesta) respuestas.push(respuesta)
  }
  return respuestas.length ? json(respuestas) : sinRespuesta()
}

async function descarga(url: URL, env: Entorno): Promise<Response> {
  const codigo = codigoDe(url.pathname)
  const proyecto = codigo ? await conReintento(() => env.PROYECTOS.getByName(codigo).leer()) : undefined
  if (!proyecto) return new Response('Este proyecto no existe o ya caducó. / This project does not exist or has expired.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  const nombre = nombreDeArchivo(proyecto.nombre)
  return new Response(proyecto.contenido, {
    headers: {
      ...CORS,
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${nombre.replace(/[^\x20-\x7e]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(nombre)}`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
    },
  })
}

export default {
  async fetch(peticion: Request, env: Entorno): Promise<Response> {
    const url = new URL(peticion.url)
    if (peticion.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
    if (peticion.method === 'GET' && url.pathname.startsWith('/p/')) return descarga(url, env)
    if (!['/', '/mcp', '/en', '/en/mcp'].includes(url.pathname)) return new Response('Not found', { status: 404, headers: CORS })
    if (peticion.method === 'POST') return mcp(peticion, env, url)
    // Quien la abre en el navegador va a la página que explica cómo conectarla.
    if (peticion.method === 'GET' && peticion.headers.get('Accept')?.includes('text/html'))
      return Response.redirect(url.pathname.startsWith('/en') ? 'https://primecutpro.app/en/connect' : 'https://primecutpro.app/conectar', 302)
    return new Response(null, { status: 405, headers: { ...CORS, Allow: 'POST, OPTIONS' } })
  },
}
