# Spaces and Google Drive sync

Upstream Prime Cut 1.10 added Spaces: a home board of projects and folders, team spaces, and shared projects stored in the owner's Google Drive.

## How it works

- Sign-in is Google, in the system browser. There is no separate After Motion account.
- A shared project lives in the Drive of the person who shares it. The app only sees files it created or that the user picks.
- One person edits at a time. Changes upload by themselves. If two copies collide, both versions are kept.
- Client review sends a link. The client watches, comments, and approves in a browser.
- The merge rules are in `ui/src/model/nube.ts`: each field keeps who wrote it and when, and the later stamp wins.

## Android and Windows

The desktop app talks to Drive through the Windows host (`MainWindow.Cloud.cs` and `ui/src/nubeApi.ts`). That host reads a Google OAuth client from a file that is not in the public source (`google-cliente.json`: client id and secret).

The phone cannot finish Google sign-in without the same client, plus:

1. An Android OAuth client in Google Cloud for package `app.aftermotion`, with the SHA-1 of the release keystore.
2. The Drive API enabled.
3. Scope `https://www.googleapis.com/auth/drive.file`.
4. Google verification before the consent screen can be used by people outside the test users. That review is a Google Cloud blocker, not something the app can skip.

Until those exist, Spaces and client review stay unavailable on the phone, and projects stay in the app storage. A ZIP backup can still be saved to Drive through the system file picker.

Phase 1 does not add a new account system. The original Spaces code stays in the engine for a later native screen.

## Where templates come from

Ready templates are not downloaded from a template server. Built-in projects live in `ui/src/model/ready.ts`. Instagram recreations are local JSON under `ui/src/model/instagram/` and load on demand from the app bundle. Sample photos ship in the web assets.

Catalog fonts are the exception: the first time a Fontsource face is used, the engine fetches it from `api.fontsource.org` and `cdn.jsdelivr.net`, then keeps it on the device. After that first download the face works offline. Templates that only use bundled faces do not need the network.
