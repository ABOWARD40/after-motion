# Prime Cut Pro for Android

The same interface from `ui/` inside an Android app ([Capacitor](https://capacitorjs.com)), without the Windows program
behind it. Projects and videos are stored on the phone, and the video is exported with the phone's own encoder.

- `ui/src/movil.ts`: what the interface asks of the phone; `PrimeCutPlugin.java` answers it.
- `ui/src/movilDatos.ts`: projects and files (IndexedDB).
- `ui/src/movilExport.ts` and `ui/src/media/mezcla.ts`: exporting, picture and sound.
- `ui/src/movilAtras.ts`: the back button.
- `icono-ward.svg`: the adaptive icon mark (WARD inside the triangle). The background, foreground and monochrome layers are in `android/app/src/main/res`.

It is built and tested on GitHub: [`android.yml`](../.github/workflows/android.yml) builds the test APK, installs it on a
virtual phone, edits and exports a video and checks the file (`movil/comprobar.mjs`); it also records a video of the app in
use (`movil/grabar.mjs`). It needs Android 10 or later.

On a computer with Android Studio:

```sh
npm --prefix ui ci && npm --prefix movil ci
cd ui && VITE_MOVIL=1 npx vite build --outDir ../movil/www --emptyOutDir
cd ../movil && npx cap sync android && cd android && ./gradlew assembleDebug
```
