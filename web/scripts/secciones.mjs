/**
 * React deja al final de la página, escondidas, las secciones grandes que van en un <Suspense>, y las coloca con
 * JavaScript. Aquí se ponen en su sitio, para que se lean también sin él (buscadores, IA). Al arrancar es igual: React
 * reconoce la sección ya puesta (<!--$-->) y la pone en marcha por turnos.
 */
const HUECO = /<!--\$\?--><template id="B:([0-9a-f]+)"><\/template>[\s\S]*?<!--\/\$-->/g

/** La página con cada sección en su sitio. */
export function colocar(html) {
  const secciones = new Map()
  let resto = html
  for (const [, id] of html.matchAll(HUECO)) {
    const abre = `<div hidden id="S:${id}">`
    const desde = resto.indexOf(abre)
    const orden = resto.indexOf(`$RC("B:${id}","S:${id}")</script>`, desde)
    const cierra = resto.lastIndexOf('</div><script', orden)
    if (desde < 0 || orden < 0 || cierra < desde) continue
    secciones.set(id, resto.slice(desde + abre.length, cierra))
    resto = resto.slice(0, desde) + resto.slice(resto.indexOf('</script>', orden) + '</script>'.length)
  }
  return resto.replace(HUECO, (hueco, id) => (secciones.has(id) ? `<!--$-->${secciones.get(id)}<!--/$-->` : hueco))
}

/** Si a la página le queda alguna sección escondida. */
export const escondidas = (html) => /<template id="B:|<div hidden id="S:/.test(html)
