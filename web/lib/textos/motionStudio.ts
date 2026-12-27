/** Motion Studio, el programa de Willksoft que lleva motion graphics a CapCut: su página (/plugin-para-capcut) y su franja en la portada. */
import type { Idioma } from '../i18n'

export const REPO_MOTION_STUDIO = 'https://github.com/Willksoft/motion-studio'
export const webMotionStudio = (lang: Idioma) => `https://motionstudio.willksoft.dev/${lang === 'en' ? 'en' : ''}`

const es = {
  miga: 'Plugin para CapCut',
  metaTitulo: 'Plugin de motion graphics para CapCut en PC',
  metaDescripcion: 'Motion Studio lleva motion graphics a CapCut en PC: textos animados, subtítulos, transiciones y flyers en capas. Gratis para empezar y con MCP para Claude.',
  claves: ['plugin para CapCut', 'CapCut con Claude', 'motion graphics CapCut', 'MCP de CapCut', 'plantillas para CapCut PC', 'textos animados para CapCut', 'editar CapCut con IA'],
  titulo: 'Motion graphics para CapCut en PC',
  entrada: 'Motion Studio añade más de 1.500 animaciones y 300 sonidos a tus proyectos de CapCut. Pones tu texto, tus fotos y tu marca, y lo sigues editando allí.',
  descargar: 'Descargar Motion Studio',
  github: 'Ver en GitHub',
  altMuestra: 'Textos animados, títulos con brillo, subtítulos y plantillas de Motion Studio para CapCut.',
  queTrae: 'Tu próximo video ya está animado',
  puntos: ['Versión gratis, sin marca de agua', 'En capas que cambias en CapCut', 'Horizontal, vertical o cuadrado'],
  apartados: [
    { titulo: 'Textos y subtítulos', texto: 'Frases que brillan, se rompen o se escriben solas, y subtítulos que siguen tu voz.' },
    { titulo: 'Redes, chats y avisos', texto: 'Perfiles, conversaciones, notificaciones y reproductores con tu foto, tus textos y tus cifras.' },
    { titulo: 'Transiciones y efectos', texto: 'Se colocan solos en el corte, con su sonido puesto.' },
    { titulo: 'Tu marca', texto: 'Intros, cierres, iconos que se dibujan, contadores, mapas y gráficas con tus colores.' },
  ],
  iaTitulo: 'CapCut con Claude y otras IA',
  iaTexto: 'Dile qué necesitas y lo crea en CapCut: un flyer, un reel con tus fotos o subtítulos para tu grabación. Se conecta por MCP con Claude, Cursor, Codex, Gemini y VS Code.',
  iaBoton: 'Ver lo que hace con tu IA',
  altIa: 'Una IA crea en CapCut un flyer en tres formatos, anima un diseño de Photoshop, pone subtítulos y monta un reel.',
  ejemplos: 'Hecho en CapCut',
  ejemplosTexto: 'Cambia las fotos, el texto y los colores.',
  clips: { subtitulos: 'Subtítulos de reel', flyer: 'Flyer animado', montaje: 'Montaje en cuadrícula', rampas: 'Rampas de velocidad' },
  dudas: 'Preguntas',
  preguntas: [
    { p: '¿Qué es Motion Studio?', r: 'Un programa de Willksoft, la misma casa de Prime Cut Pro, que añade motion graphics a tus proyectos de CapCut de escritorio.' },
    { p: '¿Es un plugin oficial de CapCut?', r: 'No. Es un programa aparte: eliges una animación, la ajustas y se añade a tu proyecto de CapCut con un botón.' },
    { p: '¿Es gratis?', r: 'Tiene una versión gratis con más de 300 elementos y sonidos, sin marca de agua. Pro abre la biblioteca entera, en un solo pago o al mes.' },
    { p: '¿Puedo usar Claude con CapCut?', r: 'Sí. Motion Studio trae un servidor MCP y una skill: le pides el video a Claude y lo crea en CapCut en capas que puedes cambiar.' },
    { p: '¿Dónde funciona?', r: 'En Windows 10 y 11 con CapCut de escritorio, y en Mac con chip Apple, en beta. En el celular no funciona.' },
    { p: '¿Motion Studio o Prime Cut Pro?', r: 'Motion Studio, si ya editas en CapCut. Prime Cut Pro, si quieres un editor completo con motion graphics, gratis y sin depender de otro programa.' },
  ],
  bandaTitulo: '¿Prefieres todo en un solo programa?',
  bandaTexto: 'Prime Cut Pro es gratis y trae 940 piezas animadas.',
  portadaTitulo: '¿Editas en CapCut?',
  portadaTexto: 'Motion Studio, nuestro plugin para CapCut, le suma textos animados, subtítulos, transiciones y flyers. Y si se lo pides a Claude, lo crea por ti.',
  portadaBoton: 'Conocer Motion Studio',
}

