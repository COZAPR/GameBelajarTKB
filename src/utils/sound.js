const SETTINGS_KEY = 'tkb_audio_settings_v2';

const DEFAULT_SETTINGS = {
  bgmEnabled: true,
  bgmVolume: 0.8,
  voiceEnabled: true,
  voiceVolume: 1.0,
  sfxEnabled: true,
  selectedVoiceURI: '',
};

let settings = loadAudioSettings();
const listeners = new Set();

let audioCtx = null;
let bgmMasterGain = null;
let bgmDuckGain = null;
let bgmTimer = null;
let bgmStep = 0;
let isBgmRunning = false;
let customBgmAudio = null;
let customBgmChecked = false;
let hasCustomBgm = false;

let voiceManifest = null;
let manifestLoaded = false;
let currentVoiceAudio = null;
let speechToken = 0;

// Melodi ceria ramah anak (C Major - G Major - A Minor - F Major, tempo 108 BPM)
const MELODY_NOTES = [
  523.25, 0, 659.25, 783.99, 659.25, 0, 783.99, 880.0,
  783.99, 0, 659.25, 587.33, 523.25, 0, 587.33, 0,
  659.25, 0, 783.99, 880.0, 1046.5, 0, 880.0, 783.99,
  698.46, 0, 659.25, 587.33, 523.25, 0, 0, 0,
];

const BASS_NOTES = [
  261.63, 0, 0, 0, 329.63, 0, 0, 0,
  196.0, 0, 0, 0, 246.94, 0, 0, 0,
  220.0, 0, 0, 0, 261.63, 0, 0, 0,
  174.61, 0, 0, 0, 196.0, 0, 0, 0,
];

const CHORD_NOTES = [
  [523.25, 659.25], null, null, null, [523.25, 783.99], null, null, null,
  [392.0, 587.33], null, null, null, [392.0, 493.88], null, null, null,
  [440.0, 659.25], null, null, null, [440.0, 523.25], null, null, null,
  [349.23, 523.25], null, null, null, [392.0, 587.33], null, null, null,
];

function loadAudioSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // Abaikan jika browser memblokir storage
  }
  return { ...DEFAULT_SETTINGS };
}

function saveAudioSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Abaikan error storage
  }
}

function notifyListeners() {
  const snapshot = getAudioSettings();
  listeners.forEach((cb) => cb(snapshot));
}

export function getAudioSettings() {
  return { ...settings, naturalVoiceReady: Boolean(voiceManifest && Object.keys(voiceManifest).length > 0) };
}

export function subscribeAudioSettings(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function isNaturalVoiceLoaded() {
  return Boolean(voiceManifest && Object.keys(voiceManifest).length > 0);
}

export function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function initVoiceManifest() {
  if (manifestLoaded || typeof window === 'undefined') return voiceManifest;
  manifestLoaded = true;
  try {
    const res = await fetch('/audio/manifest.json', { cache: 'no-cache' });
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data === 'object' && Object.keys(data).length > 0) {
        voiceManifest = data;
        notifyListeners();
      }
    }
  } catch {
    // Tidak masalah jika belum menjalankan generate_voices.py
  }
  return voiceManifest;
}

async function checkCustomBgm() {
  if (customBgmChecked || typeof window === 'undefined') return hasCustomBgm;
  customBgmChecked = true;
  try {
    const res = await fetch('/bgm.mp3', { method: 'HEAD' });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('audio')) {
      hasCustomBgm = true;
    }
  } catch {
    hasCustomBgm = false;
  }
  return hasCustomBgm;
}

