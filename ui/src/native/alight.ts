/**
 * Importador de proyectos Alight Motion (XML y paquetes .amproj) hacia el modelo
 * de Prime Cut. La lectura del formato sigue AbsentMotion (Apache-2.0): escena,
 * capas, claves `<kf t v e>`, mezcla y efectos. Lo que el motor no puede
 * reproducir se anota en el informe.
 */
import type { Bezier } from '../model/keyframes.ts'
import type { ProjectFile } from '../model/project.ts'

export interface AlightReport {
  title: string
  layers: number
  mappedEffects: string[]
  dropped: { effect: string; count: number }[]
  missingMedia: string[]
  notes: string[]
}

export interface AlightImport {
  project: ProjectFile
  report: AlightReport
}

interface XmlNode {
  name: string
  attrs: Record<string, string>
  children: XmlNode[]
  text: string
}

interface KeyPose {
  at: number
  x: number
  y: number
  zoom: number
  rotate: number
  opacity: number
  curve?: Bezier
}

const EFFECT_MAP: Record<string, string> = {
  boxblur: 'blur',
  boxblur2: 'blur',
  gaussianblur: 'blur',
  blur: 'blur',
  glow: 'glow',
  sharpen: 'sharpen',
  pixelate: 'pixelate',
  mirror: 'mirror',
  shake: 'shake',
  shake2: 'shake',
  spin: 'spin',
  vignette: 'vignette',
  grain: 'grain',
  rgbshift: 'rgbshift',
  chromatic: 'rgbshift',
  invert: 'negative',
  negative: 'negative',
  emboss: 'emboss',
  posterize: 'posterize',
  kaleido: 'kaleido',
}

const BLEND_MAP: Record<string, string> = {
  multiply: 'multiply',
  screen: 'screen',
  overlay: 'overlay',
  darken: 'darken',
  lighten: 'lighten',
  add: 'addition',
  plus: 'addition',
  addition: 'addition',
  'hard-light': 'hardlight',
  hardlight: 'hardlight',
  'soft-light': 'softlight',
  softlight: 'softlight',
  difference: 'difference',
  exclusion: 'exclusion',
  subtract: 'subtract',
  divide: 'divide',
  'color-burn': 'burn',
  burn: 'burn',
  'color-dodge': 'dodge',
  dodge: 'dodge',
}

function parseXml(xml: string): XmlNode {
  const tokens = xml.replace(/<!--[\s\S]*?-->/g, '').match(/<[^>]+>|[^<]+/g) ?? []
  const root: XmlNode = { name: '#root', attrs: {}, children: [], text: '' }
  const stack = [root]
  for (const token of tokens) {
    if (token.startsWith('<?') || token.startsWith('<!')) continue
    if (token.startsWith('</')) {
      stack.pop()
      continue
    }
    if (token.startsWith('<')) {
      const self = token.endsWith('/>')
      const body = token.slice(1, self ? -2 : -1).trim()
      const name = body.split(/\s+/, 1)[0] ?? ''
      const attrs: Record<string, string> = {}
      for (const match of body.matchAll(/([:\w]+)\s*=\s*"([^"]*)"/g)) attrs[match[1]] = match[2]
      const node: XmlNode = { name, attrs, children: [], text: '' }
      stack[stack.length - 1].children.push(node)
      if (!self) stack.push(node)
      continue
    }
    const text = token.trim()
    if (text) stack[stack.length - 1].text += text
  }
  const scene = root.children.find((child) => child.name === 'scene')
  if (!scene) throw new Error('This file is not an Alight Motion scene.')
  return scene
}

const child = (node: XmlNode, name: string) => node.children.find((item) => item.name === name)
const prop = (node: XmlNode, name: string) => node.children.find((item) => item.name === 'property' && item.attrs.name === name)

function nums(value: string | undefined): number[] {
  return (value ?? '')
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((part) => Number.isFinite(part))
}

function colorOf(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback
  const hex = raw.replace('#', '')
  if (hex.length === 8) return `#${hex.slice(2)}`
  if (hex.length === 6) return `#${hex}`
  return fallback
}

function ms(value: string | undefined, fallback = 0): number {
  const n = Number(value)
  return Number.isFinite(n) ? n / 1000 : fallback
}

/** La curva de Alight (`cubicBezier x1 y1 x2 y2`) pasa a los dos tiradores de Prime Cut. */
export function easingCurve(raw: string | undefined): Bezier | undefined {
  if (!raw) return undefined
  const parts = raw.trim().split(/\s+/)
  if (parts[0] === 'cubicBezier' && parts.length >= 5) {
    const curve = parts.slice(1, 5).map(Number)
    if (curve.every((n) => Number.isFinite(n))) return curve as Bezier
  }
  if (parts[0] === 'step') return [0, 0, 0, 0]
  return undefined
}

