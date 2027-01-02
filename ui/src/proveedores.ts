/**
 * Proveedores de IA compatibles con OpenAI. Las claves se guardan cifradas en el teléfono.
 * Cada tarea prueba el proveedor que le toca y, si responde cupo, crédito o permiso, pasa al siguiente.
 */
export type TareaIA = 'texto' | 'imagen' | 'voz' | 'subtitulos'

export interface Proveedor {
  id: string
  nombre: string
  tipo: 'gemini' | 'deepseek' | 'groq' | 'openrouter' | 'mistral' | 'cloudflare' | 'custom'
  clave: string
  cuenta?: string
  base?: string
  modelo?: string
  modelos?: string[]
  conectado?: boolean
  error?: string
}

export const PRESETS: { tipo: Proveedor['tipo']; nombre: string; base: string }[] = [
  { tipo: 'gemini', nombre: 'Gemini', base: 'https://generativelanguage.googleapis.com/v1beta/openai' },
  { tipo: 'deepseek', nombre: 'DeepSeek', base: 'https://api.deepseek.com' },
  { tipo: 'groq', nombre: 'Groq', base: 'https://api.groq.com/openai/v1' },
  { tipo: 'openrouter', nombre: 'OpenRouter', base: 'https://openrouter.ai/api/v1' },
  { tipo: 'mistral', nombre: 'Mistral', base: 'https://api.mistral.ai/v1' },
  { tipo: 'cloudflare', nombre: 'Cloudflare', base: 'https://api.cloudflare.com/client/v4/accounts' },
  { tipo: 'custom', nombre: 'OpenAI compatible', base: '' },
]

const KEY = 'aftermotion-proveedores'
const listeners = new Set<() => void>()

const baseDe = (p: Proveedor): string => {
  if (p.tipo === 'cloudflare') return `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(p.cuenta ?? '')}/ai/v1`
  if (p.tipo === 'custom') return (p.base ?? '').replace(/\/$/, '')
  return PRESETS.find((x) => x.tipo === p.tipo)?.base ?? ''
}

async function secreto(): Promise<CryptoKey> {
  const raw = localStorage.getItem('aftermotion-secreto')
  const bytes = raw ? Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)) : crypto.getRandomValues(new Uint8Array(32))
  if (!raw) localStorage.setItem('aftermotion-secreto', btoa(String.fromCharCode(...bytes)))
  return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt'])
}

async function cifrar(texto: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await secreto()
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(texto)))
  const out = new Uint8Array(iv.length + data.length)
  out.set(iv)
  out.set(data, iv.length)
  return btoa(String.fromCharCode(...out))
}

async function descifrar(texto: string): Promise<string> {
  const all = Uint8Array.from(atob(texto), (c) => c.charCodeAt(0))
  const key = await secreto()
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, key, all.slice(12))
  return new TextDecoder().decode(plain)
}

export async function leerProveedores(): Promise<Proveedor[]> {
  const raw = localStorage.getItem(KEY)
  if (!raw) return []
  try {
    const list = JSON.parse(await descifrar(raw)) as unknown
    return Array.isArray(list) ? (list as Proveedor[]) : []
  } catch {
    // Un almacén dañado no debe impedir abrir Ajustes: se empieza vacío.
    return []
  }
}

export async function guardarProveedores(list: Proveedor[]): Promise<void> {
  localStorage.setItem(KEY, await cifrar(JSON.stringify(list)))
  for (const listener of listeners) listener()
}

export function onProveedores(listener: () => void): () => void {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

const falloDeCupo = (status: number, body: string): boolean =>
  status === 401 || status === 402 || status === 403 || status === 429 || /quota|credit|billing|insufficient|unauthorized|invalid api/i.test(body)

/** Llamada real: pide la lista de modelos. Si responde, el proveedor queda conectado. */
export async function probarProveedor(p: Proveedor): Promise<Proveedor> {
  const base = baseDe(p)
  if (!base || !p.clave) return { ...p, conectado: false, error: 'Falta la clave o la dirección.' }
  try {
    const response = await fetch(`${base}/models`, { headers: { Authorization: `Bearer ${p.clave}` } })
    const body = await response.text()
    if (!response.ok) return { ...p, conectado: false, error: body.slice(0, 180) || `Error ${response.status}` }
    const json = JSON.parse(body) as { data?: { id?: string }[] }
    const modelos = (json.data ?? []).map((m) => m.id).filter((id): id is string => typeof id === 'string')
    return { ...p, conectado: true, error: '', modelos, modelo: p.modelo || modelos[0] }
  } catch (e) {
    return { ...p, conectado: false, error: (e as Error).message }
  }
}

const orden: Record<TareaIA, Proveedor['tipo'][]> = {
  texto: ['gemini', 'deepseek', 'groq', 'openrouter', 'mistral', 'cloudflare', 'custom'],
  imagen: ['gemini', 'openrouter', 'cloudflare', 'custom', 'deepseek', 'groq', 'mistral'],
  voz: ['openai' as Proveedor['tipo'], 'gemini', 'groq', 'custom', 'openrouter', 'deepseek', 'mistral', 'cloudflare'],
  subtitulos: ['groq', 'gemini', 'openai' as Proveedor['tipo'], 'custom', 'openrouter', 'deepseek', 'mistral', 'cloudflare'],
}

/** Prueba los proveedores conectados, en el orden de la tarea, y salta al siguiente si el actual no puede. */
export async function conProveedor<T>(tarea: TareaIA, hacer: (p: Proveedor, base: string) => Promise<T>): Promise<T> {
  const list = (await leerProveedores()).filter((p) => p.conectado && p.clave)
  const ranked = [...list].sort((a, b) => orden[tarea].indexOf(a.tipo) - orden[tarea].indexOf(b.tipo))
  let last = 'No hay ningún proveedor de IA conectado.'
  for (const p of ranked) {
    try {
      return await hacer(p, baseDe(p))
    } catch (e) {
      const message = (e as Error).message
      last = message
      if (!falloDeCupo(0, message) && !/401|402|403|429/.test(message)) throw e
    }
  }
  throw new Error(last)
}

export async function completarTexto(prompt: string): Promise<string> {
  return conProveedor('texto', async (p, base) => {
    const response = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${p.clave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: p.modelo || 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }] }),
    })
    const body = await response.text()
    if (!response.ok) throw new Error(`${response.status} ${body.slice(0, 160)}`)
    const json = JSON.parse(body) as { choices?: { message?: { content?: string } }[] }
    const text = json.choices?.[0]?.message?.content
    if (!text) throw new Error('El proveedor no devolvió texto.')
    return text
  })
}
