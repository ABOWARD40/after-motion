// Lo común de las pruebas de la app de Android: hablar con el teléfono por adb y con la página que hay dentro de la app.
import { execFileSync } from 'node:child_process'

export const APP = 'app.primecutpro.prueba'
export const GALERIA = '/sdcard/Movies/Prime Cut Pro'

export const adb = (...orden) => execFileSync('adb', orden, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim()
export const captura = () => execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 28 })
export const dormir = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const CORTADA = 'Se cortó la conexión con la app: se cerró ella o el emulador.'
/** Lo que dice la app en su consola. */
export const consola = []
let hablar

/** Ejecuta algo en la página de la app y devuelve su resultado. */
export const pagina = (expresion) => {
  if (!hablar) throw new Error('La app no está abierta.')
  return hablar(expresion)
}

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

export async function esperar(expresion, que, segundos = 60) {
  for (const fin = Date.now() + segundos * 1000; Date.now() < fin; await dormir(400)) if (await pagina(`Boolean(${expresion})`)) return console.log(`bien: ${que}`)
  throw new Error(`NO llegó: ${que}`)
}

/** Veces que la app dejó de responder. */
let esperas = 0

/**
 * El botón «atrás». Antes se quita, si lo hay, el aviso de que una app no responde, que se lleva la pulsación. Con la
 * gráfica por software el emulador entero se para unos segundos al cambiar de app la primera vez (en las pilas del hilo
 * principal solo hay dibujo del sistema), así que a la nuestra se le da una espera, como haría una persona; dos, es un fallo.
 */
export async function atras() {
  for (let n = 0; n < 5; n++) {
    const otra = adb('shell', 'dumpsys', 'window').match(/mCurrentFocus=.*Application Not Responding: ([\w.]+)/)?.[1]
    if (!otra) break
    if (otra.startsWith('app.primecutpro')) {
      if (++esperas > 1) throw new Error('NO: la app dejó de responder más de una vez')
      console.log('OJO: la app dejó de responder más de 5 s; se toca «Esperar»')
      const boton = adb('exec-out', 'uiautomator', 'dump', '/dev/tty').match(/aerr_wait"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/)
      if (boton) {
        const [x1, y1, x2, y2] = boton.slice(1).map(Number)
        adb('shell', 'input', 'tap', String((x1 + x2) >> 1), String((y1 + y2) >> 1))
      }
      await dormir(3000)
      continue
    }
    console.log(`aviso del emulador: ${otra} no responde; se cierra`)
    adb('shell', 'am', 'force-stop', otra)
    await dormir(2000)
  }
  adb('shell', 'input', 'keyevent', '4')
}

/** Instala la app. Los servicios de Google del emulador se actualizan solos al arrancar y Android cierra con ellos la app abierta: fuera. */
export function instalar(apk) {
  adb('shell', 'pm', 'disable-user', '--user', '0', 'com.google.android.gms')
  adb('install', '-r', apk)
}

export async function abrir() {
  adb('shell', 'am', 'start', '-W', '-n', `${APP}/app.primecutpro.MainActivity`)
  hablar = await conectar()
}

/** Las plantillas llegan por tandas al bajar: carga la lista hasta dar con la de 10 s, que es propia y se exporta pronto. */
export const PLANTILLA = `[...document.querySelectorAll('.home .ready-grid button')].find((b) => /^(Plantilla: lanzamiento|Template: launch)$/.test(b.querySelector('strong').textContent))`
export async function buscarPlantilla() {
  for (let i = 0; i < 80; i++) {
    if (await pagina(`Boolean(${PLANTILLA})`)) return
    await pagina(`document.querySelector('.home .ready-grid')?.scrollIntoView({ block: 'end' })`)
    await dormir(500)
  }
  throw new Error('NO llegó: la plantilla de lanzamiento')
}

export const enGaleria = () => {
  try {
    return adb('shell', `ls "${GALERIA}"`).split('\n').map((l) => l.trim()).filter(Boolean)
  } catch {
    // Aún no hay carpeta: no se ha exportado nada.
    return []
  }
}
