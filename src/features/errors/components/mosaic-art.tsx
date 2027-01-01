import type { CSSProperties } from "react";

/*
 * Mosaico de las páginas de error, con los azules del de ingreso: un 404 con
 * una pieza caída, o un muro que se deshace. Se dibuja siempre igual.
 */

const BLUES = ["#0a4f9e", "#0665c7", "#0281ff", "#2b95ff", "#63b2ff", "#a3d2ff"];
/** De una pieza a la siguiente; 3 son de separación. */
const PITCH = 20;
const SIZE = 17;

type Tile = { x: number; y: number; seed: number; angle?: number };

/** De 0 a 1, siempre lo mismo para cada número. */
function random(seed: number): number {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5;
  return value - Math.floor(value);
}

/** Dos decimales: así el servidor y el navegador escriben lo mismo. */
function round(value: number): number {
  return Math.round(value * 100) / 100;
}

const FOUR = ["#  # ", "#  # ", "#  # ", "#####", "   # ", "   # ", "   # "];
const ZERO = [" ### ", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "];

function notFoundTiles(): Tile[] {
  const tiles = [FOUR, ZERO, FOUR].flatMap((digit, index) =>
    digit.flatMap((row, y) =>
      [...row].flatMap((cell, x) =>
        cell === "#"
          ? [
              {
                x: (index * 6 + x) * PITCH,
                y: y * PITCH,
                seed: index * 99 + y * 9 + x,
              },
            ]
          : [],
      ),
    ),
  );
  // La última del trazo horizontal del segundo 4 es la que se cayó.
  const fallen = { x: 355, y: 128, seed: 77, angle: 24 };
  return [
    ...tiles.filter(({ x, y }) => x !== 16 * PITCH || y !== 3 * PITCH),
    fallen,
  ];
}

function brokenTiles(): Tile[] {
  const tiles: Tile[] = [];
  for (let row = 0; row < 7; row++) {
    for (let column = 0; column < 18; column++) {
      const seed = row * 31 + column;
      // Cuánto se ha deshecho: nada a la izquierda, casi todo a la derecha.
      const decay = Math.max(0, (column - 8) / 9);
      if (random(seed + 7) <= decay * 0.85) continue;
      tiles.push({
        x: column * PITCH + decay ** 2 * 30 * random(seed + 3),
        y: row * PITCH + (random(seed + 5) - 0.5) * 60 * decay ** 2,
        seed,
        angle: (random(seed + 11) - 0.5) * 90 * decay,
      });
    }
  }
  return tiles;
}

const DRAWINGS = {
  "not-found": { viewBox: "0 0 380 148", tiles: notFoundTiles() },
  broken: { viewBox: "0 0 380 140", tiles: brokenTiles() },
};

export function MosaicArt({
  drawing,
  className,
}: {
  drawing: keyof typeof DRAWINGS;
  className?: string;
}) {
  const { viewBox, tiles } = DRAWINGS[drawing];
  return (
    <svg aria-hidden viewBox={viewBox} className={className}>
      {tiles.map(({ x, y, seed, angle }, index) => (
        <rect
          key={index}
          x={round(x)}
          y={round(y)}
          width={SIZE}
          height={SIZE}
          rx={3}
          fill={BLUES[Math.floor(random(seed) * BLUES.length)]}
          transform={
            angle
              ? `rotate(${round(angle)} ${round(x + SIZE / 2)} ${round(y + SIZE / 2)})`
              : undefined
          }
          // Aparecen de izquierda a derecha.
          className="animate-in fade-in duration-300 fill-mode-backwards motion-reduce:animate-none"
          style={
            {
              animationDelay: `${Math.round(x * 0.7 + random(seed + 9) * 160)}ms`,
            } as CSSProperties
          }
        />
      ))}
    </svg>
  );
}
