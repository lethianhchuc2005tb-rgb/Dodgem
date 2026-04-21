import type { GameState, Color } from './types.js';
import { initBoard, getValidMoves, getAllMoves, applyMove, checkWin } from './board.js';
import { getBestAIMove } from './ai.js';
import { SFX, toggleSound } from './audio.js';
import { showScreen, renderBoard, showAIThinking, showResult } from './renderer.js';

// ─── Trạng thái game ────────────────────────────────────────
const state: GameState = {
  mode: 'pvp',
  size: 3,
  board: [],
  turn: 'black',
  selected: null,
  scoreBlack: 0,
  scoreWhite: 0,
  gameOver: false,
  aiThinking: false,
};

// ─── Thoát game: đóng tab / cửa sổ ─────────────────────────
function exitGame(): void {
  SFX.button();
  window.close();
  // Fallback nếu window.close() bị chặn
  setTimeout(() => {
    document.body.innerHTML = `
      <div style="
        display:flex; flex-direction:column; align-items:center;
        justify-content:center; height:100vh; font-family:'Josefin Sans',sans-serif;
        background:#fff; color:#111;">
        <div style="font-size:3rem; font-weight:100; letter-spacing:0.2em; margin-bottom:24px;">DODGEM</div>
        <div style="font-size:1.1rem; color:#555; letter-spacing:0.1em;">Cảm ơn đã chơi! Bạn có thể đóng tab này.</div>
      </div>`;
  }, 200);
}

// ─── Khởi tạo game mới ──────────────────────────────────────
function startGame(): void {
  state.board = initBoard(state.size);
  state.turn = 'black';
  state.selected = null;
  state.gameOver = false;
  state.aiThinking = false;
  state.scoreBlack = 0;
  state.scoreWhite = 0;
  renderBoard(state, onCellClickWithExit);
  showScreen('screen-game');
}

// ─── Xử lý click ô cờ ───────────────────────────────────────
function onCellClickWithExit(r: number, c: number): void {
  if (state.gameOver || state.aiThinking) return;
  if (state.mode === 'pva' && state.turn === 'white') return;

  const piece = state.board[r][c];

  if (state.selected && state.selected.r === r && state.selected.c === c) {
    const moves = getValidMoves(state.board, state.selected.r, state.selected.c);
    const exitMove = moves.find(m => m.exit);
    if (exitMove) {
      SFX.select();
      executeMove(state.selected.r, state.selected.c, exitMove.to.r, exitMove.to.c);
      return;
    }
  }

  if (state.selected) {
    const moves = getValidMoves(state.board, state.selected.r, state.selected.c);
    const validMove = moves.find(m => !m.exit && m.to.r === r && m.to.c === c);
    if (validMove) {
      executeMove(state.selected.r, state.selected.c, r, c);
      return;
    }
    if (piece === state.turn) {
      SFX.select();
      state.selected = { r, c };
      renderBoard(state, onCellClickWithExit);
      return;
    }
    SFX.cancel();
    state.selected = null;
    renderBoard(state, onCellClickWithExit);
    return;
  }

  if (piece === state.turn) {
    SFX.select();
    state.selected = { r, c };
    renderBoard(state, onCellClickWithExit);
  }
}

function executeMove(fr: number, fc: number, tr: number, tc: number): void {
  const allMoves = getValidMoves(state.board, fr, fc);
  const move = allMoves.find(m => m.to.r === tr && m.to.c === tc);
  if (!move) return;

  const color: Color = state.board[fr][fc] as Color;
  state.board = applyMove(state.board, move);
  state.selected = null;

  // Âm thanh
  if (move.exit) {
    SFX.exit();
    if (color === 'black') state.scoreBlack++;
    else state.scoreWhite++;
  } else {
    if (state.mode === 'pva' && color === 'white') SFX.aiMove();
    else SFX.move();
  }

  // ====================== KIỂM TRA THẮNG ======================
  const opponentColor = color === 'black' ? 'white' : 'black';

  // Thắng theo 2 cách:
  // 1. Đưa hết quân của mình ra ngoài
  // 2. Chặn đối thủ không còn nước đi
  const wonByExit = checkWin(state.board, color);
  const opponentHasNoMoves = getAllMoves(state.board, opponentColor).length === 0;

  if (wonByExit || opponentHasNoMoves) {
    endGame(color);
    return;
  }

  // Đổi lượt
  state.turn = opponentColor;

  // Kiểm tra trường hợp đối thủ cũng không đi được sau khi đổi lượt
  if (getAllMoves(state.board, state.turn).length === 0) {
    endGame(color);
    return;
  }

  renderBoard(state, onCellClickWithExit);

  // AI chỉ chơi khi đến lượt White trong chế độ PVA
  if (state.mode === 'pva' && state.turn === 'white') {
    doAIMove();
  }
}

