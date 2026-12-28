// Graba la app de Android en uso: del inicio a un video exportado, con toques de verdad (se ven en pantalla). El final es
// el propio archivo que quedó en la galería. Uso: node movil/grabar.mjs app.apk salida.mp4 carpeta-de-trabajo
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { abrir, adb, APP, buscarPlantilla, captura, consola, dormir, enGaleria, esperar, GALERIA, instalar, pagina, PLANTILLA } from './telefono.mjs'

const [apk, salida, carpeta] = process.argv.slice(2)
mkdirSync(carpeta, { recursive: true })
const [ancho, alto] = [720, 1600]

/** Empieza a grabar la pantalla; lo que devuelve la para y trae el archivo. */
async function grabar(nombre) {
  const alla = `/sdcard/${nombre}.mp4`
  const proceso = spawn('adb', ['shell', 'screenrecord', '--bit-rate', '16000000', '--time-limit', '175', alla], { stdio: 'inherit' })
  const fin = new Promise((resolve) => proceso.on('exit', resolve))
  await dormir(1200)
  return async () => {
    try {
      adb('shell', 'pkill', '-INT', 'screenrecord')
    } catch {
      // Ya había parado sola, por su tope de tiempo.
    }
    await fin
    await dormir(1500)
    const aqui = join(carpeta, `${nombre}.mp4`)
    adb('pull', alla, aqui)
    return aqui
  }
}

/** Dónde empieza la página dentro de la pantalla: un toque de prueba dice en qué punto cayó. */
let origen = { x: 0, y: 0, escala: 1 }
async function medir() {
  await pagina(`(() => {
    window.__toque = null
    const parar = (e) => { e.preventDefault(); e.stopImmediatePropagation() }
    window.addEventListener('pointerdown', (e) => { window.__toque = { x: e.clientX, y: e.clientY, escala: devicePixelRatio } }, { capture: true, once: true })
    window.addEventListener('click', parar, { capture: true })
    setTimeout(() => window.removeEventListener('click', parar, { capture: true }), 2500)
  })()`)
  adb('shell', 'input', 'tap', '540', '1200')
  await esperar('window.__toque', 'el toque de prueba llega')
  const t = await pagina('window.__toque')
  origen = { x: 540 - t.x * t.escala, y: 1200 - t.y * t.escala, escala: t.escala }
  await dormir(2800)
}

/** Toca con el dedo el centro de un elemento. */
async function tocar(elemento, que, luego = 1200) {
  await esperar(elemento, `se ve ${que}`)
  const c = await pagina(`(() => { const r = (${elemento}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`)
  adb('shell', 'input', 'tap', String(Math.round(origen.x + c.x * origen.escala)), String(Math.round(origen.y + c.y * origen.escala)))
  await dormir(luego)
}
const deslizar = async (desde, hasta, ms = 700, luego = 900) => {
  adb('shell', 'input', 'swipe', '540', String(desde), '540', String(hasta), String(ms))
  await dormir(luego)
}
const modulo = (nombre) => `[...document.querySelectorAll('.bar .sections button')].find((b) => b.textContent.trim() === ${JSON.stringify(nombre)})`
const partes = []

