import type { Board, Color, Move } from './types.js';
import { getAllMoves, applyMove, checkWin, countPieces } from './board.js';

type TTFlag = 'exact' | 'lower' | 'upper';
interface TTEntry { depth: number; score: number; flag: TTFlag; bestMove?: Move }
const ttMap = new Map<string, TTEntry>();
const TT_MAX_SIZE = 600_000;

function boardKey(board: Board, whiteTurn: boolean): string {
  let k = whiteTurn ? 'W' : 'B';
  for (const row of board)
    for (const cell of row)
      k += cell === 'white' ? 'w' : cell === 'black' ? 'b' : '.';
  return k;
}

// ─── Killer + History ────────────────────────────────────────────────────────

const MAX_PLY = 40;
const killers: Array<[Move | null, Move | null]> =
  Array.from({ length: MAX_PLY }, () => [null, null]);
const historyTable = new Map<string, number>();

function moveKey(m: Move): string { return `${m.from.r}${m.from.c}${m.to.r}${m.to.c}`; }

function movesEqual(a: Move | null, b: Move | null): boolean {
  if (!a || !b) return false;
  return a.from.r === b.from.r && a.from.c === b.from.c
      && a.to.r   === b.to.r   && a.to.c   === b.to.c;
}

function storeKiller(ply: number, move: Move): void {
  if (move.exit || ply >= MAX_PLY) return;
  if (!movesEqual(killers[ply][0], move)) {
    killers[ply][1] = killers[ply][0];
    killers[ply][0] = move;
  }
}

function addHistory(move: Move, depth: number): void {
  const k = moveKey(move);
  historyTable.set(k, (historyTable.get(k) ?? 0) + depth * depth);
}

// ═══════════════════════════════════════════════════════════════════════════════
// EVALUATION
// ═══════════════════════════════════════════════════════════════════════════════

const INF       = 1_000_000;
const WIN_SCORE =   900_000;

function exitCost(board: Board, r: number, c: number, color: Color): number {
  const size = board.length;
  let cost = color === 'white' ? r + 1 : (size - c);
  let blockers = 0;

  if (color === 'white') {
    // Đếm quân đen trên cùng CỘT c, ở các hàng phía trên (rr < r)
    for (let rr = 0; rr < r; rr++)
      if (board[rr][c] === 'black') blockers++;
  } else {
    // Đếm quân trắng trên cùng HÀNG r, ở các cột phía phải (cc > c)
    for (let cc = c + 1; cc < size; cc++)
      if (board[r][cc] === 'white') blockers++;
  }

  if (blockers > 0) {
    const frontBlocked = color === 'white'
      ? (r > 0 && board[r - 1][c] !== null)
      : (c < size - 1 && board[r][c + 1] !== null);
    const canSide = color === 'white'
      ? ((c > 0 && board[r][c - 1] === null) || (c < size - 1 && board[r][c + 1] === null))
      : ((r > 0 && board[r - 1][c] === null) || (r < size - 1 && board[r + 1][c] === null));

    if (frontBlocked && !canSide) {
      cost += 30; // hoàn toàn kẹt: cực kỳ tệ
    } else {
      cost += blockers * 3;
    }
  }
  return cost;
}

function totalExitCost(board: Board, color: Color): number {
  const size = board.length;
  let total = 0;
  for (let r = 0; r < size; r++)
    for (let c = 0; c < size; c++)
      if (board[r][c] === color)
        total += exitCost(board, r, c, color);
  return total;
}

function blockValue(board: Board, myColor: Color): number {
  const size = board.length;
  const opp: Color = myColor === 'white' ? 'black' : 'white';
  let val = 0;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] !== myColor) continue;

      if (myColor === 'white') {
        // White tại (r,c): có Black nào ở cùng hàng, bên trái không?
        for (let cc = 0; cc < c; cc++) {
          if (board[r][cc] === opp) {
            // Khoảng cách Black→White = c - cc: càng gần thì block càng mạnh
            val += 2 + Math.max(0, 3 - (c - cc));
            break;
          }
        }
      } else {
        // Black tại (r,c): có White nào ở cùng cột, bên dưới không?
        for (let rr = r + 1; rr < size; rr++) {
          if (board[rr][c] === opp) {
            val += 2 + Math.max(0, 3 - (rr - r));
            break;
          }
        }
      }
    }
  }
  return val;
}


