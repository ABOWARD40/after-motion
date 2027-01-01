/**
 * En el teléfono, con el teclado abierto, la vista previa sigue a la vista y el campo con el cursor
 * se desplaza dentro de su hoja para no quedar debajo del teclado.
 */
export function vigilarTeclado(): void {
  const vista = window.visualViewport
  if (!vista) return

  const ajustar = () => {
    const tapado = window.innerHeight - vista.height - vista.offsetTop
    const abierto = tapado > 80
    document.documentElement.classList.toggle('teclado', abierto)
    document.documentElement.style.setProperty('--teclado', abierto ? `${Math.round(tapado)}px` : '0px')
    const activo = document.activeElement
    if (!abierto || !(activo instanceof HTMLElement)) return
    if (activo.matches('textarea, input, [contenteditable="true"]')) {
      activo.scrollIntoView({ block: 'center', inline: 'nearest' })
    }
  }

  vista.addEventListener('resize', ajustar)
  vista.addEventListener('scroll', ajustar)
  document.addEventListener('focusin', ajustar)
  document.addEventListener('focusout', () => window.setTimeout(ajustar, 50))
}