function keysOf(node: XmlNode | undefined): { t: number; v: string; e?: string }[] {
  if (!node) return []
  return node.children
    .filter((item) => item.name === 'kf')
    .map((item) => ({ t: Number(item.attrs.t) || 0, v: item.attrs.v ?? '', e: item.attrs.e }))
    .sort((a, b) => a.t - b.t)
}

function effectKey(id: string): string {
  return id.split('.').pop()?.toLowerCase() ?? id.toLowerCase()
}

function readLayer(node: XmlNode, width: number, height: number) {
  const transform = child(node, 'transform') ?? node
  const locationNode = child(transform, 'location')
  const scaleNode = child(transform, 'scale')
  const rotationNode = child(transform, 'rotation')
  const opacityNode = child(transform, 'opacity')
  const location = nums(locationNode?.attrs.value)
  const scale = nums(scaleNode?.attrs.value)
  const rotation = nums(rotationNode?.attrs.value)
  const start = ms(node.attrs.startTime)
  const end = Math.max(start + 0.05, ms(node.attrs.endTime, start + 1))
  const times = new Set<number>()
  for (const key of [...keysOf(locationNode), ...keysOf(scaleNode), ...keysOf(rotationNode), ...keysOf(opacityNode)]) times.add(key.t)
  const sample = (keys: { t: number; v: string }[], at: number, fallback: string) => {
    if (!keys.length) return fallback
    let chosen = keys[0]
    for (const key of keys) if (key.t <= at) chosen = key
    return chosen.v
  }
  const keys: KeyPose[] = [...times].sort((a, b) => a - b).map((at) => {
    const point = nums(sample(keysOf(locationNode), at, locationNode?.attrs.value ?? ''))
    const zoom = nums(sample(keysOf(scaleNode), at, scaleNode?.attrs.value ?? '1'))[0] ?? 1
    const turn = nums(sample(keysOf(rotationNode), at, rotationNode?.attrs.value ?? '0'))[0] ?? 0
    const opacity = Number(sample(keysOf(opacityNode), at, opacityNode?.attrs.value ?? '1'))
    const easing = keysOf(locationNode).find((key) => key.t === at)?.e
    return {
      at,
      x: ((point[0] ?? width / 2) - width / 2) / Math.max(1, width),
      y: ((point[1] ?? height / 2) - height / 2) / Math.max(1, height),
      zoom,
      rotate: turn,
      opacity: Number.isFinite(opacity) ? opacity : 1,
      ...(easingCurve(easing) ? { curve: easingCurve(easing) } : {}),
    }
  })
  const effects: { id: string; amount: number }[] = []
  const dropped: string[] = []
  for (const effect of node.children.filter((item) => item.name === 'effect')) {
    if (effect.attrs.hidden === 'true') continue
    const mapped = EFFECT_MAP[effectKey(effect.attrs.id ?? '')]
    if (mapped) effects.push({ id: mapped, amount: 0.6 })
    else dropped.push(effect.attrs.id)
  }
  const blendRaw = (node.attrs.blending ?? node.attrs.blend ?? '').toLowerCase()
  return {
    label: node.attrs.label || node.attrs.id || node.name,
    start,
    end,
    x: ((location[0] ?? width / 2) - width / 2) / Math.max(1, width),
    y: ((location[1] ?? height / 2) - height / 2) / Math.max(1, height),
    scale: scale[0] ?? 1,
    rotate: rotation[0] ?? 0,
    opacity: opacityNode ? Number(opacityNode.attrs.value ?? 1) : 1,
    blend: BLEND_MAP[blendRaw],
    keys,
    effects,
    dropped,
    parent: node.attrs.parent,
  }
}

