import type { NextConfig } from 'next'
import { CONECTAR, COPIA, MEDIOS, SEGURIDAD, type Cabeceras } from './lib/cabeceras'

const lista = (cabeceras: Cabeceras) => Object.entries(cabeceras).map(([key, value]) => ({ key, value }))

/** Cloudflare Pages, donde está la web: se construye entera como archivos y scripts/pages.mjs le pone lo suyo. */
const enCloudflare = Boolean(process.env.CF_PAGES)

const EN_VERCEL = [{ type: 'host' as const, value: 'primecutpro.vercel.app' }]

/** La copia de Vercel (y `next start` en local), donde las cabeceras y la demo las sirve Next. */
const conServidor: NextConfig = {
  // La demo web (la interfaz del editor, construida con tools/demo-web.mjs) es un index.html en public/demo.
  async rewrites() {
    return [{ source: '/demo', destination: '/demo/index.html' }]
  },
  // Quien llegue a la dirección vieja pasa a la misma página de primecutpro.app, y los enlaces hacia ella cuentan ahí.
  // Se quedan los dos archivos que leen los programas: las copias anteriores a la 1.9.0 buscan ahí las versiones nuevas.
  async redirects() {
    return [
      { source: '/', has: EN_VERCEL, destination: 'https://primecutpro.app', permanent: true },
      { source: '/:ruta((?!version\\.json$|conectar\\.ps1$).+)', has: EN_VERCEL, destination: 'https://primecutpro.app/:ruta', permanent: true },
    ]
  },
  async headers() {
    return [
      { source: '/:ruta*', headers: lista(SEGURIDAD) },
      { source: '/:ruta(version\\.json|conectar\\.ps1)', has: EN_VERCEL, headers: lista(COPIA) },
      { source: '/conectar.ps1', headers: lista(CONECTAR) },
      { source: '/media/:archivo*', headers: lista(MEDIOS) },
    ]
  },
}

const nextConfig: NextConfig = {
  // La web vive en web/ dentro del repositorio de la aplicación: que no tome la raíz del repo.
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
  // Hay dos marcos, app/(es) y app/(en): las direcciones que no existen usan app/global-not-found.tsx.
  experimental: { globalNotFound: true },
  ...(enCloudflare ? { output: 'export' } : conServidor),
}

export default nextConfig
