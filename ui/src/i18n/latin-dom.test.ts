/**
 * Con la interfaz en árabe, ninguna pantalla enseña texto latino salvo marcas, modelos, letras y extensiones.
 * Se abre cada pantalla en un teléfono simulado y se lee el DOM ya dibujado.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, type ChildProcess } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'

const PORT = 4191
const DEBUG = 9331

const ALLOWED = [
  /After Motion/g,
  /\b(?:Gemini|OpenAI|Cloudflare|Groq|Anthropic|Claude|GPT|Whisper|Ollama|OpenRouter|Mistral|DeepSeek|Llama|Qwen)\b/gi,
  /\b(?:Inter|Roboto|Arial|Noto|Cairo|Tajawal|Amiri|Lateef|Harmattan|Scheherazade|IBM Plex|Google Sans|DM Sans)\b/gi,
  /\.(?:mp4|mov|webm|mkv|png|jpe?g|webp|gif|svg|ttf|otf|woff2?|zip|json|srt|wav|mp3|m4a|html|css|js)\b/gi,
  /\b(?:MP4|MOV|WEBM|PNG|JPG|SVG|TTF|OTF|ZIP|JSON|SRT|HTML|CSS|API|URL|HD|4K|FPS)\b/g,
  /\b\d+(?:\.\d+)?\b/g,
]

const latinLeft = (text: string): string => {
  let rest = text
  for (const rule of ALLOWED) rest = rest.replace(rule, ' ')
  const hits = rest.match(/[A-Za-z]{2,}/g) ?? []
  return hits.join(' ')
}

async function waitFor(url: string): Promise<void> {
  for (let i = 0; i < 80; i++) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // El servidor todavía no escucha.
    }
    await sleep(250)
  }
  throw new Error(`No arrancó ${url}`)
}

test('el DOM en árabe no deja texto latino de la interfaz', { timeout: 180_000 }, async () => {
  const vite = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    cwd: new URL('../..', import.meta.url).pathname,
    env: { ...process.env, VITE_MOVIL: '1' },
    stdio: 'ignore',
  })
  const chrome = spawn('google-chrome', [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${DEBUG}`,
    `--user-data-dir=/tmp/chrome-latin-${process.pid}`,
    '--window-size=412,915',
    'about:blank',
  ], { stdio: 'ignore' })
  const stop = (child: ChildProcess) => {
    if (!child.killed) child.kill()
  }
  try {
    await waitFor(`http://127.0.0.1:${PORT}/`)
    let wsUrl = ''
    for (let i = 0; i < 40 && !wsUrl; i++) {
      try {
        const list = (await fetch(`http://127.0.0.1:${DEBUG}/json/list`).then((r) => r.json())) as { type: string; webSocketDebuggerUrl?: string }[]
        wsUrl = list.find((item) => item.type === 'page')?.webSocketDebuggerUrl ?? ''
      } catch {
        // Chrome todavía no abre el puerto.
      }
      if (!wsUrl) await sleep(200)
    }
    assert.ok(wsUrl, 'Chrome no abrió la depuración')
    const ws = new WebSocket(wsUrl)
    await new Promise<void>((resolve, reject) => {
      ws.addEventListener('open', () => resolve())
      ws.addEventListener('error', () => reject(new Error('No se pudo hablar con Chrome')))
    })
    let id = 0
    const pending = new Map<number, (value: unknown) => void>()
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data)) as { id?: number; result?: unknown; error?: { message: string } }
      if (message.id && pending.has(message.id)) {
        pending.get(message.id)?.(message.error ? Promise.reject(new Error(message.error.message)) : message.result)
        pending.delete(message.id)
      }
    })
    const send = (method: string, params: Record<string, unknown> = {}) =>
      new Promise<unknown>((resolve, reject) => {
        const n = ++id
        pending.set(n, (value) => {
          if (value instanceof Promise) void value.then(resolve, reject)
          else resolve(value)
        })
        ws.send(JSON.stringify({ id: n, method, params }))
      })
    const evaluate = async (expression: string): Promise<unknown> => {
      const result = (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })) as {
        result?: { value?: unknown }
      }
      return result.result?.value
    }
    await send('Page.enable')
    await send('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 2, mobile: true })
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?idioma=ar` })
    for (let i = 0; i < 30; i++) {
      const cards = await evaluate(`document.querySelectorAll('.ready-card').length`)
      if (typeof cards === 'number' && cards > 0) break
      await sleep(300)
    }

    const scan = async (screen: string) => {
      const texts = (await evaluate(`(() => {
        const out = []
        const walk = (node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            const text = (node.textContent || '').replace(/\\s+/g, ' ').trim()
            if (text) out.push(text)
            return
          }
          if (node.nodeType !== Node.ELEMENT_NODE) return
          const el = node
          if (el.closest('[translate="no"], textarea, input, [contenteditable="true"], canvas, svg')) return
          for (const attr of ['aria-label', 'placeholder', 'title', 'alt']) {
            const value = el.getAttribute(attr)
            if (value) out.push(value)
          }
          for (const child of el.childNodes) walk(child)
        }
        walk(document.body)
        return out
      })()`)) as string[]
      const bad = texts.map((text) => ({ text, latin: latinLeft(text) })).filter((item) => item.latin)
      assert.deepEqual(bad.slice(0, 12), [], `${screen}: ${bad.length} textos latinos`)
    }

    await scan('inicio')
    const opened = await evaluate(`(() => { const card = document.querySelector('.ready-card'); card?.click(); return Boolean(card) })()`)
    assert.equal(opened, true, 'no se abrió ninguna plantilla')
    await sleep(1800)
    const inEditor = await evaluate(`Boolean(document.querySelector('#timeline-canvas'))`)
    assert.equal(inEditor, true, 'el editor no llegó a abrirse')
    await scan('editor')

    const buttons = (await evaluate(`[...document.querySelectorAll('.barra-modulos button, .toolbar button')].map((b) => b.getAttribute('aria-label') || b.textContent || '')`)) as string[]
    for (const name of buttons.slice(0, 8)) {
      await evaluate(`(() => {
        const wanted = ${JSON.stringify(name)}
        const button = [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.textContent || '') === wanted)
        button?.click()
      })()`)
      await sleep(400)
      await scan(`panel ${name}`)
    }

    await evaluate(`document.querySelector('button[title="Configuración y ayuda"], button[aria-label="Configuración"]')?.click()`)
    await sleep(500)
    await scan('ajustes')
    ws.close()
  } finally {
    stop(chrome)
    stop(vite)
  }
})
