import { useEffect, useRef, useState } from 'react'
import { Inspector } from '../components/Inspector'
import { Library } from '../components/Library'
import { Macros } from '../components/Macros'
import { MovilExport } from '../components/MovilExport'
import { ParaCliente } from '../components/ParaCliente'
import { SettingsDialog, type SectionId } from '../components/SettingsDialog'
import { player, projectCanvas, useStore } from '../store'
import { showMacros } from '../macros'
import { useNativePanel } from './panel'
import './native.css'

const LIBRARY = new Set(['media', 'audio', 'text', 'captions', 'transitions', 'effects', 'animations', 'shapes', 'graphics', 'filters', 'templates', 'materials', 'plugins', 'cameras', 'code'])

/** Visor, o el panel original que pide la hoja nativa. */
export function NativeShell() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const settings = useRef<HTMLDialogElement>(null)
  const screen = useStore((s) => s.screen)
  const projectId = useStore((s) => s.projectId)
  const panel = useNativePanel((s) => s.panel)
  const [section, setSection] = useState<SectionId>('project')
  const ratio = useStore((s) => {
    const size = projectCanvas(s)
    return size.width / Math.max(1, size.height)
  })

  useEffect(() => {
    document.documentElement.dataset.nativePreview = '1'
    if (panel) return
    player.attach(canvas.current)
    return () => {
      player.attach(null)
    }
  }, [screen, panel])

  useEffect(() => {
    if (panel === 'settings' || panel === 'project') {
      setSection(panel === 'project' ? 'project' : 'general')
      settings.current?.showModal()
    }
    if (panel === 'macros') showMacros(true)
  }, [panel])

  if (panel && LIBRARY.has(panel)) {
    return (
      <div className="native-shell native-panel" data-screen={screen}>
        <Library />
      </div>
    )
  }
  if (panel === 'inspector' || panel === 'textstyle' || panel === 'keyframes') {
    return (
      <div className="native-shell native-panel" data-screen={screen}>
        <Inspector />
      </div>
    )
  }
  if (panel === 'macros') {
    return (
      <div className="native-shell native-panel" data-screen={screen}>
        <Macros className="icon" size={17} tip={() => ({})} />
      </div>
    )
  }
  if (panel === 'export') {
    return (
      <div className="native-shell native-panel" data-screen={screen}>
        <MovilExport />
      </div>
    )
  }
  if (panel === 'review') {
    return (
      <div className="native-shell native-panel" data-screen={screen}>
        <ParaCliente destino={{ proyecto: projectId ?? '', nombre: useStore.getState().project ?? 'After Motion' }} />
      </div>
    )
  }
  if (panel === 'settings' || panel === 'project') {
    return (
      <div className="native-shell native-panel" data-screen={screen}>
        <SettingsDialog dialog={settings} section={section} onSection={setSection} />
      </div>
    )
  }

  return (
    <div className="native-shell" data-screen={screen}>
      <canvas ref={canvas} className="native-preview" style={{ aspectRatio: String(ratio) }} />
    </div>
  )
}
