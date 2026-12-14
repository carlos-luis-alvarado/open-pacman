# SPEC 02 — Cerezas de poder

> **Status:** Borrador  
> **Depends on:** SPEC 01  
> **Date:** 2026-12-14  
> **Objective:** Añadir cuatro cerezas en las esquinas transitables del laberinto que permiten a Pac-Man comer fantasmas durante un efecto acumulable de cinco segundos.

## Scope

**In:**

- Colocar una cereza en cada esquina transitable: `(1,1)`, `(26,1)`, `(1,29)` y `(26,29)`.
- Representar las cerezas con un símbolo nuevo en el mapa y dibujarlas como cerezas en el canvas.
- Recoger una cereza activa un estado de poder de cinco segundos; cada cereza recogida durante el efecto añade otros cinco segundos al tiempo restante.
- Durante el efecto, Pac-Man puede comer a cualquiera de los cuatro fantasmas.
- Mostrar los fantasmas vulnerables en azul parpadeante.
- Al ser comido, cada fantasma vuelve a su celda inicial y continúa con su comportamiento normal.
- Comer un fantasma otorga 20 puntos: el doble de los 10 puntos acordados.
- Si Pac-Man pierde una vida y todavía le quedan vidas, el efecto conserva el tiempo restante.
- Las cerezas reemplazan los puntos normales de sus celdas; recogerlas no suma puntos ni cuenta como recoger un punto normal.
- Al iniciar una partida nueva o reiniciar tras perder todas las vidas, el estado del poder y las cerezas vuelven a su estado inicial.

**Out of scope (for future specs):**

- Otros tipos de frutas, objetos o potenciadores.
- Cambios en la duración o puntuación mediante dificultad o configuración.
- Cambios en las estrategias, colores normales o velocidades de los fantasmas.
- Persistencia entre sesiones, nuevos niveles o cambios de controles.

## Data model

En `src/js/maze.js`, incorporar un símbolo de cereza al mapa y convertirlo a un valor numérico nuevo. Las cuatro celdas de cereza no cuentan como puntos normales.

El estado de partida en `src/js/game.js` incluye el tiempo restante del efecto:

```js
const game = {
  // Estado existente...
  powerModeRemainingMs: 0,
};
```

El estado de cada fantasma incluye si está vulnerable:

```js
{
  // Estado y estrategia existentes...
  vulnerable: false,
}
```

El temporizador se mide en milisegundos y avanza únicamente mientras la partida está en estado `playing`.

## Implementation plan

1. **Añadir cerezas al mapa.** En `src/js/maze.js`, definir el símbolo y ubicarlo en las cuatro coordenadas acordadas. Actualizar `createGame()` en `src/js/game.js` para conservar las cerezas al copiar el mapa y no contarlas como puntos normales. Verificación manual: iniciar una partida y confirmar que las cuatro celdas contienen cerezas.
2. **Mostrar las cerezas.** En `src/js/render.js`, dibujar una cereza en cada celda con el nuevo valor del mapa. Verificación manual: abrir el juego y confirmar su posición y apariencia en el canvas.
3. **Activar y acumular el efecto.** En `src/js/game.js`, al recoger una cereza, añadir 5.000 ms al tiempo restante y permitir que una nueva cereza recolectada durante el efecto añada otros 5.000 ms. Verificación manual: recoger cerezas y comprobar que el tiempo activo se prolonga.
4. **Integrar vulnerabilidad, colisiones y puntuación.** Actualizar las reglas en `src/js/game.js` para hacer comestibles los cuatro fantasmas, otorgar 20 puntos y devolver cada fantasma comido a su celda inicial. Actualizar `src/js/render.js` para mostrarlos azules y parpadeantes. Mantener el temporizador activo al perder una vida si quedan vidas. Verificación manual: activar el efecto, comer fantasmas, perder una vida durante el efecto y comprobar su continuidad.
5. **Comprobar reinicios y fin de partida.** Verificar en el navegador que, tras una partida nueva o una derrota definitiva seguida de reinicio, las cerezas reaparecen y el efecto comienza inactivo.

## Acceptance criteria

- [ ] El juego carga sin errores en la consola.
- [ ] Hay una cereza en cada una de las celdas `(1,1)`, `(26,1)`, `(1,29)` y `(26,29)`.
- [ ] Las cerezas se muestran como cerezas en el canvas y reemplazan a los puntos normales en esas celdas.
- [ ] Recoger una cereza activa el efecto durante 5 segundos sin sumar puntos por la cereza.
- [ ] Recoger otra cereza durante el efecto añade 5 segundos al tiempo restante.
- [ ] Durante el efecto, los cuatro fantasmas se muestran azules y parpadean.
- [ ] Pac-Man puede comer a cualquiera de los cuatro fantasmas durante el efecto.
- [ ] Comer un fantasma suma exactamente 20 puntos y lo devuelve a su celda inicial.
- [ ] Un fantasma comido reanuda su comportamiento normal tras volver a su celda inicial.
- [ ] Si Pac-Man pierde una vida y conserva vidas, el tiempo restante del efecto no se reinicia.
- [ ] El temporizador del efecto no avanza mientras la partida no está en estado `playing`.
- [ ] Una partida nueva o reiniciada comienza con el efecto inactivo y las cuatro cerezas disponibles.

## Decisions

- **Sí:** ubicar las cerezas en las cuatro celdas transitables más cercanas a las esquinas exteriores: `(1,1)`, `(26,1)`, `(1,29)` y `(26,29)`. Son accesibles y corresponden a las esquinas visuales interiores.
- **Sí:** usar un símbolo de cereza y dibujarlo en el canvas. El proyecto separa los datos del mapa de su representación visual.
- **Sí:** reemplazar el punto normal de cada celda por una cereza que no suma puntos ni cuenta como punto normal. La cereza activa el efecto.
- **Sí:** acumular cinco segundos por cada cereza recogida durante el efecto, sumándolos al tiempo restante.
- **Sí:** otorgar 20 puntos por fantasma comido. Esto aplica el doble de los 10 puntos indicados.
- **Sí:** mantener el efecto tras perder una vida si quedan vidas, de acuerdo con la regla especificada.
- **No:** cambiar los comportamientos existentes de los cuatro fantasmas. Tras ser comidos, regresan a sus posiciones iniciales y continúan normalmente.
- **No:** añadir persistencia o más tipos de potenciadores; son funcionalidades independientes.

## Risks

| Riesgo | Mitigación |
| --- | --- |
| Las cerezas podrían contarse como puntos y alterar el momento de victoria. | Asignarles un valor distinto y excluirlo del contador de puntos normales. |
| Un fantasma recién devuelto podría colisionar inmediatamente con Pac-Man. | Comprobar el orden de actualización de posiciones y colisiones después del retorno. |
| La pérdida de vida podría reiniciar accidentalmente el temporizador del poder. | Mantener el temporizador separado del reinicio de posiciones y verificarlo durante una partida. |

## What is **not** in this spec

- Otras frutas, potenciadores o bonificaciones.
- Cambios de dificultad, niveles adicionales o persistencia.
- Cambios en los comportamientos o velocidades normales de los fantasmas.
