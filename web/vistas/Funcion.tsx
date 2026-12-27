import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { preload } from 'react-dom'
import { PantallasAgente } from '@/components/PantallasAgente'
import { Animaciones } from '@/components/Animaciones'
import { Destacados } from '@/components/Avanzado'
import { EnAccion } from '@/components/EnAccion'
import { BotonDescarga } from '@/components/BotonDescarga'
import { Checks, Preguntas, TarjetaFuncion } from '@/components/Bloques'
import { CarruselPlantillas } from '@/components/CarruselPlantillas'
import { Comparativa } from '@/components/Comparativa'
import { JsonLd } from '@/components/JsonLd'
import { MedioFuncion } from '@/components/MedioFuncion'
import type { Idioma } from '@/lib/i18n'
import { medioDe } from '@/lib/medios'
import { contenido } from '@/lib/datos'
import { faq, migas } from '@/lib/esquemas'
import { iconoFuncion } from '@/lib/iconos'
import { publicada } from '@/lib/novedades'
import { ruta } from '@/lib/rutas'
import { imagenSocial, metadatosPagina } from '@/lib/servidor'
import { comparativa } from '@/lib/textos/comparativa'
import { comun } from '@/lib/textos/comun'
import { secciones } from '@/lib/textos/secciones'
import { conectar } from '@/lib/textos/conectar'
import { paginas } from '@/lib/textos/paginas'

/** Los clips grabados de la aplicación que enseña cada función. */
const EN_ACCION: Record<string, string[]> = {
  'tapar-y-seguir': ['tapar-zona', 'superficie', 'limpiar-video', 'video-360'],
  'editar-por-el-texto': ['tomas', 'cortar-texto'],
  'clips-cortos': ['clips-cortos', 'al-ritmo'],
  'editor-de-video': ['camara-lenta', 'lineas-de-tiempo', 'prerenderizar', 'balance', 'sonido-51', 'distribuciones'],
  'motion-graphics': ['modelo-3d', 'marioneta', 'particulas'],
  'color-y-efectos': ['medidores', 'contorno', 'limpiar-video'],
}
/** Estas abren con su propio clip y los de la lista van más abajo. */
const medioPrimero = new Set(['editor-de-video', 'motion-graphics', 'color-y-efectos'])

/** Las que se hacen desde un programa de IA: su segundo botón lleva a conectarlo. */
const conIA = new Set(['agentes-de-ia', 'motion-graphics-con-claude'])

/** Las de otro sistema: su segundo botón lleva a sus paquetes. */
const otroSistema = new Set(['editor-de-video-para-mac', 'editor-de-video-para-linux'])

/** El slug es siempre el español, también en la página en inglés (su dirección la traduce lib/rutas). */
type Props = { lang: Idioma; slug: string }

export function metadatos({ lang, slug }: Props): Metadata {
  const funcion = contenido(lang).porSlug(slug)
  if (!funcion) return {}
  return metadatosPagina(lang, `/funciones/${funcion.slug}`, {
    title: funcion.seoTitulo,
    description: funcion.seoDescripcion,
    keywords: funcion.claves,
    openGraph: { type: 'article', title: funcion.seoTitulo, description: funcion.seoDescripcion, images: [imagenSocial(lang, funcion.slug)] },
  })
}

