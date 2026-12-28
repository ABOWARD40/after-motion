// Usa la app de Android como una persona, en un teléfono (o emulador) conectado por adb: crea un video, lo exporta, lo
// busca en la galería, cierra la app y lo vuelve a abrir. La pantalla se maneja por el depurador de la WebView.
// Uso: node movil/comprobar.mjs app.apk prueba.mp4 carpeta-de-capturas
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [apk, video, carpeta] = process.argv.slice(2)
const APP = 'app.primecutpro.prueba'
const GALERIA = '/sdcard/Movies/Prime Cut Pro'
mkdirSync(carpeta, { recursive: true })

const adb = (...orden) => execFileSync('adb', orden, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim()
const ffprobe = (...orden) => execFileSync('ffprobe', ['-v', 'error', ...orden], { encoding: 'utf8' }).trim()
const dormir = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const foto = (nombre) => writeFileSync(join(carpeta, `${nombre}.png`), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 28 }))
const comprobar = (bien, que) => {
  if (!bien) throw new Error(`NO: ${que}`)
  console.log(`bien: ${que}`)
}

const CORTADA = 'Se cortó la conexión con la app: se cerró ella o el emulador.'
const consola = []
let pagina

/** Habla con la página que hay dentro de la app. */
async function conectar() {
  for (let i = 0; i < 90; i++) {
    try {
      const pid = adb('shell', 'pidof', APP)
      adb('forward', 'tcp:9222', `localabstract:webview_devtools_remote_${pid}`)
      const lista = await (await fetch('http://127.0.0.1:9222/json')).json()
      const una = lista.find((p) => p.type === 'page' && p.url.startsWith('https://localhost'))
      if (una) {
        const ws = new WebSocket(una.webSocketDebuggerUrl)
        await new Promise((resolve, reject) => {
          ws.onopen = resolve
          ws.onerror = () => reject(new Error('sin conexión'))
        })
        let n = 0
        const esperan = new Map()
        ws.onmessage = ({ data }) => {
          const m = JSON.parse(data)
          if (m.id) {
            esperan.get(m.id)?.[0](m)
            return esperan.delete(m.id)
          }
          if (m.method === 'Runtime.consoleAPICalled') consola.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`)
          if (m.method === 'Runtime.exceptionThrown') consola.push(`EXCEPCIÓN: ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`)
        }
        const pedir = (method, params = {}) =>
          new Promise((resolve, reject) => {
            if (ws.readyState !== WebSocket.OPEN) return reject(new Error(CORTADA))
            esperan.set(++n, [resolve, reject])
            ws.send(JSON.stringify({ id: n, method, params }))
          })
        // Si la app o el emulador se cierran, quien espera se entera en vez de quedarse colgado.
        ws.onclose = () => esperan.forEach(([, reject]) => reject(new Error(CORTADA)))
        await pedir('Runtime.enable')
        return async (expression) => {
          const { result } = await pedir('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true })
          if (result?.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
          return result?.result?.value
        }
      }
    } catch {
      // Aún está arrancando: se vuelve a intentar.
    }
    await dormir(1000)
  }
  throw new Error('La app no abrió su página.')
}

async function esperar(expresion, que, segundos = 60) {
  for (const fin = Date.now() + segundos * 1000; Date.now() < fin; await dormir(400)) if (await pagina(`Boolean(${expresion})`)) return console.log(`bien: ${que}`)
  throw new Error(`NO llegó: ${que}`)
}

const abrir = async () => {
  adb('shell', 'am', 'start', '-W', '-n', `${APP}/app.primecutpro.MainActivity`)
  pagina = await conectar()
}
const boton = (texto, dentro = 'document') => `[...${dentro}.querySelectorAll('button')].find((b) => b.offsetParent && b.textContent.trim() === ${JSON.stringify(texto)})`
const pulsar = async (elemento, que) => {
  await esperar(elemento, `se ve ${que}`)
  await pagina(`(${elemento}).click()`)
}

/** Exporta lo que hay abierto a 720p y devuelve el archivo que quedó en la galería, ya en este equipo. */
async function exportar(nombre, segundos) {
  const antes = new Set(enGaleria())
  await esperar(`document.querySelector('.bar .primary:not(:disabled)')`, 'se puede exportar')
  await pagina(`document.querySelector('.bar .primary').click()`)
  await esperar(`document.querySelector('.movil-tamanos')`, 'sale la hoja de exportar')
  await dormir(700)
  foto(`${nombre}-exportar`)
  await pagina(`[...document.querySelectorAll('.movil-tamanos button')][1].click()`)
  const inicio = Date.now()
  await pagina(`document.querySelector('dialog[open] button[type=submit]').click()`)
  await dormir(1500)
  await esperar(`document.querySelector('.movil-hecho, .movil-problema')`, 'la exportación termina', segundos)
  const problema = await pagina(`document.querySelector('.movil-problema')?.textContent`)
  if (problema) throw new Error(`NO exportó: ${problema}`)
  console.log(`exportar «${nombre}»: ${((Date.now() - inicio) / 1000).toFixed(1)} s en el emulador`)
  foto(`${nombre}-exportado`)
  const nuevo = enGaleria().find((f) => !antes.has(f))
  comprobar(nuevo, `el video está en la galería (${nuevo})`)
  const archivo = join(carpeta, `${nombre}.mp4`)
  adb('pull', `${GALERIA}/${nuevo}`, archivo)
  return archivo
}
const enGaleria = () => {
  try {
    return adb('shell', `ls "${GALERIA}"`).split('\n').map((l) => l.trim()).filter(Boolean)
  } catch {
    return []
  }
}

try {
  console.log(`Android ${adb('shell', 'getprop', 'ro.build.version.release')}, ${adb('shell', 'dumpsys', 'package', 'com.google.android.webview').match(/versionName=\S+/)?.[0] ?? 'WebView sin versión'}`)
  adb('install', '-r', apk)
  adb('logcat', '-c')

  await abrir()
  await esperar(`document.querySelector('.home .new-project')`, 'abre en la pantalla de inicio')
  await dormir(3000)
  foto('1-inicio')
  comprobar(await pagina(`document.documentElement.classList.contains('phone')`), 'usa la disposición de teléfono')

  // Un video nuevo, con un archivo como los de la galería.
  await pagina(`document.querySelector('.home .new-project').click()`)
  await esperar(`document.querySelector('dialog[open] form') || !document.querySelector('.editor').hidden`, 'pide el nombre o entra al editor')
  await pagina(`document.querySelector('dialog[open] button[type=submit]')?.click()`)
  await esperar(`!document.querySelector('.editor').hidden`, 'entra al editor')
  await dormir(1500)
  foto('2-editor-vacio')
  await pagina(`(() => {
    const bytes = Uint8Array.from(atob(${JSON.stringify(readFileSync(video).toString('base64'))}), (c) => c.charCodeAt(0))
    const dataTransfer = new DataTransfer()
    dataTransfer.items.add(new File([bytes], 'prueba.mp4', { type: 'video/mp4' }))
    document.querySelector('.app').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }))
  })()`)
  const hecho = await exportar('3-video', 300)
  foto('4-editor')

  // El archivo, por dentro: medidas, duración, sonido y la misma imagen que el original.
  const datos = JSON.parse(ffprobe('-show_streams', '-show_format', '-of', 'json', hecho))
  const imagen = datos.streams.find((s) => s.codec_type === 'video')
  const sonido = datos.streams.find((s) => s.codec_type === 'audio')
  console.log(`salida: ${imagen?.codec_name} ${imagen?.width}×${imagen?.height}, ${imagen?.nb_frames} cuadros, ${sonido?.codec_name}, ${datos.format.duration} s, ${datos.format.size} bytes`)
  comprobar(imagen?.width === 1280 && imagen?.height === 720, 'mide 1280×720')
  comprobar(Number(imagen.nb_frames) === 90, 'tiene sus 90 cuadros')
  comprobar(Math.abs(Number(datos.format.duration) - 3) < 0.15, 'dura 3 segundos')
  comprobar(sonido, 'lleva sonido')
  const medir = (...orden) => {
    const r = execFileSync('bash', ['-c', `ffmpeg -hide_banner ${orden.join(' ')} -f null - 2>&1`], { encoding: 'utf8' })
    return r
  }
  const volumen = Number(medir('-i', hecho, '-af', 'volumedetect').match(/mean_volume: (\S+)/)?.[1])
  const original = Number(medir('-i', video, '-af', 'volumedetect').match(/mean_volume: (\S+)/)?.[1])
  console.log(`volumen medio: ${volumen} dB (original ${original} dB)`)
  comprobar(Math.abs(volumen - original) < 1.5, 'suena igual de fuerte que el original')
  const parecido = Number(medir('-i', hecho, '-i', video, '-lavfi', '"[0:v][1:v]ssim"').match(/All:(\S+)/)?.[1])
  console.log(`parecido con el original: ${parecido}`)
  comprobar(parecido > 0.9, 'cada cuadro es el que toca')

  // «Atrás» cierra la hoja y después vuelve al inicio.
  adb('shell', 'input', 'keyevent', '4')
  await esperar(`!document.querySelector('dialog[open]')`, 'atrás cierra la hoja')
  await dormir(800)
  foto('4-editor')
  adb('shell', 'input', 'keyevent', '4')
  await esperar(`document.querySelector('.home .project-open')`, 'atrás vuelve al inicio con el video guardado')

  // Se cierra la app del todo y el video sigue ahí, con su archivo.
  adb('shell', 'am', 'force-stop', APP)
  await dormir(1500)
  await abrir()
  await esperar(`document.querySelector('.home .project-open')`, 'al volver a abrir la app, el video sigue')
  await dormir(1500)
  await pagina(`document.querySelector('.home .project-open').click()`)
  await esperar(`document.querySelector('.bar .primary:not(:disabled)')`, 'el video se abre')
  await dormir(3000)
  comprobar(!(await pagina(`/Falta \\d* ?archivo|Faltan/.test(document.body.innerText)`)), 'no le falta ningún archivo')
  foto('5-vuelta-a-abrir')
  const cajas = await pagina(`(() => {
    const nombre = (e) => e.tagName.toLowerCase() + '.' + e.className
    const caja = (s) => { const e = document.querySelector(s); if (!e) return s + ': no está'; const r = e.getBoundingClientRect(); return s + ': ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(' ') + ' overflow ' + getComputedStyle(e).overflow }
    const barra = document.querySelector('.toolbar').getBoundingClientRect()
    return ['.bar', '.work', '.work > main', '.viewer', '.stage', '.stage canvas', '.meter', '.transport', '.work > footer', '.toolbar'].map(caja)
      .concat(document.elementsFromPoint(200, barra.top + 4).map(nombre), innerWidth + '×' + innerHeight).join('\\n')
  })()`)
  writeFileSync(join(carpeta, 'cajas.txt'), cajas)

  // El selector de archivos de Android.
  await pagina(`document.querySelector('.bar [aria-label="Importar"], .bar [aria-label="Import"]').click()`)
  await dormir(4000)
  foto('6-elegir-archivos')
  comprobar(/documentsui|photopicker|providers.media|resolver/i.test(adb('shell', 'dumpsys', 'activity', 'activities').match(/ResumedActivity.*/g)?.join() ?? ''), 'se abre el selector de Android')
  adb('shell', 'input', 'keyevent', '4')
  await dormir(1500)

  // Una plantilla de motion graphics, de principio a fin.
  adb('shell', 'input', 'keyevent', '4')
  await dormir(1000)
  if (await pagina(`document.querySelector('.editor').hidden === false`)) adb('shell', 'input', 'keyevent', '4')
  await esperar(`document.querySelector('.home .ready-grid button')`, 'el inicio enseña las plantillas')
  await pagina(`document.querySelector('.home .ready-grid').scrollIntoView()`)
  await dormir(4000)
  foto('7-plantillas')
  await pagina(`document.querySelector('.home .ready-grid button').click()`)
  await dormir(6000)
  foto('8-plantilla')
  const plantilla = await exportar('9-plantilla', 900)
  console.log(`plantilla: ${ffprobe('-show_entries', 'stream=codec_name,width,height,nb_frames,duration', '-of', 'csv=p=0', plantilla).replaceAll('\n', ' | ')}`)
  console.log('\nTODO BIEN')
} catch (e) {
  console.error(`\n${e.stack ?? e}`)
  try {
    foto('fallo')
    console.error('En pantalla:', (await pagina?.('document.body.innerText.slice(0, 1500)')) ?? '')
  } catch (otro) {
    console.error('Tampoco se pudo mirar la pantalla:', otro.message)
  }
  process.exitCode = 1
} finally {
  writeFileSync(join(carpeta, 'consola.txt'), consola.join('\n'))
  try {
    writeFileSync(join(carpeta, 'telefono.txt'), adb('logcat', '-d', '-t', '3000'))
  } catch (e) {
    console.error('El teléfono ya no responde:', e.message)
  }
  console.log(`\n--- consola de la app (últimas líneas)\n${consola.slice(-40).join('\n')}`)
  setTimeout(() => process.exit(), 200)
}
