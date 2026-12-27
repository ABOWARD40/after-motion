// El MCP en la nube (agent/nube), listo para Cloudflare: agent/nube/dist/worker.js, ligero, y motor.js, con el catálogo y
// el motor de capas, que se carga solo cuando hay un encargo (Cloudflare da un segundo para arrancar el primero).
//
//   node tools/empaquetar-nube.mjs
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const nube = join(root, 'agent', 'nube')
const out = join(nube, 'dist')
const { build } = await import(pathToFileURL(join(root, 'ui', 'node_modules', 'vite', 'dist', 'node', 'index.js')).href)

/** Las guías que se dan en la nube, sin su cabecera: «empezar» y los temas de la skill que valen sin el equipo. */
export function guiasDeLaNube(temas) {
  const texto = (archivo) => readFileSync(archivo, 'utf8').replace(/\r\n/g, '\n').replace(/^---[\s\S]*?---\s*/, '')
  const de = (carpeta, empezar) => ({
    empezar: texto(join(nube, 'guias', empezar)),
    ...Object.fromEntries(temas.map((tema) => [tema, join(root, 'agent', 'skills', carpeta, `${tema}.md`)]).filter(([, archivo]) => existsSync(archivo)).map(([tema, archivo]) => [tema, texto(archivo)])),
  })
  return { es: de('primecut', 'empezar.md'), en: de('primecut-en', 'empezar.en.md') }
}

/** Las fotos de ejemplo, por su nombre. */
export function muestrasDeLaNube() {
  const de = (carpeta, prefijo) => readdirSync(join(root, 'ui', 'public', 'muestras', carpeta)).filter((f) => f.endsWith('.webp')).map((f) => `${prefijo}:${f.slice(0, -5)}`)
  return [...de('fotos', 'muestra'), ...de('caras', 'cara')]
}

const temas = [...readFileSync(join(nube, 'ordenes.ts'), 'utf8').match(/export const TEMAS = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
const virtuales = { 'virtual:guias': guiasDeLaNube(temas), 'virtual:muestras': muestrasDeLaNube() }

rmSync(out, { recursive: true, force: true })
for (const [entrada, nombre] of [['motor.ts', 'motor.js'], ['worker.ts', 'worker.js']])
  await build({
    configFile: false,
    root,
    logLevel: 'warn',
    publicDir: false,
    // En Cloudflare no hay carpeta del programa: solo sirve para componer rutas que no existen (con letra de unidad, para que valga en los dos sistemas).
    define: { 'import.meta.main': 'false', 'import.meta.url': JSON.stringify('file:///C:/primecut/agent/motor.js') },
    plugins: [
      {
        name: 'nube',
        enforce: 'pre',
        resolveId: (id) => (id in virtuales ? `\0${id}` : nombre === 'worker.js' && id === './motor.ts' ? { id: './motor.js', external: true } : undefined),
        load: (id) => (id.startsWith('\0virtual:') ? `export default ${JSON.stringify(virtuales[id.slice(1)])}` : undefined),
      },
    ],
    ssr: { noExternal: true, target: 'node' },
    build: {
      ssr: join(nube, entrada),
      outDir: out,
      emptyOutDir: false,
      target: 'es2023',
      minify: true,
      rollupOptions: { external: [/^node:/, 'cloudflare:workers'], output: { format: 'es', entryFileNames: nombre, codeSplitting: false } },
    },
  })
for (const nombre of ['worker.js', 'motor.js']) console.log(`${nombre}: ${Math.round(statSync(join(out, nombre)).size / 1024)} KB`)
