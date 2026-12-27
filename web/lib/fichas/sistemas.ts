/** Las páginas de Prime Cut Pro para Mac y para Linux (las une lib/contenido.ts). Lo que aún falta allí está en mac/LEEME.md. */
import type { Funcion } from '../contenido'

export const sistemas: Funcion[] = [
  {
    slug: 'editor-de-video-para-mac',
    nombre: 'Editor de video para Mac',
    titulo: 'Motion graphics y montaje en tu Mac',
    resumen: 'Prime Cut Pro también es para Mac, en beta: 940 piezas animadas, 59 plantillas, subtítulos automáticos y exportación hasta 4K. Gratis, sin cuenta y sin marca de agua.',
    seoTitulo: 'Editor de video gratis para Mac, sin marca de agua',
    seoDescripcion: 'Editor de video gratis para Mac con Apple Silicon o Intel: motion graphics, plantillas, subtítulos automáticos y 4K. Sin cuenta y sin marca de agua.',
    claves: ['editor de video gratis para Mac', 'editor de video para Mac sin marca de agua', 'editor de video para MacBook', 'motion graphics para Mac', 'editor de video Mac gratis en español', 'programa para editar videos en Mac'],
    alt: 'El editor de Prime Cut Pro con el visor, el panel de propiedades y el timeline por capas.',
    oscura: true,
    tema: true,
    puntos: ['Para Apple Silicon (M1 y posteriores) e Intel', 'Sin cuenta, sin marca de agua y en español', 'Se actualiza sola'],
    apartados: [
      { titulo: 'La misma aplicación', texto: 'El mismo editor que en Windows: capas, fotogramas clave, texto animado, 3D, transiciones y efectos. Tus proyectos se abren en los dos.' },
      { titulo: 'Plantillas y piezas', texto: '940 piezas animadas y 59 plantillas para anuncios, intros, reels y títulos. Cambias el texto, los colores, las fotos y el logo.' },
      { titulo: 'Subtítulos en tu Mac', texto: 'Escucha tu video y escribe los subtítulos en tu propio equipo, con estilos listos para redes.' },
      { titulo: 'Cómo se instala', texto: 'Baja el .dmg de tu procesador, arrástralo a Aplicaciones y ábrelo. La primera vez, permítelo en Ajustes del Sistema → Privacidad y seguridad.' },
    ],
    preguntas: [
      { p: '¿Hay un editor de video gratis para Mac sin marca de agua?', r: 'Sí. Prime Cut Pro es gratis, no pone marca de agua y no pide cuenta. En Mac está en beta.' },
      { p: '¿Funciona en un MacBook Air o Pro con M1, M2, M3 o M4?', r: 'Sí, hay un paquete para Apple Silicon y otro para los Mac con Intel.' },
      { p: '¿Se pueden hacer motion graphics en Mac gratis?', r: 'Sí. Tienes piezas animadas, plantillas, fotogramas clave con curvas, cámaras 3D, máscaras y texto animado.' },
      { p: '¿Está en español?', r: 'Sí, en español y en inglés.' },
      { p: '¿Los proyectos de Windows se abren en Mac?', r: 'Sí. Es el mismo formato de proyecto, .primecut.' },
    ],
  },
  {
    slug: 'editor-de-video-para-linux',
    nombre: 'Editor de video para Linux',
    titulo: 'Motion graphics en Linux, por fin fáciles',
    resumen: 'Prime Cut Pro también es para Linux, en beta: piezas animadas, plantillas, subtítulos automáticos y un timeline por capas. Gratis, de código abierto y sin marca de agua.',
    seoTitulo: 'Editor de video gratis para Linux con motion graphics',
    seoDescripcion: 'Editor de video gratis y de código abierto para Linux: motion graphics, plantillas y subtítulos automáticos. AppImage y .deb para Ubuntu, Mint y Debian.',
    claves: ['editor de video para Linux', 'editor de video para Ubuntu', 'editor de video para Linux Mint', 'motion graphics Linux', 'editor de video AppImage', 'editor de video de código abierto', 'alternativa a After Effects para Linux', 'editor de video para Linux como CapCut'],
    alt: 'Piezas animadas de Prime Cut Pro: se elige una, se cambian sus textos y colores, y queda en el timeline.',
    oscura: true,
    tema: true,
    puntos: ['AppImage y .deb, en x64 y ARM64', 'Código abierto, con licencia MIT', 'Sin cuenta y sin marca de agua'],
    apartados: [
      { titulo: 'Motion graphics de verdad', texto: '940 piezas animadas, 59 plantillas, fotogramas clave con curvas, cámaras 3D, máscaras y texto animado, sin depender de After Effects.' },
      { titulo: 'Subtítulos automáticos', texto: 'Escucha el video y escribe los subtítulos en tu equipo, sin subirlo a ningún sitio.' },
      { titulo: 'En Ubuntu, Debian, Mint y Pop!_OS', texto: 'Baja el .deb e instálalo con apt: trae también FFmpeg y lo demás que necesita.' },
      { titulo: 'En Fedora, Arch y otras', texto: 'Usa el AppImage: dale permiso de ejecución y ábrelo. Necesita ffmpeg y zenity instalados.' },
    ],
    preguntas: [
      { p: '¿Cuál es un buen editor de video gratis para Linux?', r: 'Si haces anuncios, intros, reels o texto animado, prueba Prime Cut Pro: es gratis, de código abierto y trae las piezas ya animadas. En Linux está en beta.' },
      { p: '¿Hay un editor de video para Linux como CapCut?', r: 'Prime Cut Pro tiene plantillas, subtítulos automáticos, transiciones y efectos para redes, y exporta en vertical, sin marca de agua ni cuenta.' },
      { p: '¿Qué puedo usar en Linux en vez de After Effects?', r: 'Prime Cut Pro hace el mismo tipo de trabajo: capas, curvas, trayectorias, cámaras 3D, máscaras y animadores de texto. No abre proyectos .aep.' },
      { p: '¿En qué distribuciones funciona?', r: 'El .deb es para Ubuntu, Debian, Linux Mint y Pop!_OS. El AppImage sirve en casi cualquier otra.' },
      { p: '¿Cómo se actualiza en Linux?', r: 'Descargas el paquete nuevo. Tus proyectos se conservan.' },
    ],
  },
]
