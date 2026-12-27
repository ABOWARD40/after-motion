import Link from 'next/link'
import { Check, Minus, X } from '@/components/glifos'
import type { Idioma } from '@/lib/i18n'
import { ruta } from '@/lib/rutas'
import { comparativa, type Casilla } from '@/lib/textos/comparativa'

const ICONO = { s: Check, p: Minus, n: X } as const

/** La página de cada programa, en el orden de las columnas (la primera es Prime Cut Pro). */
const PAGINA = ['', 'after-effects', 'premiere', 'final-cut', 'davinci-resolve']

/** Prime Cut Pro (la primera columna, resaltada) frente a los programas conocidos, o solo frente a uno (su columna). */
export function Comparativa({ lang, solo }: { lang: Idioma; solo?: number }) {
  const x = comparativa[lang]
  const columnas = solo ? [0, solo] : x.programas.map((_, i) => i)
  const nombreDe = (c: Casilla) => (c === 's' ? x.si : c === 'p' ? x.parcial : x.no)

  return (
    <div className={solo ? 'comparativa comparativa--una' : 'comparativa'}>
      <div className="comparativa__tabla" tabIndex={0} role="region" aria-label={solo ? `Prime Cut Pro, ${x.programas[solo]}` : x.etiquetaTabla}>
        <table>
          <thead>
            <tr>
              <td />
              {columnas.map((i) => (
                <th key={i} scope="col" className={i === 0 ? 'comparativa__nuestro' : undefined}>
                  {i === 0 || solo ? x.programas[i] : <Link href={ruta(lang, `/funciones/alternativa-a-${PAGINA[i]}`)}>{x.programas[i]}</Link>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {x.filas.map((fila, f) => (
              <tr key={fila.nombre}>
                <th scope="row">{fila.nombre}</th>
                {columnas.map((i) => {
                  const clase = i === 0 ? 'comparativa__nuestro' : undefined
                  if (fila.textos) {
                    return (
                      <td key={i} className={clase}>
                        <span className={i === 0 && f < 2 ? 'comparativa__cifra' : undefined}>{fila.textos[i]}</span>
                      </td>
                    )
                  }
                  const c = fila.casillas?.[i] ?? 'n'
                  const Icono = ICONO[c]
                  const nota = fila.notas?.[i]
                  return (
                    <td key={i} className={clase}>
                      <span className={`comparativa__marca comparativa__marca--${c}`}>
                        <Icono aria-hidden="true" />
                        <span className="solo-lectores">{nombreDe(c)}</span>
                      </span>
                      {nota && <small>{nota}</small>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="planes__nota">{x.nota}</p>
    </div>
  )
}
