import { Chess, Color, Move } from 'chess.js';

// ── Piece values & position tables ──────────────────────────────────────────
export const PIECE_VALUES: Record<string, number> = {
  p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000,
};

export const PST: Record<string, number[]> = {
  p: [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 25, 25, 10,  5,  5,
     0,  0,  0, 20, 20,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0,
  ],
  n: [
    -50,-40,-30,-30,-30,-30,-40,-50,
    -40,-20,  0,  0,  0,  0,-20,-40,
    -30,  0, 10, 15, 15, 10,  0,-30,
    -30,  5, 15, 20, 20, 15,  5,-30,
    -30,  0, 15, 20, 20, 15,  0,-30,
    -30,  5, 10, 15, 15, 10,  5,-30,
    -40,-20,  0,  5,  5,  0,-20,-40,
    -50,-40,-30,-30,-30,-30,-40,-50,
  ],
};

export function evaluate(c: Chess): number {
  const board = c.board();
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (!p) continue;
      const base = PIECE_VALUES[p.type] ?? 0;
      const table = PST[p.type];
      const idx = p.color === 'w' ? r * 8 + f : (7 - r) * 8 + f;
      const positional = table ? table[idx] : 0;
      score += p.color === 'w' ? base + positional : -(base + positional);
    }
  }
  return score;
}

export function minimax(
  c: Chess, depth: number, alpha: number, beta: number, isMax: boolean,
): number {
  if (depth === 0 || c.isGameOver()) return evaluate(c);
  const moves = c.moves();
  // Search captures first for better alpha-beta pruning
  moves.sort((a, b) => (b.includes('x') ? 1 : 0) - (a.includes('x') ? 1 : 0));
  if (isMax) {
    let best = -Infinity;
    for (const m of moves) {
      c.move(m);
      best = Math.max(best, minimax(c, depth - 1, alpha, beta, false));
      c.undo();
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      c.move(m);
      best = Math.min(best, minimax(c, depth - 1, alpha, beta, true));
      c.undo();
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

/**
 * Async best-move finder.
 * Evaluates each root move in its own macrotask via setTimeout(0) so the
 * JS thread yields between moves — keeps the UI responsive at depth 4-5.
 */
export function getBestMoveAsync(
  fen: string,
  depth: number,
  forColor: Color,
): Promise<Move | null> {
  return new Promise((resolve) => {
    let c: Chess;
    try {
      c = new Chess(fen);
    } catch {
      resolve(null); return;
    }
    const moves = c.moves({ verbose: true });
    if (!moves.length) { resolve(null); return; }

    const safeDepth = Math.min(Math.max(depth, 1), 5);
    let bestMove: Move = moves[0];
    let bestVal = forColor === 'b' ? Infinity : -Infinity;
    let idx = 0;

    const step = () => {
      if (idx >= moves.length) { resolve(bestMove); return; }
      const m = moves[idx++];
      try {
        c.move(m);
        const val = minimax(c, Math.max(safeDepth - 1, 1), -Infinity, Infinity, forColor === 'b');
        c.undo();
        if (forColor === 'b' ? val < bestVal : val > bestVal) {
          bestVal = val;
          bestMove = m;
        }
      } catch {
        try { c.undo(); } catch {}
      }
      setTimeout(step, 0);
    };

    setTimeout(step, 0);
  });
}