export default function PaginaFuncion({ lang, slug }: Props) {
  const { funciones, porSlug } = contenido(lang)
  const funcion = porSlug(slug)
  if (!funcion) notFound()
  // La portada del clip es lo primero que se pinta: se pide con prioridad.
  preload(medioDe(funcion.slug).poster, { as: 'image', fetchPriority: 'high' })
  const c = comun[lang]
  const x = paginas[lang].funcion
  const miga = paginas[lang].funciones.miga
  const Icono = iconoFuncion[funcion.slug]
  // En una alternativa, abajo salen las de otros programas: quien compara suele mirar varios.
  const esAlternativa = (s: string) => s.startsWith('alternativa-a-')
  const otras = funciones.filter((f) => f.slug !== funcion.slug && (!esAlternativa(funcion.slug) || esAlternativa(f.slug)))

  return (
    <>
      <section className="cabeza-pagina" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
          <nav className="migas" aria-label={c.migas}>
            <Link href={ruta(lang, '/')}>{c.inicio}</Link>
            <span aria-hidden="true">/</span>
            <Link href={ruta(lang, '/funciones')}>{miga}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{funcion.nombre}</span>
          </nav>
          <span className="icono-caja" style={{ marginTop: 32 }} aria-hidden="true">
            <Icono className="glyph-holo" />
          </span>
          <h1 id="titulo">{funcion.seoTitulo}</h1>
          <p className="entrada">{funcion.resumen}</p>
          <div className="portada__acciones">
            <BotonDescarga lang={lang} />
            {conIA.has(funcion.slug) ? (
              <Link className="boton boton--borde" href={ruta(lang, '/conectar')}>
                {conectar[lang].enlace}
              </Link>
            ) : otroSistema.has(funcion.slug) ? (
              <Link className="boton boton--borde" href={ruta(lang, '/descargar#mac-y-linux')}>
                {paginas[lang].descargar.otros}
              </Link>
            ) : (
              <a className="boton boton--borde" href="/demo">
                {x.pruebalo}
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-label={x.vista}>
        <div className="envoltura">
          {funcion.slug === 'agentes-de-ia' ? (
            <PantallasAgente lang={lang} />
          ) : EN_ACCION[funcion.slug] && !medioPrimero.has(funcion.slug) ? (
            <EnAccion lang={lang} publicada={publicada()} ids={EN_ACCION[funcion.slug]} />
          ) : (
            <div className={funcion.oscura ? 'medio-grande medio-grande--oscuro' : 'medio-grande'}>
              <MedioFuncion medio={medioDe(funcion.slug)} alt={funcion.alt} primero />
            </div>
          )}
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-labelledby="detalles">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="detalles" className="titulo-seccion">
              {funcion.titulo}
            </h2>
            <div style={{ marginTop: 24 }}>
              <Checks lang={lang} lista={funcion.puntos} blanco />
            </div>
          </div>
          <div className="apartados">
            {funcion.apartados.map((a) => (
              <article key={a.titulo} className="tarjeta">
                <h3>{a.titulo}</h3>
                <p>{a.texto}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {funcion.comparado && (
        <section className="seccion seccion--sin-abajo" aria-labelledby="comparar">
          <div className="envoltura">
            <div className="seccion__cabeza">
              <h2 id="comparar" className="titulo-seccion">
                {`Prime Cut Pro ${x.frenteA} ${comparativa[lang].programas[funcion.comparado]}`}
              </h2>
            </div>
            <Comparativa lang={lang} solo={funcion.comparado} />
          </div>
        </section>
      )}

      {funcion.slug === 'quitar-fondo' && (
        <section className="seccion seccion--sin-abajo" aria-labelledby="en-video">
          <div className="envoltura">
            <div className="seccion__cabeza">
              <h2 id="en-video" className="titulo-seccion">
                {x.asiQueda}
              </h2>
              <p className="entrada">{x.asiQuedaTexto}</p>
            </div>
            <Destacados lang={lang} />
          </div>
        </section>
      )}

      {EN_ACCION[funcion.slug] && medioPrimero.has(funcion.slug) && (
        <section className="seccion seccion--sin-abajo" aria-label={x.asiQueda}>
          <div className="envoltura">
            <EnAccion lang={lang} publicada={publicada()} ids={EN_ACCION[funcion.slug]} />
          </div>
        </section>
      )}

      {funcion.slug === 'plantillas' && (
        <section className="seccion seccion--sin-abajo" aria-labelledby="clips-plantillas">
          <div className="envoltura">
            <div className="seccion__cabeza">
              <h2 id="clips-plantillas" className="titulo-seccion">
                {secciones[lang].plantillas.titulo}
              </h2>
              <p className="entrada">{secciones[lang].plantillas.texto}</p>
            </div>
          </div>
          <CarruselPlantillas lang={lang} />
        </section>
      )}

      {funcion.slug === 'motion-graphics' && (
        <section className="seccion seccion--sin-abajo" aria-labelledby="piezas">
          <div className="envoltura">
            <div className="seccion__cabeza">
              <h2 id="piezas" className="titulo-seccion">
                {x.piezas}
              </h2>
              <p className="entrada">{x.piezasTexto}</p>
            </div>
            <Animaciones lang={lang} />
          </div>
        </section>
      )}

      {funcion.preguntas && (
        <section className="seccion seccion--sin-abajo" aria-labelledby="dudas">
          <div className="envoltura preguntas-dos">
            <div className="preguntas-dos__cabeza">
              <h2 id="dudas" className="titulo-seccion">
                {x.preguntas}
              </h2>
            </div>
            <Preguntas lang={lang} lista={funcion.preguntas} />
          </div>
        </section>
      )}

      <section className="seccion seccion--completa" aria-labelledby="otras">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="otras" className="titulo-seccion">
              {x.tambien}
            </h2>
          </div>
          <div className="rejilla-funciones">
            {otras.slice(0, 3).map((f) => (
              <TarjetaFuncion key={f.slug} lang={lang} funcion={f} />
            ))}
          </div>
          <div className="banda" style={{ marginTop: 56 }}>
            <div>
              <strong>{x.bandaTitulo}</strong>
              <span>{x.bandaTexto}</span>
            </div>
            <BotonDescarga lang={lang} variante="blanco" />
          </div>
        </div>
      </section>

      <JsonLd
        datos={[
          ...(funcion.preguntas ? [faq(funcion.preguntas)] : []),
          migas([
          { nombre: c.inicio, ruta: ruta(lang, '/') },
          { nombre: miga, ruta: ruta(lang, '/funciones') },
          { nombre: funcion.nombre, ruta: ruta(lang, `/funciones/${funcion.slug}`) },
          ]),
        ]}
      />
    </>
  )
}
