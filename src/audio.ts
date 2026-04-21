import type { ToneOptions } from './types.js';

const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)() as AudioContext;
let soundEnabled = true;

/** Khởi động lại AudioContext nếu bị trình duyệt suspend */
function resumeAudio(): void {
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

/** Phát một nốt đơn */
function playTone({
  frequency = 440,
  type = 'sine',
  duration = 0.15,
  volume = 0.3,
  delay = 0,
}: ToneOptions): void {
  if (!soundEnabled) return;
  resumeAudio();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.type = type;
  osc.frequency.value = frequency;

  const now = audioCtx.currentTime + delay;
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.start(now);
  osc.stop(now + duration);
}

/** Bật / tắt âm thanh, trả về trạng thái mới */
export function toggleSound(): boolean {
  resumeAudio();
  soundEnabled = !soundEnabled;
  if (soundEnabled) SFX.button();
  return soundEnabled;
}

/** Tập hợp hiệu ứng âm thanh */
export const SFX = {
  /** Chọn quân */
  select(): void {
    playTone({ frequency: 520, type: 'triangle', duration: 0.08, volume: 0.25 });
  },

  /** Di chuyển quân */
  move(): void {
    playTone({ frequency: 300, type: 'square', duration: 0.06, volume: 0.18 });
    playTone({ frequency: 420, type: 'square', duration: 0.08, volume: 0.15, delay: 0.05 });
  },

  /** Quân thoát ra ngoài bàn */
  exit(): void {
    playTone({ frequency: 660, type: 'sine', duration: 0.10, volume: 0.30 });
    playTone({ frequency: 880, type: 'sine', duration: 0.12, volume: 0.25, delay: 0.08 });
    playTone({ frequency: 1100, type: 'sine', duration: 0.15, volume: 0.20, delay: 0.18 });
  },

  /** Hủy chọn / nước không hợp lệ */
  cancel(): void {
    playTone({ frequency: 200, type: 'sawtooth', duration: 0.10, volume: 0.15 });
  },

  /** Nhấn nút menu */
  button(): void {
    playTone({ frequency: 480, type: 'sine', duration: 0.10, volume: 0.20 });
    playTone({ frequency: 600, type: 'sine', duration: 0.12, volume: 0.15, delay: 0.07 });
  },

  /** AI thực hiện nước đi */
  aiMove(): void {
    playTone({ frequency: 260, type: 'triangle', duration: 0.07, volume: 0.18 });
    playTone({ frequency: 340, type: 'triangle', duration: 0.09, volume: 0.15, delay: 0.06 });
  },

  /** Thắng cuộc */
  win(): void {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) =>
      playTone({ frequency: f, type: 'sine', duration: 0.25, volume: 0.28, delay: i * 0.13 })
    );
  },

  /** Thua cuộc */
  lose(): void {
    const notes = [400, 320, 250, 180];
    notes.forEach((f, i) =>
      playTone({ frequency: f, type: 'sawtooth', duration: 0.22, volume: 0.22, delay: i * 0.14 })
    );
  },
};
