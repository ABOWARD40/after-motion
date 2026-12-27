/** Lo pesado del MCP en la nube, en un archivo aparte: worker.ts lo carga solo cuando hay un encargo. */
import guias from 'virtual:guias'
import muestras from 'virtual:muestras'
import { usarMuestras } from '../layers-vocabulary.ts'
import { ejecutar as hacer, lista, type Encargo, type Hecho } from './ordenes.ts'

// En la nube no está la carpeta de fotos de ejemplo: van sus nombres, que es lo que guarda el proyecto.
usarMuestras(muestras)

export { lista }
export const ejecutar = (encargo: Encargo): Hecho => hacer(encargo, guias)
