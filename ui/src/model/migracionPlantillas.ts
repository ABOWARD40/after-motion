/**
 * Las 248 plantillas importadas de After Motion 1.1.0 llevaban ids `mine-0001`…`mine-0248`.
 * Al pasar por la biblioteca propia el mismo id queda como `mi-ne-0001`. Lo que guarda la persona
 * usa otros ids: no se toca.
 */
export const MARCA_SEMBRADA = /^mine-\d{4}$/
export const MARCA_SEMBRADA_BIBLIOTECA = /^mi-ne-\d{4}$/

export const esPlantillaSembrada = (id: string): boolean => MARCA_SEMBRADA.test(id) || MARCA_SEMBRADA_BIBLIOTECA.test(id)

/** Quita de un JSON de biblioteca las plantillas sembradas y deja el resto igual. */
export function sinPlantillasSembradas(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw
  const dato = raw as { proyectos?: unknown }
  if (!Array.isArray(dato.proyectos)) return raw
  return {
    ...dato,
    proyectos: dato.proyectos.filter((item) => {
      if (!item || typeof item !== 'object') return true
      const id = (item as { id?: unknown }).id
      return typeof id !== 'string' || !esPlantillaSembrada(id)
    }),
  }
}
