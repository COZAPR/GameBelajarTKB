const SETTINGS_KEY = 'tkb_audio_settings_v3';

export const BGM_TRACKS = [
  {
    id: 'ceria',
    name: 'Ceria',
    emoji: '☀️',
    desc: 'Riang & bersemangat',
    stepMs: 260,
    loopsBeforeSwitch: 4,
    melody: [
      523.25, 0, 659.25, 783.99, 659.25, 0, 783.99, 880.0,
      783.99, 0, 659.25, 587.33, 523.25, 0, 587.33, 0,
      659.25, 0, 783.99, 880.0, 1046.5, 0, 880.0, 783.99,
      698.46, 0, 659.25, 587.33, 523.25, 0, 0, 0,
    ],
    bass: [
      261.63, 0, 0, 0, 329.63, 0, 0, 0,
      196.0, 0, 0, 0, 246.94, 0, 0, 0,
      220.0, 0, 0, 0, 261.63, 0, 0, 0,
      174.61, 0, 0, 0, 196.0, 0, 0, 0,
    ],
    chords: [
      [523.25, 659.25], null, null, null, [523.25, 783.99], null, null, null,
      [392.0, 587.33], null, null, null, [392.0, 493.88], null, null, null,
      [440.0, 659.25], null, null, null, [440.0, 523.25], null, null, null,
      [349.23, 523.25], null, null, null, [392.0, 587.33], null, null, null,
    ],
    melodyWave: 'sine',
    overtoneGain: 0.09,
    noteDuration: 0.34,
  },
  {
    id: 'santai',
    name: 'Santai',
    emoji: '☁️',
    desc: 'Lembut & menenangkan',
    stepMs: 360,
    loopsBeforeSwitch: 3,
    melody: [
      349.23, 0, 440.0, 0, 523.25, 0, 440.0, 0,
      466.16, 0, 440.0, 0, 392.0, 0, 0, 0,
      523.25, 0, 587.33, 0, 698.46, 0, 587.33, 0,
      523.25, 0, 440.0, 0, 349.23, 0, 0, 0,
    ],
    bass: [
      174.61, 0, 0, 0, 220.0, 0, 0, 0,
      233.08, 0, 0, 0, 196.0, 0, 0, 0,
      174.61, 0, 0, 0, 233.08, 0, 0, 0,
      196.0, 0, 0, 0, 174.61, 0, 0, 0,
    ],
    chords: [
      [349.23, 440.0], null, null, null, null, null, null, null,
      [349.23, 466.16], null, null, null, [392.0, 523.25], null, null, null,
      [349.23, 523.25], null, null, null, [466.16, 587.33], null, null, null,
      [392.0, 523.25], null, null, null, [349.23, 440.0], null, null, null,
    ],
    melodyWave: 'sine',
    overtoneGain: 0.04,
    noteDuration: 0.52,
  },
  {
    id: 'petualangan',
    name: 'Petualangan',
    emoji: '🚀',
    desc: 'Lincah & penuh semangat',
    stepMs: 225,
    loopsBeforeSwitch: 5,
    melody: [
      392.0, 493.88, 587.33, 0, 783.99, 0, 659.25, 587.33,
      659.25, 0, 587.33, 493.88, 440.0, 0, 0, 0,
      493.88, 587.33, 659.25, 0, 783.99, 0, 880.0, 783.99,
      659.25, 587.33, 659.25, 783.99, 783.99, 0, 0, 0,
    ],
    bass: [
      196.0, 0, 293.66, 0, 196.0, 0, 293.66, 0,
      261.63, 0, 329.63, 0, 220.0, 0, 293.66, 0,
      246.94, 0, 293.66, 0, 261.63, 0, 329.63, 0,
      220.0, 0, 293.66, 0, 196.0, 0, 0, 0,
    ],
    chords: [
      [392.0, 493.88], null, null, null, [392.0, 587.33], null, null, null,
      [523.25, 659.25], null, null, null, [440.0, 587.33], null, null, null,
      [493.88, 587.33], null, null, null, [523.25, 659.25], null, null, null,
      [440.0, 587.33], null, null, null, [392.0, 493.88], null, null, null,
    ],
    melodyWave: 'triangle',
    overtoneGain: 0.08,
    noteDuration: 0.28,
  },
];

