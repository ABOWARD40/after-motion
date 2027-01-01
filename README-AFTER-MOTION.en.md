# After Motion

*English · [Español](README-AFTER-MOTION.md)*

Portrait Android motion graphics and video editor. Arabic is the default language, and English is available. Drawing uses the Prime Cut Pro engine.

## Features

- Home shows the same 59 ready templates as Prime Cut: 26 Instagram recreations, 1 RealtorVideo recreation, and 32 built-in projects.
- Editor with preview, timeline, text, media, audio, effects, transitions, captions, graphics, keyframes, macros, client review, project settings, and export.
- The graphics catalog has 1020 pieces, with categories, search, and loading in batches.
- Imports Alight Motion projects (XML and `.amproj`) and reports anything that could not be converted.
- Arabic fonts are included. Settings → Fonts can add TTF, OTF, or a ZIP, show an Arabic preview, rename, and delete.
- Thmanyah is not bundled: its license does not allow redistributing the files. Settings opens the official page, then the downloaded file can be imported.
- Settings → AI: Gemini, DeepSeek, Groq, OpenRouter, Mistral, Cloudflare, OpenAI, or a custom provider. The key is encrypted with Android Keystore.
- Fonts and add-ons live in `Documents/AfterMotion`. After reinstall, the app asks for that folder once and restores them.

## Credits

- Prime Cut Pro, MIT License.
- Alight Motion import follows AbsentMotion, Apache-2.0. See `NOTICE` and `third_party/absentmotion/`.
- Cairo, Tajawal, Noto Sans Arabic, Noto Naskh Arabic, Amiri, and IBM Plex Sans Arabic: SIL Open Font License.
- Thmanyah: free to use under its license, without redistributing the files. Official source: https://font.thmanyah.com/

## Known limits

- Spaces and Drive client review need a Google OAuth client (id and the signing SHA-1) and, to publish the app, Google verification. The public Prime Cut code does not include that client. Until it exists, projects stay on the phone.
- The desktop agent uses Node and the harness. On the phone, translation and AI settings use the configured provider; the full harness does not run inside the app.
- Speech transcription still depends on the host engine. Without it, captions can be typed by hand.
