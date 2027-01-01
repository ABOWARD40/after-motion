/** Ajustes → Letras: añadir TTF, OTF o ZIP, verlas con una muestra en árabe, renombrar y borrar. */
import { useEffect, useRef, useState } from 'react'
import { readZip } from '../model/zip'
import { adoptFont } from '../media/ownfonts'
import { borrarLetra, datoDeLetra, guardarLetra, letrasGuardadas, renombrarLetra, todasLasLetras } from '../letrasTelefono'
import { notify } from '../store'
import type { OwnFont } from '../model/title'

const MUESTRA = 'أبجد هوز — After Motion'

async function letrasDeZip(bytes: Uint8Array): Promise<{ name: string; data: Uint8Array }[]> {
  try {
    return readZip(bytes)
  } catch {
    // Los ZIP del teléfono suelen venir comprimidos: se inflan aquí.
    const { readDirectory, dataStart } = await import('../model/zip')
    const entries = readDirectory(bytes.subarray(Math.max(0, bytes.length - 70000)), (offset, length) => bytes.subarray(offset, offset + length), bytes.length)
    const out: { name: string; data: Uint8Array }[] = []
    for (const entry of entries) {
      if (entry.name.endsWith('/')) continue
      const start = dataStart(entry, bytes.subarray(entry.offset, entry.offset + 30))
      const stored = bytes.subarray(start, start + entry.stored)
      if (entry.method === 0) out.push({ name: entry.name, data: stored })
      else if (entry.method === 8) {
        const stream = new Blob([stored.slice()]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
        out.push({ name: entry.name, data: new Uint8Array(await new Response(stream).arrayBuffer()) })
      }
    }
    return out
  }
}

async function meter(file: File): Promise<void> {
  const lower = file.name.toLowerCase()
  if (lower.endsWith('.zip')) {
    const packed = await letrasDeZip(new Uint8Array(await file.arrayBuffer()))
    for (const { name, data: bytes } of packed) {
      if (!/\.(ttf|otf)$/i.test(name)) continue
      let text = ''
      for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
      const meta = await guardarLetra(name.split('/').pop() || name, btoa(text))
      await adoptFont({ ...meta, data: await datoDeLetra(meta.id) })
    }
    return
  }
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ''))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
  const meta = await guardarLetra(file.name, data)
  await adoptFont({ ...meta, data })
}

export function FontSettings() {
  const [list, setList] = useState<OwnFont[]>([])
  const input = useRef<HTMLInputElement>(null)
  const reload = () => void letrasGuardadas().then(setList)
  useEffect(() => {
    reload()
    const shared = (event: Event) => {
      const files = (event as CustomEvent<File[]>).detail
      void Promise.all(files.map(meter)).then(reload)
    }
    window.addEventListener('aftermotion:letras', shared)
    return () => window.removeEventListener('aftermotion:letras', shared)
  }, [])

  return (
    <div className="section-body">
      <input
        ref={input}
        type="file"
        accept=".ttf,.otf,.zip,font/ttf,font/otf,application/zip"
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          e.target.value = ''
          void Promise.all(files.map(meter))
            .then(() => {
              reload()
              notify('Letras añadidas', { kind: 'success' })
            })
            .catch((err: unknown) => notify((err as Error).message, { kind: 'error' }))
        }}
      />
      <button type="button" onClick={() => input.current?.click()}>
        Añadir letras
      </button>
      <p className="note">TTF, OTF o un ZIP. También puedes abrir el archivo con After Motion.</p>
      {list.map((font) => (
        <div className="setting" key={font.id}>
          <div>
            <strong style={{ fontFamily: `own-${font.id}, sans-serif` }}>{font.name}</strong>
            <span style={{ fontFamily: `own-${font.id}, sans-serif` }}>{MUESTRA}</span>
          </div>
          <div className="setting-control">
            <button
              type="button"
              onClick={() => {
                const name = prompt('Nombre de la letra', font.name)
                if (name?.trim()) void renombrarLetra(font.id, name.trim()).then(reload)
              }}
            >
              Renombrar
            </button>
            <button type="button" onClick={() => void borrarLetra(font.id).then(reload)}>
              Borrar
            </button>
          </div>
        </div>
      ))}
      <AddonButtons />
    </div>
  )
}

function AddonButtons() {
  const backup = useRef<HTMLInputElement>(null)
  return (
    <>
      <p className="note">Las letras quedan en Documentos/AfterMotion y siguen ahí si reinstalas la aplicación.</p>
      <button
        type="button"
        onClick={() => {
          void todasLasLetras().then((all) => {
            const blob = new Blob([JSON.stringify(all)], { type: 'application/json' })
            const a = document.createElement('a')
            a.href = URL.createObjectURL(blob)
            a.download = 'AfterMotion-letras.json'
            a.click()
            URL.revokeObjectURL(a.href)
          })
        }}
      >
        Guardar copia
      </button>
      <input
        ref={backup}
        type="file"
        accept="application/json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          void file.text().then(async (text) => {
            const all = JSON.parse(text) as { name: string; data: string; nombreArchivo?: string }[]
            for (const font of all) if (font?.data) await guardarLetra(font.nombreArchivo || font.name, font.data)
            notify('Copia restaurada', { kind: 'success' })
          })
        }}
      />
      <button type="button" onClick={() => backup.current?.click()}>
        Restaurar copia
      </button>
    </>
  )
}
