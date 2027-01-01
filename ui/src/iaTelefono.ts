/**
 * IA del teléfono: usa los proveedores guardados, con relevo si uno falla.
 * La voz del propio teléfono queda solo cuando no hay proveedor conectado.
 */
import { completarTexto, conProveedor, leerProveedores } from './proveedores'
import type { Chunk } from './model/srt'

/** Pasa un archivo de sonido o video a WAV mono de 16 kHz, lo que pide la transcripción. */
export async function wavDeArchivo(file: Blob): Promise<string> {
  const ctx = new AudioContext({ sampleRate: 16000 })
  const audio = await ctx.decodeAudioData(await file.arrayBuffer())
  const samples = audio.getChannelData(0)
  const bytes = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(bytes)
  const texto = (at: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i)) }
  texto(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  texto(8, 'WAVE')
  texto(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, 16000, true)
  view.setUint32(28, 32000, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  texto(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true)
  await ctx.close()
  const raw = new Uint8Array(bytes)
  let bin = ''
  for (let i = 0; i < raw.length; i += 0x8000) bin += String.fromCharCode(...raw.subarray(i, i + 0x8000))
  return btoa(bin)
}

export async function hayProveedor(): Promise<boolean> {
  return (await leerProveedores()).some((p) => p.conectado && p.clave)
}

export async function traducirLineas(idioma: string, lineas: string[]): Promise<string[]> {
  const texto = await completarTexto(`Traduce al idioma «${idioma}» estas frases, una por línea, sin numerarlas y sin añadir nada:\n${lineas.join('\n')}`)
  const hechas = texto.split('\n').map((l) => l.trim()).filter(Boolean)
  if (hechas.length !== lineas.length) throw new Error('La IA no devolvió todas las frases.')
  return hechas
}

/** Transcribe un WAV con el primer proveedor que acepte audio. */
export async function transcribirWav(wavBase64: string, idioma: string): Promise<{ chunks: (Chunk & { words: string })[]; speech: [number, number][] }> {
  return conProveedor('subtitulos', async (p, base) => {
    const bytes = Uint8Array.from(atob(wavBase64), (c) => c.charCodeAt(0))
    const body = new FormData()
    body.append('file', new Blob([bytes], { type: 'audio/wav' }), 'voz.wav')
    body.append('model', p.tipo === 'groq' ? 'whisper-large-v3' : 'whisper-1')
    body.append('language', idioma)
    body.append('response_format', 'verbose_json')
    const response = await fetch(`${base}/audio/transcriptions`, { method: 'POST', headers: { Authorization: `Bearer ${p.clave}` }, body })
    const raw = await response.text()
    if (!response.ok) throw new Error(`${response.status} ${raw.slice(0, 160)}`)
    const json = JSON.parse(raw) as { segments?: { start?: number; end?: number; text?: string }[]; text?: string }
    const segments = json.segments?.length ? json.segments : [{ start: 0, end: 1, text: json.text ?? '' }]
    const chunks = segments.map((s) => {
      const text = (s.text ?? '').trim()
      return { from: s.start ?? 0, to: s.end ?? 0, srt: text, words: text }
    })
    return { chunks, speech: chunks.map((c) => [c.from, c.to] as [number, number]) }
  })
}

/** Voz: el proveedor si puede; si no, la del teléfono. */
export async function hablar(texto: string): Promise<string> {
  if (await hayProveedor()) {
    try {
      return await conProveedor('voz', async (p, base) => {
        const response = await fetch(`${base}/audio/speech`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${p.clave}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'tts-1', input: texto, voice: 'alloy', response_format: 'wav' }),
        })
        if (!response.ok) throw new Error(`${response.status} ${(await response.text()).slice(0, 120)}`)
        const buf = new Uint8Array(await response.arrayBuffer())
        let bin = ''
        for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
        return btoa(bin)
      })
    } catch (e) {
      console.warn('voz del proveedor', e)
    }
  }
  await new Promise<void>((resolve) => {
    const habla = new SpeechSynthesisUtterance(texto)
    habla.lang = 'ar'
    habla.onend = () => resolve()
    habla.onerror = () => resolve()
    speechSynthesis.speak(habla)
  })
  return ''
}
