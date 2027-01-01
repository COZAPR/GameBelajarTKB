let isMuted = false;
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx && typeof window !== 'undefined') {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function setMuted(muted) {
  isMuted = muted;
  if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function getMuted() {
  return isMuted;
}

// Membacakan teks Bahasa Indonesia dengan tempo nyaman untuk anak 5 tahun
export function speak(text, rate = 0.85) {
  if (isMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'id-ID';
  utterance.rate = rate;
  utterance.pitch = 1.1;

  const voices = window.speechSynthesis.getVoices();
  const indoVoice = voices.find((v) => v.lang.toLowerCase().includes('id'));
  if (indoVoice) utterance.voice = indoVoice;

  window.speechSynthesis.speak(utterance);
}

// Efek suara ceria menggunakan Web Audio API (tanpa file MP3 eksternal)
export function playSfx(type) {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  if (type === 'click') {
    playTone(ctx, 520, 0.08, 'sine', 0.15, now);
  } else if (type === 'correct') {
    playTone(ctx, 523.25, 0.12, 'triangle', 0.2, now);
    playTone(ctx, 659.25, 0.18, 'triangle', 0.2, now + 0.09);
  } else if (type === 'wrong') {
    playTone(ctx, 220, 0.15, 'sine', 0.18, now);
    playTone(ctx, 180, 0.2, 'sine', 0.15, now + 0.1);
  } else if (type === 'win') {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      playTone(ctx, freq, 0.18, 'triangle', 0.22, now + i * 0.1);
    });
  }
}

function playTone(ctx, freq, duration, type, volume, startTime) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(volume, startTime);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration);
}