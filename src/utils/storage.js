import { ref, get, set, update, onValue } from 'firebase/database';
import { db, isFirebaseReady } from './firebase';

const ACTIVE_PROFILE_KEY = 'tkb_active_profile_v1';
const CACHE_PREFIX = 'tkb_progress_cache_';

export const AVATAR_OPTIONS = ['🦁', '🐰', '🦖', '🦄', '🐱', '🐼', '🚀', '🦋'];

export const STICKER_CATEGORIES = [
  { id: 'semua', label: 'Semua', emoji: '✨' },
  { id: 'dino', label: 'Dinosaurus', emoji: '🦖' },
  { id: 'angkasa', label: 'Angkasa', emoji: '🚀' },
  { id: 'hewan', label: 'Hewan', emoji: '🐱' },
  { id: 'kendaraan', label: 'Kendaraan', emoji: '🚗' },
  { id: 'spesial', label: 'Spesial', emoji: '🏆' },
];

export const ALL_STICKERS = [
  // Dinosaurus (8)
  { id: 'dino', emoji: '🦖', name: 'Dino Cerdas', category: 'dino' },
  { id: 'bronto', emoji: '🦕', name: 'Bronto Ramah', category: 'dino' },
  { id: 'telur_dino', emoji: '🥚', name: 'Telur Dino', category: 'dino' },
  { id: 'gunung_api', emoji: '🌋', name: 'Gunung Api', category: 'dino' },
  { id: 'palem', emoji: '🌴', name: 'Pohon Purba', category: 'dino' },
  { id: 'fosil', emoji: '🦴', name: 'Fosil Keren', category: 'dino' },
  { id: 'buaya_purba', emoji: '🐊', name: 'Buaya Purba', category: 'dino' },
  { id: 'naga_kecil', emoji: '🐉', name: 'Naga Kecil', category: 'dino' },

  // Luar Angkasa (8)
  { id: 'roket', emoji: '🚀', name: 'Roket Hebat', category: 'angkasa' },
  { id: 'astronot', emoji: '👩‍🚀', name: 'Astronot Cilik', category: 'angkasa' },
  { id: 'saturnus', emoji: '🪐', name: 'Planet Cincin', category: 'angkasa' },
  { id: 'bulan_sabit', emoji: '🌙', name: 'Bulan Sabit', category: 'angkasa' },
  { id: 'bintang_kilau', emoji: '⭐', name: 'Bintang Kilau', category: 'angkasa' },
  { id: 'ufo', emoji: '🛸', name: 'Piring Terbang', category: 'angkasa' },
  { id: 'komet', emoji: '☄️', name: 'Komet Cepat', category: 'angkasa' },
  { id: 'bumi', emoji: '🌍', name: 'Bumi Indah', category: 'angkasa' },

  // Hewan Lucu (8)
  { id: 'kucing', emoji: '🐱', name: 'Kucing Pintar', category: 'hewan' },
  { id: 'kelinci', emoji: '🐰', name: 'Kelinci Cepat', category: 'hewan' },
  { id: 'unicorn', emoji: '🦄', name: 'Unicorn Ajaib', category: 'hewan' },
  { id: 'kupu', emoji: '🦋', name: 'Kupu Cantik', category: 'hewan' },
  { id: 'paus', emoji: '🐳', name: 'Paus Ramah', category: 'hewan' },
  { id: 'panda', emoji: '🐼', name: 'Panda Imut', category: 'hewan' },
  { id: 'singa', emoji: '🦁', name: 'Singa Hebat', category: 'hewan' },
  { id: 'hantu_bijak', emoji: '🦉', name: 'Burung Bijak', category: 'hewan' },

  // Kendaraan (8)
  { id: 'mobil_balap', emoji: '🏎️', name: 'Mobil Balap', category: 'kendaraan' },
  { id: 'kereta_api', emoji: '🚂', name: 'Kereta Api', category: 'kendaraan' },
  { id: 'pesawat', emoji: '✈️', name: 'Pesawat Terbang', category: 'kendaraan' },
  { id: 'helikopter', emoji: '🚁', name: 'Helikopter', category: 'kendaraan' },
  { id: 'kapal_layar', emoji: '⛵', name: 'Kapal Layar', category: 'kendaraan' },
  { id: 'pemadam', emoji: '🚒', name: 'Mobil Pemadam', category: 'kendaraan' },
  { id: 'bus_sekolah', emoji: '🚌', name: 'Bus Sekolah', category: 'kendaraan' },
  { id: 'sepeda', emoji: '🚲', name: 'Sepeda Ceria', category: 'kendaraan' },

  // Makanan & Spesial (8)
  { id: 'pelangi', emoji: '🌈', name: 'Pelangi Ceria', category: 'spesial' },
  { id: 'robot', emoji: '🤖', name: 'Robot Jenius', category: 'spesial' },
  { id: 'piala', emoji: '🏆', name: 'Juara Bintang', category: 'spesial' },
  { id: 'mahkota', emoji: '👑', name: 'Raja Belajar', category: 'spesial' },
  { id: 'es_krim', emoji: '🍦', name: 'Es Krim Manis', category: 'spesial' },
  { id: 'donat', emoji: '🍩', name: 'Donat Pelangi', category: 'spesial' },
  { id: 'kue_ultah', emoji: '🎂', name: 'Kue Ceria', category: 'spesial' },
  { id: 'permata', emoji: '💎', name: 'Permata Ajaib', category: 'spesial' },
];

