/**
 * El sonido del montaje, mezclado sin reproducirlo: las mismas ganancias, curvas, balance, graves y agudos que el visor
 * (ver player.ts), pero tan deprisa como pueda el equipo. Lo usa la exportación del teléfono.
 */
import { valueAt, type Envelope } from '../model/audio'
import { sourceAfter, span as lengthOf, type Placed } from '../model/connected'
import { balanceGains, type Asset } from './player'
import { AudioReader } from './readers'

const FRECUENCIA = 48000

/** Escribe una curva en un parámetro; `t0` es el segundo del tramo donde empieza el sonido (negativo si ya venía sonando). */
function curva(param: AudioParam, puntos: Envelope, t0: number, valor: (v: number) => number): void {
  param.setValueAtTime(valor(valueAt(puntos, Math.max(0, -t0))), Math.max(0, t0))
  for (const [t, v] of puntos) if (t > 0 && t0 + t > 0.001) param.linearRampToValueAtTime(valor(v), t0 + t)
}

/** Lo que se oye entre dos instantes del timeline, en dos canales. */
export async function mezclar(
  sonidos: Placed[],
  asset: (id: string) => Asset | undefined,
  maestro: number,
  desde: number,
  hasta: number,
  cancelado: () => boolean,
): Promise<AudioBuffer> {
  const contexto = new OfflineAudioContext(2, Math.max(1, Math.round((hasta - desde) * FRECUENCIA)), FRECUENCIA)
  const salida = new GainNode(contexto, { gain: maestro })
  if (maestro > 1) salida.connect(new DynamicsCompressorNode(contexto, { threshold: -1.5, knee: 0, ratio: 20, attack: 0.003, release: 0.1 })).connect(contexto.destination)
  else salida.connect(contexto.destination)

  const lectores: AudioReader[] = []
  try {
    for (const s of sonidos) {
      const abierto = asset(s.mediaId)
      const fin = Math.min(hasta, s.at + lengthOf(s))
      const inicio = Math.max(desde, s.at)
      if (!abierto?.media.audioConfig || fin - inicio < 0.001) continue
      const t0 = s.at - desde

      const envolvente = new GainNode(contexto)
      if (s.envelope?.length) curva(envolvente.gain, s.envelope, t0, (v) => v)
      const volumen = new GainNode(contexto, { gain: s.volume, channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers' })
      const partir = new ChannelSplitterNode(contexto, { numberOfOutputs: 2 })
      const juntar = new ChannelMergerNode(contexto, { numberOfInputs: 2 })
      envolvente.connect(volumen).connect(partir)
      for (const lado of [0, 1]) {
        const oido = new GainNode(contexto, { gain: balanceGains(s.pan ?? 0)[lado] })
        if (s.pans?.length) curva(oido.gain, s.pans, t0, (v) => balanceGains(v)[lado])
        partir.connect(oido, lado).connect(juntar, 0, lado)
      }
      juntar
        .connect(new BiquadFilterNode(contexto, { type: 'lowshelf', frequency: 120, gain: s.bass ?? 0 }))
        .connect(new BiquadFilterNode(contexto, { type: 'highshelf', frequency: 5000, gain: s.treble ?? 0 }))
        .connect(salida)

      const tramo = { from: sourceAfter(s, inicio - s.at), to: Math.min(s.to, sourceAfter(s, fin - s.at)), at: inicio, speed: s.speed }
      const lector = new AudioReader(abierto.media, abierto.cache, tramo, contexto, envolvente, (t) => t - desde, 1)
      lectores.push(lector)
      while (!lector.done) {
        if (cancelado()) throw new DOMException('Cancelada', 'AbortError')
        if (lector.error) throw new Error(`No se pudo leer un sonido: ${lector.error.message}`)
        await lector.pump(Infinity)
        await new Promise((resolve) => setTimeout(resolve, 1))
      }
    }
    return await contexto.startRendering()
  } finally {
    for (const lector of lectores) lector.close()
  }
}