function doAIMove(): void {
  state.aiThinking = true;
  showAIThinking(true);
  setTimeout(() => {
    const move = getBestAIMove(state.board, state.size <= 3 ? 900 : state.size === 4 ? 1800 : 2800);
    showAIThinking(false);
    state.aiThinking = false;
    if (move) executeMove(move.from.r, move.from.c, move.to.r, move.to.c);
  }, 450);
}

function endGame(winner: Color): void {
  state.gameOver = true;
  renderBoard(state, onCellClickWithExit);

  if (state.mode === 'pva') {
    winner === 'black' ? SFX.win() : SFX.lose();
  } else {
    SFX.win();
  }

  setTimeout(() => {
    showResult(winner, state.mode === 'pva');
    showScreen('screen-winner');
  }, 600);
}

// ─── Phím tắt ───────────────────────────────────────────────
document.addEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key === 'e' || e.key === 'E') {
    if (state.selected && !state.gameOver) {
      const moves = getValidMoves(state.board, state.selected.r, state.selected.c);
      const exitMove = moves.find(m => m.exit);
      if (exitMove) executeMove(state.selected.r, state.selected.c, exitMove.to.r, exitMove.to.c);
    }
  }
  if (e.key === 'Escape') {
    SFX.cancel();
    state.selected = null;
    renderBoard(state, onCellClickWithExit);
  }
});

// ─── Gán sự kiện nút ────────────────────────────────────────
document.getElementById('btn-start')?.addEventListener('click', () => { SFX.button(); showScreen('screen-mode'); });
document.getElementById('btn-rule')?.addEventListener('click', () => { SFX.button(); showScreen('screen-rule'); });
document.getElementById('btn-quit')?.addEventListener('click', () => { SFX.button(); showScreen('screen-quit'); });

document.querySelectorAll<HTMLButtonElement>('.diamond-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    SFX.select();
    document.querySelectorAll('.diamond-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.mode = btn.dataset['mode'] as GameState['mode'];
  });
});

document.querySelectorAll<HTMLButtonElement>('.size-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    SFX.select();
    document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.size = parseInt(btn.dataset['size'] ?? '3');
  });
});

document.getElementById('btn-close-mode')?.addEventListener('click', () => { SFX.cancel(); showScreen('screen-menu'); });
document.getElementById('btn-fight')?.addEventListener('click', () => { SFX.button(); startGame(); });
document.getElementById('btn-close-rule')?.addEventListener('click', () => { SFX.cancel(); showScreen('screen-menu'); });

// Quit confirm: ✕ đỏ → về menu | ✓ xanh → thoát hẳn
document.getElementById('btn-no')?.addEventListener('click', () => { SFX.cancel(); showScreen('screen-menu'); });
document.getElementById('btn-yes')?.addEventListener('click', () => { exitGame(); });

document.getElementById('btn-home')?.addEventListener('click', () => { SFX.button(); showScreen('screen-menu'); });
document.getElementById('btn-restart')?.addEventListener('click', () => { SFX.button(); startGame(); });
document.getElementById('btn-home2')?.addEventListener('click', () => { SFX.button(); showScreen('screen-menu'); });
document.getElementById('btn-restart2')?.addEventListener('click', () => { SFX.button(); startGame(); });

// === QUẢN LÝ ĐỒNG BỘ NÚT ÂM THANH TRÊN MỌI MÀN HÌNH ===
const soundBtn = document.getElementById('btn-sound');
let soundOn = true;

// Hàm cập nhật tất cả icon loa trên giao diện
function updateSoundDisplay() {
  document.querySelectorAll('.sound-icon-text').forEach(icon => {
    icon.textContent = soundOn ? '🔊' : '🔇';
  });
}

// Khởi tạo hiển thị ban đầu khi mới vào game
updateSoundDisplay();

soundBtn?.addEventListener('click', () => {
  soundOn = toggleSound(); // Hàm từ audio.ts
  updateSoundDisplay();    // Cập nhật lại toàn bộ icon
});

// Lắng nghe sự kiện click cho nút loa trong màn hình lúc đang chơi
document.getElementById('btn-sound-game')?.addEventListener('click', () => {
  soundOn = toggleSound();
  updateSoundDisplay();
});
