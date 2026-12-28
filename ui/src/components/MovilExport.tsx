import { useEffect, useRef, useState } from 'react'
import { compartir } from '../movil'
import { exportarMovil } from '../movilExport'
import { notify, player } from '../store'
import { Sheet } from './Sheet'

const TAMANOS = [
  [1080, '1080p', 'Para publicar'],
  [720, '720p', 'Más rápido y ligero'],
] as const

/** Exportar en el teléfono: se elige el tamaño, se guarda en la galería y desde ahí se comparte. */
export function MovilExport() {
  const [corto, setCorto] = useState<number>(1080)
  const [avance, setAvance] = useState<number | null>(null)
  const [problema, setProblema] = useState<string | null>(null)
  const [uri, setUri] = useState<string | null>(null)
  const [hecho, setHecho] = useState(false)
  const parar = useRef<AbortController | null>(null)

  // Al cerrar a mitad, se cancela.
  useEffect(() => () => parar.current?.abort(), [])

  const exportar = async () => {
    const abort = new AbortController()
    parar.current = abort
    setProblema(null)
    setHecho(false)
    setAvance(0)
    try {
      setUri((await exportarMovil(corto, setAvance, abort.signal)).uri)
      setHecho(true)
    } catch (e) {
      console.error('exportar en el teléfono', e)
      if (!abort.signal.aborted) setProblema(e instanceof Error ? e.message : String(e))
    } finally {
      parar.current = null
      setAvance(null)
    }
  }

  const trabajando = avance !== null
  const pulsar = () => {
    if (!hecho || !uri) return void exportar()
    compartir(uri).catch((e: unknown) => notify(e instanceof Error ? e.message : String(e), { kind: 'error' }))
  }

  return (
    <Sheet
      title="Exportar"
      action={trabajando ? `${Math.round((avance ?? 0) * 100)} %` : hecho && uri ? 'Compartir' : 'Exportar'}
      disabled={trabajando || player.duration <= 0}
      onSubmit={pulsar}
    >
      <div className="fields movil-export">
        <div className="movil-tamanos" role="radiogroup" aria-label="Tamaño del video">
          {TAMANOS.map(([lado, nombre, para]) => (
            <button
              key={lado}
              type="button"
              role="radio"
              aria-checked={corto === lado}
              disabled={trabajando}
              onClick={() => {
                setCorto(lado)
                setHecho(false)
              }}
            >
              <strong>{nombre}</strong>
              <span>{para}</span>
            </button>
          ))}
        </div>
        {trabajando && (
          <>
            <progress max={1} value={avance ?? 0} aria-label="Exportando el video" />
            <p className="note">Deja la app abierta hasta que termine.</p>
          </>
        )}
        {hecho && <p className="note movil-hecho">Listo. Tu video está en la galería.</p>}
        {problema && (
          <p className="note movil-problema" role="alert">
            {problema}
          </p>
        )}
      </div>
    </Sheet>
  )
}
