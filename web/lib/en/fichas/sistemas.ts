/** English pages for Prime Cut Pro on Mac and on Linux (joined in lib/en/contenido.ts). What is still missing there: mac/README.en.md. */
import type { Funcion } from '../../contenido'

export const sistemas: Funcion[] = [
  {
    slug: 'editor-de-video-para-mac',
    nombre: 'Video editor for Mac',
    titulo: 'Motion graphics and editing on your Mac',
    resumen: 'Prime Cut Pro also runs on Mac, in beta: 940 animated pieces, 59 templates, automatic subtitles, and export up to 4K. Free, no account, and no watermark.',
    seoTitulo: 'Free video editor for Mac, no watermark',
    seoDescripcion: 'Free video editor for Mac, Apple Silicon or Intel: motion graphics, templates, automatic subtitles, and 4K export. No account and no watermark.',
    claves: ['free video editor for Mac', 'free video editor for Mac without watermark', 'free video editor for MacBook', 'motion graphics software for Mac', 'free motion graphics software for Mac', 'open source video editor for Mac'],
    alt: 'The Prime Cut Pro editor with the viewer, the properties panel, and the layered timeline.',
    oscura: true,
    tema: true,
    puntos: ['For Apple Silicon (M1 and later) and Intel', 'No account and no watermark', 'Updates itself'],
    apartados: [
      { titulo: 'The same app', texto: 'The same editor as on Windows: layers, keyframes, animated text, 3D, transitions, and effects. Your projects open on both.' },
      { titulo: 'Templates and pieces', texto: '940 animated pieces and 59 templates for ads, intros, reels, and titles. Change the text, colors, photos, and logo.' },
      { titulo: 'Subtitles on your Mac', texto: 'It listens to your video and writes the subtitles on your own computer, with styles ready for social media.' },
      { titulo: 'How to install it', texto: 'Download the .dmg for your processor, drag it to Applications, and open it. The first time, allow it in System Settings → Privacy & Security.' },
    ],
    preguntas: [
      { p: 'Is there a free video editor for Mac without a watermark?', r: 'Yes. Prime Cut Pro is free, adds no watermark, and asks for no account. On Mac it is in beta.' },
      { p: 'Does it work on a MacBook Air or Pro with M1, M2, M3, or M4?', r: 'Yes, there is a package for Apple Silicon and another for Intel Macs.' },
      { p: 'Can I make motion graphics on a Mac for free?', r: 'Yes. You get animated pieces, templates, keyframes with curves, 3D cameras, masks, and animated text.' },
      { p: 'Do Windows projects open on Mac?', r: 'Yes. The project format, .primecut, is the same.' },
      { p: 'Does it need internet?', r: 'Not for editing and exporting: everything happens on your Mac.' },
    ],
  },
  {
    slug: 'editor-de-video-para-linux',
    nombre: 'Video editor for Linux',
    titulo: 'Motion graphics on Linux, made easy',
    resumen: 'Prime Cut Pro also runs on Linux, in beta: animated pieces, templates, automatic subtitles, and a layered timeline. Free, open source, and no watermark.',
    seoTitulo: 'Free video editor for Linux, with motion graphics',
    seoDescripcion: 'Free, open-source video editor for Linux: motion graphics, templates, and automatic subtitles. AppImage and .deb for Ubuntu, Mint, and Debian.',
    claves: ['video editor for Linux', 'free video editor for Linux', 'video editor for Ubuntu', 'video editor for Linux Mint', 'motion graphics software for Linux', 'After Effects alternative Linux', 'video editor for Linux like CapCut', 'open source video editor'],
    alt: 'Animated pieces in Prime Cut Pro: pick one, change its text and colors, and it lands on the timeline.',
    oscura: true,
    tema: true,
    puntos: ['AppImage and .deb, for x64 and ARM64', 'Open source, MIT license', 'No account and no watermark'],
    apartados: [
      { titulo: 'Real motion graphics', texto: '940 animated pieces, 59 templates, keyframes with curves, 3D cameras, masks, and animated text, without depending on After Effects.' },
      { titulo: 'Automatic subtitles', texto: 'It listens to the video and writes the subtitles on your computer, without uploading it anywhere.' },
      { titulo: 'On Ubuntu, Debian, Mint, and Pop!_OS', texto: 'Download the .deb and install it with apt: it also brings FFmpeg and the rest of what it needs.' },
      { titulo: 'On Fedora, Arch, and others', texto: 'Use the AppImage: make it executable and open it. It needs ffmpeg and zenity installed.' },
    ],
    preguntas: [
      { p: 'What is a good free video editor for Linux?', r: 'If you make ads, intros, reels, or animated text, try Prime Cut Pro: it is free, open source, and its pieces come already animated. On Linux it is in beta.' },
      { p: 'Is there a video editor for Linux like CapCut?', r: 'Prime Cut Pro has templates, automatic subtitles, transitions, and effects for social media, and it exports vertical video with no watermark and no account.' },
      { p: 'What can I use on Linux instead of After Effects?', r: 'Prime Cut Pro does the same kind of work: layers, curves, motion paths, 3D cameras, masks, and text animators. It does not open .aep projects.' },
      { p: 'Which distributions does it work on?', r: 'The .deb is for Ubuntu, Debian, Linux Mint, and Pop!_OS. The AppImage works on almost any other.' },
      { p: 'How do I update it on Linux?', r: 'Download the new package. Your projects are kept.' },
    ],
  },
]
