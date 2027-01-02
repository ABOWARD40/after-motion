/** Qué hace «atrás», sin tocar la ventana: lo usan la app y la prueba. */
export function destinoDeAtras(estado: { exportando: boolean; dialogo: boolean; home: boolean; biblioteca: boolean }): 'nada' | 'dialogo' | 'fondo' | 'biblioteca' | 'portada' {
  if (estado.exportando) return 'nada'
  if (estado.dialogo) return 'dialogo'
  if (estado.home) return 'fondo'
  if (estado.biblioteca) return 'biblioteca'
  return 'portada'
}