try {
  instalar(apk)
  adb('shell', 'settings', 'put', 'system', 'show_touches', '1')
  // Los dibujos 2D, sin la gráfica simulada del emulador, que mezcla unas portadas con otras. Un teléfono no lo necesita.
  adb('shell', 'echo "_ --disable-accelerated-2d-canvas --disable-gpu-rasterization --disable-partial-raster" > /data/local/tmp/webview-command-line')
  await abrir()
  await pagina(`localStorage.setItem('idioma', 'es'); setTimeout(() => location.reload(), 50)`)
  await dormir(4000)
  await esperar(`document.querySelector('.home .ready-grid button')`, 'el inicio, en español')
  await dormir(6000)
  await buscarPlantilla()
  await pagina(`document.querySelector('.home-bar, .home').scrollIntoView({ block: 'start' })`)
  await dormir(5000)
  await medir()

  const parar = await grabar('uso')
  await dormir(1800)
  await deslizar(1900, 900)
  await deslizar(1900, 1000)
  await deslizar(900, 2000)
  await deslizar(900, 2100, 500, 1200)
  await pagina(`${PLANTILLA}.scrollIntoView({ behavior: 'smooth', block: 'center' })`)
  await dormir(2500)
  await tocar(PLANTILLA, 'la plantilla de lanzamiento', 1000)
  await esperar(`!document.querySelector('.editor').hidden && document.querySelector('.bar .primary:not(:disabled)')`, 'se abre en el editor')
  await dormir(2500)
  await tocar(`document.querySelector('.transport .play')`, 'el botón de reproducir', 9000)
  await tocar(`document.querySelector('.transport .play')`, 'el botón de parar', 800)
  for (const nombre of ['Texto', 'Efectos']) {
    await tocar(modulo(nombre), `el módulo ${nombre}`, 1000)
    await esperar(`document.querySelectorAll('.library button canvas, .library button img, .library button video').length > 5`, 'salen sus fichas')
    await dormir(9000)
    await deslizar(1950, 1450, 700, 6000)
    adb('shell', 'input', 'keyevent', '4')
    await dormir(1000)
  }
  await tocar(`document.querySelector('.bar .primary')`, 'el botón Exportar', 1500)
  await tocar(`document.querySelectorAll('.movil-tamanos button')[1]`, 'el tamaño 720p', 900)
  await tocar(`document.querySelector('dialog[open] button[type=submit]')`, 'Exportar', 5000)
  partes.push(await parar())

  // Con la pantalla casi quieta el grabador no guarda nada: el avance y el aviso van como capturas.
  const retratar = (nombre) => {
    const f = join(carpeta, `${nombre}.png`)
    writeFileSync(f, captura())
    partes.push(f)
  }
  await esperar(`document.querySelector('dialog[open] progress')?.value > 0.3 || document.querySelector('.movil-hecho, .movil-problema')`, 'la exportación avanza', 600)
  await dormir(2000)
  retratar('avance')
  await esperar(`document.querySelector('.movil-hecho, .movil-problema')`, 'la exportación termina', 900)
  const problema = await pagina(`document.querySelector('.movil-problema')?.textContent`)
  if (problema) throw new Error(`NO exportó: ${problema}`)
  await dormir(5000)
  retratar('listo')
  const exportado = join(carpeta, 'exportado.mp4')
  adb('pull', `${GALERIA}/${enGaleria().at(-1)}`, exportado)
  partes.push(exportado)

  // Todo junto, a la misma medida: la pantalla, el aviso de listo y el video que salió. El emulador va lento: de cada rato
  // con la pantalla quieta se deja menos de un segundo, y cada captura dura dos.
  const filtros = partes.map((_, i) => `[${i}:v]fps=30,${i ? '' : 'mpdecimate=keep=24,setpts=N/30/TB,'}scale=${ancho}:${alto}:force_original_aspect_ratio=decrease,pad=${ancho}:${alto}:(ow-iw)/2:(oh-ih)/2:black,setsar=1,format=yuv420p,setpts=PTS-STARTPTS[p${i}]`)
  const union = `${partes.map((_, i) => `[p${i}]`).join('')}concat=n=${partes.length}:v=1:a=0[v]`
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...partes.flatMap((p) => (p.endsWith('.png') ? ['-loop', '1', '-t', '2', '-i', p] : ['-i', p])), '-filter_complex', [...filtros, union].join(';'), '-map', '[v]', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', salida], { stdio: 'inherit' })
  console.log('\nVIDEO LISTO')
} catch (e) {
  console.error(`\n${e.stack ?? e}`)
  process.exitCode = 1
  try {
    writeFileSync(join(carpeta, 'fallo.png'), captura())
    adb('shell', 'pkill', '-INT', 'screenrecord')
  } catch (otro) {
    console.error('Al recoger:', otro.message)
  }
} finally {
  writeFileSync(join(carpeta, 'consola.txt'), consola.join('\n'))
  console.log(`\n--- consola de ${APP}\n${consola.slice(-20).join('\n')}`)
  setTimeout(() => process.exit(), 200)
}
