# Spaces and Google Drive sync

Upstream Prime Cut 1.10 added Spaces: a home board of projects and folders, team spaces, and shared projects stored in the owner's Google Drive.

## How it works

- Sign-in is Google, in the system browser. There is no separate After Motion account.
- A shared project lives in the Drive of the person who shares it. The app only sees files it created or that the user picks.
- One person edits at a time. Changes upload by themselves. If two copies collide, both versions are kept.
- Client review sends a link. The client watches, comments, and approves in a browser.
- The merge rules are in `ui/src/model/nube.ts`: each field keeps who wrote it and when, and the later stamp wins.

## Android and Windows

The desktop app talks to Drive through the Windows host (`MainWindow.Cloud.cs` and `ui/src/nubeApi.ts`). The current Android wrapper does not include that Google sign-in host. Projects on the phone stay in the app's own storage (`ui/src/movilDatos.ts`).

So Spaces can sync a project between two Windows copies that share the same Drive folder. It cannot yet sync Android and Windows until the phone gets the same Google Drive host, or the project file is copied by hand.

Phase 1 does not add a new account system. The original Spaces code stays in the engine for a later native screen.

## Where templates come from

Ready templates are not downloaded from a template server. Built-in projects live in `ui/src/model/ready.ts`. Instagram recreations are local JSON under `ui/src/model/instagram/` and load on demand from the app bundle. Sample photos ship in the web assets.

Catalog fonts are the exception: the first time a Fontsource face is used, the engine fetches it from `api.fontsource.org` and `cdn.jsdelivr.net`, then keeps it on the device. After that first download the face works offline. Templates that only use bundled faces do not need the network.
