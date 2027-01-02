/**
 * Al actualizar desde 1.1.0 se borran una vez las plantillas importadas que aquella versión
 * hubiera dejado en el almacén. Los videos y las plantillas que guardó la persona siguen.
 */
import { esPlantillaSembrada, sinPlantillasSembradas } from './model/migracionPlantillas'

const HECHA = 'aftermotion-migracion-plantillas-110'
const BIBLIOTECA = 'my-library'

/** Limpia el JSON de «Mi biblioteca» antes de leerlo: si no, las sembradas volverían a «قوالبي». */
export function bibliotecaSinSembradas(): void {
  try {
    const raw = localStorage.getItem(BIBLIOTECA)
    if (!raw) return
    const limpia = sinPlantillasSembradas(JSON.parse(raw) as unknown)
    const texto = JSON.stringify(limpia)
    if (texto !== raw) localStorage.setItem(BIBLIOTECA, texto)
  } catch {
    // Un almacén ilegible se deja como está: tidyLibrary ya lo ignora al leerlo.
  }
}

async function abrirSiExiste(nombre: string): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return null
  // No se abre una base que aún no existe: indexedDB.open sin versión la crearía vacía
  // y la aplicación ya no podría añadir sus almacenes.
  if (indexedDB.databases) {
    const lista = await indexedDB.databases().catch(() => [] as IDBDatabaseInfo[])
    if (!lista.some((db) => db.name === nombre)) return null
  }
  return new Promise((resolve) => {
    const peticion = indexedDB.open(nombre)
    peticion.onupgradeneeded = () => {
      // Si llegamos aquí la base no existía: se aborta para no dejarla vacía.
      peticion.transaction?.abort()
    }
    peticion.onsuccess = () => resolve(peticion.result)
    peticion.onerror = () => resolve(null)
  })
}

function borrarBase(nombre: string): Promise<void> {
  return new Promise((resolve) => {
    const peticion = indexedDB.deleteDatabase(nombre)
    peticion.onsuccess = () => resolve()
    peticion.onerror = () => resolve()
    peticion.onblocked = () => resolve()
  })
}

async function borrarSembradasDeBase(nombre: string, almacen: string): Promise<void> {
  const db = await abrirSiExiste(nombre)
  if (!db || !db.objectStoreNames.contains(almacen)) {
    db?.close()
    return
  }
  const ids = await new Promise<string[]>((resolve, reject) => {
    const lista: string[] = []
    const paso = db.transaction(almacen, 'readonly').objectStore(almacen).openCursor()
    paso.onsuccess = () => {
      const cursor = paso.result
      if (!cursor) return resolve(lista)
      const clave = String(cursor.key)
      const valor = cursor.value as { id?: unknown } | undefined
      if (esPlantillaSembrada(clave) || (typeof valor?.id === 'string' && esPlantillaSembrada(valor.id))) lista.push(clave)
      cursor.continue()
    }
    paso.onerror = () => reject(paso.error ?? new Error('No se pudo leer el almacén.'))
  }).catch(() => [] as string[])
  if (ids.length) {
    await new Promise<void>((resolve) => {
      const paso = db.transaction(almacen, 'readwrite')
      for (const id of ids) paso.objectStore(almacen).delete(id)
      paso.oncomplete = () => resolve()
      paso.onerror = () => resolve()
      paso.onabort = () => resolve()
    })
  }
  db.close()
}

async function borrarCachesMine(): Promise<void> {
  if (!globalThis.caches) return
  const nombres = await caches.keys().catch(() => [] as string[])
  for (const nombre of nombres) {
    const caja = await caches.open(nombre).catch(() => null)
    if (!caja) continue
    const pedidos = await caja.keys().catch(() => [] as Request[])
    for (const pedido of pedidos) {
      if (pedido.url.includes('/mine/')) await caja.delete(pedido).catch(() => false)
    }
  }
}

function borrarClavesMine(): void {
  const quitar: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const clave = localStorage.key(i)
    if (clave && (clave.startsWith('mine-') || clave.startsWith('mine/') || clave === 'mine-catalog')) quitar.push(clave)
  }
  for (const clave of quitar) localStorage.removeItem(clave)
}

/** Una sola vez por instalación: IndexedDB, localStorage y cachés. */
export async function migrarPlantillasSembradas(): Promise<void> {
  bibliotecaSinSembradas()
  try {
    if (localStorage.getItem(HECHA) === '1') return
  } catch {
    return
  }
  borrarClavesMine()
  const existente = await abrirSiExiste('primecut')
  if (existente && !existente.objectStoreNames.contains('proyectos')) {
    existente.close()
    await borrarBase('primecut')
  } else {
    existente?.close()
    await borrarSembradasDeBase('primecut', 'proyectos')
  }
  await borrarCachesMine()
  try {
    localStorage.setItem(HECHA, '1')
  } catch {
    // Sin sitio para la marca: la próxima apertura lo vuelve a intentar, sin tocar lo de la persona.
  }
}
