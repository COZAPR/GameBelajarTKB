import { ref, update } from 'firebase/database';
import { db, isFirebaseReady } from './firebase';

const LEGACY_PREFIX = 'tkb_seen_history_v1_';
const SCOPED_PREFIX = 'tkb_seen_history_v2_';

const KNOWN_DECK_KEYS = [
  'baca_lv1',
  'baca_lv2',
  'hitung_lv1',
  'hitung_lv2',
  'pola_lv1',
  'pola_lv2',
  'logika_lv1',
  'logika_lv2',
  'balon_lv1',
  'balon_lv2',
  'tulis_lv1',
  'tulis_lv2',
];

let activeProfileId = null;
let memoryDecks = {};

// Pengacak Fisher-Yates agar urutan benar-benar merata
export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getScopeKey() {
  return activeProfileId || 'guest';
}

function readLocalDeck(scope, deckKey) {
  try {
    const scopedRaw = localStorage.getItem(`${SCOPED_PREFIX}${scope}_${deckKey}`);
    if (scopedRaw) {
      const parsed = JSON.parse(scopedRaw);
      if (Array.isArray(parsed)) return parsed;
    }
    // Baca data lama sebelum fitur sinkronisasi cloud aktif
    const legacyRaw = localStorage.getItem(`${LEGACY_PREFIX}${deckKey}`);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Abaikan jika browser memblokir storage
  }
  return [];
}

function writeLocalDeck(scope, deckKey, ids) {
  try {
    localStorage.setItem(`${SCOPED_PREFIX}${scope}_${deckKey}`, JSON.stringify(ids));
  } catch {
    // Abaikan error storage
  }
}

function normalizeIdList(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter((x) => typeof x === 'string');
  if (typeof raw === 'object') {
    return Object.values(raw).filter((x) => typeof x === 'string');
  }
  return [];
}

function pushDeckToCloud(profileId, deckKey, ids) {
  if (!isFirebaseReady || !db || !profileId) return;
  const profileRef = ref(db, `profiles/${profileId}`);
  update(profileRef, {
    [`seenHistory/${deckKey}`]: ids,
    'seenHistory/_syncedAt': Date.now(),
    updatedAt: Date.now(),
  }).catch(() => {
    // Tetap tersimpan lokal jika internet sedang terputus
  });
}

// Dipanggil saat profil aktif berubah atau pertama kali dibuka
export function setHistoryProfile(profileId, cloudSeenHistory) {
  activeProfileId = profileId || null;
  const scope = getScopeKey();
  memoryDecks = {};

  if (cloudSeenHistory && typeof cloudSeenHistory === 'object') {
    const allKeys = new Set([
      ...KNOWN_DECK_KEYS,
      ...Object.keys(cloudSeenHistory).filter((k) => !k.startsWith('_')),
    ]);

    allKeys.forEach((key) => {
      const list = normalizeIdList(cloudSeenHistory[key]);
      memoryDecks[key] = list;
      writeLocalDeck(scope, key, list);
    });
    return;
  }

  // Jika cloud belum punya seenHistory, muat dari lokal & migrasi ke cloud sekali
  const migratedPayload = { _syncedAt: Date.now() };
  let hasAnyLocal = false;

  KNOWN_DECK_KEYS.forEach((key) => {
    const localList = readLocalDeck(scope, key);
    memoryDecks[key] = localList;
    writeLocalDeck(scope, key, localList);
    if (localList.length > 0) {
      migratedPayload[key] = localList;
      hasAnyLocal = true;
    }
  });

  if (hasAnyLocal && isFirebaseReady && db && activeProfileId) {
    const profileRef = ref(db, `profiles/${activeProfileId}`);
    update(profileRef, {
      seenHistory: migratedPayload,
      updatedAt: Date.now(),
    }).catch(() => {
      // Abaikan jika sedang offline
    });
  }
}

// Dipanggil otomatis saat Firebase mengirim pembaruan real-time dari perangkat lain (HP/iPad/PC)
export function applyCloudHistory(profileId, cloudSeenHistory) {
  if (!profileId || profileId !== activeProfileId) return;
  if (!cloudSeenHistory || typeof cloudSeenHistory !== 'object') return;

  const scope = getScopeKey();
  const allKeys = new Set([
    ...KNOWN_DECK_KEYS,
    ...Object.keys(cloudSeenHistory).filter((k) => !k.startsWith('_')),
  ]);

  allKeys.forEach((key) => {
    const list = normalizeIdList(cloudSeenHistory[key]);
    memoryDecks[key] = list;
    writeLocalDeck(scope, key, list);
  });
}

export function getSeenIds(deckKey) {
  if (Array.isArray(memoryDecks[deckKey])) {
    return memoryDecks[deckKey];
  }
  const localList = readLocalDeck(getScopeKey(), deckKey);
  memoryDecks[deckKey] = localList;
  return localList;
}

// Catat soal yang selesai dimainkan ke memori lokal & langsung sinkronkan ke Firebase
export function markAsSeen(deckKey, id, totalPoolSize = 200) {
  if (!id) return getSeenIds(deckKey);
  const current = getSeenIds(deckKey);
  let next = current.includes(id) ? current : [...current, id];

  // Reset otomatis saat semua variasi soal dalam deck sudah selesai
  if (totalPoolSize > 0 && next.length >= totalPoolSize) {
    next = [];
  }

  memoryDecks[deckKey] = next;
  writeLocalDeck(getScopeKey(), deckKey, next);
  pushDeckToCloud(activeProfileId, deckKey, next);
  return next;
}

export function pickUnseenItems(deckKey, items, count, getId) {
  const seenSet = new Set(getSeenIds(deckKey));
  const unseen = items.filter((item) => !seenSet.has(getId(item)));

  let picked = shuffleArray(unseen).slice(0, count);

  if (picked.length < count) {
    const pickedIds = new Set(picked.map(getId));
    const others = items.filter((item) => !pickedIds.has(getId(item)));
    const needed = count - picked.length;
    picked = [...picked, ...shuffleArray(others).slice(0, needed)];
  }

  return picked;
}

export function resetDeckHistory(deckKey) {
  memoryDecks[deckKey] = [];
  writeLocalDeck(getScopeKey(), deckKey, []);
  pushDeckToCloud(activeProfileId, deckKey, []);
}