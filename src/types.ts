/** Màu quân cờ */
export type Color = 'black' | 'white';

/** Một ô trên bàn cờ */
export type Cell = Color | null;

/** Bàn cờ 2D */
export type Board = Cell[][];

/** Chế độ chơi */
export type GameMode = 'pvp' | 'pva';

/** Tọa độ ô */
export interface Position {
  r: number;
  c: number;
}

/** Một nước đi */
export interface Move {
  from: Position;
  to: Position;
  exit: boolean; // true nếu quân thoát ra ngoài bàn
}

/** Trạng thái toàn bộ game */
export interface GameState {
  mode: GameMode;
  size: number;
  board: Board;
  turn: Color;
  selected: Position | null;
  scoreBlack: number;
  scoreWhite: number;
  gameOver: boolean;
  aiThinking: boolean;
}

/** Tên các màn hình */
export type ScreenId =
  | 'screen-menu'
  | 'screen-mode'
  | 'screen-rule'
  | 'screen-quit'
  | 'screen-game'
  | 'screen-winner';

/** Tham số tạo âm thanh */
export interface ToneOptions {
  frequency?: number;
  type?: OscillatorType;
  duration?: number;
  volume?: number;
  delay?: number;
}