function mobility(board: Board, color: Color): number {
  return getAllMoves(board, color).length;
}

function hasImmediateWin(board: Board, color: Color): boolean {
  const opp: Color = color === 'white' ? 'black' : 'white';
  for (const move of getAllMoves(board, color)) {
    const nb = applyMove(board, move);
    if (checkWin(nb, color) || getAllMoves(nb, opp).length === 0) return true;
  }
  return false;
}

function immediateExitCount(board: Board, color: Color): number {
  return getAllMoves(board, color).filter(m => m.exit).length;
}

function openExitLanes(board: Board, color: Color): number {
  const size = board.length;
  let lanes = 0;

  if (color === 'white') {
    for (let c = 0; c < size; c++) {
      let hasWhite = false;
      let blocked = false;
      for (let r = 0; r < size; r++) {
        if (board[r][c] === 'white') hasWhite = true;
        if (hasWhite && board[r][c] === 'black') blocked = true;
      }
      if (hasWhite && !blocked) lanes++;
    }
  } else {
    for (let r = 0; r < size; r++) {
      let hasBlack = false;
      let blocked = false;
      for (let c = size - 1; c >= 0; c--) {
        if (board[r][c] === 'black') hasBlack = true;
        if (hasBlack && board[r][c] === 'white') blocked = true;
      }
      if (hasBlack && !blocked) lanes++;
    }
  }

  return lanes;
}

/**
 * Hàm evaluate chính — trả về điểm theo góc nhìn WHITE (AI).
 * Dương = tốt cho White. Âm = tốt cho Black.
 */
function evaluate(board: Board): number {
  const wLeft = countPieces(board, 'white');
  const bLeft = countPieces(board, 'black');

  // Terminal checks (không nên đến đây nhưng để an toàn)
  if (wLeft === 0) return  WIN_SCORE - 50;
  if (bLeft === 0) return -(WIN_SCORE - 50);

  const size      = board.length;
  const startCnt  = size - 1;
  const wExited   = startCnt - wLeft;
  const bExited   = startCnt - bLeft;

  const wCost = totalExitCost(board, 'white');
  const bCost = totalExitCost(board, 'black');

  // ── Số lượt ước tính đến khi thắng (metric quan trọng nhất) ──
  let score = (bCost - wCost) * 90;

  // ── Quân đã thoát (lợi thế vĩnh viễn) ──
  score += (wExited - bExited) * 260;

  // Tactical pressure matters a lot in Dodgem: one open exit can decide the game.
  score += immediateExitCount(board, 'white') * 420;
  score -= immediateExitCount(board, 'black') * 520;
  score += openExitLanes(board, 'white') * 55;
  score -= openExitLanes(board, 'black') * 70;
  if (hasImmediateWin(board, 'white')) score += 25_000;
  if (hasImmediateWin(board, 'black')) score -= 35_000;

  // ── Sức mạnh cản đường ──
  score += blockValue(board, 'white') * 15;
  score -= blockValue(board, 'black') * 12;

  // ── Mobility: ít nước đi = gần bị kẹt ──
  const wMob = mobility(board, 'white');
  const bMob = mobility(board, 'black');
  // Cực kỳ quan trọng khi đối thủ gần bị stalemate
  if (bMob === 0) score += 500_000; // ta thắng ngay
  if (wMob === 0) score -= 500_000;
  score += (wMob - bMob) * 8;

  // ── Positional bonus: White muốn ở hàng cao (r nhỏ), Black muốn ở cột phải ──
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] === 'white') {
        score += (size - 1 - r) * 6;           // tiến gần exit
        if (r === 0) score += 100;              // sẵn sàng thoát ngay
      }
      if (board[r][c] === 'black') {
        score -= c * 6;
        if (c === size - 1) score -= 80;
      }
    }
  }

  return score;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MOVE ORDERING
