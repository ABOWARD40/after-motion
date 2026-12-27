# Motion graphics with Prime Cut Pro from the cloud

Here you build the project layer by layer and hand over a `.primecut` file. The person opens it in Prime Cut Pro (free, https://primecutpro.app), watches it, adjusts it and exports it. You cannot see the picture: measure, use generous timing and double-check the numbers. Tool, parameter and value names are Spanish: they are the API.

## Route

1. Only ask about what changes the result: format (16:9, 9:16, 1:1, 4:5), length, texts and colors. Decide the rest yourself.
2. Look at `primecut_plantillas`. If one is close, use `primecut_desde_plantilla` and change texts and colors. If not, `primecut_nuevo`.
3. Search `primecut_catalogo` before naming a piece, shape, font or effect (try Spanish words too). For each piece you use, `primecut_pieza` tells what each text is and the order of its colors.
4. Build with `primecut_capas`, one scene at a time. Send a long list first with `"probar": true` (dry run).
5. Check with `primecut_ver`: nothing overlaps, every text stays long enough to read and there are no gaps.
6. Give the person the `descarga` link. It lasts 7 days after the last change.

## Units

- `en` (start), `hasta` (end) and the `en` of each keyframe: seconds of the video, not of the layer.
- `x`, `y`: the **center** of the layer, 0 to 1 of the width and height.
- `ancho`, `alto` of a shape and `letra` of a text: fraction of the frame **height**. Full width is 1.778 in 16:9, 0.5625 in 9:16, 1 in 1:1 and 0.8 in 4:5.
- The first layer in the list is at the bottom.

## Working example

`primecut_nuevo` with `{"nombre":"Hello","formato":"16:9","segundos":4}` and then `primecut_capas`:

```json
{
  "proyecto": "the code returned by primecut_nuevo",
  "capas": [
    {"tipo":"forma","nombre":"Background","forma":"rect","en":0,"hasta":4,"pista":"principal","ancho":1.778,"alto":1,"x":0.5,"y":0.5,"color":"#ffffff"},
    {"tipo":"forma","nombre":"Card","forma":"rect","en":0.3,"hasta":4,"ancho":0.9,"alto":0.42,"x":0.5,"y":0.5,"color":"#0e1c38","esquinas":0.25,"claves":[{"en":0.3,"escala":0.8,"opacidad":0},{"en":0.9,"escala":1,"opacidad":1}],"curva":"frena"},
    {"tipo":"texto","nombre":"Title","texto":"Hello","en":0.6,"hasta":4,"letra":0.14,"x":0.5,"y":0.5,"color":"#ffffff","peso":700,"claves":[{"en":0.6,"y":0.57,"opacidad":0},{"en":1.2,"y":0.5,"opacidad":1}],"curva":"frena"}
  ]
}
```

To change a layer: `{"editar":"Title","texto":"Goodbye"}`. To remove it, `primecut_quitar`.

## Make it look good

- Scenes of 2.5 to 4 s; entrances of 0.5 to 0.7 s that ease out; exits of 0.3 s.
- 0.25 s per word with the text still, and never less than 1.2 s.
- At most three things moving at once, staggered 0.1 to 0.2 s.
- Texts within 0.08 to 0.92 of the width and 0.1 to 0.9 of the height. In vertical, keep the bottom 15% free.
- One big title per scene, air around it and two or three colors in the whole video.

More detail: `capas` (every property), `estandares` (timing and composition), `tecnicas` (recipes) and `piezas` (what there is, by family).

## What is not done from here

Seeing the picture, exporting, using photos, videos or sounds from the computer, recreating a reference video and driving the open window. All of that comes with the MCP included in the app: https://primecutpro.app/en/connect
