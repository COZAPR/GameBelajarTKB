const SETTINGS_KEY = 'tkb_audio_settings_v3';

export const BGM_TRACKS = [
  {
    id: 'ceria',
    name: 'Marimba Ceria',
    emoji: '☀️',
    desc: 'Marimba kayu & ukulele riang',
    instrument: 'marimba',
    stepMs: 265,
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
      [261.63, 329.63, 392.0], null, null, null, [261.63, 329.63, 440.0], null, null, null,
      [196.0, 246.94, 293.66], null, null, null, [196.0, 246.94, 392.0], null, null, null,
      [220.0, 261.63, 329.63], null, null, null, [261.63, 329.63, 392.0], null, null, null,
      [174.61, 220.0, 261.63], null, null, null, [196.0, 293.66, 392.0], null, null, null,
    ],
    noteDuration: 0.36,
  },
  {
    id: 'santai',
    name: 'Kalimba Pagi',
    emoji: '☁️',
    desc: 'Kalimba lembut & menenangkan',
    instrument: 'kalimba',
    stepMs: 365,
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
      [174.61, 261.63, 349.23], null, null, null, null, null, null, null,
      [233.08, 293.66, 349.23], null, null, null, [196.0, 261.63, 392.0], null, null, null,
      [174.61, 220.0, 349.23], null, null, null, [233.08, 293.66, 466.16], null, null, null,
      [196.0, 261.63, 392.0], null, null, null, [174.61, 261.63, 349.23], null, null, null,
    ],
    noteDuration: 0.62,
  },
  {
    id: 'petualangan',
    name: 'Ukulele Taman',
    emoji: '🚀',
    desc: 'Petikan ukulele & xilofon lincah',
    instrument: 'ukulele',
    stepMs: 235,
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
      [196.0, 246.94, 293.66], null, null, null, [196.0, 293.66, 392.0], null, null, null,
      [261.63, 329.63, 392.0], null, null, null, [220.0, 293.66, 349.23], null, null, null,
      [246.94, 293.66, 392.0], null, null, null, [261.63, 329.63, 392.0], null, null, null,
      [220.0, 293.66, 392.0], null, null, null, [196.0, 246.94, 392.0], null, null, null,
    ],
    noteDuration: 0.3,
  },
];

const DEFAULT_SETTINGS = {
  bgmEnabled: true,
  bgmVolume: 0.78,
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
let bgmWarmFilter = null;
let bgmDuckGain = null;
let noiseBuffer = null;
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
    // Tidak masalah jika manifest belum tersedia
  }
  return voiceManifest;
}

function getAudioContext() {
  if (!audioCtx && typeof window !== 'undefined') {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
      bgmMasterGain = audioCtx.createGain();
      bgmWarmFilter = audioCtx.createBiquadFilter();
      bgmDuckGain = audioCtx.createGain();

      // Filter hangat agar tidak terdengar tajam seperti synth komputer
      bgmWarmFilter.type = 'lowpass';
      bgmWarmFilter.frequency.value = 2300;
      bgmWarmFilter.Q.value = 0.7;

      bgmMasterGain.gain.value = settings.bgmEnabled ? settings.bgmVolume * 0.56 : 0;
      bgmDuckGain.gain.value = 1.0;

      bgmMasterGain.connect(bgmWarmFilter);
      bgmWarmFilter.connect(bgmDuckGain);
      bgmDuckGain.connect(audioCtx.destination);

      // Buffer derau halus untuk shaker akustik & efek kayu
      const length = Math.floor(audioCtx.sampleRate * 0.15);
      noiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
  }
  if (
    audioCtx &&
    audioCtx.state === 'suspended' &&
    (typeof document === 'undefined' || !document.hidden)
  ) {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function applyBgmVolumeNow() {
  const targetSynthGain = settings.bgmEnabled ? settings.bgmVolume * 0.56 : 0;
  if (audioCtx && bgmMasterGain) {
    bgmMasterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    bgmMasterGain.gain.setTargetAtTime(targetSynthGain, audioCtx.currentTime, 0.05);
  }
}

function setBgmDucked(ducked) {
  if (audioCtx && bgmDuckGain) {
    const target = ducked ? 0.3 : 1.0;
    bgmDuckGain.gain.cancelScheduledValues(audioCtx.currentTime);
    bgmDuckGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.08);
  }
}

/* Sintesis Instrumen Akustik Hangat: Marimba Kayu, Kalimba, Petikan Ukulele, Bass Akustik */
function playAcousticVoice(ctx, dest, freq, duration, instrument, volume, startTime) {
  if (!freq || freq <= 0) return;

  if (instrument === 'marimba') {
    // Nada utama kayu marimba + ketukan harmonik ke-4 sangat singkat
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(freq, startTime);

    bodyGain.gain.setValueAtTime(0.0008, startTime);
    bodyGain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    bodyGain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    body.connect(bodyGain);
    bodyGain.connect(dest);
    body.start(startTime);
    body.stop(startTime + duration + 0.02);

    const knock = ctx.createOscillator();
    const knockGain = ctx.createGain();
    knock.type = 'sine';
    knock.frequency.setValueAtTime(freq * 3.98, startTime);

    knockGain.gain.setValueAtTime(0.0008, startTime);
    knockGain.gain.linearRampToValueAtTime(volume * 0.22, startTime + 0.004);
    knockGain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.045);

    knock.connect(knockGain);
    knockGain.connect(dest);
    knock.start(startTime);
    knock.stop(startTime + 0.06);
    return;
  }

  if (instrument === 'kalimba') {
    // Resonansi lembut bilah kalimba
    const tine = ctx.createOscillator();
    const tineGain = ctx.createGain();
    tine.type = 'sine';
    tine.frequency.setValueAtTime(freq, startTime);

    tineGain.gain.setValueAtTime(0.0008, startTime);
    tineGain.gain.linearRampToValueAtTime(volume * 0.9, startTime + 0.01);
    tineGain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration * 1.15);

    tine.connect(tineGain);
    tineGain.connect(dest);
    tine.start(startTime);
    tine.stop(startTime + duration * 1.2);

    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(freq * 2.92, startTime);

    shimmerGain.gain.setValueAtTime(0.0008, startTime);
    shimmerGain.gain.linearRampToValueAtTime(volume * 0.14, startTime + 0.006);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.09);

    shimmer.connect(shimmerGain);
    shimmerGain.connect(dest);
    shimmer.start(startTime);
    shimmer.stop(startTime + 0.11);
    return;
  }

  // Petikan Ukulele / Gitar Nilon Hangat
  const pluck = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  pluck.type = 'triangle';
  pluck.frequency.setValueAtTime(freq, startTime);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(3400, freq * 4.5), startTime);
  filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), startTime + duration);

  gain.gain.setValueAtTime(0.0008, startTime);
  gain.gain.linearRampToValueAtTime(volume * 0.95, startTime + 0.007);
  gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

  pluck.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  pluck.start(startTime);
  pluck.stop(startTime + duration + 0.02);
}