// ═══════════════════════════════════════════════════════════════════════════════

function scoreMove(
  move: Move, color: Color, board: Board, ply: number, ttBest?: Move
): number {
  if (ttBest && movesEqual(move, ttBest)) return 10_000_000;
  if (move.exit)                          return  9_000_000;

  // Stalemate win?
  const nb  = applyMove(board, move);
  const opp: Color = color === 'white' ? 'black' : 'white';
  if (getAllMoves(nb, opp).length === 0)  return  8_500_000;
  if (hasImmediateWin(nb, opp))            return -8_500_000;

  if (ply < MAX_PLY) {
    if (movesEqual(move, killers[ply][0])) return 8_000_000;
    if (movesEqual(move, killers[ply][1])) return 7_500_000;
  }

  let s = Math.min(historyTable.get(moveKey(move)) ?? 0, 7_000_000);
  const size = board.length;

  if (color === 'white') {
    if (move.to.r < move.from.r) s += 3000;        // tiến lên (hướng chính)
    s += (size - 1 - move.to.r) * 80;              // gần exit hơn
    if (move.from.r === 0) s += 2000;              // sắp thoát
    // Ưu tiên cột không có quân đen phía trên
    let clear = true;
    for (let rr = 0; rr < move.to.r; rr++)
      if (nb[rr][move.to.c] !== null) { clear = false; break; }
    if (clear) s += 2000;
  } else {
    if (move.to.c > move.from.c) s += 3000;
    s += move.to.c * 80;
    if (move.from.c === size - 1) s += 2000;
    let clear = true;
    for (let cc = move.to.c + 1; cc < size; cc++)
      if (nb[move.to.r][cc] !== null) { clear = false; break; }
    if (clear) s += 2000;
  }

  return s;
}

function orderMoves(
  moves: Move[], color: Color, board: Board, ply: number, ttBest?: Move
): Move[] {
  if (moves.length <= 1) return moves;
  return moves
    .map(m => ({ m, s: scoreMove(m, color, board, ply, ttBest) }))
    .sort((a, b) => b.s - a.s)
    .map(x => x.m);
}

// ═══════════════════════════════════════════════════════════════════════════════
// SEARCH  —  Negamax + PVS + TT + Killers + History + LMR + Extensions
// ═══════════════════════════════════════════════════════════════════════════════

let searchStart = 0;
let timeLimitMs = 2000;
let aborted     = false;
let nodes       = 0;

function checkTime(): void {
  if ((nodes & 0xFFF) === 0 && Date.now() - searchStart > timeLimitMs)
    aborted = true;
}

/**
 * Negamax: trả về điểm từ góc nhìn người đang ĐI (dương = tốt cho tôi).
 */
