/** El botón o el gesto «atrás» de Android: cierra lo último que se abrió y, sin nada abierto, vuelve al inicio o sale. */
import { showLibrary, useLibraryPanel } from './layout'
import { minimizar, pintarBarras } from './movil'
import { goHome, useStore } from './store'
import { useTheme } from './theme'
import { destinoDeAtras } from './movilAtrasDestino'

/** Mientras se exporta, «atrás» no cierra nada: un toque sin querer tiraría el trabajo. */
export const exportando = { ahora: false }

function atras(): void {
  const destino = destinoDeAtras({
    exportando: exportando.ahora,
    dialogo: Boolean(document.querySelector('dialog[open]')),
    home: useStore.getState().screen === 'home',
    biblioteca: !useLibraryPanel.getState().closed,
  })
  if (destino === 'nada') return
  if (destino === 'dialogo') return [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1)?.close()
  if (destino === 'fondo') return minimizar()
  if (destino === 'biblioteca') return showLibrary(false)
  void goHome()
}

/** Al abrir la app: el botón «atrás» y las barras del teléfono quedan en manos de la interfaz. */
export function empezarEnTelefono(): void {
  window.addEventListener('primecut:atras', atras)
  pintarBarras(useTheme.getState().dark)
  useTheme.subscribe((ahora, antes) => {
    if (ahora.dark !== antes.dark) pintarBarras(ahora.dark)
  })
}
