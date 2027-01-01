import { useEffect, useRef } from 'react'
import { player, projectCanvas, useStore } from '../store'
import './native.css'

/** Solo el visor: la interfaz la pinta Android. El lienzo no se desplaza. */
export function NativeShell() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const screen = useStore((s) => s.screen)
  const ratio = useStore((s) => {
    const size = projectCanvas(s)
    return size.width / Math.max(1, size.height)
  })

  useEffect(() => {
    document.documentElement.dataset.nativePreview = '1'
    player.attach(canvas.current)
    return () => {
      delete document.documentElement.dataset.nativePreview
      player.attach(null)
    }
  }, [screen])

  return (
    <div className="native-shell" data-screen={screen}>
      <canvas ref={canvas} className="native-preview" style={{ aspectRatio: String(ratio) }} />
    </div>
  )
}
