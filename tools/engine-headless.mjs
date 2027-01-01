/** Headless check of the native engine bundle: open templates, edit text, export is optional. */
import { createServer } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { extname, join } from 'node:path'
import { spawn } from 'node:child_process'

const root = new URL('../movil/www', import.meta.url).pathname
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' }

const server = createServer((req, res) => {
  const url = decodeURIComponent((req.url ?? '/').split('?')[0])
  const file = join(root, url === '/' ? 'index.html' : url)
  if (!file.startsWith(root) || !existsSync(file)) {
    res.writeHead(404)
    res.end('missing')
    return
  }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
  res.end(readFileSync(file))
})

await new Promise((resolve) => server.listen(4177, resolve))

const downloads = '/tmp/aftermotion-export'
await import('node:fs').then((fs) => fs.mkdirSync(downloads, { recursive: true }))
const chrome = spawn('google-chrome', [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--remote-debugging-port=9223',
  'http://127.0.0.1:4177/',
], { stdio: 'ignore' })

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let version
for (let i = 0; i < 40; i++) {
  try {
    version = await fetch('http://127.0.0.1:9223/json/version').then((r) => r.json())
    break
  } catch {
    await wait(250)
  }
}
if (!version) {
  chrome.kill()
  server.close()
  throw new Error('Chrome did not start')
}

const page = await fetch('http://127.0.0.1:9223/json/list').then((r) => r.json())
const ws = page.find((item) => item.type === 'page')?.webSocketDebuggerUrl
if (!ws) throw new Error('No page')

const socket = new WebSocket(ws)
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve)
  socket.addEventListener('error', reject)
})
let nextId = 0
const pending = new Map()
socket.addEventListener('message', (event) => {
  const msg = JSON.parse(String(event.data))
  if (msg.id && pending.has(msg.id)) pending.get(msg.id)(msg)
})
const send = (method, params = {}) => new Promise((resolve) => {
  const id = ++nextId
  pending.set(id, resolve)
  socket.send(JSON.stringify({ id, method, params }))
})

await send('Runtime.enable')
await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads, eventsEnabled: true })
let ready = false
for (let i = 0; i < 40; i++) {
  const result = await send('Runtime.evaluate', { expression: 'Boolean(window.AfterMotion)', returnByValue: true })
  if (result.result?.result?.value) {
    ready = true
    break
  }
  await wait(250)
}
if (!ready) throw new Error('Engine bridge did not start')

const evaluate = async (expression) => {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (result.result?.exceptionDetails) throw new Error(result.result.exceptionDetails.text)
  return result.result?.result?.value
}

const home = await evaluate('window.AfterMotion.home()')
if (home?.templates?.length !== 307) throw new Error(`Expected 307 home templates, got ${home?.templates?.length}`)
const ids = home.templates.filter((item) => item.group !== 'mine').map((item) => item.id)
for (const id of ids) {
  const snap = await evaluate(`window.AfterMotion.openTemplate(${JSON.stringify(id)})`)
  if (!snap?.tracks) throw new Error(`Template ${id} did not open`)
  await evaluate('window.AfterMotion.play()')
  await wait(400)
  await evaluate('window.AfterMotion.pause()')
  const text = snap.tracks.flatMap((track) => track.clips).find((clip) => clip.kind === 'text')
  if (text) await evaluate(`window.AfterMotion.updateText(${text.id}, "After Motion")`)
}
const exportIds = ids.slice(0, 3)
const exports = []
for (const id of exportIds) {
  await evaluate(`window.AfterMotion.openTemplate(${JSON.stringify(id)})`)
  await evaluate('window.AfterMotion.addText()')
  exports.push(await evaluate('window.AfterMotion.exportVideo(240)'))
  await wait(800)
}
await wait(1500)
const files = (await import('node:fs')).readdirSync(downloads).filter((name) => name.endsWith('.mp4'))
if (!files.length) throw new Error('Export did not produce a video file')
const video = `${downloads}/${files[0]}`
const size = (await import('node:fs')).statSync(video).size
if (size < 1000) throw new Error(`Export file is too small: ${size}`)
console.log(JSON.stringify({ templates: home.templates.length, opened: ids.length, exports: exports.length, video, size }))
socket.close()
chrome.kill()
server.close()
