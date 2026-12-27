import { contenido } from '@/lib/datos'
import { idiomas, t, type Idioma } from '@/lib/i18n'
import { imagenOg } from '@/lib/og'
import { motionStudio } from '@/lib/textos/motionStudio'
import { paginas } from '@/lib/textos/paginas'

/** Las imágenes al compartir: /og/es.png (el sitio) y /og/es-<función>.png. Se dibujan al construir la web. */
export const dynamic = 'force-static'
export const dynamicParams = false

export const generateStaticParams = () =>
  idiomas.flatMap((lang) => [`${lang}.png`, `${lang}-plugin-para-capcut.png`, ...contenido(lang).funciones.map((f) => `${lang}-${f.slug}.png`)]).map((imagen) => ({ imagen }))

export async function GET(_: Request, { params }: { params: Promise<{ imagen: string }> }) {
  const nombre = (await params).imagen.replace(/\.png$/, '')
  const lang: Idioma = nombre.startsWith('en') ? 'en' : 'es'
  const funcion = contenido(lang).porSlug(nombre.slice(3))
  if (funcion) return imagenOg({ titulo: funcion.titulo, subtitulo: paginas[lang].funcion.ogSubtitulo(funcion.nombre) })
  if (nombre.slice(3) === 'plugin-para-capcut') return imagenOg({ titulo: motionStudio[lang].titulo, subtitulo: motionStudio[lang].puntos.slice(0, 2).join('. ') + '.' })
  return imagenOg({
    titulo: t(lang, { es: 'Dale vida a tus ideas', en: 'Bring your ideas to life' }),
    subtitulo: t(lang, {
      es: 'Motion graphics gratis para Windows. Sin cuenta y sin nube.',
      en: 'Free motion graphics for Windows. No account, no cloud.',
    }),
  })
}
