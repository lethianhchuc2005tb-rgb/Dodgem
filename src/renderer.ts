import type { GameState, ScreenId } from './types.js';
import { getValidMoves } from './board.js';

const PIECES: Record<string, string> = {
  black: '♟',
  white: '♙',
};

/** Chuyển sang màn hình chỉ định */
export function showScreen(id: ScreenId): void {
  document.querySelectorAll<HTMLElement>('.screen').forEach(s =>
    s.classList.remove('active')
  );
  document.getElementById(id)?.classList.add('active');
}

/** Vẽ lại toàn bộ bàn cờ */
export function renderBoard(
  state: GameState,
  onCellClick: (r: number, c: number) => void
): void {
  const container = document.getElementById('board-container');
  if (!container) return;

  const { size, board, selected } = state;

  const grid = document.createElement('div');
  grid.className = `board board-${size}`;
  grid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;

  // Danh sách ô hợp lệ từ quân đang chọn
  const validPositions = selected
    ? getValidMoves(board, selected.r, selected.c)
        .filter(m => !m.exit)
        .map(m => `${m.to.r}-${m.to.c}`)
    : [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset['r'] = String(r);
      cell.dataset['c'] = String(c);

      // Ô đang chọn
      if (selected?.r === r && selected?.c === c)
        cell.classList.add('selected');

      // Ô có thể đi đến
      if (validPositions.includes(`${r}-${c}`))
        cell.classList.add('valid-move');

      // Vẽ quân cờ
      const piece = board[r][c];
      if (piece) {
        const span = document.createElement('span');
        span.className = `piece piece-${piece}`;
        span.textContent = PIECES[piece];
        cell.appendChild(span);
      }

      cell.addEventListener('click', () => onCellClick(r, c));
      grid.appendChild(cell);
    }
  }

  container.innerHTML = '';
  container.appendChild(grid);

  // Cập nhật sidebar
  const turnEl = document.getElementById('turn-indicator');
  const sbBlack = document.getElementById('score-black');
  const sbWhite = document.getElementById('score-white');
  if (turnEl) turnEl.textContent = PIECES[state.turn];
  if (sbBlack) sbBlack.textContent = String(state.scoreBlack);
  if (sbWhite) sbWhite.textContent = String(state.scoreWhite);
}

/** Hiển thị thông báo AI đang suy nghĩ */
export function showAIThinking(show: boolean): void {
  const container = document.getElementById('board-container');
  if (!container) return;
  container.querySelector('.ai-thinking')?.remove();
  if (show) {
    const hint = document.createElement('div');
    hint.className = 'ai-thinking';
    hint.textContent = 'AI đang suy nghĩ…';
    container.appendChild(hint);
  }
}

/** Hiển thị màn hình kết quả */
export function showResult(winner: string, isPva: boolean): void {
  const label = document.getElementById('result-label');
  const pieceEl = document.getElementById('result-piece');
  if (!label || !pieceEl) return;

  if (isPva) {
    if (winner === 'black') {
      label.textContent = 'WINNER';
      label.className = 'result-title winner-title win';
      pieceEl.textContent = PIECES['black'];
      pieceEl.style.color = '#111';
    } else {
      // Người chơi thua → hiện quân đen (quân của người chơi)
      label.textContent = 'LOSER';
      label.className = 'result-title winner-title lose';
      pieceEl.textContent = PIECES['black'];
      pieceEl.style.color = '#111';
    }
  } else {
    label.textContent = winner === 'black' ? 'WINNER' : 'WINNER';
    label.className = 'result-title winner-title win';
    pieceEl.textContent = PIECES[winner];
    pieceEl.style.color = winner === 'black' ? '#111' : '#2c2c2c';
  }
}