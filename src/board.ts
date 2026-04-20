import type { Board, Color, Move, Position } from './types.js';

/** Khởi tạo bàn cờ mới theo kích thước */
export function initBoard(size: number): Board {
  const board: Board = Array.from({ length: size }, () => Array(size).fill(null));
  // Quân đen: cột trái, từ hàng 0 đến size-2
  for (let r = 0; r < size - 1; r++) board[r][0] = 'black';
  // Quân trắng: hàng dưới, từ cột 1 đến size-1
  for (let c = 1; c < size; c++) board[size - 1][c] = 'white';
  return board;
}

/**
 * Lấy danh sách nước đi hợp lệ cho quân tại (r, c).
 * - Đen: tiến sang phải, có thể lên/xuống. Thoát cạnh phải.
 * - Trắng: tiến lên trên, có thể sang trái/phải. Thoát cạnh trên.
 */
export function getValidMoves(board: Board, r: number, c: number): Move[] {
  const size = board.length;
  const color = board[r][c];
  if (!color) return [];

  const moves: Move[] = [];
  const from: Position = { r, c };

  if (color === 'black') {
    // Tiến sang phải
    if (c + 1 < size && board[r][c + 1] === null)
      moves.push({ from, to: { r, c: c + 1 }, exit: false });
    else if (c + 1 >= size)
      moves.push({ from, to: { r, c: size }, exit: true });
    // Phụ: lên / xuống
    if (r - 1 >= 0 && board[r - 1][c] === null)
      moves.push({ from, to: { r: r - 1, c }, exit: false });
    if (r + 1 < size && board[r + 1][c] === null)
      moves.push({ from, to: { r: r + 1, c }, exit: false });
  } else {
    // Tiến lên trên
    if (r - 1 >= 0 && board[r - 1][c] === null)
      moves.push({ from, to: { r: r - 1, c }, exit: false });
    else if (r - 1 < 0)
      moves.push({ from, to: { r: -1, c }, exit: true });
    // Phụ: sang phải / trái
    if (c + 1 < size && board[r][c + 1] === null)
      moves.push({ from, to: { r, c: c + 1 }, exit: false });
    if (c - 1 >= 0 && board[r][c - 1] === null)
      moves.push({ from, to: { r, c: c - 1 }, exit: false });
  }

  return moves;
}

/** Tất cả nước đi hợp lệ của một màu */
export function getAllMoves(board: Board, color: Color): Move[] {
  const size = board.length;
  const moves: Move[] = [];
  for (let r = 0; r < size; r++)
    for (let c = 0; c < size; c++)
      if (board[r][c] === color)
        moves.push(...getValidMoves(board, r, c));
  return moves;
}

/** Áp dụng nước đi, trả về bàn cờ mới (immutable) */
export function applyMove(board: Board, move: Move): Board {
  const nb: Board = board.map(row => [...row]);
  nb[move.from.r][move.from.c] = null;
  if (!move.exit) nb[move.to.r][move.to.c] = board[move.from.r][move.from.c];
  return nb;
}

/** Đếm số quân còn trên bàn */
export function countPieces(board: Board, color: Color): number {
  let count = 0;
  for (const row of board) for (const cell of row) if (cell === color) count++;
  return count;
}

/** Kiểm tra thắng: không còn quân nào trên bàn */
export function checkWin(board: Board, color: Color): boolean {
  return countPieces(board, color) === 0;
}
