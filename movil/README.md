# Prime Cut Pro para Android

La misma interfaz de `ui/` dentro de una app de Android ([Capacitor](https://capacitorjs.com)), sin el programa de Windows
detrás. Los proyectos y los videos se guardan en el teléfono y el video se exporta con su propio codificador.

- `ui/src/movil.ts`: lo que la interfaz le pide al teléfono; lo atiende `PrimeCutPlugin.java`.
- `ui/src/movilDatos.ts`: proyectos y archivos (IndexedDB).
- `ui/src/movilExport.ts` y `ui/src/media/mezcla.ts`: exportar, imagen y sonido.
- `ui/src/movilAtras.ts`: el botón «atrás».
- `icono-ward.svg`: la marca del icono adaptativo (WARD dentro del triángulo). El fondo, el primer plano y la capa monocroma están en `android/app/src/main/res`.

Se compila y se prueba en GitHub: [`android.yml`](../.github/workflows/android.yml) construye la APK de prueba, la instala en
un teléfono virtual, monta y exporta un video y comprueba el archivo (`movil/comprobar.mjs`); también graba un video de la app en uso (`movil/grabar.mjs`). Necesita Android 10 o posterior.

En un equipo con Android Studio:

```sh
npm --prefix ui ci && npm --prefix movil ci
cd ui && VITE_MOVIL=1 npx vite build --outDir ../movil/www --emptyOutDir
cd ../movil && npx cap sync android && cd android && ./gradlew assembleDebug
```
