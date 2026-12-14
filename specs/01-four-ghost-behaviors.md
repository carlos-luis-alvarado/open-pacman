# SPEC 01 — Cuatro fantasmas con comportamientos diferenciados

> **Status:** Aprove
> **Depends on:** Ninguna
> **Date:** 2026-12-11
> **Objective:** Ampliar Pac-Man a cuatro fantasmas con estrategias de navegación diferenciadas, incluido un cazador que persigue agresivamente a Pac-Man por la ruta más corta.

## Scope

**In:**

- Configurar cuatro fantasmas con apariciones distintas dentro de la casa y conservar sus colores actuales: rojo, cian, rosa y naranja.
- Liberar los fantasmas de la casa escalonadamente, uno cada 1.000 ms.
- Implementar cuatro comportamientos: cazador agresivo, emboscador, patrullero y errático.
- Navegar el laberinto por rutas válidas, respetando paredes, la puerta transitable para fantasmas y el túnel horizontal.
- Medir los ciclos de comportamiento usando tiempo real transcurrido.
- Mantener las reglas existentes de colisión, vidas, reinicio de posiciones y partida.

**Out of scope (for future specs):**

- Cambios en la apariencia, colores o animaciones de los fantasmas.
- Velocidades individuales, potenciadores o estados de vulnerabilidad de fantasmas.
- Dificultad configurable o niveles adicionales.
- Persistencia, cambios de interfaz y controles distintos de los existentes.

## Data model

Cada elemento de `GHOST_STARTS` en `src/js/maze.js` declara posición y estrategia. Las estrategias usan el campo `kind` y los objetivos fijos se identifican mediante coordenadas de celda:

```js
const GHOST_STARTS = [
  { x: 13, y: 14, kind: 'hunter' },
  { x: 14, y: 14, kind: 'ambusher' },
  { x: 12, y: 14, kind: 'patroller', corner: { x: 26, y: 1 } },
  { x: 15, y: 14, kind: 'erratic' },
];
```

El estado de cada fantasma en `game.ghosts` incluye `x`, `y`, `dir`, `speed`, `kind`, y los datos necesarios para su estrategia: `corner` para el patrullero, `mode` y `modeElapsedMs` para el ciclo de patrulla, y `target` y `targetElapsedMs` para el errático. `releaseAtMs` determina cuándo sale de la casa (0, 1.000, 2.000 y 3.000 ms); los temporizadores comienzan en cero al crear o reiniciar la partida.

La firma de actualización pasa a ser `update(game, deltaMs)`. `deltaMs` es el tiempo transcurrido en milisegundos entre cuadros de animación.

Coordenadas: origen arriba a la izquierda; los objetivos y posiciones se expresan en celdas del laberinto de 28 × 31.

## Implementation plan

1. **Configurar los cuatro fantasmas.** Actualizar `GHOST_STARTS` en `src/js/maze.js` con cuatro celdas distintas de la casa y sus estrategias. Inicializar en `createGame()` los campos de comportamiento requeridos y liberar uno cada segundo, conservando la copia del laberinto y las reglas de reinicio. Verificación manual: confirmar que salen en intervalos de un segundo.
2. **Añadir navegación por rutas.** En `src/js/game.js`, implementar búsqueda de ruta por celdas transitables, incluyendo el cruce del túnel. Usarla para elegir el siguiente giro del cazador, que apunta a Pac-Man, y del emboscador, que apunta cuatro celdas delante de la dirección actual de Pac-Man. Si el objetivo previsto del emboscador es una pared o está fuera del laberinto, usar la celda transitable más cercana al objetivo; si no se encuentra ruta, elegir un movimiento legal. Verificación manual: iniciar y recorrer el laberinto comprobando que los fantasmas no atraviesan paredes.
3. **Implementar patrulla y movimiento errático.** El patrullero alterna `chase` durante 7.000 ms y `patrol` durante 3.000 ms; en patrulla se dirige a la esquina fija (26,1). El errático elige un objetivo transitable distinto al actual cada 2.000 ms y lo alcanza por una ruta válida. Verificación manual: observar la alternancia del patrullero y los cambios periódicos del errático.
4. **Integrar el tiempo real.** Actualizar el bucle de `src/js/main.js` para calcular el delta de `requestAnimationFrame` y pasarlo a `update(game, deltaMs)`. Evitar que el tiempo pasado en pantallas de inicio, victoria o derrota se acumule como tiempo de comportamiento. Verificación manual: iniciar, jugar y reiniciar; confirmar que las estrategias temporizadas siguen sus intervalos.

