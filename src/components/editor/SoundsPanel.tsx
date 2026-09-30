"use client";

// Sounds tab — the ten built-in synthesized sounds. Kids pick them in the
// "play sound" block; this panel lists them with a live preview. There are
// no audio files to manage: each sound is a small Web Audio sketch rendered
// on demand (same shapes the generated engine uses).

const SOUNDS: Array<{ name: string; icon: string; desc: string }> = [
  { name: "beep", icon: "🔔", desc: "Short square beep" },
  { name: "pop", icon: "🫧", desc: "Soft rising pop" },
  { name: "jump", icon: "🦘", desc: "Upward sweep" },
  { name: "collect", icon: "🪙", desc: "Three-note ding" },
  { name: "hurt", icon: "💥", desc: "Low buzz" },
  { name: "win", icon: "🎉", desc: "Rising fanfare" },
  { name: "lose", icon: "😢", desc: "Falling tone" },
  { name: "click", icon: "👆", desc: "Tiny click" },
  { name: "sparkle", icon: "✨", desc: "Sparkly arpeggio" },
  { name: "whoosh", icon: "🌪️", desc: "Sweeping whoosh" },
];

let _audioCtx: AudioContext | null = null;
function ctx() {
  if (!_audioCtx) _audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  return _audioCtx;
}

function play(name: string) {
  const ac = ctx();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.connect(gain);
  gain.connect(ac.destination);
  const t = ac.currentTime;
  const set = (freqs: Array<[number, number]>, wave: OscillatorType, vol: number, dur: number) => {
    osc.type = wave;
    if (freqs.length === 1) {
      osc.frequency.setValueAtTime(freqs[0][0], t);
      if (freqs[0][1] !== freqs[0][0]) osc.frequency.exponentialRampToValueAtTime(freqs[0][1] || 1, t + dur);
    } else {
      freqs.forEach(([f], i) => osc.frequency.setValueAtTime(f, t + i * 0.08));
    }
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.start(t);
    osc.stop(t + dur);
  };
  switch (name) {
    case "beep": set([[440, 440]], "square", 0.12, 0.15); break;
    case "pop": set([[600, 200]], "sine", 0.15, 0.12); break;
    case "jump": set([[300, 900]], "sine", 0.12, 0.18); break;
    case "collect": set([[523, 523], [659, 659], [784, 784]], "sine", 0.14, 0.26); break;
    case "hurt": set([[200, 80]], "sawtooth", 0.12, 0.28); break;
    case "win": set([[523, 523], [659, 659], [784, 784], [1047, 1047]], "sine", 0.15, 0.5); break;
    case "lose": set([[400, 100]], "sawtooth", 0.12, 0.5); break;
    case "click": set([[800, 800]], "square", 0.08, 0.06); break;
    case "sparkle": set([[1200, 1200], [1600, 1600], [2000, 2000]], "sine", 0.08, 0.18); break;
    case "whoosh": set([[100, 2000]], "sawtooth", 0.1, 0.25); break;
  }
}

export default function SoundsPanel() {
  return (
    <div data-testid="sounds-panel" className="flex-1 min-h-0 overflow-y-auto p-4">
      <p className="text-[12px] text-[var(--editor-text-secondary)] mb-3">
        Every sound is built in and generated live by the engine — no files, no uploads.
        Add one to your game with the <span className="text-[var(--editor-text-primary)]">play</span> block.
      </p>
      <ul className="space-y-1.5 max-w-xl">
        {SOUNDS.map((s) => (
          <li key={s.name}>
            <button
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl border border-[var(--editor-border)] bg-[var(--editor-bg-subtle)] hover:border-[var(--editor-accent)] text-left"
              onClick={() => play(s.name)}
              title="Play preview"
            >
              <span className="text-lg">{s.icon}</span>
              <span className="text-[13px] font-semibold text-[var(--editor-text-primary)]">{s.name}</span>
              <span className="text-[11px] text-[var(--editor-text-secondary)]">{s.desc}</span>
              <span className="ml-auto text-[11px] text-[var(--editor-text-secondary)]">▶</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}