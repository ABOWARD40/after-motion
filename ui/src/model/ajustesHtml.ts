/**
 * Las plantillas HTML declaran controles con ajuste(), ajusteTexto(), ajusteColor() y ajusteSiNo(),
 * pero el guion de origen los ignora (devuelve el valor por defecto). Aquí se leen esos controles
 * y, al pintar, se sustituye esa función vacía por otra que usa lo guardado en el inspector.
 */
import type { AjusteDeclarado, AjustesGuardados, ValorAjuste } from './ownpiece-types.ts'
import { sanearAjustes } from './ownpiece-adjust.ts'

const LLAMADA = /\b(ajusteTexto|ajusteColor|ajusteSiNo|ajuste)\(\s*(['"])(.*?)\2\s*,\s*([^,\n)]+)(?:\s*,\s*([^,\n)]+))?(?:\s*,\s*([^,\n)]+))?(?:\s*,\s*([^)\n]+))?\)/g

const literal = (raw: string | undefined): ValorAjuste | undefined => {
  if (!raw) return undefined
  const text = raw.trim()
  if (text === 'true') return true
  if (text === 'false') return false
  if (/^-?\d+(?:\.\d+)?$/.test(text)) return Number(text)
  const quoted = /^(['"])([\s\S]*)\1$/.exec(text)
  if (quoted) return quoted[2]
  return undefined
}

/** Los controles que el HTML declara, con el valor guardado o el que se puede leer del propio guion. */
export function ajustesDeHtml(codigo: string, guardados?: unknown): AjusteDeclarado[] {
  const valores = sanearAjustes(guardados)
  const vistos = new Set<string>()
  const out: AjusteDeclarado[] = []
  for (const match of codigo.matchAll(LLAMADA)) {
    const kind = match[1]
    const nombre = match[3].slice(0, 48)
    if (!nombre || vistos.has(nombre)) continue
    vistos.add(nombre)
    const tipo = kind === 'ajusteColor' ? 'color' : kind === 'ajusteSiNo' ? 'siNo' : kind === 'ajusteTexto' ? 'texto' : 'numero'
    const leido = literal(match[4])
    const porDefecto: ValorAjuste = leido ?? (tipo === 'numero' ? 1 : tipo === 'siNo' ? true : tipo === 'color' ? '#ffffff' : '')
    const guardado = valores[nombre]
    const valor = guardado === undefined ? porDefecto : guardado
    const minimo = literal(match[5])
    const maximo = literal(match[6])
    const paso = literal(match[7])
    out.push({
      nombre,
      tipo,
      valor,
      porDefecto,
      ...(tipo === 'numero' && typeof minimo === 'number' ? { minimo } : {}),
      ...(tipo === 'numero' && typeof maximo === 'number' ? { maximo } : {}),
      ...(tipo === 'numero' && typeof paso === 'number' ? { paso } : {}),
      ...(tipo === 'texto' && String(porDefecto).length > 40 ? { multilinea: true } : {}),
    })
  }
  return out
}

const VACIO = 'const ajuste=(n,v)=>v,ajusteColor=ajuste,ajusteTexto=ajuste,ajusteSiNo=ajuste;'

/** El HTML que se pinta: los controles leen lo que la persona dejó en el inspector. */
export function htmlConAjustes(codigo: string, guardados?: unknown): string {
  const valores = sanearAjustes(guardados)
  if (!codigo.includes('ajuste')) return codigo
  const tabla = JSON.stringify(valores).replace(/</g, '\\u003c')
  const vivo =
    `const __ajustes=${tabla};` +
    `const ajuste=(n,v)=>Object.prototype.hasOwnProperty.call(__ajustes,n)?__ajustes[n]:v;` +
    `const ajusteColor=ajuste,ajusteTexto=ajuste,ajusteSiNo=ajuste;`
  if (codigo.includes(VACIO)) return codigo.replace(VACIO, vivo)
  // Otras plantillas pueden declarar las funciones de otra forma: se antepone la tabla y se respetan las suyas si ya leen algo.
  return codigo.replace(/<script>/i, `<script>${vivo}`)
}
