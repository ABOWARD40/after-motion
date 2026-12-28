/**
 * Exportar en el teléfono: cada cuadro se compone igual que en el visor y lo codifica el propio teléfono (WebCodecs), con
 * el sonido mezclado aparte. No hay que esperar a que el video se reproduzca. El archivo se va escribiendo en el
 * almacenamiento privado de la app y al acabar pasa a la galería.
 */
import { AudioBufferSource, CanvasSource, getFirstEncodableAudioCodec, getFirstEncodableVideoCodec, Mp4OutputFormat, Output, StreamTarget } from 'mediabunny'
import { saveRecording } from './demoRecord'
import { loadMapsIn } from './media/geo'
import { cambiosDeGrafica } from './media/grafica.ts'
import { mezclar } from './media/mezcla'
import { loadModels } from './media/model3d'
import { Player } from './media/player'
import { loadPromoIn } from './media/promoassets'
import { loadSamples } from './media/samples'
import { fontsReady } from './media/titles'
import { loadFontsIn } from './media/webfonts'
import { flatten } from './model/compound'
import { pictureTrack } from './model/connected'
import { shown } from './model/shown'
import { duration } from './model/timeline'
import { despierto, enTelefono, guardarEnGaleria } from './movil'
import { exportando } from './movilAtras'
import { currentComposition, currentSound, get, player, projectCanvas } from './store'

/** Hasta esta duración el sonido se mezcla de una vez; más largo, a trozos, para no llenar la memoria. */
const DE_UNA_VEZ = 180
const TROZO = 60

const TEMPORAL = 'exportando.mp4'

export interface Exportado {
  /** Dirección en la galería, para compartirlo; null si se bajó desde un navegador. */
  uri: string | null
}

const aviso = (que: string) => (e: unknown) => console.warn(que, e)

export async function exportarMovil(corto: number, avance: (parte: number) => void, signal: AbortSignal): Promise<Exportado> {
  const state = get()
  if (state.nest.length) throw new Error('Sal del clip compuesto para exportar.')
  const segundos = duration(state.clips)
  if (!(segundos > 0)) throw new Error('El video está vacío.')
  const cancelado = () => signal.aborted
  const parar = () => {
    if (cancelado()) throw new DOMException('Cancelada', 'AbortError')
  }

  const canvas = projectCanvas()
  const escala = corto / Math.min(canvas.width, canvas.height)
  const par = (v: number) => Math.max(2, Math.round((v * escala) / 2) * 2)
  const medida = { width: par(canvas.width), height: par(canvas.height) }
  const fps = Math.min(60, state.fps || 30)
  const cuadros = Math.max(1, Math.round(segundos * fps))
  const bitrate = Math.round(medida.width * medida.height * fps * 0.12)

  const { tracks, windows, partners } = currentComposition()
  const visible = shown(state.clips, state.items, state.tracks)
  const plano = flatten(visible.clips, visible.items, state.tracks, canvas)
  const escena = { picture: pictureTrack(plano.clips, plano.items), tracks, windows, partners, sound: [], canvas, duration: segundos }
  const { main, extra } = currentSound()
  const abierto = (id: string) => get().media[id]?.asset
  const sonidos = [...main, ...extra].filter((s) => abierto(s.mediaId)?.media.audioConfig)

  exportando.ahora = true
  despierto(true)
  player.pause()
  const carpeta = await navigator.storage.getDirectory()
  const pintor = new Player(abierto, true)
  let salida: Output | null = null
  try {
    const archivo = await carpeta.getFileHandle(TEMPORAL, { create: true })
    await fontsReady
    await Promise.all([loadFontsIn(escena), loadMapsIn(escena), loadPromoIn(escena), loadSamples(), loadModels()])
    parar()
    const codec = await getFirstEncodableVideoCodec(['avc', 'vp9', 'vp8'], { ...medida, bitrate })
    if (!codec) throw new Error('Este teléfono no puede guardar video a ese tamaño. Prueba con uno menor.')

    const lienzo = new OffscreenCanvas(medida.width, medida.height)
    salida = new Output({ format: new Mp4OutputFormat({ fastStart: false }), target: new StreamTarget(await archivo.createWritable(), { chunked: true }) })
    const video = new CanvasSource(lienzo, { codec, bitrate, keyFrameInterval: 2 })
    salida.addVideoTrack(video, { frameRate: fps })
    let audio: AudioBufferSource | null = null
    if (sonidos.length) {
      const formato = await getFirstEncodableAudioCodec(['aac', 'opus'], { numberOfChannels: 2, sampleRate: 48000, bitrate: 192_000 })
      if (!formato) throw new Error('Este teléfono no puede guardar el sonido del video.')
      audio = new AudioBufferSource({ codec: formato, bitrate: 192_000 })
      salida.addAudioTrack(audio)
    }
    console.info(`Exportar: ${medida.width}×${medida.height} a ${fps}, ${codec}, ${cuadros} cuadros, ${sonidos.length} sonidos.`)
    await salida.start()

    const trozo = segundos <= DE_UNA_VEZ ? segundos : TROZO
    let sonado = 0
    const sonar = async (hasta: number) => {
      while (audio && sonado < segundos && sonado <= hasta) {
        const fin = Math.min(segundos, sonado + trozo)
        await audio.add(await mezclar(sonidos, abierto, state.master, sonado, fin, cancelado))
        sonado = fin
        if (sonado >= segundos) audio.close()
      }
    }

    const grafica = cambiosDeGrafica()
    pintor.setTimeline(escena)
    pintor.attachOffline(lienzo)
    const completo = await pintor.capture(
      fps,
      cuadros,
      async (n) => {
        await sonar(n / fps)
        await video.add(n / fps, 1 / fps)
        // Se deja respirar a la pantalla: el avance se ve y «Cancelar» responde.
        if (n % 4 === 0) await new Promise((resolve) => setTimeout(resolve))
        avance((n / cuadros) * 0.95)
      },
      cancelado,
    )
    if (!completo) parar()
    if (cambiosDeGrafica() !== grafica) throw new Error('La gráfica del teléfono se reinició a medias. Vuelve a exportar.')
    await salida.finalize()
    salida = null

    const hecho = await archivo.getFile()
    const nombre = (state.project ?? '').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Prime Cut Pro'
    if (!enTelefono()) {
      saveRecording(new Blob([await hecho.arrayBuffer()], { type: 'video/mp4' }), nombre, 'mp4')
      return { uri: null }
    }
    return { uri: await guardarEnGaleria(hecho, nombre, (parte) => avance(0.95 + parte * 0.05)) }
  } finally {
    pintor.dispose()
    if (salida) await salida.cancel().catch(aviso('cancelar la exportación'))
    await carpeta.removeEntry(TEMPORAL).catch(aviso('archivo temporal'))
    despierto(false)
    exportando.ahora = false
  }
}
