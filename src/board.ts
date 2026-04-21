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

export function getValidMoves(board: Board, r: number, c: number): Move[] {
  const size = board.length;
  const color = board[r][c];
  if (!color) return [];

  const moves: Move[] = [];
  const from: Position = { r, c };

  if (color === 'black') {
    // Tiến sang phải (hướng chính)
    if (c + 1 >= size) {
      // Đứng ở cột cuối → thoát ra ngoài
      moves.push({ from, to: { r, c: size }, exit: true });
    } else if (board[r][c + 1] === null) {
      moves.push({ from, to: { r, c: c + 1 }, exit: false });
    }
    // Phụ: lên / xuống (không bị chặn bởi bất kỳ hướng nào)
    if (r - 1 >= 0 && board[r - 1][c] === null)
      moves.push({ from, to: { r: r - 1, c }, exit: false });
    if (r + 1 < size && board[r + 1][c] === null)
      moves.push({ from, to: { r: r + 1, c }, exit: false });
  } else {
    // Tiến lên trên (hướng chính)
    if (r - 1 < 0) {
      // Đứng ở hàng trên cùng → thoát ra ngoài
      moves.push({ from, to: { r: -1, c }, exit: true });
    } else if (board[r - 1][c] === null) {
      moves.push({ from, to: { r: r - 1, c }, exit: false });
    }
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
  for (const row of board) for (const cell of row) if (cell === color) return false;
  return true;
}