/**
 * Los proyectos y sus videos, guardados dentro del teléfono (IndexedDB): lo que en Windows hace el programa. Cada archivo
 * importado se copia, porque Android solo presta el de la galería mientras la app está abierta.
 */
import type { MediaDto, ProjectSummary } from './platform'
import type { ProjectFile } from './model/project'

interface Medio {
  id: string
  name: string
  type: string
  blob: Blob
}

interface Guardado extends ProjectSummary {
  project: unknown
}

type Almacen = 'proyectos' | 'medios'

let abierta: Promise<IDBDatabase> | null = null

function base(): Promise<IDBDatabase> {
  abierta ??= new Promise((resolve, reject) => {
    const peticion = indexedDB.open('primecut', 1)
    peticion.onupgradeneeded = () => {
      peticion.result.createObjectStore('proyectos', { keyPath: 'id' })
      peticion.result.createObjectStore('medios', { keyPath: 'id' })
    }
    peticion.onsuccess = () => resolve(peticion.result)
    peticion.onerror = () => reject(peticion.error ?? new Error('No se pudo abrir el almacén del teléfono.'))
  })
  return abierta
}

/** Una operación entera: se da por hecha cuando el teléfono la ha escrito. */
async function hacer<T>(almacen: Almacen, modo: IDBTransactionMode, orden: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await base()
  return new Promise((resolve, reject) => {
    const paso = db.transaction(almacen, modo)
    const peticion = orden(paso.objectStore(almacen))
    paso.oncomplete = () => resolve(peticion.result)
    paso.onabort = () => {
      const lleno = paso.error?.name === 'QuotaExceededError'
      reject(lleno ? new Error('No queda sitio en el teléfono.') : (paso.error ?? new Error('No se pudo guardar.')))
    }
  })
}

const leer = async (id: string): Promise<Guardado> => {
  const uno = (await hacer('proyectos', 'readonly', (s) => s.get(id))) as Guardado | undefined
  if (!uno) throw new Error('Ese video ya no está en el teléfono.')
  return uno
}

const todos = () => hacer('proyectos', 'readonly', (s) => s.getAll()) as Promise<Guardado[]>
const escribir = (uno: Guardado) => hacer('proyectos', 'readwrite', (s) => s.put(uno))

/** Un archivo elegido aquí, sin la aplicación de Windows que lo analice: lo que falta se sabe al abrirlo. */
export const archivoLocal = (file: File, id: string, path: string): MediaDto => ({
  id,
  name: file.name,
  path,
  size: file.size,
  duration: 0,
  width: 0,
  height: 0,
  codec: '',
  fps: 0,
  hasAudio: !file.type.startsWith('image/'),
  videoStart: 0,
  audioOnly: file.type.startsWith('audio/'),
  image: file.type.startsWith('image/'),
  previewUrl: 'local',
  previewSize: file.size,
  preparing: null,
  peaksUrl: null,
  exportProblem: null,
  signature: null,
  error: null,
  file,
})

const rutaDe = (m: Medio) => `movil/${m.id}/${m.name.replace(/[\\/]/g, '-')}`
const idDe = (ruta: string) => (ruta.startsWith('movil/') ? ruta.split('/')[1] : '')

async function traer(ruta: string): Promise<MediaDto | null> {
  const id = idDe(ruta)
  const medio = id ? ((await hacer('medios', 'readonly', (s) => s.get(id))) as Medio | undefined) : undefined
  return medio ? archivoLocal(new File([medio.blob], medio.name, { type: medio.type }), `movil:${id}`, ruta) : null
}

/** Copia el archivo al teléfono; lo que se edita desde entonces es la copia. */
export async function guardarMedio(file: File): Promise<MediaDto> {
  const medio: Medio = { id: crypto.randomUUID(), name: file.name, type: file.type, blob: file }
  await hacer('medios', 'readwrite', (s) => s.put(medio))
  const copia = await traer(rutaDe(medio))
  if (!copia) throw new Error('No se pudo guardar el archivo en el teléfono.')
  return copia
}

/** Los videos que ya no usa ningún proyecto dejan de ocupar sitio. */
async function limpiar(): Promise<void> {
  const usados = new Set((await todos()).flatMap((p) => ((p.project as ProjectFile | null)?.media ?? []).map(idDe)))
  const claves = await hacer('medios', 'readonly', (s) => s.getAllKeys())
  for (const clave of claves) if (!usados.has(String(clave))) await hacer('medios', 'readwrite', (s) => s.delete(clave))
}

/** El proyecto que está en el editor. */
let actual: string | null = null

/** Las órdenes de `platform` que en el teléfono se resuelven aquí. */
export const datosMovil = {
  projects: async (): Promise<ProjectSummary[]> => (await todos()).map(({ id, name, modified, duration, thumbnail }) => ({ id, name, modified, duration, thumbnail })),
  async createProject(name: string): Promise<string> {
    const id = crypto.randomUUID()
    await escribir({ id, name, modified: Date.now(), duration: 0, thumbnail: null, project: null })
    // Que Android no borre los proyectos por su cuenta si falta sitio.
    void navigator.storage?.persist?.()
    actual = id
    return id
  },
  async openProject(id: string): Promise<unknown> {
    const { project } = await leer(id)
    if (!project) throw new Error('Este video está vacío.')
    actual = id
    return project
  },
  closeProject(): Promise<null> {
    actual = null
    return Promise.resolve(null)
  },
  async autosave(project: ProjectFile, duration: number, thumbnail: string | null): Promise<null> {
    if (!actual) return null
    const antes = await leer(actual)
    await escribir({ ...antes, project, duration, thumbnail: thumbnail ?? antes.thumbnail, modified: Date.now() })
    return null
  },
  async renameProject(id: string, name: string): Promise<null> {
    await escribir({ ...(await leer(id)), name })
    return null
  },
  async duplicateProject(id: string): Promise<string> {
    const uno = await leer(id)
    const copia = crypto.randomUUID()
    await escribir({ ...uno, id: copia, name: `${uno.name} (copia)`, modified: Date.now() })
    return copia
  },
  async deleteProject(id: string): Promise<null> {
    await hacer('proyectos', 'readwrite', (s) => s.delete(id))
    if (actual === id) actual = null
    // Con un proyecto abierto puede haber videos recién traídos que aún no constan en ninguno.
    if (!actual) await limpiar()
    return null
  },
  resolve: (rutas: string[]): Promise<(MediaDto | null)[]> => Promise.all(rutas.map(traer)),
}