export const DEFAULT_BOARD = {
  sceneId: 'taman',
  items: [],
};

function normalizeStickers(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  return Object.values(raw);
}

function normalizeBoard(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_BOARD, items: [] };
  }
  const rawItems = raw.items;
  const items = Array.isArray(rawItems)
    ? rawItems
    : rawItems && typeof rawItems === 'object'
    ? Object.values(rawItems)
    : [];

  return {
    sceneId: raw.sceneId || 'taman',
    items: items.filter((item) => item && item.uid && item.stickerId),
  };
}

function normalizeSeenHistory(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const clean = {};
  Object.entries(raw).forEach(([key, val]) => {
    if (key.startsWith('_')) return;
    if (Array.isArray(val)) {
      clean[key] = val.filter((x) => typeof x === 'string');
    } else if (val && typeof val === 'object') {
      clean[key] = Object.values(val).filter((x) => typeof x === 'string');
    }
  });
  return clean;
}

export function makeProfileId(name, pin) {
  const cleanName = name.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanPin = pin.trim().replace(/[^0-9]/g, '');
  return `${cleanName}_${cleanPin}`;
}

export function getSavedProfile() {
  try {
    const raw = localStorage.getItem(ACTIVE_PROFILE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Abaikan jika browser memblokir storage
  }
  return null;
}

export function saveActiveProfile(profile) {
  try {
    if (profile) {
      localStorage.setItem(ACTIVE_PROFILE_KEY, JSON.stringify(profile));
    } else {
      localStorage.removeItem(ACTIVE_PROFILE_KEY);
    }
  } catch {
    // Abaikan error storage
  }
}

export function loadCachedProgress(profileId = 'guest') {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${profileId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        stars: Number(parsed.stars) || 0,
        stickers: normalizeStickers(parsed.stickers),
        stickerBoard: normalizeBoard(parsed.stickerBoard),
        seenHistory: normalizeSeenHistory(parsed.seenHistory),
      };
    }
  } catch {
    // Abaikan error storage
  }
  return {
    stars: 0,
    stickers: [],
    stickerBoard: { ...DEFAULT_BOARD, items: [] },
    seenHistory: null,
  };
}

