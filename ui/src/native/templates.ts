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
  group: 'recreations' | 'ready'
}

const planOf = (id: string): MotionPlan | null => {
  const template = READY.find((item) => item.id === id)
  return template ? template.plan([]) : null
}

export async function homeTemplates(): Promise<HomeTemplate[]> {
  await loadReady()
  return READY.map((template) => {
    const plan = template.plan([])
    return {
      id: template.id,
      name: template.name,
      note: template.note,
      ratio: plan.ratio,
      seconds: plan.seconds,
      pieces: plan.items.length,
      group: /^(ig|rv)-/.test(template.id) ? 'recreations' : 'ready',
    }
  })
}

export async function openTemplate(id: string): Promise<void> {
  await loadReady()
  const template = READY.find((item) => item.id === id)
  if (!template) throw new Error('Template not found')
  if (template.file) await openTemplateFile(template.name, template.file)
  else await openReady(template.name, template.plan)
  useStore.setState({ screen: 'editor' })
  player.seek(Math.min(template.poster, Math.max(0, player.duration - 0.05)))
}

/** Misma pintura que la ficha de la portada original, en el segundo del cartel. */
export async function templatePoster(id: string): Promise<string | null> {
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
