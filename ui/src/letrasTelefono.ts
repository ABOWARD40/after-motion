/** Letras y complementos del teléfono, también en la vista de prueba sin el puente nativo. */
import type { OwnFont } from './model/title'
import { enTelefono } from './movil'

const DB = 'aftermotion-letras'

interface Guardada extends OwnFont {
  data: string
  nombreArchivo: string
}

function abrir(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore('letras', { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return abrir().then(
    (db) =>
      new Promise((resolve, reject) => {
        const req = run(db.transaction('letras', mode).objectStore('letras'))
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      }),
  )
}

export async function letrasGuardadas(): Promise<OwnFont[]> {
  const all = await tx('readonly', (s) => s.getAll() as IDBRequest<Guardada[]>)
  return all.map(({ id, name, weight }) => ({ id, name, weight }))
}

export async function datoDeLetra(id: string): Promise<string> {
  const found = await tx('readonly', (s) => s.get(id) as IDBRequest<Guardada | undefined>)
  return found?.data ?? ''
}

export async function guardarLetra(nombre: string, data: string): Promise<OwnFont> {
  const id = crypto.randomUUID()
  const name = nombre.replace(/\.(ttf|otf|woff2?)$/i, '') || 'Letra'
  const meta: Guardada = { id, name, weight: 400, data, nombreArchivo: nombre }
  await tx('readwrite', (s) => s.put(meta))
  if (enTelefono()) {
    const puente = (window as unknown as { Capacitor: { nativePromise(plugin: string, orden: string, datos: object): Promise<unknown> } }).Capacitor
    await puente.nativePromise('PrimeCut', 'guardarLetra', { nombre: nombreArchivo(nombre), data }).catch((e: unknown) => console.warn('guardar letra', e))
  }
  return { id, name, weight: 400 }
}

const nombreArchivo = (nombre: string) => (/\.(ttf|otf)$/i.test(nombre) ? nombre : `${nombre}.ttf`)

/** Al abrir, recupera las letras de Documentos/AfterMotion si la base del teléfono está vacía. */
export async function restaurarLetras(): Promise<void> {
  if (!enTelefono()) return
  const ya = await letrasGuardadas()
  if (ya.length) return
  const puente = (window as unknown as { Capacitor: { nativePromise(plugin: string, orden: string, datos: object): Promise<unknown> } }).Capacitor
  const respuesta = (await puente.nativePromise('PrimeCut', 'listarLetras', {}).catch(() => null)) as { letras?: { nombre?: string; data?: string }[] } | null
  for (const letra of respuesta?.letras ?? []) {
    if (typeof letra.nombre === 'string' && typeof letra.data === 'string') await guardarLetra(letra.nombre, letra.data)
  }
}

export async function renombrarLetra(id: string, name: string): Promise<void> {
  const found = await tx('readonly', (s) => s.get(id) as IDBRequest<Guardada | undefined>)
  if (!found) return
  await tx('readwrite', (s) => s.put({ ...found, name }))
}

export async function borrarLetra(id: string): Promise<void> {
  await tx('readwrite', (s) => s.delete(id))
}

export async function todasLasLetras(): Promise<Guardada[]> {
  return tx('readonly', (s) => s.getAll() as IDBRequest<Guardada[]>)
}
