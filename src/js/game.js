// game.js
// Estado y reglas. Depende de globals de maze.js: MAZE, TUNNEL_ROW,
// PACMAN_START, GHOST_STARTS.

const DIRS = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};
const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };

const PACMAN_SPEED = 0.125; // 1/8 celda/frame -> alinea cada 8 frames
const GHOST_SPEED = 0.1;    // 1/10 celda/frame
const POWER_MODE_DURATION_MS = 5000;
const GHOST_EAT_SCORE = 20;

// Crea una partida nueva. Copia MAZE (pristino) a game.grid para poder comer
// dots sin destruir el original, y reiniciar.
function createGame() {
  const grid = MAZE.map( ( row ) => row.slice() );
  // La celda de inicio de Pacman arranca sin dot.
  grid[ PACMAN_START.y ][ PACMAN_START.x ] = 0;

  let dots = 0;
  for ( const row of grid ) for ( const v of row ) if ( v === 2 ) dots++;

  return {
    state: 'start',
    score: 0,
    lives: 3,
    dotsRemaining: dots,
    powerModeRemainingMs: 0,
    grid,
    pacman: {
      x: PACMAN_START.x,
      y: PACMAN_START.y,
      dir: 'left',
      nextDir: null,
      speed: PACMAN_SPEED,
    },
    ghosts: GHOST_STARTS.map( ( g ) => ( {
      x: g.x,
      y: g.y,
      dir: 'up',
      speed: GHOST_SPEED,
      kind: g.kind,
      releaseAtMs: GHOST_STARTS.indexOf( g ) * 1000,
      released: GHOST_STARTS.indexOf( g ) === 0,
      corner: g.corner ? { ...g.corner } : null,
      mode: 'chase',
      modeElapsedMs: 0,
      target: null,
      targetElapsedMs: 0,
      vulnerable: false,
    } ) ),
  };
}

function aligned( v ) {
  return Math.abs( v - Math.round( v ) ) < 1e-3;
}

// Una celda es muro para el actor dado?
//   pacman: bloqueado por pared (1) y puerta (3)
//   ghost:  bloqueado solo por pared (1)
function isWall( grid, x, y, actor ) {
  if ( y < 0 || y >= grid.length ) return true;
  if ( x < 0 || x >= grid[ 0 ].length ) return true;
  const v = grid[ y ][ x ];
  if ( v === 1 ) return true;
  if ( v === 3 && actor === 'pacman' ) return true;
  return false;
}

// Puede el actor avanzar desde (x,y) en la direccion dir?
function canMove( grid, x, y, dir, actor ) {
  const d = DIRS[ dir ];
  if ( !d ) return false;
  const tx = x + d.x;
  const ty = y + d.y;
  // Tunel: salir por un borde en la fila del tunel siempre es valido.
  if ( ty === TUNNEL_ROW && ( tx < 0 || tx >= grid[ 0 ].length ) ) return true;
  return !isWall( grid, tx, ty, actor );
}

function wrapTunnel( a, width ) {
  if ( Math.round( a.y ) === TUNNEL_ROW ) {
    if ( a.x < 0 ) a.x += width;
    else if ( a.x >= width ) a.x -= width;
  }
}

function movePacman( game ) {
  const p = game.pacman;
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( p.x ) && aligned( p.y ) ) {
    p.x = Math.round( p.x );
    p.y = Math.round( p.y );

    // Aplicar giro pendiente si es posible.
    if ( p.nextDir && canMove( grid, p.x, p.y, p.nextDir, 'pacman' ) ) {
      p.dir = p.nextDir;
      p.nextDir = null;
    }
    // Comer punto o cereza de poder.
    if ( grid[ p.y ][ p.x ] === 2 ) {
      grid[ p.y ][ p.x ] = 0;
      game.score += 10;
      game.dotsRemaining--;
    } else if ( grid[ p.y ][ p.x ] === 4 ) {
      grid[ p.y ][ p.x ] = 0;
      game.powerModeRemainingMs += POWER_MODE_DURATION_MS;
    }
    // Si no puede seguir, se detiene en la celda.
    if ( !canMove( grid, p.x, p.y, p.dir, 'pacman' ) ) return;
  }

  const d = DIRS[ p.dir ];
  p.x += d.x * p.speed;
  p.y += d.y * p.speed;
  wrapTunnel( p, width );
}

function wrapX( x, width, y ) {
  if ( y === TUNNEL_ROW && x < 0 ) return width - 1;
  if ( y === TUNNEL_ROW && x >= width ) return 0;
  return x;
}

function ghostNeighbors( grid, x, y ) {
  const width = grid[ 0 ].length;
  return Object.keys( DIRS ).filter( ( dir ) => {
    const d = DIRS[ dir ];
    return !isWall( grid, wrapX( x + d.x, width, y + d.y ), y + d.y, 'ghost' );
  } ).map( ( dir ) => {
    const d = DIRS[ dir ];
    return { x: wrapX( x + d.x, width, y + d.y ), y: y + d.y, dir };
  } );
}

function findPathStep( grid, start, target ) {
  const key = ( p ) => p.x + ',' + p.y;
  const queue = [ { x: start.x, y: start.y, firstDir: null } ];
  const visited = new Set( [ key( start ) ] );
  for ( let head = 0; head < queue.length; head++ ) {
    const current = queue[ head ];
    if ( current.x === target.x && current.y === target.y ) return current.firstDir;
    for ( const next of ghostNeighbors( grid, current.x, current.y ) ) {
      const nextKey = key( next );
      if ( visited.has( nextKey ) ) continue;
      visited.add( nextKey );
      queue.push( { ...next, firstDir: current.firstDir || next.dir } );
    }
  }
  return null;
}

