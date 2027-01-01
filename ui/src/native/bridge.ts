/**
 * Puente entre la interfaz nativa de After Motion y el motor de Prime Cut.
 * La página solo dibuja el visor; Kotlin llama a `window.AfterMotion` y escucha
 * los avisos por `AfterMotionNative.onEvent`.
 *
 * Órdenes (todas devuelven JSON):
 * - ready()
 * - home() proyectos y plantillas
 * - openTemplate(id) / openProject(id) / newProject(name) / closeProject()
 * - snapshot() pistas, clips, selección, tiempo
 * - play() / pause() / toggle() / seek(seconds)
 * - select(id) / updateText(id, text) / setVolume(id, volume) / setSpeed(id, speed)
 * - split() / removeSelected() / addText()
 * - undo() / redo() / save()
 * - exportVideo(shortSide)
 * - thumbnail(id) / waveform(id)
 * - setPreviewQuality(shortSide)
 */
import { commands } from '../commands'
import { addTitle } from '../additions'
import { exportarMovil } from '../movilExport'
import { loadReady, READY } from '../model/ready'
import { ADJUSTMENT } from '../model/fx'
import { TITLE } from '../model/title'
import { isBase, isGap } from '../model/gaps'
import { length, place } from '../model/timeline'
import type { Clip } from '../model/timeline'
import type { Item } from '../model/connected'
import {
  createProject,
  loadProject,
  openStored,
  refreshProjects,
  saveProject,
  goHome,
  changeClips,
  undo,
  redo,
  useStore,
  player,
  projectCanvas,
} from '../store'
import { thumbnails } from '../media/shared'
import { nativo } from './flag'
import { homeTemplates, openTemplate as openCatalogTemplate, templatePoster } from './templates'
import { setNativePanel } from './panel'
import { importAlightXml } from './alight'
import { adoptFont } from '../media/ownfonts'
import { localDeleteFont, localFontList, localRenameFont, localSaveFont } from '../media/localfonts'
import { platform } from '../platform'
import type { State } from '../store'

export interface NativeClip {
  id: number
  lane: number
  kind: 'video' | 'image' | 'text' | 'audio' | 'effect' | 'shape' | 'graphic' | 'gap'
  name: string
  text: string
  start: number
  duration: number
  mediaId: string
  keys: number[]
  volume: number
  speed: number
}

export interface NativeTrack {
  lane: number
  name: string
  kind: NativeClip['kind']
  clips: NativeClip[]
}

export interface NativeSnapshot {
  screen: 'home' | 'editor'
  projectId: string | null
  project: string | null
  time: number
  duration: number
  playing: boolean
  canUndo: boolean
  canRedo: boolean
  selection: number[]
  width: number
  height: number
  resolution: number
  tracks: NativeTrack[]
  exportProgress: number | null
}

type NativeHost = { onEvent?: (json: string) => void }

const host = (): NativeHost | undefined => (window as unknown as { AfterMotionNative?: NativeHost }).AfterMotionNative

const emit = (event: object): void => {
  try {
    host()?.onEvent?.(JSON.stringify(event))
  } catch (error) {
    console.warn('After Motion: no se pudo avisar a la interfaz', error)
  }
}

const kindOf = (clip: Clip, audioLane: boolean): NativeClip['kind'] => {
  if (isGap(clip) || isBase(clip)) return 'gap'
  if (clip.mediaId === ADJUSTMENT) return 'effect'
  if (clip.title?.shape) return 'shape'
  if (clip.title?.graphic) return 'graphic'
  if (clip.mediaId === TITLE || clip.title) return 'text'
  if (audioLane) return 'audio'
  const media = useStore.getState().media[clip.mediaId]
  if (media?.info.image) return 'image'
  if (media?.info.audioOnly) return 'audio'
  return 'video'
}

const labelOf = (clip: Clip, kind: NativeClip['kind']): string => {
  if (clip.name?.trim()) return clip.name.trim()
  if (clip.title?.text.trim()) return clip.title.text.trim()
  const media = useStore.getState().media[clip.mediaId]
  if (media?.info.name) return media.info.name
  if (kind === 'effect') return clip.filter?.id ?? clip.effects?.[0]?.id ?? 'Effect'
  if (kind === 'gap') return ''
  return kind
}

const keysOf = (clip: Clip): number[] => {
  const times = new Set<number>()
  for (const key of clip.keys ?? []) times.add(Math.max(0, key.at - (clip.title ? 0 : clip.from)))
  return [...times].sort((a, b) => a - b)
}

