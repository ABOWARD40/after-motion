/// <reference types="vite/client" />
/**
 * La aplicación para el teléfono (carpeta `movil/`): la misma interfaz dentro de una app de Android, sin el programa de
 * Windows detrás. Se construye con VITE_MOVIL=1 (ver .github/workflows/android.yml). Aquí, lo que se le pide al teléfono;
 * lo atiende `PrimeCutPlugin.java`.
 */
export const movil = import.meta.env?.VITE_MOVIL === '1'

interface Puente {
  nativePromise(plugin: string, orden: string, datos: object): Promise<unknown>
}

const puente = (): Puente | undefined => (window as unknown as { Capacitor?: Puente }).Capacitor

/** Dentro de la app del teléfono; falso si esta versión se abre en un navegador para probarla. */
export const enTelefono = (): boolean => movil && typeof puente()?.nativePromise === 'function'

const pedir = (orden: string, datos: object = {}): Promise<unknown> => puente()!.nativePromise('PrimeCut', orden, datos)

const texto = (respuesta: unknown, campo: string): string => {
  const valor = (respuesta as Record<string, unknown> | null)?.[campo]
  if (typeof valor !== 'string') throw new Error('El teléfono no contestó lo esperado.')
  return valor
}

/** Las barras del teléfono, del color de la app: con tema oscuro, oscuras y con las letras claras. */
export const pintarBarras = (oscuro: boolean): void => {
  if (!enTelefono()) return
  pedir('fondo', { color: oscuro ? '#0f0f11' : '#f5f5f7' }).catch((e: unknown) => console.warn('fondo', e))
  puente()!
    .nativePromise('SystemBars', 'setStyle', { style: oscuro ? 'DARK' : 'LIGHT' })
    .catch((e: unknown) => console.warn('barras del teléfono', e))
}

/** La pantalla no se apaga mientras se exporta. */
export const despierto = (si: boolean): void => {
  if (enTelefono()) pedir('despierto', { si }).catch((e: unknown) => console.warn('pantalla encendida', e))
}

/** Deja la app en segundo plano, como el botón de inicio. */
export const minimizar = (): void => {
  if (enTelefono()) pedir('minimizar').catch((e: unknown) => console.warn('minimizar', e))
}

export const compartir = async (uri: string): Promise<void> => void (await pedir('compartir', { uri }))

const enBase64 = (trozo: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const lector = new FileReader()
    lector.onload = () => resolve(String(lector.result).split(',', 2)[1] ?? '')
    lector.onerror = () => reject(lector.error ?? new Error('No se pudo leer el video.'))
    lector.readAsDataURL(trozo)
  })

/** El video viaja a trozos: entero no cabe en un mensaje. */
const TROZO = 768 * 1024

/** Guarda el video en la galería del teléfono y devuelve su dirección, para compartirlo. */
export async function guardarEnGaleria(video: Blob, nombre: string, avance: (parte: number) => void): Promise<string> {
  const id = texto(await pedir('abrir', { nombre }), 'id')
  try {
    for (let desde = 0; desde < video.size; desde += TROZO) {
      await pedir('escribir', { id, datos: await enBase64(video.slice(desde, desde + TROZO)) })
      avance(Math.min(1, (desde + TROZO) / video.size))
    }
    return texto(await pedir('cerrar', { id }), 'uri')
  } catch (e) {
    await pedir('descartar', { id }).catch((otro: unknown) => console.warn('descartar', otro))
    throw e
  }
}
