import type { Metadata } from 'next'
import Link from 'next/link'
import { preload } from 'react-dom'
import { Checks, Preguntas } from '@/components/Bloques'
import { BotonDescarga } from '@/components/BotonDescarga'
import { ClipVisible } from '@/components/ClipVisible'
import { ArrowRight } from '@/components/glifos'
import { JsonLd } from '@/components/JsonLd'
import { MedioFuncion } from '@/components/MedioFuncion'
import type { Idioma } from '@/lib/i18n'
import { faq, migas, programaMotionStudio } from '@/lib/esquemas'
import { medioMotionStudio } from '@/lib/medios'
import { ruta } from '@/lib/rutas'
import { imagenSocial, metadatosPagina } from '@/lib/servidor'
import { comun } from '@/lib/textos/comun'
import { motionStudio, REPO_MOTION_STUDIO, webMotionStudio } from '@/lib/textos/motionStudio'
import '@/components/secciones.css'
import './motion-studio.css'

const CLIPS = ['subtitulos', 'flyer', 'montaje', 'rampas'] as const

export function metadatos(lang: Idioma): Metadata {
  const x = motionStudio[lang]
  return metadatosPagina(lang, '/plugin-para-capcut', {
    title: x.metaTitulo,
    description: x.metaDescripcion,
    keywords: x.claves,
    openGraph: { type: 'article', title: x.metaTitulo, description: x.metaDescripcion, images: [imagenSocial(lang, 'plugin-para-capcut')] },
  })
}

/** La página de Motion Studio, el programa de Willksoft que añade motion graphics a CapCut. */
export default function MotionStudio({ lang }: { lang: Idioma }) {
  const c = comun[lang]
  const x = motionStudio[lang]
  const web = webMotionStudio(lang)
  const muestra = medioMotionStudio('muestra')
  // La portada del clip es lo primero que se pinta: se pide con prioridad.
  preload(muestra.poster, { as: 'image', fetchPriority: 'high' })

  return (
    <>
      <section className="cabeza-pagina" aria-labelledby="titulo">
        <div className="luz luz--abajo" aria-hidden="true" />
        <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
          <nav className="migas" aria-label={c.migas}>
            <Link href={ruta(lang, '/')}>{c.inicio}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{x.miga}</span>
          </nav>
          <img className="motion-studio__logo" src="/media/motion-studio/logo.svg" alt="Motion Studio" width={1374} height={260} />
          <h1 id="titulo">{x.titulo}</h1>
          <p className="entrada">{x.entrada}</p>
          <div className="portada__acciones">
            <a className="boton boton--holo" href={web} target="_blank" rel="noopener">
              {x.descargar} <ArrowRight aria-hidden="true" />
            </a>
            <a className="boton boton--borde" href={REPO_MOTION_STUDIO} target="_blank" rel="noopener">
              {x.github}
            </a>
          </div>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-label="Motion Studio">
        <div className="envoltura">
          <div className="medio-grande medio-grande--oscuro">
            <MedioFuncion medio={muestra} alt={x.altMuestra} primero />
          </div>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-labelledby="que-trae">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="que-trae" className="titulo-seccion">
              {x.queTrae}
            </h2>
            <div style={{ marginTop: 24 }}>
              <Checks lang={lang} lista={x.puntos} blanco />
            </div>
          </div>
          <div className="apartados">
            {x.apartados.map((a) => (
              <article key={a.titulo} className="tarjeta">
                <h3>{a.titulo}</h3>
                <p>{a.texto}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-labelledby="con-ia">
        <div className="envoltura">
          <article className="uso">
            <div className="uso__medio uso__medio--fijo">
              <ClipVisible {...clipDe('ia')} alt={x.altIa} />
            </div>
            <div className="uso__texto">
              <h2 id="con-ia" className="titulo-seccion">
                {x.iaTitulo}
              </h2>
              <p>{x.iaTexto}</p>
              <a className="boton boton--borde boton--chico" href={`${web.replace(/\/$/, '')}/claude`} target="_blank" rel="noopener">
                {x.iaBoton} <ArrowRight aria-hidden="true" />
              </a>
            </div>
          </article>
        </div>
      </section>

      <section className="seccion seccion--sin-abajo" aria-labelledby="ejemplos">
        <div className="envoltura">
          <div className="seccion__cabeza">
            <h2 id="ejemplos" className="titulo-seccion">
              {x.ejemplos}
            </h2>
            <p className="entrada">{x.ejemplosTexto}</p>
          </div>
          <ul className="motion-studio__clips">
            {CLIPS.map((id) => (
              <li key={id}>
                <ClipVisible {...clipDe(id)} alt={x.clips[id]} />
                <span>{x.clips[id]}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="seccion seccion--completa" aria-labelledby="dudas">
        <div className="envoltura">
          <div className="preguntas-dos">
            <div className="preguntas-dos__cabeza">
              <h2 id="dudas" className="titulo-seccion">
                {x.dudas}
              </h2>
            </div>
            <Preguntas lang={lang} lista={x.preguntas} />
          </div>
          <div className="banda" style={{ marginTop: 72 }}>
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
          programaMotionStudio(lang),
          faq(x.preguntas),
          migas([
            { nombre: c.inicio, ruta: ruta(lang, '/') },
            { nombre: x.miga, ruta: ruta(lang, '/plugin-para-capcut') },
          ]),
        ]}
      />
    </>
  )
}

const clipDe = (id: string) => {
  const { src, poster } = medioMotionStudio(id)
  return { src, poster }
}