const trackName = (lane: number, clips: NativeClip[]): string => {
  const named = useStore.getState().tracks[lane]?.name?.trim()
  if (named) return named
  const first = clips.find((clip) => clip.kind !== 'gap' && clip.name)
  if (!first) return lane === 0 ? 'Main' : lane < 0 ? 'Audio' : 'Layer'
  if (first.kind === 'text') return first.text || first.name
  return first.name
}

const toNative = (clip: Clip, lane: number, start: number): NativeClip => {
  const kind = kindOf(clip, lane < 0)
  return {
    id: clip.id,
    lane,
    kind,
    name: labelOf(clip, kind),
    text: clip.title?.text ?? '',
    start,
    duration: length(clip),
    mediaId: clip.mediaId,
    keys: keysOf(clip),
    volume: clip.volume,
    speed: clip.speed ?? 1,
  }
}

export function snapshot(): NativeSnapshot {
  const state = useStore.getState()
  const lanes = new Map<number, NativeClip[]>()
  const put = (lane: number, clip: NativeClip) => {
    if (clip.kind === 'gap') return
    const list = lanes.get(lane) ?? []
    list.push(clip)
    lanes.set(lane, list)
  }
  for (const placed of place(state.clips)) put(0, toNative(placed.clip, 0, placed.start))
  for (const item of state.items as Item[]) put(item.lane, toNative(item, item.lane, item.at))

  const tracks: NativeTrack[] = [...lanes.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([lane, clips]) => {
      const kind = clips[0]?.kind ?? 'video'
      return { lane, name: trackName(lane, clips), kind, clips: clips.sort((a, b) => a.start - b.start) }
    })

  const canvas = projectCanvas(state)
  return {
    screen: state.screen,
    projectId: state.projectId,
    project: state.project,
    time: player.time,
    duration: player.duration,
    playing: player.playing,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    selection: state.selection,
    width: canvas.width,
    height: canvas.height,
    resolution: state.resolution || Math.min(canvas.width, canvas.height),
    tracks,
    exportProgress: state.progress,
  }
}

const bitmapUrl = (bitmap: ImageBitmap): string => {
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 160 / Math.max(bitmap.width, bitmap.height))
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const g = canvas.getContext('2d')
  if (!g) return ''
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.62)
}

async function thumbnail(id: number): Promise<string | null> {
  const state = useStore.getState()
  const clip = state.clips.find((c) => c.id === id) ?? state.items.find((c) => c.id === id)
  if (!clip) return null
  const asset = state.media[clip.mediaId]?.asset
  if (!asset) return null
  if (asset.image) return bitmapUrl(asset.image)
  const frame = thumbnails.get(asset, clip.from)
  return frame ? bitmapUrl(frame) : null
}

function waveform(id: number): number[] {
  const state = useStore.getState()
  const clip = state.clips.find((c) => c.id === id) ?? state.items.find((c) => c.id === id)
  const peaks = clip ? state.media[clip.mediaId]?.peaks : undefined
  if (!peaks || peaks.length === 0) return []
  const bars = 48
  const out: number[] = []
  for (let i = 0; i < bars; i++) {
    const from = Math.floor((i * peaks.length) / bars)
    const to = Math.max(from + 1, Math.floor(((i + 1) * peaks.length) / bars))
    let peak = 0
    for (let j = from; j < to && j < peaks.length; j++) peak = Math.max(peak, peaks[j] ?? 0)
    out.push(peak / 255)
  }
  return out
}

let previewShort = 720

export const previewShortSide = (): number => previewShort

async function home() {
  await refreshProjects()
  await loadReady()
  const state = useStore.getState()
  return {
    projects: state.projects.map((project) => ({
      id: project.id,
      name: project.name,
      duration: project.duration,
      thumbnail: project.thumbnail ?? null,
    })),
    templates: await homeTemplates(),
  }
}

async function openTemplate(id: string): Promise<NativeSnapshot> {
  await openCatalogTemplate(id)
  return snapshot()
}

let exportAbort: AbortController | null = null

async function exportVideo(shortSide: number): Promise<{ uri: string | null }> {
  exportAbort?.abort()
  exportAbort = new AbortController()
  const side = shortSide > 0 ? shortSide : 1080
  const result = await exportarMovil(side, (part) => emit({ type: 'export', progress: part }), exportAbort.signal)
  emit({ type: 'export', progress: 1, uri: result.uri })
  return result
}

