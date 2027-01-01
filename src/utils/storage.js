import { ref, get, set, update, onValue } from 'firebase/database';
import { db, isFirebaseReady } from './firebase';

const ACTIVE_PROFILE_KEY = 'tkb_active_profile_v1';
const CACHE_PREFIX = 'tkb_progress_cache_';

export const AVATAR_OPTIONS = ['🦁', '🐰', '🦖', '🦄', '🐱', '🐼', '🚀', '🦋'];

export const ALL_STICKERS = [
  { id: 'dino', emoji: '🦖', name: 'Dino Cerdas' },
  { id: 'roket', emoji: '🚀', name: 'Roket Hebat' },
  { id: 'kucing', emoji: '🐱', name: 'Kucing Pintar' },
  { id: 'pelangi', emoji: '🌈', name: 'Pelangi Ceria' },
  { id: 'unicorn', emoji: '🦄', name: 'Unicorn Ajaib' },
  { id: 'robot', emoji: '🤖', name: 'Robot Jenius' },
  { id: 'piala', emoji: '🏆', name: 'Juara Bintang' },
  { id: 'mahkota', emoji: '👑', name: 'Raja Belajar' },
  { id: 'kelinci', emoji: '🐰', name: 'Kelinci Cepat' },
  { id: 'astronot', emoji: '👩‍🚀', name: 'Astronot Cilik' },
  { id: 'kupu', emoji: '🦋', name: 'Kupu Cantik' },
  { id: 'paus', emoji: '🐳', name: 'Paus Ramah' },
];

function normalizeStickers(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  return Object.values(raw);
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
    if (raw) return JSON.parse(raw);
  } catch {
    // Abaikan error storage
  }
  return { stars: 0, stickers: [] };
}

function saveCachedProgress(profileId = 'guest', data) {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${profileId}`, JSON.stringify(data));
  } catch {
    // Abaikan error storage
  }
}

// Masuk ke profil cloud jika sudah ada, atau buat profil baru jika belum ada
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
    updatedAt: Date.now(),
  };

  await set(profileRef, newProfileData);

  const createdProfile = { id: profileId, name: cleanName, avatar, isCloud: true };
  const initialProgress = { stars: 0, stickers: [] };
  saveActiveProfile(createdProfile);
  saveCachedProgress(profileId, initialProgress);
  return { profile: createdProfile, progress: initialProgress, isExisting: false };
}

// Sinkronisasi real-time antar HP, iPad, dan PC
export function subscribeProgress(profileId, onDataChange) {
  if (!isFirebaseReady || !db || !profileId) return () => {};

  const profileRef = ref(db, `profiles/${profileId}`);
  return onValue(profileRef, (snapshot) => {
    if (!snapshot.exists()) return;
    const data = snapshot.val();
    const synced = {
      stars: Number(data.stars) || 0,
      stickers: normalizeStickers(data.stickers),
    };
    saveCachedProgress(profileId, synced);
    onDataChange(synced);
  });
}

// Tambah bintang & buka 1 stiker baru setiap selesai ronde
export function addReward(profile, currentProgress, earnedStars = 5) {
  const updatedStars = (currentProgress?.stars || 0) + earnedStars;
  const currentStickers = currentProgress?.stickers || [];

  const locked = ALL_STICKERS.filter((s) => !currentStickers.includes(s.id));
  let newSticker = null;
  const updatedStickers = [...currentStickers];

  if (locked.length > 0) {
    newSticker = locked[Math.floor(Math.random() * locked.length)];
    updatedStickers.push(newSticker.id);
  }

  const nextData = { stars: updatedStars, stickers: updatedStickers };
  const cacheKey = profile?.id || 'guest';
  saveCachedProgress(cacheKey, nextData);

  if (isFirebaseReady && db && profile?.id) {
    const profileRef = ref(db, `profiles/${profile.id}`);
    update(profileRef, {
      stars: updatedStars,
      stickers: updatedStickers,
      updatedAt: Date.now(),
    }).catch(() => {
      // Tetap tersimpan di cache lokal jika internet sedang terputus
    });
  }

  return { progress: nextData, newSticker };
}