const DEFAULT_SETTINGS = {
  bgmEnabled: true,
  bgmVolume: 0.8,
  bgmMode: 'auto',
  bgmTrack: 'ceria',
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
let bgmTimeout = null;
let bgmStep = 0;
let bgmLoopCount = 0;
let activeTrackId = settings.bgmTrack || 'ceria';
let isBgmRunning = false;
let resumeBgmOnVisible = false;
let visibilityInitialized = false;

let voiceManifest = null;
let manifestLoaded = false;
let currentVoiceAudio = null;
let speechToken = 0;

function getTrackById(id) {
  return BGM_TRACKS.find((t) => t.id === id) || BGM_TRACKS[0];
}

function pickNextRandomTrackId(excludeId) {
  const candidates = BGM_TRACKS.filter((t) => t.id !== excludeId);
  if (candidates.length === 0) return BGM_TRACKS[0].id;
  return candidates[Math.floor(Math.random() * candidates.length)].id;
}

function loadAudioSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
    const legacy = localStorage.getItem('tkb_audio_settings_v2');
    if (legacy) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(legacy) };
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
  return {
    ...settings,
    activeBgmTrack: activeTrackId,
    naturalVoiceReady: Boolean(voiceManifest && Object.keys(voiceManifest).length > 0),
  };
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
    // Tidak masalah jika manifest belum dibuat
  }
  return voiceManifest;
}

function getAudioContext() {
  if (!audioCtx && typeof window !== 'undefined') {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
      bgmMasterGain = audioCtx.createGain();
      bgmDuckGain = audioCtx.createGain();
      bgmMasterGain.gain.value = settings.bgmEnabled ? settings.bgmVolume * 0.58 : 0;
      bgmDuckGain.gain.value = 1.0;
      bgmMasterGain.connect(bgmDuckGain);
      bgmDuckGain.connect(audioCtx.destination);
    }
  }
  if (audioCtx && audioCtx.state === 'suspended' && (typeof document === 'undefined' || !document.hidden)) {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function applyBgmVolumeNow() {
  const targetSynthGain = settings.bgmEnabled ? settings.bgmVolume * 0.58 : 0;
  if (audioCtx && bgmMasterGain) {
    bgmMasterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    bgmMasterGain.gain.setTargetAtTime(targetSynthGain, audioCtx.currentTime, 0.05);
  }
}

function setBgmDucked(ducked) {
  if (audioCtx && bgmDuckGain) {
    const target = ducked ? 0.34 : 1.0;
    bgmDuckGain.gain.cancelScheduledValues(audioCtx.currentTime);
    bgmDuckGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.08);
  }
}

function playSynthBgmNote(ctx, freq, duration, type, volume, startTime) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(gain);
  gain.connect(bgmMasterGain);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

function scheduleNextBgmStep() {
  if (!settings.bgmEnabled || !isBgmRunning) return;
  if (typeof document !== 'undefined' && document.hidden) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const track = getTrackById(activeTrackId);

  if (ctx.state === 'running') {
    const now = ctx.currentTime;
    const idx = bgmStep % track.melody.length;

    const mel = track.melody[idx];
    if (mel > 0) {
      playSynthBgmNote(ctx, mel, track.noteDuration, track.melodyWave, 0.42, now);
      if (track.overtoneGain > 0) {
        playSynthBgmNote(ctx, mel * 2, track.noteDuration * 0.45, 'sine', track.overtoneGain, now);
      }
    }

    const bass = track.bass[idx];
    if (bass > 0) {
      playSynthBgmNote(ctx, bass, track.noteDuration * 1.45, 'triangle', 0.34, now);
    }

    const chord = track.chords[idx];
    if (chord) {
      chord.forEach((f) => {
        playSynthBgmNote(ctx, f, track.noteDuration * 1.3, 'sine', 0.14, now);
      });
    }

    bgmStep++;
    if (bgmStep >= track.melody.length) {
      bgmStep = 0;
      bgmLoopCount++;

      if (settings.bgmMode === 'auto' && bgmLoopCount >= track.loopsBeforeSwitch) {
        bgmLoopCount = 0;
        activeTrackId = pickNextRandomTrackId(activeTrackId);
        notifyListeners();
      }
    }
  }

  bgmTimeout = setTimeout(scheduleNextBgmStep, track.stepMs);
}