const en: typeof es = {
  miga: 'CapCut plugin',
  metaTitulo: 'CapCut plugin for motion graphics and AI',
  metaDescripcion: 'Motion Studio brings motion graphics to CapCut on PC: animated text, captions, transitions, and flyers in layers. Free to start, with an MCP server for Claude.',
  claves: ['CapCut plugin', 'CapCut MCP', 'CapCut Claude', 'CapCut motion graphics', 'CapCut plugin for Claude', 'CapCut MCP server', 'CapCut templates for PC', 'CapCut Claude skill'],
  titulo: 'A CapCut plugin for motion graphics',
  entrada: 'Motion Studio adds more than 1,500 animations and 300 sounds to your CapCut projects on PC. Add your text, photos, and brand, then keep editing there.',
  descargar: 'Download Motion Studio',
  github: 'View on GitHub',
  altMuestra: 'Animated text, glowing titles, captions, and templates from Motion Studio for CapCut.',
  queTrae: 'Your next video is already animated',
  puntos: ['Free version, no watermark', 'In layers you change in CapCut', 'Landscape, vertical, or square'],
  apartados: [
    { titulo: 'Text and captions', texto: 'Phrases that glow, break apart, or type themselves, and captions that follow your voice.' },
    { titulo: 'Social, chats, and alerts', texto: 'Profiles, conversations, notifications, and players with your photo, your words, and your numbers.' },
    { titulo: 'Transitions and effects', texto: 'They land right on the cut, with their sound in place.' },
    { titulo: 'Your brand', texto: 'Intros, outros, icons that draw themselves, counters, maps, and charts in your colors.' },
  ],
  iaTitulo: 'CapCut with Claude and other AIs',
  iaTexto: 'Say what you need and it builds it in CapCut: a flyer, a reel with your photos, or captions for your recording. It connects over MCP with Claude, Cursor, Codex, Gemini, and VS Code.',
  iaBoton: 'See what it does with your AI',
  altIa: 'An AI builds a flyer in three sizes in CapCut, animates a Photoshop design, adds captions, and puts a reel together.',
  ejemplos: 'Made in CapCut',
  ejemplosTexto: 'Change the photos, the text, and the colors.',
  clips: { subtitulos: 'Reel captions', flyer: 'Animated flyer', montaje: 'Grid montage', rampas: 'Speed ramps' },
  dudas: 'Questions',
  preguntas: [
    { p: 'What is Motion Studio?', r: 'A program by Willksoft, the makers of Prime Cut Pro, that adds motion graphics to your CapCut desktop projects.' },
    { p: 'Is it an official CapCut plugin?', r: 'No. It is a separate program: you pick an animation, adjust it, and add it to your CapCut project with one button.' },
    { p: 'Is it free?', r: 'There is a free version with more than 300 elements and sounds and no watermark. Pro opens the whole library, as a one-time payment or monthly.' },
    { p: 'Can I use Claude with CapCut?', r: 'Yes. Motion Studio comes with an MCP server and a skill: ask Claude for the video and it builds it in CapCut, in layers you can change.' },
    { p: 'Where does it work?', r: 'On Windows 10 and 11 with CapCut desktop, and on Macs with an Apple chip, in beta. It does not work on phones.' },
    { p: 'Motion Studio or Prime Cut Pro?', r: 'Motion Studio if you already edit in CapCut. Prime Cut Pro if you want a complete editor with motion graphics, free and without depending on another program.' },
  ],
  bandaTitulo: 'Want it all in one program?',
  bandaTexto: 'Prime Cut Pro is free and comes with 940 animated pieces.',
  portadaTitulo: 'Do you edit in CapCut?',
  portadaTexto: 'Motion Studio, our plugin for CapCut, adds animated text, captions, transitions, and flyers. Ask Claude and it builds them for you.',
  portadaBoton: 'Meet Motion Studio',
}

export const motionStudio: Record<Idioma, typeof es> = { es, en }
