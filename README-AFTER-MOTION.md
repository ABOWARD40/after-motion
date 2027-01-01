# After Motion

*Español · [English](README-AFTER-MOTION.en.md)*

Editor de motion graphics y video para Android, en vertical, con la interfaz en árabe de entrada y también en inglés. El motor de dibujo es el de Prime Cut Pro.

## Qué hace

- Portada con las mismas 59 plantillas listas que Prime Cut: 26 recreaciones de Instagram, 1 de RealtorVideo y 32 proyectos propios.
- Editor con vista previa, línea de tiempo, texto, medios, audio, efectos, transiciones, subtítulos, gráficos, fotogramas clave, macros, revisión del cliente, ajustes del proyecto y exportación.
- El catálogo de gráficos tiene 1020 piezas, con categorías, búsqueda y carga por tramos.
- Importa proyectos de Alight Motion (XML y `.amproj`) y enseña lo que no se pudo convertir.
- Letras árabes incluidas. En Ajustes → Letras se pueden añadir TTF, OTF o un ZIP, ver una muestra en árabe, renombrar y borrar.
- ثمانية no va dentro de la app: su licencia no permite redistribuir los archivos. Ajustes abre la página oficial y luego se importa el archivo descargado.
- Ajustes → IA: Gemini, DeepSeek, Groq, OpenRouter, Mistral, Cloudflare, OpenAI o un proveedor propio. La clave se guarda cifrada con Android Keystore.
- Fuentes y complementos en `Documents/AfterMotion`. Tras reinstalar, la app pide esa carpeta una vez y los restaura.

## Créditos

- Prime Cut Pro, licencia MIT.
- El formato de importación de Alight Motion sigue el trabajo de AbsentMotion, licencia Apache-2.0. Ver `NOTICE` y `third_party/absentmotion/`.
- Cairo, Tajawal, Noto Sans Arabic, Noto Naskh Arabic, Amiri e IBM Plex Sans Arabic: SIL Open Font License.
- ثمانية: uso libre según su licencia, sin redistribuir los archivos. Origen oficial: https://font.thmanyah.com/

## Límites conocidos

- Spaces y la revisión del cliente en Drive necesitan un cliente OAuth de Google (id y SHA-1 de la firma) y, para publicar la app, la verificación de Google. El código público de Prime Cut no trae ese cliente. Hasta tenerlo, los proyectos se quedan en el teléfono.
- El agente de escritorio usa Node y el harness. En el teléfono, la traducción y los ajustes de IA funcionan con el proveedor configurado; el harness completo no corre dentro de la app.
- Transcribir voz sigue dependiendo del motor del anfitrión. Sin él, se puede escribir el subtítulo a mano.
