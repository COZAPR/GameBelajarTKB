const PREFIX = 'tkb_seen_history_v1_';

// Pengacak Fisher-Yates agar urutan benar-benar merata
export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getSeenIds(deckKey) {
  try {
    const raw = localStorage.getItem(`${PREFIX}${deckKey}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Abaikan jika browser memblokir storage
  }
  return [];
}

function saveSeenIds(deckKey, ids) {
  try {
    localStorage.setItem(`${PREFIX}${deckKey}`, JSON.stringify(ids));
  } catch {
    // Abaikan error storage
  }
}

// Catat soal yang sudah selesai dimainkan agar tidak muncul lagi sebelum semua variasi habis
export function markAsSeen(deckKey, id, totalPoolSize = 200) {
  if (!id) return [];
  const current = getSeenIds(deckKey);
  const next = current.includes(id) ? current : [...current, id];

  // Jika semua variasi sudah pernah dimainkan, reset otomatis untuk siklus baru
  if (totalPoolSize > 0 && next.length >= totalPoolSize) {
    saveSeenIds(deckKey, []);
    return [];
  }

  saveSeenIds(deckKey, next);
  return next;
}

// Ambil soal yang BELUM pernah dimainkan terlebih dahulu (aman terhadap React StrictMode)
export function pickUnseenItems(deckKey, items, count, getId) {
  const seenSet = new Set(getSeenIds(deckKey));
  const unseen = items.filter((item) => !seenSet.has(getId(item)));

  let picked = shuffleArray(unseen).slice(0, count);

  // Jika sisa soal baru kurang dari jumlah soal per ronde, lengkapi dari sisa bank soal
  if (picked.length < count) {
    const pickedIds = new Set(picked.map(getId));
    const others = items.filter((item) => !pickedIds.has(getId(item)));
    const needed = count - picked.length;
    picked = [...picked, ...shuffleArray(others).slice(0, needed)];
  }

  return picked;
}

export function resetDeckHistory(deckKey) {
  saveSeenIds(deckKey, []);
}