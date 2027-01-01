/**
 * Plantillas para la portada nativa. El orden es el de READY: propias, recreaciones
 * de Instagram y proyectos listos. Todo va dentro de la app; no se baja de un servidor.
 */
import { openReady, openTemplateFile } from '../additions'
import { drawTitle, fontsReady } from '../media/titles'
import { fullPose } from '../model/channels'
import { titleAt } from '../model/fxanim'
import type { MotionPlan } from '../model/motionplans'
import { loadReady, READY } from '../model/ready'
import { useStore, player } from '../store'

export interface HomeTemplate {
  id: string
  name: string
  note: string
  ratio: string
  seconds: number
  pieces: number
  group: 'recreations' | 'ready' | 'mine'
  category?: string
  posterUrl?: string
}

interface MineEntry {
  id: string
  name: string
  nameEn: string
  note: string
  category: string
  poster: string
  file: string
  ratio: string
}

let mineCatalog: Promise<MineEntry[]> | null = null

function loadMine(): Promise<MineEntry[]> {
  mineCatalog ??= fetch('mine/catalog.json').then((response) => {
    if (!response.ok) throw new Error('No está el catálogo de tus plantillas.')
    return response.json() as Promise<MineEntry[]>
  })
  return mineCatalog
}

const planOf = (id: string): MotionPlan | null => {
  const template = READY.find((item) => item.id === id)
  return template ? template.plan([]) : null
}

export async function homeTemplates(): Promise<HomeTemplate[]> {
  await loadReady()
  const built = READY.map((template) => {
    const plan = template.plan([])
    return {
      id: template.id,
      name: template.name,
      note: template.note,
      ratio: plan.ratio,
      seconds: plan.seconds,
      pieces: plan.items.length,
      group: (/^(ig|rv)-/.test(template.id) ? 'recreations' : 'ready') as HomeTemplate['group'],
    }
  })
  const mine = await loadMine().catch(() => [])
  return [
    ...built,
    ...mine.map((item) => ({
      id: item.id,
      name: item.name,
      note: item.category,
      ratio: item.ratio,
      seconds: 0,
      pieces: 0,
      group: 'mine' as const,
      category: item.category,
      posterUrl: item.poster,
    })),
  ]
}

export async function openTemplate(id: string): Promise<void> {
  await loadReady()
  const template = READY.find((item) => item.id === id)
  if (!template) {
    const mine = (await loadMine()).find((item) => item.id === id)
    if (!mine) throw new Error('Template not found')
    const response = await fetch(mine.file)
    if (!response.ok) throw new Error('Template not found')
    await openTemplateFile(mine.name, await response.json())
    useStore.setState({ screen: 'editor' })
    return
  }
  if (template.file) await openTemplateFile(template.name, template.file)
  else await openReady(template.name, template.plan)
  useStore.setState({ screen: 'editor' })
  player.seek(Math.min(template.poster, Math.max(0, player.duration - 0.05)))
}

/** Misma pintura que la ficha de la portada original, en el segundo del cartel. */
export async function templatePoster(id: string): Promise<string | null> {
  const mine = (await loadMine().catch(() => [])).find((item) => item.id === id)
  if (mine?.poster) {
    const response = await fetch(mine.poster)
    if (response.ok) {
      const blob = await response.blob()
      return await new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => resolve(null)
        reader.readAsDataURL(blob)
      })
    }
  }
  await loadReady()
  await fontsReady
  const template = READY.find((item) => item.id === id)
  const plan = planOf(id)
  if (!template || !plan) return null
  const canvas = document.createElement('canvas')
  const wide = 220
  const tall = Math.round((wide * 9) / 16)
  const [width, height] = plan.ratio === '16:9' ? [wide, tall] : plan.ratio === '4:5' ? [Math.round(wide * 0.6), Math.round(wide * 0.75)] : [tall, wide]
  canvas.width = width
  canvas.height = height
  const g = canvas.getContext('2d')
  if (!g) return null
  const size = { width, height }
  g.fillStyle = '#000'
  g.fillRect(0, 0, width, height)
  const time = template.poster
  const showing = plan.items.filter((item) => item.title && time >= item.at && time < item.at + item.to).sort((a, b) => a.lane - b.lane)
  for (const item of showing) {
    const at = time - item.at
    const shown = titleAt(item.title!, at)
    const title = item.mask ? { ...shown, clipMask: { mask: item.mask } } : shown
    const picture = drawTitle(title, size, { time: at, length: item.to })
    const pose = fullPose(item, at)
    const x = title.x * width
    const y = title.y * height
    g.save()
    g.globalAlpha = pose.opacity
    g.translate(x + pose.x * width, y + pose.y * height)
    g.rotate((pose.rotate * Math.PI) / 180)
    g.scale(pose.zoom * pose.scaleX, pose.zoom * pose.scaleY)
    g.drawImage(picture, -x, -y, width, height)
    g.restore()
  }
  return canvas.toDataURL('image/jpeg', 0.72)
}