function nearestWalkableTarget( grid, target ) {
  const width = grid[ 0 ].length;
  const height = grid.length;
  const candidates = [];
  for ( let y = 0; y < height; y++ ) {
    for ( let x = 0; x < width; x++ ) {
      if ( !isWall( grid, x, y, 'ghost' ) ) {
        candidates.push( { x, y, distance: Math.abs( x - target.x ) + Math.abs( y - target.y ) } );
      }
    }
  }
  candidates.sort( ( a, b ) => a.distance - b.distance );
  return candidates[ 0 ] || null;
}

function chooseRandomTarget( game, g ) {
  const candidates = [];
  for ( let y = 0; y < game.grid.length; y++ ) {
    for ( let x = 0; x < game.grid[ 0 ].length; x++ ) {
      if ( !isWall( game.grid, x, y, 'ghost' ) && ( x !== Math.round( g.x ) || y !== Math.round( g.y ) ) ) {
        candidates.push( { x, y } );
      }
    }
  }
  g.target = candidates.length ? candidates[ Math.floor( Math.random() * candidates.length ) ] : null;
}

function decideGhost( game, g ) {
  const grid = game.grid;
  const p = game.pacman;

  const options = Object.keys( DIRS ).filter(
    ( dir ) => dir !== OPPOSITE[ g.dir ] && canMove( grid, g.x, g.y, dir, 'ghost' )
  );
  // Sin salida (callejon): permitir el giro de 180.
  const choices = options.length ? options : [ '' + OPPOSITE[ g.dir ] ];

  let target = null;
  if ( g.kind === 'hunter' || ( g.kind === 'patroller' && g.mode === 'chase' ) ) {
    target = { x: Math.round( p.x ), y: Math.round( p.y ) };
  } else if ( g.kind === 'ambusher' ) {
    const d = DIRS[ p.dir ];
    const intended = { x: Math.round( p.x ) + d.x * 4, y: Math.round( p.y ) + d.y * 4 };
    target = isWall( grid, intended.x, intended.y, 'ghost' ) ? nearestWalkableTarget( grid, intended ) : intended;
  } else if ( g.kind === 'patroller' ) {
    target = g.corner;
  } else if ( g.kind === 'erratic' ) {
    target = g.target;
  }
  const step = target && findPathStep( grid, { x: Math.round( g.x ), y: Math.round( g.y ) }, target );
  g.dir = step && choices.includes( step ) ? step : choices[ Math.floor( Math.random() * choices.length ) ];
}

function moveGhost( game, g ) {
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( g.x ) && aligned( g.y ) ) {
    g.x = Math.round( g.x );
    g.y = Math.round( g.y );
    decideGhost( game, g );
    if ( !canMove( grid, g.x, g.y, g.dir, 'ghost' ) ) return;
  }

  const d = DIRS[ g.dir ];
  g.x += d.x * g.speed;
  g.y += d.y * g.speed;
  wrapTunnel( g, width );
}

function resetPositions( game ) {
  const p = game.pacman;
  p.x = PACMAN_START.x;
  p.y = PACMAN_START.y;
  p.dir = 'left';
  p.nextDir = null;
  game.ghosts.forEach( ( g, i ) => {
    g.x = GHOST_STARTS[ i ].x;
    g.y = GHOST_STARTS[ i ].y;
    g.dir = 'up';
    g.released = i === 0;
  } );
  game.elapsedPlayingMs = 0;
}

function collides( a, b ) {
  return Math.abs( a.x - b.x ) < 0.5 && Math.abs( a.y - b.y ) < 0.5;
}

function update( game, deltaMs ) {
  const elapsed = Math.min( Math.max( deltaMs || 0, 0 ), 100 );
  game.elapsedPlayingMs = ( game.elapsedPlayingMs || 0 ) + elapsed;
  game.powerModeRemainingMs = Math.max( 0, game.powerModeRemainingMs - elapsed );
  for ( const g of game.ghosts ) {
    g.released = game.elapsedPlayingMs >= g.releaseAtMs;
    if ( g.kind === 'patroller' ) {
      g.modeElapsedMs += elapsed;
      const duration = g.mode === 'chase' ? 7000 : 3000;
      if ( g.modeElapsedMs >= duration ) {
        g.modeElapsedMs %= duration;
        g.mode = g.mode === 'chase' ? 'patrol' : 'chase';
      }
    } else if ( g.kind === 'erratic' ) {
      g.targetElapsedMs += elapsed;
      if ( !g.target || g.targetElapsedMs >= 2000 ) {
        g.targetElapsedMs %= 2000;
        chooseRandomTarget( game, g );
      }
    }
  }
  movePacman( game );
  for ( const g of game.ghosts ) {
    g.vulnerable = game.powerModeRemainingMs > 0;
  }
  game.ghosts.forEach( ( g ) => { if ( g.released ) moveGhost( game, g ); } );

  for ( const g of game.ghosts ) {
    if ( !g.released ) continue;
    if ( collides( game.pacman, g ) ) {
      if ( g.vulnerable ) {
        game.score += GHOST_EAT_SCORE;
        const start = GHOST_STARTS[ game.ghosts.indexOf( g ) ];
        g.x = start.x;
        g.y = start.y;
        g.dir = 'up';
        continue;
      }
      game.lives--;
      if ( game.lives <= 0 ) {
        game.state = 'lost';
        return;
      }
      resetPositions( game );
      break;
    }
  }

  if ( game.dotsRemaining <= 0 ) game.state = 'won';
}

window.createGame = createGame;
window.update = update;
window.DIRS = DIRS;
