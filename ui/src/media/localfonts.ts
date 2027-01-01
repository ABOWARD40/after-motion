/**
 * Letras propias en el teléfono: no hay anfitrión de Windows, así que el archivo
 * vive en IndexedDB y el selector las lee de aquí.
 */
import type { OwnFont } from '../model/title.ts'

export interface LocalFont extends OwnFont {
  file: string
  hash: string
  data: string
}

const DB = 'aftermotion-fonts'
const STORE = 'fonts'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('No se pudo abrir las letras.'))
  })
}

async function all(): Promise<LocalFont[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).getAll()
    request.onsuccess = () => resolve(request.result as LocalFont[])
    request.onerror = () => reject(request.error ?? new Error('No se pudieron leer las letras.'))
  })
}

async function put(font: LocalFont): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE, 'readwrite').objectStore(STORE).put(font)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error ?? new Error('No se pudo guardar la letra.'))
  })
}

async function drop(id: string): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const request = db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error ?? new Error('No se pudo borrar la letra.'))
  })
}

const listeners = new Set<() => void>()
export const onLocalFonts = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
const changed = () => {
  for (const listener of listeners) listener()
}

export function fontKind(bytes: Uint8Array): 'ttf' | 'otf' | 'woff' | 'woff2' | null {
  if (bytes.length < 4) return null
  const tag = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])
  if (tag === 'OTTO') return 'otf'
  if (tag === 'wOFF') return 'woff'
  if (tag === 'wOF2') return 'woff2'
  if (tag === 'true' || tag === 'typ1' || (bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0)) return 'ttf'
  return null
}

async function sha(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes)
  const digest = await crypto.subtle.digest('SHA-256', copy)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const decode = (data: string) => Uint8Array.from(atob(data), (c) => c.charCodeAt(0))

export async function localOwnFonts(): Promise<OwnFont[]> {
  return (await all()).map(({ id, name, weight }) => ({ id, name, weight }))
}

export async function localFontData(id: string): Promise<string> {
  return (await all()).find((font) => font.id === id)?.data ?? ''
}

export async function localFontList(): Promise<{ id: string; name: string; file: string }[]> {
  return (await all()).map(({ id, name, file }) => ({ id, name, file }))
}

/** Guarda una letra. Si el archivo está roto o ya estaba, lo dice y no la duplica. */
export async function localSaveFont(file: string, data: string, name?: string): Promise<OwnFont & { status: 'added' | 'duplicate' }> {
  const bytes = decode(data)
  if (!fontKind(bytes)) throw new Error(`«${file}» no es una letra válida.`)
  const hash = await sha(bytes)
  const existing = (await all()).find((font) => font.hash === hash)
  if (existing) return { id: existing.id, name: existing.name, weight: existing.weight, status: 'duplicate' }
  const id = hash.slice(0, 16)
  const label = (name ?? file.replace(/\.(ttf|otf|woff2?)$/i, '')).trim() || file
  const font: LocalFont = { id, name: label, weight: 400, file, hash, data }
  await put(font)
  changed()
  return { id, name: label, weight: 400, status: 'added' }
}

export async function localRenameFont(id: string, name: string): Promise<void> {
  const font = (await all()).find((item) => item.id === id)
  if (!font) throw new Error('Esa letra ya no está.')
  const label = name.trim()
  if (!label) throw new Error('El nombre no puede quedar vacío.')
  await put({ ...font, name: label })
  changed()
}

export async function localDeleteFont(id: string): Promise<void> {
  await drop(id)
  changed()
}