function getAudioContext() {
  if (!audioCtx && typeof window !== 'undefined') {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
      bgmMasterGain = audioCtx.createGain();
      bgmDuckGain = audioCtx.createGain();
      bgmMasterGain.gain.value = settings.bgmEnabled ? settings.bgmVolume * 0.55 : 0;
      bgmDuckGain.gain.value = 1.0;
      bgmMasterGain.connect(bgmDuckGain);
      bgmDuckGain.connect(audioCtx.destination);
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function applyBgmVolumeNow() {
  const targetSynthGain = settings.bgmEnabled ? settings.bgmVolume * 0.55 : 0;
  if (audioCtx && bgmMasterGain) {
    bgmMasterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    bgmMasterGain.gain.setTargetAtTime(targetSynthGain, audioCtx.currentTime, 0.05);
  }
  if (customBgmAudio) {
    customBgmAudio.volume = settings.bgmEnabled ? Math.min(1, settings.bgmVolume * 0.85) : 0;
  }
}

function setBgmDucked(ducked) {
  if (audioCtx && bgmDuckGain) {
    const target = ducked ? 0.35 : 1.0;
    bgmDuckGain.gain.cancelScheduledValues(audioCtx.currentTime);
    bgmDuckGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.08);
  }
  if (customBgmAudio && settings.bgmEnabled) {
    const base = Math.min(1, settings.bgmVolume * 0.85);
    customBgmAudio.volume = ducked ? base * 0.32 : base;
  }
}

function playSynthBgmNote(ctx, freq, duration, type, volume, startTime) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(gain);
  gain.connect(bgmMasterGain);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

function startSynthBgmLoop() {
  const ctx = getAudioContext();
  if (!ctx || bgmTimer) return;

  isBgmRunning = true;
  applyBgmVolumeNow();

  const stepMs = 265; // Tempo ceria santai (~113 BPM)
  const tick = () => {
    if (!settings.bgmEnabled || !isBgmRunning) return;
    if (ctx.state === 'suspended') return;

    const now = ctx.currentTime;
    const idx = bgmStep % MELODY_NOTES.length;

    const mel = MELODY_NOTES[idx];
    if (mel > 0) {
      // Nada marimba hangat (sine + sedikit overtone halus)
      playSynthBgmNote(ctx, mel, 0.34, 'sine', 0.42, now);
      playSynthBgmNote(ctx, mel * 2, 0.14, 'triangle', 0.09, now);
    }

    const bass = BASS_NOTES[idx];
    if (bass > 0) {
      playSynthBgmNote(ctx, bass, 0.55, 'triangle', 0.36, now);
    }

    const chord = CHORD_NOTES[idx];
    if (chord) {
      chord.forEach((f) => {
        playSynthBgmNote(ctx, f, 0.45, 'sine', 0.14, now);
      });
    }

    bgmStep = (bgmStep + 1) % MELODY_NOTES.length;
  };

  tick();
  bgmTimer = setInterval(tick, stepMs);
}

export async function ensureBgmStarted() {
  if (!settings.bgmEnabled) return;

  const useCustom = await checkCustomBgm();
  if (useCustom) {
    if (!customBgmAudio) {
      customBgmAudio = new Audio('/bgm.mp3');
      customBgmAudio.loop = true;
    }
    customBgmAudio.volume = Math.min(1, settings.bgmVolume * 0.85);
    customBgmAudio.play().catch(() => {});
    isBgmRunning = true;
    return;
  }

  getAudioContext();
  if (!bgmTimer) {
    startSynthBgmLoop();
  } else {
    isBgmRunning = true;
    applyBgmVolumeNow();
  }
}

export function stopBgm() {
  isBgmRunning = false;
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
  if (customBgmAudio) {
    customBgmAudio.pause();
  }
  applyBgmVolumeNow();
}

export function updateAudioSettings(partial) {
  const prevBgm = settings.bgmEnabled;
  settings = { ...settings, ...partial };
  saveAudioSettings();

  if (settings.bgmEnabled) {
    if (!prevBgm || !isBgmRunning) {
      ensureBgmStarted();
    } else {
      applyBgmVolumeNow();
    }
  } else {
    stopBgm();
  }

  if (!settings.voiceEnabled) {
    stopCurrentSpeech();
  } else if (currentVoiceAudio) {
    currentVoiceAudio.volume = settings.voiceVolume;
  }

  notifyListeners();
}

// Kompatibilitas dengan fungsi lama
export function setMuted(muted) {
  updateAudioSettings({
    bgmEnabled: !muted,
    voiceEnabled: !muted,
    sfxEnabled: !muted,
  });
}

export function getMuted() {
  return !settings.bgmEnabled && !settings.voiceEnabled && !settings.sfxEnabled;
}

export function stopCurrentSpeech() {
  speechToken++;
  if (currentVoiceAudio) {
    currentVoiceAudio.pause();
    currentVoiceAudio.currentTime = 0;
    currentVoiceAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  setBgmDucked(false);
}

// Ranking suara browser paling manusiawi untuk Bahasa Indonesia
function scoreVoice(voice) {
  const name = (voice.name || '').toLowerCase();
  const lang = (voice.lang || '').toLowerCase();
  if (!lang.includes('id')) return -1;

  let score = 10;
  if (name.includes('natural') || name.includes('neural')) score += 50;
  if (name.includes('gadis')) score += 45;
  if (name.includes('online')) score += 35;
  if (name.includes('google')) score += 25;
  if (name.includes('damayanti')) score += 30; // Suara iPad/macOS Bahasa Indonesia yang bagus
  if (name.includes('ardi')) score += 20;
  if (lang === 'id-id') score += 5;
  return score;
}

export function getAvailableVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices() || [];
  return voices
    .filter((v) => (v.lang || '').toLowerCase().includes('id'))
    .sort((a, b) => scoreVoice(b) - scoreVoice(a));
}

function resolveManifestFiles(text) {
  if (!voiceManifest) return null;

  const fullKey = normalizeText(text);
  if (voiceManifest[fullKey]) {
    return [voiceManifest[fullKey]];
  }

  // Cek apakah setiap kalimat terpisah tersedia di manifest (untuk kalimat gabungan)
  const parts = String(text || '')
    .split(/[.!?]+/)
    .map((p) => normalizeText(p))
    .filter(Boolean);

  if (parts.length > 1 && parts.every((p) => Boolean(voiceManifest[p]))) {
    return parts.map((p) => voiceManifest[p]);
  }

  return null;
}

function playAudioQueue(files, token) {
  if (token !== speechToken || files.length === 0) {
    if (token === speechToken) setBgmDucked(false);
    return;
  }

  const [first, ...rest] = files;
  const audio = new Audio(`/audio/${first}`);
  audio.volume = Math.min(1, Math.max(0, settings.voiceVolume));
  currentVoiceAudio = audio;
  setBgmDucked(true);

  const advance = () => {
    if (token !== speechToken) return;
    currentVoiceAudio = null;
    if (rest.length > 0) {
      setTimeout(() => playAudioQueue(rest, token), 90);
    } else {
      setBgmDucked(false);
    }
  };

  audio.onended = advance;
  audio.onerror = () => {
    if (token !== speechToken) return;
    currentVoiceAudio = null;
    setBgmDucked(false);
  };

  audio.play().catch(() => {
    if (token === speechToken) {
      currentVoiceAudio = null;
      setBgmDucked(false);
    }
  });
}

// Membacakan teks: Prioritas 1 = Suara Manusiawi MP3 (Neural), Prioritas 2 = Suara Browser Terbaik
export function speak(text, rate = 0.96) {
  if (!settings.voiceEnabled || settings.voiceVolume <= 0 || typeof window === 'undefined') {
    return;
  }

  stopCurrentSpeech();
  const myToken = speechToken;

  const mp3Files = resolveManifestFiles(text);
  if (mp3Files) {
    playAudioQueue(mp3Files, myToken);
    return;
  }

  if (!('speechSynthesis' in window)) return;

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'id-ID';
  // Tempo dan pitch lebih natural agar tidak terdengar melambat/robotik
  utterance.rate = Math.max(0.92, Math.min(1.06, rate));
  utterance.pitch = 1.04;
  utterance.volume = Math.min(1, Math.max(0, settings.voiceVolume));

  const indoVoices = getAvailableVoices();
  if (settings.selectedVoiceURI) {
    const picked = indoVoices.find((v) => v.voiceURI === settings.selectedVoiceURI);
    if (picked) utterance.voice = picked;
  } else if (indoVoices.length > 0) {
    utterance.voice = indoVoices[0];
  }

  utterance.onstart = () => {
    if (myToken === speechToken) setBgmDucked(true);
  };
  utterance.onend = () => {
    if (myToken === speechToken) setBgmDucked(false);
  };
  utterance.onerror = () => {
    if (myToken === speechToken) setBgmDucked(false);
  };

  window.speechSynthesis.speak(utterance);
}

// Efek suara ceria (klik, benar, salah, menang, maskot)
export function playSfx(type) {
  if (!settings.sfxEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const volScale = Math.max(0.25, settings.voiceVolume);
  const now = ctx.currentTime;

  if (type === 'click') {
    playTone(ctx, 560, 0.08, 'sine', 0.18 * volScale, now);
  } else if (type === 'mascot') {
    playTone(ctx, 587.33, 0.1, 'sine', 0.22 * volScale, now);
    playTone(ctx, 880.0, 0.16, 'triangle', 0.22 * volScale, now + 0.08);
  } else if (type === 'correct') {
    playTone(ctx, 523.25, 0.12, 'triangle', 0.24 * volScale, now);
    playTone(ctx, 659.25, 0.18, 'triangle', 0.24 * volScale, now + 0.09);
  } else if (type === 'wrong') {
    playTone(ctx, 220, 0.14, 'sine', 0.2 * volScale, now);
    playTone(ctx, 180, 0.2, 'sine', 0.18 * volScale, now + 0.1);
  } else if (type === 'win') {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      playTone(ctx, freq, 0.2, 'triangle', 0.26 * volScale, now + i * 0.095);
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