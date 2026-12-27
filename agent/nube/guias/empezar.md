# Motion graphics con Prime Cut Pro desde la nube

Aquí montas el proyecto por capas y entregas un archivo `.primecut`. La persona lo abre en Prime Cut Pro (gratis, https://primecutpro.app), lo ve, lo retoca y lo exporta. No ves la imagen: por eso mide, usa tiempos holgados y repasa los números.

## Recorrido

1. Aclara solo lo que cambie el resultado: formato (16:9, 9:16, 1:1, 4:5), duración, textos y colores. Lo demás decídelo tú.
2. Mira `primecut_plantillas`. Si una se parece, `primecut_desde_plantilla` y cambia textos y colores. Si no, `primecut_nuevo`.
3. Busca en `primecut_catalogo` antes de nombrar una pieza, una forma, una letra o un efecto. De cada pieza que uses, `primecut_pieza`: dice qué es cada texto y en qué orden van los colores.
4. Monta con `primecut_capas`, una escena cada vez. Con una lista larga, mándala antes con `"probar": true`.
5. Repasa con `primecut_ver`: que nada se pise, que cada texto dure lo que se tarda en leerlo y que no queden huecos.
6. Da a la persona el enlace de `descarga`. Vale 7 días desde el último cambio.

## Unidades

- `en`, `hasta` y el `en` de cada clave: segundos del video, no de la capa.
- `x`, `y`: el **centro** de la capa, de 0 a 1 del ancho y del alto.
- `ancho`, `alto` de una forma y `letra` de un texto: fracción del **alto** del cuadro. El ancho completo es 1.778 en 16:9, 0.5625 en 9:16, 1 en 1:1 y 0.8 en 4:5.
- La primera capa de la lista queda debajo.

## Ejemplo que funciona

`primecut_nuevo` con `{"nombre":"Hola","formato":"16:9","segundos":4}` y después `primecut_capas`:

```json
{
  "proyecto": "el código que devolvió primecut_nuevo",
  "capas": [
    {"tipo":"forma","nombre":"Fondo","forma":"rect","en":0,"hasta":4,"pista":"principal","ancho":1.778,"alto":1,"x":0.5,"y":0.5,"color":"#ffffff"},
    {"tipo":"forma","nombre":"Tarjeta","forma":"rect","en":0.3,"hasta":4,"ancho":0.9,"alto":0.42,"x":0.5,"y":0.5,"color":"#0e1c38","esquinas":0.25,"claves":[{"en":0.3,"escala":0.8,"opacidad":0},{"en":0.9,"escala":1,"opacidad":1}],"curva":"frena"},
    {"tipo":"texto","nombre":"Título","texto":"Hola","en":0.6,"hasta":4,"letra":0.14,"x":0.5,"y":0.5,"color":"#ffffff","peso":700,"claves":[{"en":0.6,"y":0.57,"opacidad":0},{"en":1.2,"y":0.5,"opacidad":1}],"curva":"frena"}
  ]
}
```

Para cambiar una capa: `{"editar":"Título","texto":"Adiós"}`. Para quitarla, `primecut_quitar`.

## Que quede bien

- Escenas de 2,5 a 4 s; entradas de 0,5 a 0,7 s que frenan; salidas de 0,3 s.
- 0,25 s por palabra con el texto quieto, y nunca menos de 1,2 s.
- Como mucho tres cosas moviéndose a la vez, escalonadas 0,1 a 0,2 s.
- Textos dentro de 0,08 a 0,92 del ancho y 0,1 a 0,9 del alto. En vertical deja libre el 15 % de abajo.
- Un título grande por escena, aire alrededor y dos o tres colores en todo el video.

Más detalle: `capas` (cada propiedad), `estandares` (tiempos y composición), `tecnicas` (recetas) y `piezas` (qué hay por familias).

## Lo que no se hace desde aquí

Ver el dibujo, exportar, usar fotos, videos o sonidos del equipo, recrear un video de referencia y manejar la ventana abierta. Todo eso va con el MCP que trae la aplicación: https://primecutpro.app/conectar
