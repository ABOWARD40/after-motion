/**
 * El protocolo MCP por HTTP (Streamable HTTP, sin sesión: cada petición se basta sola). Es ligero a propósito: lo
 * pesado (el catálogo y el motor de capas) se lo pide a `Taller`, que en Cloudflare es un Durable Object.
 */
import type { Idioma } from '../idioma.ts'

export const VERSIONES = ['2025-06-18', '2025-03-26', '2024-11-05']
export const CADUCA_EN_DIAS = 7

/** Las que empiezan un proyecto: no piden «proyecto», lo devuelven. */
export const CREAN: readonly string[] = ['primecut_nuevo', 'primecut_desde_plantilla']
/** Las que trabajan sobre uno que ya existe. */
export const SOBRE_PROYECTO: readonly string[] = ['primecut_capas', 'primecut_ver', 'primecut_quitar', 'primecut_ajustes']
/** Las que solo miran el catálogo y las guías. */
export const CONSULTAN: readonly string[] = ['primecut_guia', 'primecut_catalogo', 'primecut_pieza', 'primecut_plantillas']

/** Quien hace el trabajo: la lista de órdenes y cada encargo sobre su proyecto. */
export interface Taller {
  lista(idioma: Idioma): Promise<object[]>
  orden(nombre: string, datos: Record<string, unknown>, idioma: Idioma, codigo: string | undefined): Promise<{ texto: string; fallo?: boolean }>
}

export const INSTRUCCIONES: Record<Idioma, string> = {
  es:
    'Crea motion graphics para Prime Cut Pro, un editor gratis para Windows, Mac y Linux. Lee primero primecut_guia con tema «empezar». El recorrido: primecut_nuevo (o primecut_desde_plantilla), buscar en primecut_catalogo, montar con primecut_capas y repasar con primecut_ver. ' +
    `Cada proyecto tiene un código («proyecto») y un enlace («descarga») al archivo .primecut, que vale ${CADUCA_EN_DIAS} días desde el último cambio. Al terminar, da siempre ese enlace a la persona y dile que lo abra con Prime Cut Pro (https://primecutpro.app), donde lo ve, lo retoca y lo exporta. ` +
    'Desde aquí no se ve la imagen, no se exporta y no se usan archivos del equipo: no digas que has visto el resultado. Eso lo hace el MCP que viene con la aplicación instalada.',
  en:
    'Creates motion graphics for Prime Cut Pro, a free editor for Windows, Mac and Linux. Tool and parameter names are Spanish (they are the API). First read primecut_guia with tema «empezar». The route: primecut_nuevo (or primecut_desde_plantilla), search with primecut_catalogo, build with primecut_capas and check with primecut_ver. ' +
    `Each project has a code («proyecto») and a link («descarga») to the .primecut file, valid for ${CADUCA_EN_DIAS} days after the last change. When you finish, always give that link to the person and tell them to open it with Prime Cut Pro (https://primecutpro.app), where they watch it, adjust it and export it. ` +
    'From here you cannot see the picture, export or use files from the computer: do not claim you have seen the result. The MCP that comes with the installed app does that.',
}

type Objeto = Record<string, unknown>
const esObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v)

/** El código de un proyecto son 128 bits al azar. También vale el enlace entero. */
export function codigoDe(valor: unknown): string | undefined {
  if (typeof valor !== 'string') return undefined
  const limpio = valor.trim().replace(/^.*\/p\//, '').replace(/\.primecut$/i, '')
  return /^[A-Za-z0-9_-]{22}$/.test(limpio) ? limpio : undefined
}

/** La respuesta a un mensaje, o null si es un aviso y no la lleva. */
export async function responder(mensaje: unknown, idioma: Idioma, taller: Taller): Promise<object | null> {
  const error = (id: unknown, code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } })
  if (!esObjeto(mensaje)) return error(null, -32600, 'Invalid Request')
  const { id, method } = mensaje
  if (typeof method !== 'string') return 'result' in mensaje || 'error' in mensaje ? null : error(id, -32600, 'Invalid Request')
  if (id === undefined || id === null) return null
  const params = esObjeto(mensaje.params) ? mensaje.params : {}
  const bien = (result: object) => ({ jsonrpc: '2.0', id, result })
  switch (method) {
    case 'initialize':
      return bien({
        protocolVersion: typeof params.protocolVersion === 'string' && VERSIONES.includes(params.protocolVersion) ? params.protocolVersion : VERSIONES[0],
        capabilities: { tools: {} },
        serverInfo: { name: 'primecut-nube', title: 'Prime Cut Pro', version: '1.0.0' },
        instructions: INSTRUCCIONES[idioma],
      })
    case 'ping':
      return bien({})
    case 'tools/list':
      return bien({ tools: await taller.lista(idioma) })
    case 'tools/call': {
      const datos = esObjeto(params.arguments) ? params.arguments : {}
      const { texto, fallo } = await taller.orden(typeof params.name === 'string' ? params.name : '', datos, idioma, codigoDe(datos.proyecto))
      return bien({ content: [{ type: 'text', text: texto }], ...(fallo ? { isError: true } : {}) })
    }
    case 'resources/list':
      return bien({ resources: [] })
    case 'prompts/list':
      return bien({ prompts: [] })
    default:
      return error(id, -32601, `Method not found: ${method}`)
  }
}

/** El nombre del archivo que se baja: el del proyecto, sin lo que un disco no admite. */
export function nombreDeArchivo(nombre: string): string {
  const limpio = nombre.replace(/[<>:"/\\|?*\p{Cc}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
  return `${limpio || 'video'}.primecut`
}
