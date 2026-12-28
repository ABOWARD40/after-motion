/** El botón o el gesto «atrás» de Android: cierra lo último que se abrió y, sin nada abierto, vuelve al inicio o sale. */
import { showLibrary, useLibraryPanel } from './layout'
import { minimizar } from './movil'
import { goHome, useStore } from './store'

/** Mientras se exporta, «atrás» no cierra nada: un toque sin querer tiraría el trabajo. */
export const exportando = { ahora: false }

function atras(): void {
  if (exportando.ahora) return
  const dialogo = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1)
  if (dialogo) return dialogo.close()
  if (useStore.getState().screen === 'home') return minimizar()
  if (!useLibraryPanel.getState().closed) return showLibrary(false)
  void goHome()
}

export const escucharAtras = (): void => window.addEventListener('primecut:atras', atras)
