import { useEffect, useSyncExternalStore } from 'react'
import { loadReady, onReadyChange, readyVersion } from './model/ready'

/**
 * Pide las recreaciones (llegan aparte) y vuelve a pintar cuando están. Lo usa todo lo que enseña
 * los proyectos listos o cosas sacadas de ellos: si no, ese panel se quedaría sin ellas.
 */
export function useReady(): number {
  useEffect(() => {
    // Las recreaciones y el catálogo llegan después del primer dibujo, para no cargar el arranque.
    const id = window.setTimeout(() => {
      void loadReady().catch(() => undefined)
    }, 400)
    return () => window.clearTimeout(id)
  }, [])
  return useSyncExternalStore(onReadyChange, readyVersion)
}