function playSoftShaker(ctx, dest, volume, startTime) {
  if (!noiseBuffer) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;

  const hp = ctx.createBiquadFilter();
  hp.type = 'bandpass';
  hp.frequency.setValueAtTime(4800, startTime);
  hp.Q.value = 1.6;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0008, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.045);

  src.connect(hp);
  hp.connect(gain);
  gain.connect(dest);
  src.start(startTime);
  src.stop(startTime + 0.05);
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

    // Melodi utama akustik
    const mel = track.melody[idx];
    if (mel > 0) {
      playAcousticVoice(
        ctx,
        bgmMasterGain,
        mel,
        track.noteDuration,
        track.instrument,
        0.38,
        now
      );
    }

    // Bass petik akustik hangat
    const bass = track.bass[idx];
    if (bass > 0) {
      playAcousticVoice(
        ctx,
        bgmMasterGain,
        bass,
        track.noteDuration * 1.4,
        'ukulele',
        0.24,
        now
      );
    }

    // Petikan akor ukulele bergiliran (strummed)
    const chord = track.chords[idx];
    if (chord) {
      chord.forEach((f, cIdx) => {
        playAcousticVoice(
          ctx,
          bgmMasterGain,
          f,
          track.noteDuration * 1.5,
          track.instrument === 'kalimba' ? 'kalimba' : 'ukulele',
          0.11,
          now + cIdx * 0.022
        );
      });
    }

    // Shaker akustik sangat lembut pada lagu ritmis
    if (track.id === 'petualangan' && idx % 2 === 1) {
      playSoftShaker(ctx, bgmMasterGain, 0.032, now);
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

/* Efek Suara Akustik Mainan Kayu & Marimba */
export function playSfx(type) {
  if (!settings.sfxEnabled) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const volScale = Math.max(0.28, settings.voiceVolume);
  const now = ctx.currentTime;

  if (type === 'click') {
    // Ketukan balok kayu lembut (woodblock tap)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2 * volScale, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  } else if (type === 'pop') {
    // Letupan balon halus organik
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24 * volScale, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  } else if (type === 'mascot') {
    // Denting xilofon ceria
    playAcousticVoice(ctx, ctx.destination, 587.33, 0.16, 'marimba', 0.24 * volScale, now);
    playAcousticVoice(ctx, ctx.destination, 783.99, 0.18, 'marimba', 0.24 * volScale, now + 0.075);
    playAcousticVoice(ctx, ctx.destination, 1046.5, 0.24, 'kalimba', 0.22 * volScale, now + 0.15);
  } else if (type === 'correct') {
    // Triad marimba hangat
    playAcousticVoice(ctx, ctx.destination, 523.25, 0.2, 'marimba', 0.26 * volScale, now);
    playAcousticVoice(ctx, ctx.destination, 659.25, 0.24, 'marimba', 0.26 * volScale, now + 0.08);
    playAcousticVoice(ctx, ctx.destination, 783.99, 0.3, 'kalimba', 0.22 * volScale, now + 0.16);
  } else if (type === 'wrong') {
    // Ketukan kayu rendah lembut (ramah untuk anak)
    playAcousticVoice(ctx, ctx.destination, 311.13, 0.14, 'marimba', 0.22 * volScale, now);
    playAcousticVoice(ctx, ctx.destination, 261.63, 0.2, 'marimba', 0.2 * volScale, now + 0.1);
  } else if (type === 'win') {
    // Fanfare akustik marimba + kalimba
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      playAcousticVoice(
        ctx,
        ctx.destination,
        freq,
        i === notes.length - 1 ? 0.55 : 0.24,
        i === notes.length - 1 ? 'kalimba' : 'marimba',
        0.28 * volScale,
        now + i * 0.095
      );
    });
  }
}