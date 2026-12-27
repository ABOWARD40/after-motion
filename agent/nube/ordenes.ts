/**
 * Las órdenes del MCP en la nube (mcp.primecutpro.app): las mismas que en el equipo, pero solo las que no necesitan
 * archivos, FFmpeg ni la ventana. El proyecto entra y sale como texto: aquí no se guarda nada (lo hace worker.ts).
 */
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { piecesGuide, UsageError } from '../core.ts'
import type { Idioma } from '../idioma.ts'
import { inputSchemaOf } from '../mcp-compact.ts'
import { inEnglish } from '../mcp-en.ts'
import { mensajeEnIngles } from '../mensajes-en.ts'
import type { Schema, Tool } from '../toolkit.ts'
import { call, TOOLS } from '../tools.ts'
import { CONSULTAN, CREAN, SOBRE_PROYECTO } from './protocolo.ts'

/** Lo más que ocupa un proyecto aquí (un Durable Object guarda valores de hasta 2 MB). */
export const MAXIMO = 1_500_000

export const ORDENES = [...CONSULTAN, ...CREAN, ...SOBRE_PROYECTO]
const SOLO_LEEN = [...CONSULTAN, 'primecut_ver']

/** Los temas que valen sin el equipo. «empezar» es propio de la nube y «piezas» sale del catálogo. */
export const TEMAS = ['capas', 'capas-3d', 'capas-animadores', 'capas-avanzado', 'animar', 'catalogo', 'grupos', 'estandares', 'tecnicas', 'formato']

export type Guias = Record<Idioma, Record<string, string>>

interface Propio {
  titulos: Record<string, string>
  descripciones: Record<string, string>
  proyecto: string
  tema: string
  nota: string
  sinArchivos: string
}

/** Lo que en la nube se cuenta de otra manera. */
const PROPIO: Record<Idioma, Propio> = {
  es: {
    titulos: {
      primecut_guia: 'Guías de Prime Cut Pro',
      primecut_catalogo: 'Buscar en el catálogo',
      primecut_pieza: 'Detalle de una pieza',
      primecut_plantillas: 'Ver las plantillas',
      primecut_nuevo: 'Crear un proyecto',
      primecut_desde_plantilla: 'Crear desde una plantilla',
      primecut_capas: 'Añadir y cambiar capas',
      primecut_ver: 'Ver las capas',
      primecut_quitar: 'Quitar capas',
      primecut_ajustes: 'Ajustes del proyecto',
    },
    descripciones: {
      primecut_guia: 'Las guías para montar motion graphics. Empieza por el tema «empezar»: el recorrido, las unidades y un ejemplo que funciona. «capas» explica cada propiedad; «piezas» da el índice del catálogo por familias.',
      primecut_nuevo: 'Crea un proyecto vacío de Prime Cut Pro. Devuelve «proyecto», el código que piden las demás órdenes, y «descarga», el enlace del archivo .primecut.',
      primecut_desde_plantilla: 'Crea un proyecto a partir de una plantilla, con todas sus piezas. Devuelve «proyecto» y «descarga».',
      primecut_catalogo: 'Busca en el catálogo de Prime Cut Pro: piezas animadas (por palabras y grupo), grupos, estilos de texto, filtros y efectos, formas, letras, transiciones y lo demás de la lista. Úsalo antes de añadir nada para no inventar nombres.',
    },
    proyecto: 'El código del proyecto, tal como lo devolvió primecut_nuevo o primecut_desde_plantilla',
    tema: 'Qué leer: empezar (lo primero), capas (cada propiedad), piezas (índice por familias; con «grupo» o «buscar», solo esa familia) u otro tema de la lista',
    nota: '> En este servidor están solo sus propias órdenes. Si la guía nombra otra (ver cuadros, exportar, medir un video, crear una pieza), esa va con el MCP de la aplicación instalada.\n\n',
    sinArchivos: ' Aquí no hay archivos del equipo: usa formas, textos, piezas y fotos del catálogo («muestra:nombre»). Las fotos y videos propios se ponen después, en la aplicación.',
  },
  en: {
    titulos: {
      primecut_guia: 'Prime Cut Pro guides',
      primecut_catalogo: 'Search the catalog',
      primecut_pieza: 'Piece details',
      primecut_plantillas: 'List templates',
      primecut_nuevo: 'Create a project',
      primecut_desde_plantilla: 'Create from a template',
      primecut_capas: 'Add and change layers',
      primecut_ver: 'View the layers',
      primecut_quitar: 'Remove layers',
      primecut_ajustes: 'Project settings',
    },
    descripciones: {
      primecut_guia: 'The guides to build motion graphics. Start with the topic «empezar»: the route, the units and a working example. «capas» explains every property; «piezas» gives the catalog index by family.',
      primecut_nuevo: 'Creates an empty Prime Cut Pro project. Returns «proyecto», the code the other tools ask for, and «descarga», the link to the .primecut file.',
      primecut_desde_plantilla: 'Creates a project from a template, with all its pieces. Returns «proyecto» and «descarga».',
      primecut_catalogo: 'Searches the Prime Cut Pro catalog: animated pieces (by words and group), groups, text styles, filters and effects, shapes, fonts, transitions and the rest of the list. Use it before adding anything so you do not make up names.',
    },
    proyecto: 'The project code, exactly as returned by primecut_nuevo or primecut_desde_plantilla',
    tema: 'What to read: empezar (first), capas (every property), piezas (index by family; with «grupo» or «buscar», only that family) or another topic from the list',
    nota: '> This server only has its own tools. If the guide names another one (viewing frames, exporting, measuring a video, creating a piece), that one comes with the MCP of the installed app.\n\n',
    sinArchivos: ' There are no files from the computer here: use shapes, texts, pieces and catalog photos («muestra:nombre»). Your own photos and videos are added later, in the app.',
  },
}

