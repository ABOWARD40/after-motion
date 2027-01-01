import { useEffect, useRef } from 'react'
import { Library } from '../components/Library'
import { player, projectCanvas, useStore } from '../store'
import { useNativePanel } from './panel'
import './native.css'

/** Visor, o el panel original cuando la hoja nativa lo pide. */
export function NativeShell() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const screen = useStore((s) => s.screen)
  const panel = useNativePanel((s) => s.panel)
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

  if (panel) {
    return (
      <div className="native-shell native-panel" data-screen={screen}>
        <Library />
      </div>
    )
  }

  return (
    <div className="native-shell" data-screen={screen}>
      <canvas ref={canvas} className="native-preview" style={{ aspectRatio: String(ratio) }} />
    </div>
  )
}