function restartBgmLoop(resetStep = false) {
  if (bgmTimeout) {
    clearTimeout(bgmTimeout);
    bgmTimeout = null;
  }
  if (resetStep) {
    bgmStep = 0;
    bgmLoopCount = 0;
  }
  if (!settings.bgmEnabled) {
    isBgmRunning = false;
    return;
  }
  if (typeof document !== 'undefined' && document.hidden) {
    resumeBgmOnVisible = true;
    isBgmRunning = false;
    return;
  }

  getAudioContext();
  isBgmRunning = true;
  applyBgmVolumeNow();
  scheduleNextBgmStep();
}

function pauseForBackground() {
  if (isBgmRunning && settings.bgmEnabled) {
    resumeBgmOnVisible = true;
  }
  isBgmRunning = false;
  if (bgmTimeout) {
    clearTimeout(bgmTimeout);
    bgmTimeout = null;
  }
  stopCurrentSpeech();
  if (audioCtx && audioCtx.state === 'running') {
    audioCtx.suspend().catch(() => {});
  }
}

function resumeFromBackground() {
  if (!resumeBgmOnVisible || !settings.bgmEnabled) return;
  resumeBgmOnVisible = false;
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  restartBgmLoop(false);
}

// Auto-pause musik & suara saat pindah tab, minimize browser, atau kunci layar HP/iPad
export function initAutoPauseAudio() {
  if (visibilityInitialized || typeof document === 'undefined') return;
  visibilityInitialized = true;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseForBackground();
    } else {
      resumeFromBackground();
    }
  });

  window.addEventListener('pagehide', () => {
    pauseForBackground();
  });
}

export function ensureBgmStarted() {
  initAutoPauseAudio();
  if (!settings.bgmEnabled) return;
  if (typeof document !== 'undefined' && document.hidden) return;

  getAudioContext();

  if (!isBgmRunning) {
    if (settings.bgmMode === 'auto') {
      activeTrackId = BGM_TRACKS[Math.floor(Math.random() * BGM_TRACKS.length)].id;
    } else {
      activeTrackId = settings.bgmTrack || 'ceria';
    }
    notifyListeners();
    restartBgmLoop(true);
  } else {
    applyBgmVolumeNow();
  }
}

export function stopBgm() {
  isBgmRunning = false;
  resumeBgmOnVisible = false;
  if (bgmTimeout) {
    clearTimeout(bgmTimeout);
    bgmTimeout = null;
  }
  applyBgmVolumeNow();
}

export function selectBgmTrack(trackId) {
  initAutoPauseAudio();
  activeTrackId = getTrackById(trackId).id;
  settings = {
    ...settings,
    bgmEnabled: true,
    bgmMode: 'manual',
    bgmTrack: activeTrackId,
  };
  saveAudioSettings();
  restartBgmLoop(true);
  notifyListeners();
}

export function enableAutoRandomBgm() {
  initAutoPauseAudio();
  settings = {
    ...settings,
    bgmEnabled: true,
    bgmMode: 'auto',
  };
  activeTrackId = pickNextRandomTrackId(activeTrackId);
  saveAudioSettings();
  restartBgmLoop(true);
  notifyListeners();
}

export function updateAudioSettings(partial) {
  const prevBgm = settings.bgmEnabled;
  const prevMode = settings.bgmMode;
  const prevTrack = settings.bgmTrack;

  settings = { ...settings, ...partial };
  saveAudioSettings();

  if (settings.bgmEnabled) {
    const changedTrack =
      settings.bgmMode === 'manual' &&
      (settings.bgmTrack !== prevTrack || prevMode !== 'manual');

    if (changedTrack) {
      activeTrackId = getTrackById(settings.bgmTrack).id;
      restartBgmLoop(true);
    } else if (!prevBgm || !isBgmRunning) {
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

function scoreVoice(voice) {
  const name = (voice.name || '').toLowerCase();
  const lang = (voice.lang || '').toLowerCase();
  if (!lang.includes('id')) return -1;

  let score = 10;
  if (name.includes('natural') || name.includes('neural')) score += 50;
  if (name.includes('gadis')) score += 45;
  if (name.includes('online')) score += 35;
  if (name.includes('google')) score += 25;
  if (name.includes('damayanti')) score += 30;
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
  if (typeof document !== 'undefined' && document.hidden) {
    setBgmDucked(false);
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

export function speak(text, rate = 0.96) {
  if (!settings.voiceEnabled || settings.voiceVolume <= 0 || typeof window === 'undefined') {
    return;
  }
  if (typeof document !== 'undefined' && document.hidden) {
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

export function playSfx(type) {
  if (!settings.sfxEnabled) return;
  if (typeof document !== 'undefined' && document.hidden) return;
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