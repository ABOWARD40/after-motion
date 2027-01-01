# After Motion bridge

The Android UI is native. The Prime Cut engine stays in a WebView and only draws the preview.

Kotlin calls `window.AfterMotion.<method>(...)`. The engine pushes events through `AfterMotionNative.onEvent(json)`.

## Commands

| Method | Result |
|---|---|
| `ready()` | `{ ok, native }` |
| `home()` | `{ projects, templates }` — the same 59 ready templates as the original home, recreations first |
| `openPanel(section)` / `closePanel()` | opens an original editor panel in the native sheet |
| `importAlight(xml)` | imports an Alight Motion scene and returns an import report |
| `registerFont(name, data)` | registers a downloaded font for offline use |
| `openTemplate(id)` | snapshot; opens the ready template in the timeline editor |
| `templatePoster(id)` | JPEG data URL of the template card, same poster frame as the original home |
| `openProject(id)` | snapshot |
| `newProject(name)` | snapshot |
| `closeProject()` | snapshot |
| `snapshot()` | project, time, tracks, clips, selection |
| `play()` `pause()` `toggle()` `seek(seconds)` | snapshot |
| `select(id)` | snapshot |
| `updateText(id, text)` | snapshot |
| `setVolume(id, volume)` `setSpeed(id, speed)` | snapshot |
| `split()` `removeSelected()` `addText()` | snapshot |
| `undo()` `redo()` `save()` | snapshot |
| `exportVideo(shortSide)` | `{ uri }` |
| `thumbnail(id)` | JPEG data URL or null |
| `waveform(id)` | peak bars 0..1 |
| `setPreviewQuality(shortSide)` | preview long-side cap while editing |

## Snapshot clip

Each clip has `id`, `lane`, `kind`, `name`, `text`, `start`, `duration`, `keys`, `volume`, `speed`.

Empty tracks are omitted. Track names come from the clip content, not `Track 7`.

## Events

- `{ type: "state", snapshot }`
- `{ type: "time", time, duration, playing }`
- `{ type: "export", progress, uri? }`

Export stays at full project quality. Preview while editing is capped (default 720 on the long side).