function updateText(id: number, text: string): NativeSnapshot {
  changeClips(new Set([id]), (clip) => (clip.title ? { ...clip, title: { ...clip.title, text } } : clip))
  return snapshot()
}

function setVolume(id: number, volume: number): NativeSnapshot {
  const value = Math.max(0, Math.min(2, volume))
  changeClips(new Set([id]), (clip) => ({ ...clip, volume: value }))
  return snapshot()
}

function setSpeed(id: number, speed: number): NativeSnapshot {
  const value = Math.max(0.25, Math.min(4, speed))
  changeClips(new Set([id]), (clip) => ({ ...clip, speed: value }))
  return snapshot()
}

const api = {
  ready: () => ({ ok: true, native: nativo }),
  home,
  snapshot,
  openTemplate,
  templatePoster,
  probeTemplate: async (id: string) => {
    await openCatalogTemplate(id)
    await player.play()
    player.pause()
    const canvas = document.querySelector('canvas')
    const frame = canvas?.toDataURL('image/jpeg', 0.4) ?? ''
    return { ok: frame.length > 100, frame: frame.length, tracks: snapshot().tracks.length }
  },
  openPanel: (section: string) => {
    useStore.setState({ section: section as State['section'] })
    setNativePanel(section)
    return { panel: section }
  },
  closePanel: () => {
    setNativePanel(null)
    return snapshot()
  },
  registerFont: async (name: string, data: string) => {
    try {
      const meta = await localSaveFont(name, data)
      if (meta.status === 'added') await adoptFont({ ...meta, data })
      return meta
    } catch (error) {
      return { status: 'broken', error: error instanceof Error ? error.message : 'broken' }
    }
  },
  listFonts: () => localFontList(),
  renameFont: (id: string, name: string) => localRenameFont(id, name),
  deleteFont: (id: string) => localDeleteFont(id),
  importAlight: async (xml: string) => {
    const imported = importAlightXml(xml)
    await createProject(imported.report.title)
    const id = useStore.getState().projectId
    await loadProject(imported.project, id, imported.report.title)
    return { snapshot: snapshot(), report: imported.report }
  },
  openProject: async (id: string) => {
    await openStored(id)
    return snapshot()
  },
  newProject: async (name: string) => {
    await createProject(name || 'After Motion')
    return snapshot()
  },
  closeProject: async () => {
    await goHome()
    return snapshot()
  },
  play: () => {
    void player.play()
    return snapshot()
  },
  pause: () => {
    player.pause()
    return snapshot()
  },
  toggle: () => {
    player.toggle()
    return snapshot()
  },
  seek: (time: number) => {
    player.seek(time)
    return snapshot()
  },
  select: (id: number) => {
    useStore.setState({ selection: [id] })
    return snapshot()
  },
  updateText,
  setVolume,
  setSpeed,
  split: () => {
    commands.split()
    return snapshot()
  },
  removeSelected: () => {
    commands.deleteSelection()
    return snapshot()
  },
  addText: () => {
    addTitle('title')
    return snapshot()
  },
  undo: () => {
    undo()
    return snapshot()
  },
  redo: () => {
    redo()
    return snapshot()
  },
  save: async () => {
    await saveProject()
    return snapshot()
  },
  exportVideo,
  cancelExport: () => {
    exportAbort?.abort()
    return snapshot()
  },
  thumbnail,
  waveform,
  setPreviewQuality: (shortSide: number) => {
    previewShort = Math.max(240, Math.min(1080, Math.round(shortSide)))
    document.documentElement.dataset.nativePreviewCap = String(previewShort)
    player.refresh()
    return { shortSide: previewShort }
  },
}

export type AfterMotionApi = typeof api

declare global {
  interface Window {
    AfterMotion?: AfterMotionApi
  }
}

/** Arranca el puente y avisa a la interfaz nativa en cada cambio de tiempo o de proyecto. */
export function startNativeBridge(): void {
  window.AfterMotion = api
  let last = ''
  const push = () => {
    const snap = snapshot()
    const key = `${snap.playing}|${snap.selection.join(',')}|${snap.tracks.length}|${snap.projectId}|${snap.canUndo}|${snap.screen}|${snap.exportProgress}`
    if (key === last) {
      emit({ type: 'time', time: snap.time, duration: snap.duration, playing: snap.playing })
      return
    }
    last = key
    emit({ type: 'state', snapshot: snap })
  }
  player.subscribe(push)
  useStore.subscribe(push)
  push()
}