function negamax(
  board: Board,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  whiteTurn: boolean
): number {
  nodes++;
  checkTime();
  if (aborted) return 0;

  const color: Color    = whiteTurn ? 'white' : 'black';
  const oppColor: Color = whiteTurn ? 'black' : 'white';

  // Thắng thua
  if (checkWin(board, color))    return  WIN_SCORE - ply;
  if (checkWin(board, oppColor)) return -(WIN_SCORE - ply);

  const myMoves = getAllMoves(board, color);
  if (myMoves.length === 0) return -(WIN_SCORE - ply); // bị kẹt → thua

  if (depth === 0) {
    const e = evaluate(board);
    return whiteTurn ? e : -e;
  }

  // TT
  const key = boardKey(board, whiteTurn);
  const tte = ttMap.get(key);
  let ttBest: Move | undefined;
  if (tte) {
    ttBest = tte.bestMove;
    if (tte.depth >= depth) {
      const s = tte.score;
      if (tte.flag === 'exact') return s;
      if (tte.flag === 'lower' && s > alpha) alpha = s;
      if (tte.flag === 'upper' && s < beta)  beta  = s;
      if (alpha >= beta) return s;
    }
  }

  const ordered   = orderMoves(myMoves, color, board, ply, ttBest);
  const origAlpha = alpha;
  let best     = -INF;
  let bestMove: Move | undefined;

  for (let i = 0; i < ordered.length; i++) {
    const move = ordered[i];
    const nb   = applyMove(board, move);

    const oppMovesAfter = getAllMoves(nb, oppColor).length;
    const isForcing     = move.exit || checkWin(nb, color) || oppMovesAfter === 0;
    const ext           = isForcing ? 1 : 0;

    // LMR: không áp dụng cho nước tiến (hướng chính), cạnh exit, hoặc early moves
    let red = 0;
    if (!isForcing && depth >= 3 && i >= 4 && ply > 0) {
      const size = board.length;
      const isForwardMove = (color === 'white' && move.to.r < move.from.r)
                         || (color === 'black' && move.to.c > move.from.c);
      const nearExit = (color === 'white' && move.from.r <= 1)
                    || (color === 'black' && move.from.c >= size - 2);
      if (!isForwardMove && !nearExit) red = i >= 8 ? 2 : 1;
    }

    let score = 0;

    if (i === 0) {
      score = -negamax(nb, depth - 1 + ext, -beta, -alpha, ply + 1, !whiteTurn);
    } else if (red > 0) {
      // LMR: thử depth thấp hơn với cửa sổ hẹp
      score = -negamax(nb, depth - 1 - red + ext, -alpha - 1, -alpha, ply + 1, !whiteTurn);
      // Nếu có vẻ tốt, tìm lại full depth
      if (!aborted && score > alpha) {
        score = -negamax(nb, depth - 1 + ext, -beta, -alpha, ply + 1, !whiteTurn);
      }
    } else {
      // PVS null window
      score = -negamax(nb, depth - 1 + ext, -alpha - 1, -alpha, ply + 1, !whiteTurn);
      if (!aborted && score > alpha && score < beta) {
        score = -negamax(nb, depth - 1 + ext, -beta, -alpha, ply + 1, !whiteTurn);
      }
    }

    if (aborted) break;

    if (score > best) { best = score; bestMove = move; }
    if (score > alpha) alpha = score;
    if (alpha >= beta) {
      storeKiller(ply, move);
      addHistory(move, depth);
      break;
    }
  }

  if (!aborted && bestMove) {
    if (ttMap.size >= TT_MAX_SIZE) ttMap.clear();
    const flag: TTFlag =
      best <= origAlpha ? 'upper' :
      best >= beta      ? 'lower' : 'exact';
    ttMap.set(key, { depth, score: best, flag, bestMove });
  }

  return best;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ROOT  —  Iterative Deepening + Aspiration Windows
// ═══════════════════════════════════════════════════════════════════════════════

export function getBestAIMove(board: Board, timeLimitOverride?: number): Move | null {
  const size        = board.length;
  const totalPieces = countPieces(board, 'white') + countPieces(board, 'black');

  timeLimitMs  = timeLimitOverride ?? (size <= 3 ? 800 : size === 4 ? 1500 : 2500);
  searchStart  = Date.now();
  aborted      = false;
  nodes        = 0;

  for (let i = 0; i < MAX_PLY; i++) killers[i] = [null, null];
  historyTable.clear();

  let maxDepth = size <= 3 ? 24 : size === 4 ? 18 : size === 5 ? 14 : 10;
  if      (totalPieces <= 2) maxDepth += 8;
  else if (totalPieces <= 4) maxDepth += 5;
  else if (totalPieces <= 6) maxDepth += 3;

  const allMoves = getAllMoves(board, 'white');
  if (allMoves.length === 0) return null;
  if (allMoves.length === 1) return allMoves[0];

  // ── Kiểm tra nước thắng ngay (depth 0) ──────────────────────────────────

  // 1. Thoát ngay

  // 2. Đưa hết quân ra
  for (const m of allMoves) {
    const nb = applyMove(board, m);
    if (checkWin(nb, 'white')) return m;
  }

  // 3. Khiến đối thủ hết nước
  for (const m of allMoves) {
    const nb = applyMove(board, m);
    if (getAllMoves(nb, 'black').length === 0) return m;
  }

  // 4. Chặn nước thoát ngay của Black (tìm nước chặn TỐT NHẤT, không phải đầu tiên)
  const safeMoves = allMoves.filter(m => !hasImmediateWin(applyMove(board, m), 'black'));
  const candidateMoves = safeMoves.length > 0 ? safeMoves : allMoves;

  const blackExits = getAllMoves(board, 'black').filter(m => m.exit);
  if (blackExits.length > 0) {
    let bestBlocker: Move | null = null;
    let bestBlockerVal = -INF;
    for (const wm of candidateMoves) {
      const nb          = applyMove(board, wm);
      const stillExits  = getAllMoves(nb, 'black').some(m => m.exit);
      if (!stillExits) {
        const v = evaluate(nb);
        if (v > bestBlockerVal) { bestBlockerVal = v; bestBlocker = wm; }
      }
    }
    if (bestBlocker) return bestBlocker;
  }

  // ── Iterative Deepening ───────────────────────────────────────────────────

  let bestMove  = orderMoves(candidateMoves, 'white', board, 0)[0];
  let prevScore = evaluate(board);

  for (let depth = 2; depth <= maxDepth; depth++) {
    if (Date.now() - searchStart >= timeLimitMs) break;

    const delta = 80;
    let lo = depth >= 5 ? prevScore - delta : -INF;
    let hi = depth >= 5 ? prevScore + delta :  INF;
    let iterBest  = bestMove;
    let iterScore = -INF;
    let failLow = 0, failHigh = 0;

    aspLoop: while (true) {
      aborted    = false;
      iterScore  = -INF;
      iterBest   = bestMove;

      const rootTTBest = ttMap.get(boardKey(board, true))?.bestMove;
      const rootMoves  = orderMoves(candidateMoves, 'white', board, 0, rootTTBest);
      let   rootAlpha  = lo;

      for (let i = 0; i < rootMoves.length; i++) {
        if (Date.now() - searchStart >= timeLimitMs) { aborted = true; break aspLoop; }

        const move = rootMoves[i];
        const nb   = applyMove(board, move);
        const isF  = move.exit || checkWin(nb, 'white') || getAllMoves(nb, 'black').length === 0;
        const ext  = isF ? 1 : 0;

        // Root: child là black's turn → negamax trả về black-perspective → đảo dấu
        let score = 0;
        if (i === 0) {
          score = -negamax(nb, depth - 1 + ext, -hi, -rootAlpha, 1, false);
        } else {
          score = -negamax(nb, depth - 1 + ext, -rootAlpha - 1, -rootAlpha, 1, false);
          if (!aborted && score > rootAlpha && score < hi) {
            score = -negamax(nb, depth - 1 + ext, -hi, -rootAlpha, 1, false);
          }
        }

        if (aborted) break aspLoop;

        if (score > iterScore) { iterScore = score; iterBest = move; }
        if (score > rootAlpha) rootAlpha = score;
        if (rootAlpha >= hi) break;
      }

      if (aborted) break;

      // Mở rộng cửa sổ nếu fail
      if (iterScore <= lo) {
        failLow++;
        if (failLow >= 3) { lo = -INF; hi = INF; }
        else { hi = lo + 1; lo = iterScore - delta * (1 << failLow); }
      } else if (iterScore >= hi) {
        failHigh++;
        if (failHigh >= 3) { lo = -INF; hi = INF; }
        else hi = iterScore + delta * (1 << failHigh);
      } else {
        break;
      }
    }

    if (!aborted && iterScore > -INF) {
      bestMove  = iterBest;
      prevScore = iterScore;
      if (ttMap.size < TT_MAX_SIZE)
        ttMap.set(boardKey(board, true), { depth, score: prevScore, flag: 'exact', bestMove });
    }

    if (Math.abs(prevScore) >= WIN_SCORE - 1000) break;
  }

  return bestMove;
}
