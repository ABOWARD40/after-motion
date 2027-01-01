/** Abre cada plantilla del dueño, reproduce y saca un cuadro. */
import { createServer } from 'node:http'
import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { spawn } from 'node:child_process'

const root = '/workspace/movil/www'
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' }
const server = createServer((req, res) => {
  const url = decodeURIComponent((req.url ?? '/').split('?')[0])
  const file = join(root, url === '/' ? 'index.html' : url)
  if (!file.startsWith(root) || !existsSync(file)) {
    res.writeHead(404)
    res.end('missing')
    return
  }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? (extname(file) === '.js' ? 'text/javascript' : 'application/octet-stream') })
  res.end(readFileSync(file))
})
await new Promise((resolve) => server.listen(4180, resolve))
const chrome = spawn('google-chrome', ['--headless=new', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9226', 'http://127.0.0.1:4180/'], { stdio: 'ignore' })
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let page
for (let i = 0; i < 40; i++) {
  try {
    page = await fetch('http://127.0.0.1:9226/json/list').then((r) => r.json())
    break
  } catch {
    await wait(250)
  }
}
const socket = new WebSocket(page.find((item) => item.type === 'page').webSocketDebuggerUrl)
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
for (let i = 0; i < 40; i++) {
  const result = await send('Runtime.evaluate', { expression: 'Boolean(window.AfterMotion)', returnByValue: true })
  if (result.result?.result?.value) break
  await wait(250)
}
const evaluate = async (expression, ms = 8000) => {
  const result = await Promise.race([
    send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }),
    wait(ms).then(() => ({ timeout: true })),
  ])
  if (result.timeout) throw new Error('timeout')
  if (result.result?.exceptionDetails) throw new Error(result.result.exceptionDetails.exception?.description ?? result.result.exceptionDetails.text ?? 'eval')
  return result.result?.result?.value
}
const home = await evaluate('window.AfterMotion.home()')
const mine = home.templates.filter((item) => item.group === 'mine')
let ok = 0
const bad = []
for (const item of mine) {
  try {
    const probe = await evaluate(`window.AfterMotion.probeTemplate(${JSON.stringify(item.id)})`)
    if (probe?.ok) ok++
    else bad.push(item.id)
    if ((ok + bad.length) % 25 === 0) console.error(`progress ${ok + bad.length}/${mine.length}`)
  } catch (error) {
    bad.push(`${item.id}:${error.message}`)
  }
}
const report = { home: home.templates.length, mine: mine.length, ok, badCount: bad.length, bad: bad.slice(0, 20) }
writeFileSync('/tmp/mine-probe.json', JSON.stringify(report, null, 2))
console.log(JSON.stringify(report))
socket.close()
chrome.kill()
server.close()