/** Los datos que solo tienen sentido con los archivos del equipo. */
const SOBRAN: Record<string, string[]> = {
  primecut_guia: ['herramienta'],
  primecut_nuevo: ['proyecto', 'sobrescribir'],
  primecut_desde_plantilla: ['proyecto', 'sobrescribir', 'fotos'],
}

/** Sin lo que sobra en la nube. */
const sinSobras = <T>(nombre: string, datos: Record<string, T>): Record<string, T> => Object.fromEntries(Object.entries(datos).filter(([dato]) => !(SOBRAN[nombre] ?? []).includes(dato)))

function ordenDe(nombre: string): Tool {
  const orden = ORDENES.includes(nombre) ? TOOLS.find((t) => t.name === nombre) : undefined
  if (!orden) throw new UsageError(`Aquí no está la orden «${nombre}». Hay: ${ORDENES.join(', ')}.`)
  return orden
}

/** La lista de tools/list, con lo propio de la nube y las señales de si una orden solo lee. */
export function lista(idioma: Idioma): object[] {
  const propio = PROPIO[idioma]
  return ORDENES.map((nombre) => {
    const orden = idioma === 'en' ? inEnglish(ordenDe(nombre)) : ordenDe(nombre)
    const properties: Record<string, Schema> = sinSobras(nombre, orden.properties)
    if (properties.proyecto) properties.proyecto = { type: 'string', description: propio.proyecto }
    if (nombre === 'primecut_guia') properties.tema = { type: 'string', enum: ['empezar', ...TEMAS, 'piezas'], description: propio.tema }
    const required = orden.required?.filter((dato) => dato in properties)
    const title = propio.titulos[nombre]
    const lee = SOLO_LEEN.includes(nombre)
    return {
      name: nombre,
      title,
      description: propio.descripciones[nombre] ?? orden.description,
      inputSchema: inputSchemaOf({ ...orden, properties, required }),
      annotations: { title, readOnlyHint: lee, destructiveHint: nombre === 'primecut_quitar', idempotentHint: lee, openWorldHint: false },
    }
  })
}

