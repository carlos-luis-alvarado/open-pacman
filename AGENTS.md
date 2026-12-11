# Repository guidance

- Dependency-free vanilla HTML/CSS/JS Pac-Man practice project (README describes it as Spec Driven Development); no package manifest or configured build, test, or lint command. Entry point: `src/index.html`.
- Keep script order in `src/index.html`: `maze.js` → `game.js` → `render.js` → `main.js`. These classic scripts communicate through browser globals; do not reorder or convert one to a module without updating the others.
- Responsibilities: `src/js/maze.js` defines/parses the level and start coordinates; `game.js` owns state and rules; `render.js` draws the canvas; `main.js` wires keyboard, overlays, and the animation loop; `src/css/style.css` styles the fixed-size game layout and overlays.
- The maze is 28 columns × 31 rows, rendered at 20 px per tile (canvas 560 × 620). Text symbols are `#` wall, `.` dot, `-` ghost-house door, and space traversable. Numeric tiles are 1, 2, 3, and 0 respectively. Coordinates are `(x,y)`, origin top-left.
- `createGame()` copies `MAZE` before removing dots; preserve the source map so a restart restores all dots. Pac-Man cannot pass walls or the ghost-house door; ghosts can pass the door. The tunnel is row 14 and wraps across horizontal edges.
- Gameplay rules live in `game.js`: arrow keys set Pac-Man's pending direction; dots score 10; the game starts with 3 lives; collisions decrement lives and reset positions, zero dots wins, and zero lives loses. There are two ghosts: one pursues Pac-Man and one chooses valid directions randomly.
- `main.js` uses `requestAnimationFrame` to update while playing and draw every frame; start/win/loss overlays are DOM elements above the canvas. Keep DOM/input/loop changes there rather than in game rules or rendering.
- To run, open `src/index.html` in a browser. There are no automated checks configured; verify gameplay and restart behavior in the browser after changes.