## Acceptance criteria

- [ ] La partida carga sin errores en la consola y muestra cuatro fantasmas con los colores rojo, cian, rosa y naranja.
- [ ] Los cuatro fantasmas comienzan en celdas distintas de la casa y vuelven a esas celdas al perder una vida.
- [ ] Los fantasmas salen escalonadamente de la casa en intervalos de 1.000 ms.
- [ ] El cazador selecciona una ruta válida hacia Pac-Man y recalcula su siguiente paso en los cruces.
- [ ] El emboscador apunta cuatro celdas delante de Pac-Man; un objetivo bloqueado o fuera del laberinto se sustituye por una celda transitable cercana.
- [ ] El patrullero alterna 7 segundos de persecución y 3 segundos hacia la esquina (26,1), medidos con tiempo real.
- [ ] El errático cambia cada 2 segundos a un objetivo transitable distinto y busca una ruta hasta él.
- [ ] Ningún fantasma atraviesa paredes; los fantasmas pueden pasar por la puerta de la casa y por el túnel.
- [ ] Los cuatro fantasmas causan colisión y las reglas actuales de vidas, derrota y reinicio siguen funcionando.
- [ ] Comer todos los puntos todavía produce la victoria.
- [ ] Los temporizadores de comportamiento no avanzan mientras la partida no está en estado `playing`.

## Decisions

- **Sí:** búsqueda de ruta por el laberinto para los comportamientos con objetivo. La elección local por distancia Manhattan existente no garantiza una ruta válida ni una persecución eficaz alrededor de paredes.
- **Sí:** el cazador apunta a la posición actual de Pac-Man y recalcula en cada cruce. Es el perfil de persecución agresiva solicitado.
- **Sí:** el emboscador apunta cuatro celdas delante de Pac-Man, con ajuste cuando la celda no es transitable. Esto define un comportamiento distinto sin cambiar las reglas de movimiento de Pac-Man.
- **Sí:** patrulla en intervalos de 7.000/3.000 ms y errático con selección cada 2.000 ms. Los intervalos en milisegundos no dependen de una frecuencia fija de cuadros.
- **Sí:** mantener colores existentes, velocidades compartidas y reglas de colisión. El alcance se centra en cantidad y estrategia de fantasmas.
- **Sí:** liberar los fantasmas en intervalos de un segundo para escalonar su salida de la casa.
- **No:** conservar la selección completamente aleatoria como estrategia final. No proporciona un objetivo verificable ni garantiza navegación útil.
- **No:** añadir arte o potenciadores. Son cambios independientes del comportamiento solicitado.

## Risks

| Risk | Mitigation |
| --- | --- |
| Una búsqueda puede no encontrar ruta por objetivos bloqueados o por conexiones especiales del túnel. | Modelar los vecinos válidos con las mismas reglas de movimiento del juego; definir un movimiento legal de respaldo cuando no haya ruta. |
| Un delta grande al regresar a la pestaña podría saltar fases de comportamiento. | Acotar el delta usado por el juego para evitar saltos temporales excesivos; avanzar temporizadores solo durante `playing`. |
| El movimiento del laberinto y el túnel pueden no coincidir con una ruta calculada como una cuadrícula ordinaria. | Incluir el enlace de túnel en la generación de vecinos y comprobarlo en ambos sentidos. |

## What is **not** in this spec

- Cambios visuales o nuevos colores para los fantasmas.
- Potenciadores, vulnerabilidad, velocidades individuales o dificultad configurable.
- Niveles adicionales, persistencia, multijugador o controles nuevos.