/** Cambia un texto por otro en todo el resultado: la ruta de trabajo no le dice nada a nadie. */
function cambiado(valor: unknown, de: string, a: string): unknown {
  if (typeof valor === 'string') return valor.replaceAll(de, a)
  if (Array.isArray(valor)) return valor.map((v) => cambiado(v, de, a))
  if (typeof valor !== 'object' || valor === null) return valor
  return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, cambiado(v, de, a)]))
}

function guia(datos: Record<string, unknown>, idioma: Idioma, guias: Guias): unknown {
  const tema = typeof datos.tema === 'string' && datos.tema ? datos.tema : 'empezar'
  if (tema === 'piezas') return { piezas: piecesGuide([datos.grupo, datos.buscar].find((v): v is string => typeof v === 'string' && v !== '')) }
  const texto = guias[idioma][tema] ?? guias.es[tema]
  if (!texto) throw new UsageError(`No hay guía «${tema}». Hay: empezar, ${TEMAS.join(', ')}, piezas.`)
  return { [tema]: tema === 'empezar' ? texto : PROPIO[idioma].nota + texto }
}

export interface Encargo {
  orden: string
  datos: Record<string, unknown>
  idioma: Idioma
  /** El código del proyecto: aquí solo sirve para nombrarlo en la respuesta. */
  codigo: string
  /** El proyecto guardado, en las órdenes que trabajan sobre uno. */
  contenido?: string
}

export interface Hecho {
  resultado: unknown
  fallo?: true
  /** El proyecto como queda, si cambió. */
  contenido?: string
}

/** Hace una orden de principio a fin, sin esperas: dos encargos no se mezclan aunque compartan proceso. */
export function ejecutar(encargo: Encargo, guias: Guias): Hecho {
  const { orden: nombre, idioma, codigo } = encargo
  const carpeta = join(tmpdir(), `primecut-nube-${randomUUID()}`)
  const archivo = join(carpeta, 'proyecto.primecut')
  const antes = process.env.PRIMECUT_IDIOMA
  process.env.PRIMECUT_IDIOMA = idioma
  try {
    ordenDe(nombre)
    if (nombre === 'primecut_guia') return { resultado: guia(encargo.datos, idioma, guias) }
    const datos = sinSobras(nombre, encargo.datos)
    if (CONSULTAN.includes(nombre)) return { resultado: call(nombre, datos) }
    mkdirSync(carpeta, { recursive: true })
    if (SOBRE_PROYECTO.includes(nombre)) {
      if (encargo.contenido === undefined) throw new UsageError(`No existe el proyecto «${codigo}» o ya caducó. Crea otro con primecut_nuevo.`)
      writeFileSync(archivo, encargo.contenido)
    } else if (typeof datos.nombre !== 'string' || !datos.nombre.trim()) datos.nombre = idioma === 'en' ? 'My video' : 'Mi video'
    const resultado = cambiado(call(nombre, { ...datos, proyecto: archivo }), archivo, codigo)
    const contenido = readFileSync(archivo, 'utf8')
    if (Buffer.byteLength(contenido) > MAXIMO) throw new UsageError('El proyecto pasa de 1,5 MB, que es lo máximo aquí. Sigue en la aplicación, que no tiene tope.')
    return { resultado, ...(contenido === encargo.contenido ? {} : { contenido }) }
  } catch (e) {
    const mensaje = String((e as Error).message).replaceAll(archivo, codigo)
    const texto = idioma === 'en' ? mensajeEnIngles(mensaje) : mensaje
    return { resultado: /No existe (el archivo|la foto)/.test(mensaje) ? texto + PROPIO[idioma].sinArchivos : texto, fallo: true }
  } finally {
    if (antes === undefined) delete process.env.PRIMECUT_IDIOMA
    else process.env.PRIMECUT_IDIOMA = antes
    if (existsSync(carpeta)) rmSync(carpeta, { recursive: true })
  }
}
