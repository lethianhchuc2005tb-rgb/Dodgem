import type { Board, Color, Move, Position } from './types.js';
import { getAllMoves, applyMove, checkWin } from './board.js';   // <-- đã bỏ countPieces

/**
 * Tính khoảng cách ngắn nhất từ pawn đến đích bằng BFS
 */
function shortestPathDistance(board: Board, color: Color): number {
  const size = board.length;
  let start: Position | null = null;

  // Tìm vị trí pawn hiện tại
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] === color) {
        start = { r, c };
        break;
      }
    }
    if (start) break;
  }
  if (!start) return 9999;

  const goal = color === 'white' ? 0 : size - 1; // white về row 0, black về col cuối

  const queue: Array<{ r: number; c: number; dist: number }> = [{ r: start.r, c: start.c, dist: 0 }];
  const visited: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  visited[start.r][start.c] = true;

  // Hướng di chuyển (ưu tiên hướng chính trước)
  const dirs = color === 'white'
    ? [[-1, 0], [0, -1], [0, 1], [1, 0]]   // white ưu tiên lên
    : [[0, 1], [-1, 0], [1, 0], [0, -1]];  // black ưu tiên sang phải

  while (queue.length > 0) {
    const { r, c, dist } = queue.shift()!;

    // Kiểm tra đã đến đích chưa
    if (color === 'white' && r === goal) return dist;
    if (color === 'black' && c === goal) return dist;

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;

      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      if (visited[nr][nc]) continue;
      if (board[nr][nc] !== null) continue; // không đi vào ô có quân (cả mình lẫn đối thủ)

      visited[nr][nc] = true;
      queue.push({ r: nr, c: nc, dist: dist + 1 });
    }
  }

  return 9999; // bị kẹt hoàn toàn
}

/**
 * Hàm đánh giá bàn cờ từ góc nhìn của White (AI)
 */
function evaluate(board: Board): number {
  const whiteDist = shortestPathDistance(board, 'white');
  const blackDist = shortestPathDistance(board, 'black');

  let score = (blackDist - whiteDist) * 20;

  // Bonus nếu mình gần thắng hơn nhiều
  score += (15 - whiteDist) * 8;

  // Phạt nặng nếu mình bị kẹt, thưởng nếu đối thủ bị kẹt
  if (whiteDist > 50) score -= 500;
  if (blackDist > 50) score += 500;

  return Math.round(score);
}

/**
 * Minimax với Alpha-Beta Pruning
 */
function minimax(
  board: Board,
  depth: number,
  isMax: boolean,
  alpha: number,
  beta: number
): number {
  if (checkWin(board, 'white')) return 100000 + depth;
  if (checkWin(board, 'black')) return -100000 - depth;
  if (depth === 0) return evaluate(board);

  const color: Color = isMax ? 'white' : 'black';
  let moves = getAllMoves(board, color);

  if (moves.length === 0) {
    return isMax ? -50000 : 50000;
  }

  // Move ordering: ưu tiên nước tiến gần đích
  moves.sort((a, b) => {
    let progressA = 0, progressB = 0;

    if (color === 'white') {
      progressA = a.from.r - (a.to?.r ?? a.from.r);
      progressB = b.from.r - (b.to?.r ?? b.from.r);
    } else {
      progressA = (a.to?.c ?? a.from.c) - a.from.c;
      progressB = (b.to?.c ?? b.from.c) - b.from.c;
    }
    return progressB - progressA; // tiến xa hơn ưu tiên trước
  });

  if (isMax) {
    let best = -Infinity;
    for (const move of moves) {
      const nb = applyMove(board, move);
      const val = minimax(nb, depth - 1, false, alpha, beta);
      best = Math.max(best, val);
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      const nb = applyMove(board, move);
      const val = minimax(nb, depth - 1, true, alpha, beta);
      best = Math.min(best, val);
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

/**
 * Chọn nước đi tốt nhất cho AI (White)
 */
export function getBestAIMove(board: Board): Move | null {
  const size = board.length;
  // Vì không có tường, có thể tăng depth cao hơn một chút
  const depth = size <= 3 ? 6 : size <= 4 ? 5 : 4;

  const moves = getAllMoves(board, 'white');
  if (moves.length === 0) return null;

  let bestVal = -Infinity;
  let bestMove: Move | null = null;

  for (const move of moves) {
    const nb = applyMove(board, move);
    const val = minimax(nb, depth - 1, false, -Infinity, Infinity);

    if (val > bestVal) {
      bestVal = val;
      bestMove = move;
    }
  }

  return bestMove;
}