export function importAlightXml(xml: string, mediaNames: string[] = []): AlightImport {
  const scene = parseXml(xml)
  const width = Number(scene.attrs.width) || 1080
  const height = Number(scene.attrs.height) || 1920
  const duration = Math.max(0.2, ms(scene.attrs.totalTime, 5))
  const fps = Number(scene.attrs.fps) || 30
  const dropped = new Map<string, number>()
  const mappedEffects: string[] = []
  const missingMedia: string[] = []
  const notes = [
    'Imported from Alight Motion XML.',
    'Hidden effects are left out.',
    'Effects without a Prime Cut match are listed and not applied.',
  ]
  const items: NonNullable<ProjectFile['items']> = []
  let lane = 1
  const layers = scene.children.filter((node) => ['shape', 'text', 'embedScene', 'nullobj', 'camera', 'audio'].includes(node.name) || node.attrs.fillType === 'media')
  const parents = new Map<string, { x: number; y: number }>()

  for (const node of layers) {
    const bits = readLayer(node, width, height)
    if (node.attrs.id) parents.set(node.attrs.id, { x: bits.x, y: bits.y })
    if (bits.parent && parents.has(bits.parent)) {
      const parent = parents.get(bits.parent)!
      bits.x += parent.x
      bits.y += parent.y
      notes.push(`Parent ${bits.parent} was baked into ${bits.label}.`)
    } else if (bits.parent) {
      dropped.set(`parent:${bits.parent}`, (dropped.get(`parent:${bits.parent}`) ?? 0) + 1)
    }
    for (const effect of bits.dropped) dropped.set(effect, (dropped.get(effect) ?? 0) + 1)
    for (const effect of bits.effects) mappedEffects.push(effect.id)
    const base = {
      name: bits.label,
      from: 0,
      to: bits.end - bits.start,
      volume: 1,
      muted: node.name !== 'audio',
      at: bits.start,
      lane: node.name === 'audio' ? -lane : lane,
      opacity: bits.opacity,
      ...(bits.blend ? { blend: bits.blend } : {}),
      ...(bits.effects.length ? { effects: bits.effects } : {}),
      ...(bits.keys.length
        ? { keys: bits.keys }
        : bits.x || bits.y || bits.scale !== 1 || bits.rotate
          ? { look: { x: bits.x, y: bits.y, zoom: bits.scale }, keys: [{ at: 0, x: bits.x, y: bits.y, zoom: bits.scale, rotate: bits.rotate, opacity: bits.opacity }] }
          : {}),
    }

    if (node.name === 'text') {
      const content = child(node, 'content')?.text || node.attrs.label || ''
      const size = Number(prop(node, 'size')?.attrs.value ?? child(node, 'size')?.attrs.value ?? 64)
      items.push({
        ...base,
        media: -2,
        title: {
          text: content,
          size: Math.max(0.02, size / Math.max(width, height)),
          color: colorOf(child(node, 'fillColor')?.attrs.value, '#ffffff'),
          box: false,
          bold: true,
          align: 'center',
          x: 0.5 + bits.x,
          y: 0.5 + bits.y,
        },
      })
    } else if (node.name === 'shape' || node.attrs.s) {
      const kind = (node.attrs.s ?? '.rect').replace(/^\./, '')
      const size = nums(prop(node, 'size')?.attrs.value)
      items.push({
        ...base,
        media: -2,
        title: {
          text: '',
          size: 0.06,
          color: colorOf(child(node, 'fillColor')?.attrs.value, '#ffffff'),
          box: false,
          bold: false,
          align: 'center',
          x: 0.5 + bits.x,
          y: 0.5 + bits.y,
          flat: true,
          shape: {
            kind: kind === 'ellipse' || kind === 'circle' ? 'circle' : 'rect',
            width: (size[0] ?? width * 0.4) / height,
            height: (size[1] ?? height * 0.2) / height,
            corner: 0,
          },
        },
      })
    } else if (node.attrs.fillType === 'media' || node.name === 'embedScene' || node.name === 'audio') {
      const file = node.attrs.fillImage ?? node.attrs.src ?? node.attrs.label ?? ''
      const index = mediaNames.findIndex((name) => file.endsWith(name) || name.endsWith(file))
      if (index < 0) missingMedia.push(file || bits.label)
      items.push({ ...base, media: index >= 0 ? index : -1, muted: node.name !== 'audio' && node.name !== 'embedScene' ? false : node.name !== 'audio' })
    } else {
      dropped.set(node.name, (dropped.get(node.name) ?? 0) + 1)
    }
    lane++
  }

  return {
    project: {
      version: 1,
      media: mediaNames,
      clips: [{ media: -1, from: 0, to: duration, volume: 1, muted: true, canvas: duration }],
      items,
      format: width === height ? '1:1' : width > height ? '16:9' : '9:16',
      fps,
      resolution: Math.min(width, height),
    },
    report: {
      title: scene.attrs.title || 'Alight Motion',
      layers: items.length,
      mappedEffects: [...new Set(mappedEffects)],
      dropped: [...dropped.entries()].map(([effect, count]) => ({ effect, count })),
      missingMedia: [...new Set(missingMedia.filter(Boolean))],
      notes: [...new Set(notes)],
    },
  }
}

export function isAlightXml(text: string): boolean {
  return /<scene[\s>]/.test(text) && (/amver=/.test(text) || /alightcreative/.test(text) || /totalTime=/.test(text))
}
