/** Ajustes → Agentes en el teléfono: varios proveedores, prueba real y lista de modelos. */
import { useEffect, useState } from 'react'
import { guardarProveedores, leerProveedores, PRESETS, probarProveedor, type Proveedor } from '../proveedores'
import { notify } from '../store'

const vacio = (): Proveedor => ({ id: crypto.randomUUID(), nombre: 'Gemini', tipo: 'gemini', clave: '' })

export function AiProviders() {
  const [list, setList] = useState<Proveedor[]>([])
  const [edit, setEdit] = useState<Proveedor | null>(null)
  const [busy, setBusy] = useState(false)

  const reload = () => void leerProveedores().then(setList)
  useEffect(() => {
    reload()
  }, [])

  const save = async (next: Proveedor) => {
    setBusy(true)
    const tested = await probarProveedor(next)
    const others = list.filter((p) => p.id !== tested.id)
    const all = [...others, tested]
    await guardarProveedores(all)
    setList(all)
    setEdit(null)
    setBusy(false)
    notify(tested.conectado ? `${tested.nombre}: متصل` : `${tested.nombre}: ${tested.error || 'No se pudo conectar'}`, { kind: tested.conectado ? 'success' : 'error' })
  }

  return (
    <div className="section-body">
      <p className="note">Cada proveedor se prueba con una llamada real. Si uno se queda sin cupo, la tarea pasa al siguiente.</p>
      {list.map((p) => (
        <div className="setting" key={p.id}>
          <div>
            <strong>{p.nombre}</strong>
            <span>
              {p.conectado ? (
                <>
                  <i className="punto-ok" aria-hidden /> متصل
                </>
              ) : (
                p.error || 'Sin probar'
              )}
            </span>
          </div>
          <div className="setting-control">
            <button type="button" onClick={() => setEdit(p)}>
              Editar
            </button>
            <button
              type="button"
              onClick={() => {
                const all = list.filter((x) => x.id !== p.id)
                void guardarProveedores(all).then(() => setList(all))
              }}
            >
              Borrar
            </button>
          </div>
        </div>
      ))}
      {!edit && (
        <button type="button" onClick={() => setEdit(vacio())}>
          Añadir proveedor
        </button>
      )}
      {edit && (
        <form
          className="fields"
          onSubmit={(e) => {
            e.preventDefault()
            void save(edit)
          }}
        >
          <label>
            Tipo
            <select
              value={edit.tipo}
              onChange={(e) => {
                const tipo = e.target.value as Proveedor['tipo']
                const preset = PRESETS.find((p) => p.tipo === tipo)
                setEdit({ ...edit, tipo, nombre: preset?.nombre ?? edit.nombre, base: preset?.base ?? '' })
              }}
            >
              {PRESETS.map((p) => (
                <option key={p.tipo} value={p.tipo}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </label>
          <label>
            Nombre
            <input value={edit.nombre} onChange={(e) => setEdit({ ...edit, nombre: e.target.value })} />
          </label>
          <label>
            Clave
            <input type="password" value={edit.clave} onChange={(e) => setEdit({ ...edit, clave: e.target.value })} autoComplete="off" />
          </label>
          {edit.tipo === 'cloudflare' && (
            <label>
              Account ID
              <input value={edit.cuenta ?? ''} onChange={(e) => setEdit({ ...edit, cuenta: e.target.value })} />
            </label>
          )}
          {edit.tipo === 'custom' && (
            <>
              <label>
                URL base
                <input value={edit.base ?? ''} onChange={(e) => setEdit({ ...edit, base: e.target.value })} />
              </label>
              <label>
                Modelo
                <input value={edit.modelo ?? ''} onChange={(e) => setEdit({ ...edit, modelo: e.target.value })} />
              </label>
            </>
          )}
          {edit.modelos && edit.modelos.length > 0 && (
            <label>
              Modelo
              <select value={edit.modelo ?? ''} onChange={(e) => setEdit({ ...edit, modelo: e.target.value })}>
                {edit.modelos.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
          )}
          <button type="submit" disabled={busy}>
            {busy ? 'Probando…' : 'Guardar y probar'}
          </button>
          <button type="button" onClick={() => setEdit(null)}>
            Cancelar
          </button>
        </form>
      )}
    </div>
  )
}
