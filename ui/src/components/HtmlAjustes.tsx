/** Los controles de una plantilla HTML: título, subtítulo, colores, velocidad y lo demás que declare. */
import { useMemo } from 'react'
import { commands } from '../commands'
import { ajustesDeHtml } from '../model/ajustesHtml'
import type { AjusteDeclarado, ValorAjuste } from '../model/ownpiece-types'
import type { Title } from '../model/title'
import { beginChange, useStore } from '../store'

export function HtmlAjustes({ title, ids }: { title: Title; ids: Set<number> }) {
  const graphic = title.graphic!
  const ajustes = useMemo(() => ajustesDeHtml(graphic.code ?? '', graphic.ajustes), [graphic.code, graphic.ajustes])
  if (!ajustes.length) return null

  const fijar = (ajuste: AjusteDeclarado, valor: ValorAjuste) => {
    const state = useStore.getState()
    const found = [...state.items, ...state.clips].find((c) => ids.has(c.id) && c.title?.graphic)
    const now = found?.title?.graphic
    if (!now) return
    const done = beginChange()
    commands.setTitle(ids, { graphic: { ...now, ajustes: { ...(now.ajustes ?? {}), [ajuste.nombre]: valor } } })
    done()
  }

  return (
    <div className="section-body">
      {ajustes.map((ajuste) => (
        <label className="field" key={ajuste.nombre}>
          <span>{ajuste.nombre}</span>
          {ajuste.tipo === 'siNo' ? (
            <input type="checkbox" checked={Boolean(ajuste.valor)} aria-label={ajuste.nombre} onChange={(e) => fijar(ajuste, e.target.checked)} />
          ) : ajuste.tipo === 'color' ? (
            <input type="color" value={typeof ajuste.valor === 'string' && /^#[0-9a-f]{6}$/i.test(ajuste.valor) ? ajuste.valor : '#ffffff'} aria-label={ajuste.nombre} onChange={(e) => fijar(ajuste, e.target.value)} />
          ) : ajuste.tipo === 'numero' ? (
            <input
              type="range"
              min={ajuste.minimo ?? 0}
              max={ajuste.maximo ?? 4}
              step={ajuste.paso ?? 0.05}
              value={typeof ajuste.valor === 'number' ? ajuste.valor : 1}
              aria-label={ajuste.nombre}
              onChange={(e) => fijar(ajuste, Number(e.target.value))}
            />
          ) : (
            <textarea
              rows={ajuste.multilinea ? 3 : 2}
              value={typeof ajuste.valor === 'string' ? ajuste.valor : ''}
              aria-label={ajuste.nombre}
              placeholder={typeof ajuste.porDefecto === 'string' && ajuste.porDefecto ? ajuste.porDefecto : ajuste.nombre}
              onChange={(e) => fijar(ajuste, e.target.value)}
            />
          )}
        </label>
      ))}
    </div>
  )
}