function saveCachedProgress(profileId = 'guest', data) {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${profileId}`, JSON.stringify(data));
  } catch {
    // Abaikan error storage
  }
}

export async function loginOrCreateProfile(name, pin, avatar) {
  const cleanName = name.trim();
  const profileId = makeProfileId(cleanName, pin);

  if (!isFirebaseReady || !db) {
    const localProfile = { id: profileId, name: cleanName, avatar, isCloud: false };
    saveActiveProfile(localProfile);
    const localData = loadCachedProgress(profileId);
    return { profile: localProfile, progress: localData, isExisting: false };
  }

  const profileRef = ref(db, `profiles/${profileId}`);
  const snapshot = await get(profileRef);

  if (snapshot.exists()) {
    const data = snapshot.val();
    const loadedProfile = {
      id: profileId,
      name: data.name || cleanName,
      avatar: data.avatar || avatar,
      isCloud: true,
    };
    const loadedProgress = {
      stars: Number(data.stars) || 0,
      stickers: normalizeStickers(data.stickers),
      stickerBoard: normalizeBoard(data.stickerBoard),
      seenHistory: normalizeSeenHistory(data.seenHistory),
    };
    saveActiveProfile(loadedProfile);
    saveCachedProgress(profileId, loadedProgress);
    return { profile: loadedProfile, progress: loadedProgress, isExisting: true };
  }

  const newProfileData = {
    name: cleanName,
    avatar,
    stars: 0,
    stickers: [],
    stickerBoard: { ...DEFAULT_BOARD, items: [] },
    seenHistory: { _syncedAt: Date.now() },
    updatedAt: Date.now(),
  };

  await set(profileRef, newProfileData);

  const createdProfile = { id: profileId, name: cleanName, avatar, isCloud: true };
  const initialProgress = {
    stars: 0,
    stickers: [],
    stickerBoard: { ...DEFAULT_BOARD, items: [] },
    seenHistory: {},
  };
  saveActiveProfile(createdProfile);
  saveCachedProgress(profileId, initialProgress);
  return { profile: createdProfile, progress: initialProgress, isExisting: false };
}

export function subscribeProgress(profileId, onDataChange) {
  if (!isFirebaseReady || !db || !profileId) return () => {};

  const profileRef = ref(db, `profiles/${profileId}`);
  return onValue(profileRef, (snapshot) => {
    if (!snapshot.exists()) return;
    const data = snapshot.val();
    const synced = {
      stars: Number(data.stars) || 0,
      stickers: normalizeStickers(data.stickers),
      stickerBoard: normalizeBoard(data.stickerBoard),
      seenHistory: normalizeSeenHistory(data.seenHistory),
    };
    saveCachedProgress(profileId, synced);
    onDataChange(synced);
  });
}

export function addReward(profile, currentProgress, earnedStars = 5) {
  const updatedStars = (currentProgress?.stars || 0) + earnedStars;
  const currentStickers = currentProgress?.stickers || [];
  const currentBoard = normalizeBoard(currentProgress?.stickerBoard);

  const locked = ALL_STICKERS.filter((s) => !currentStickers.includes(s.id));
  let newSticker = null;
  const updatedStickers = [...currentStickers];

  if (locked.length > 0) {
    newSticker = locked[Math.floor(Math.random() * locked.length)];
    updatedStickers.push(newSticker.id);
  }

  const nextData = {
    stars: updatedStars,
    stickers: updatedStickers,
    stickerBoard: currentBoard,
    seenHistory: currentProgress?.seenHistory ?? null,
  };
  const cacheKey = profile?.id || 'guest';
  saveCachedProgress(cacheKey, nextData);

  if (isFirebaseReady && db && profile?.id) {
    const profileRef = ref(db, `profiles/${profile.id}`);
    update(profileRef, {
      stars: updatedStars,
      stickers: updatedStickers,
      updatedAt: Date.now(),
    }).catch(() => {
      // Tetap aman di cache lokal jika koneksi internet terputus
    });
  }

  return { progress: nextData, newSticker };
}

export function saveStickerBoard(profile, currentProgress, nextBoard) {
  const cleanBoard = normalizeBoard(nextBoard);
  const nextData = {
    stars: currentProgress?.stars || 0,
    stickers: currentProgress?.stickers || [],
    stickerBoard: cleanBoard,
    seenHistory: currentProgress?.seenHistory ?? null,
  };

  const cacheKey = profile?.id || 'guest';
  saveCachedProgress(cacheKey, nextData);

  if (isFirebaseReady && db && profile?.id) {
    const profileRef = ref(db, `profiles/${profile.id}`);
    update(profileRef, {
      stickerBoard: cleanBoard,
      updatedAt: Date.now(),
    }).catch(() => {
      // Tetap tersimpan di cache lokal
    });
  }

  return nextData;
}