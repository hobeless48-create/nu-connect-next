import React from 'react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
}

/**
 * Generates a crisp deterministic QR-style SVG matrix from the coupon code string (for prototype display).
 */
export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 148 }) => {
  const grid = 21;
  const cells: boolean[][] = Array.from({ length: grid }, () => Array(grid).fill(false));

  const drawFinder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y += 1) {
      const row = cells[oy + y];
      if (!row) continue;
      for (let x = 0; x < 7; x += 1) {
        const isBorder = x === 0 || y === 0 || x === 6 || y === 6;
        const isCore = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        row[ox + x] = isBorder || isCore;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(grid - 7, 0);
  drawFinder(0, grid - 7);

  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (const [y, row] of cells.entries()) {
    for (let x = 0; x < grid; x += 1) {
      const inFinder =
        (x < 8 && y < 8) ||
        (x >= grid - 8 && y < 8) ||
        (x < 8 && y >= grid - 8);
      if (inFinder) continue;

      if (x === 6 || y === 6) {
        row[x] = (x + y) % 2 === 0;
        continue;
      }

      hash ^= (x * 31 + y * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      row[x] = ((hash >>> 3) & 1) === 1;
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid + 2} ${grid + 2}`}
      className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-inner"
      role="img"
      aria-label={`คิวอาร์โค้ดสำหรับรหัส ${value}`}
    >
      <rect width={grid + 2} height={grid + 2} fill="#FFFFFF" />
      {cells.map((row, y) =>
        row.map((filled, x) =>
          filled ? (
            <rect
              key={`${x}-${y}`}
              x={x + 1}
              y={y + 1}
              width={1}
              height={1}
              fill="#182235"
            />
          ) : null
        )
      )}
    </svg>
  );
};
