import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Volume2,
  ArrowLeft,
  Star,
  RotateCcw,
  Sparkles,
  Eraser,
} from 'lucide-react';
import { speak, playSfx } from '../utils/sound';
import {
  pickUnseenItems,
  markAsSeen,
  getSeenIds,
} from '../utils/questionHistory';

const LETTER_EXAMPLES = {
  A: '🍎 Apel',
  B: '⚽ Bola',
  C: '🍒 Ceri',
  D: '🍩 Donat',
  E: '🦅 Elang',
  F: '📷 Foto',
  G: '🐘 Gajah',
  H: '🐯 Harimau',
  I: '🐟 Ikan',
  J: '🍊 Jeruk',
  K: '🐱 Kucing',
  L: '🐝 Lebah',
  M: '🚗 Mobil',
  N: '🍍 Nanas',
  O: '💊 Obat',
  P: '🍌 Pisang',
  Q: '✨ Huruf Q',
  R: '🍞 Roti',
  S: '🥛 Susu',
  T: '🧢 Topi',
  U: '🐍 Ular',
  V: '🏺 Vas',
  W: '🥕 Wortel',
  X: '✨ Huruf X',
  Y: '🪀 Yoyo',
  Z: '🦓 Zebra',
};

// Level 1: 26 Huruf Besar (A-Z) + 10 Angka (1-10) = 36 Karakter Unik
const LEVEL_1_ITEMS = [
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => ({
    id: `T1_U_${ch}`,
    char: ch,
    kind: 'Huruf Besar',
    hint: LETTER_EXAMPLES[ch],
    speakLabel: `huruf ${ch}`,
  })),
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `T1_N_${i + 1}`,
    char: String(i + 1),
    kind: 'Angka',
    hint: `🔢 Angka ${i + 1}`,
    speakLabel: `angka ${i + 1}`,
  })),
];

// Level 2: 26 Huruf Kecil (a-z) + 10 Angka (11-20) = 36 Karakter Unik
const LEVEL_2_ITEMS = [
  ...'abcdefghijklmnopqrstuvwxyz'.split('').map((ch) => ({
    id: `T2_L_${ch}`,
    char: ch,
    kind: 'Huruf Kecil',
    hint: LETTER_EXAMPLES[ch.toUpperCase()],
    speakLabel: `huruf kecil ${ch.toUpperCase()}`,
  })),
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `T2_N_${i + 11}`,
    char: String(i + 11),
    kind: 'Angka',
    hint: `🔢 Angka ${i + 11}`,
    speakLabel: `angka ${i + 11}`,
  })),
];

const BRUSH_COLORS = [
  { id: 'rainbow', label: 'Pelangi', hex: 'rainbow', swatch: 'bg-gradient-to-tr from-rose-500 via-amber-400 to-sky-500' },
  { id: 'teal', label: 'Toska', hex: '#0d9488', swatch: 'bg-teal-500' },
  { id: 'rose', label: 'Merah', hex: '#f43f5e', swatch: 'bg-rose-500' },
  { id: 'blue', label: 'Biru', hex: '#3b82f6', swatch: 'bg-blue-500' },
  { id: 'purple', label: 'Ungu', hex: '#8b5cf6', swatch: 'bg-purple-500' },
  { id: 'orange', label: 'Oranye', hex: '#f97316', swatch: 'bg-orange-500' },
];

const CANVAS_SIZE = 360;
const SKEL_SCALE = 4;
const SKEL_SIZE = CANVAS_SIZE / SKEL_SCALE; // 90x90 untuk thinning cepat & presisi
const TOTAL_QUESTIONS = 5;

// Kuas berdiameter 28px (jari-jari 14px), sedangkan HIT_RADIUS 11.5px (< 14px)
// sehingga titik MUSTAHIL berubah hijau sebelum warna krayon benar-benar menutupinya
const BRUSH_WIDTH = 28;
const HIT_RADIUS = 11.5;

const NEIGHBOR_OFFSETS = [
  [-1, -1], [0, -1], [1, -1],
  [-1, 0],           [1, 0],
  [-1, 1],  [0, 1],  [1, 1],
];

function pointToSegmentDistSq(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return (px - x1) * (px - x1) + (py - y1) * (py - y1);
  }
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return (px - projX) * (px - projX) + (py - projY) * (py - projY);
}

function getFontSpec(text, scale = 1) {
  const fontSize = Math.round((text.length >= 2 ? 185 : 230) * scale);
  return {
    fontSize,
    fontStr: `700 ${fontSize}px "Fredoka", "Nunito", "Arial Rounded MT Bold", sans-serif`,
  };
}

function getCenteredDrawPos(ctx, text, fontSize, size) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const metrics = ctx.measureText(text);
  const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.72;
  const descent = metrics.actualBoundingBoxDescent || fontSize * 0.14;
  return {
    x: size / 2,
    y: size / 2 + (ascent - descent) / 2,
  };
}

// Algoritma Zhang-Suen untuk mengambil 1 garis tengah (centerline) yang rapi dari tiap huruf/angka
function thinZhangSuen(grid, width, height) {
  const toDelete = [];
  let changed = true;
  let iter = 0;

  while (changed && iter < 40) {
    changed = false;
    iter++;

    // Sub-iterasi 1
    toDelete.length = 0;
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let x = 1; x < width - 1; x++) {
        if (grid[row + x] === 0) continue;

        const p2 = grid[row - width + x];
        const p3 = grid[row - width + x + 1];
        const p4 = grid[row + x + 1];
        const p5 = grid[row + width + x + 1];
        const p6 = grid[row + width + x];
        const p7 = grid[row + width + x - 1];
        const p8 = grid[row + x - 1];
        const p9 = grid[row - width + x - 1];

        const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
        if (B < 2 || B > 6) continue;

        const A =
          (p2 === 0 && p3 === 1 ? 1 : 0) +
          (p3 === 0 && p4 === 1 ? 1 : 0) +
          (p4 === 0 && p5 === 1 ? 1 : 0) +
          (p5 === 0 && p6 === 1 ? 1 : 0) +
          (p6 === 0 && p7 === 1 ? 1 : 0) +
          (p7 === 0 && p8 === 1 ? 1 : 0) +
          (p8 === 0 && p9 === 1 ? 1 : 0) +
          (p9 === 0 && p2 === 1 ? 1 : 0);

        if (A !== 1) continue;
        if (p2 * p4 * p6 !== 0) continue;
        if (p4 * p6 * p8 !== 0) continue;

        toDelete.push(row + x);
      }
    }
    if (toDelete.length > 0) {
      changed = true;
      for (let i = 0; i < toDelete.length; i++) {
        grid[toDelete[i]] = 0;
      }
    }

    // Sub-iterasi 2
    toDelete.length = 0;
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let x = 1; x < width - 1; x++) {
        if (grid[row + x] === 0) continue;

        const p2 = grid[row - width + x];
        const p3 = grid[row - width + x + 1];
        const p4 = grid[row + x + 1];
        const p5 = grid[row + width + x + 1];
        const p6 = grid[row + width + x];
        const p7 = grid[row + width + x - 1];
        const p8 = grid[row + x - 1];
        const p9 = grid[row - width + x - 1];

        const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
        if (B < 2 || B > 6) continue;

        const A =
          (p2 === 0 && p3 === 1 ? 1 : 0) +
          (p3 === 0 && p4 === 1 ? 1 : 0) +
          (p4 === 0 && p5 === 1 ? 1 : 0) +
          (p5 === 0 && p6 === 1 ? 1 : 0) +
          (p6 === 0 && p7 === 1 ? 1 : 0) +
          (p7 === 0 && p8 === 1 ? 1 : 0) +
          (p8 === 0 && p9 === 1 ? 1 : 0) +
          (p9 === 0 && p2 === 1 ? 1 : 0);

        if (A !== 1) continue;
        if (p2 * p4 * p8 !== 0) continue;
        if (p2 * p6 * p8 !== 0) continue;

        toDelete.push(row + x);
      }
    }
    if (toDelete.length > 0) {
      changed = true;
      for (let i = 0; i < toDelete.length; i++) {
        grid[toDelete[i]] = 0;
      }
    }
  }

  return grid;
}

function buildCheckpointsForChar(text) {
  const offscreen = document.createElement('canvas');
  offscreen.width = SKEL_SIZE;
  offscreen.height = SKEL_SIZE;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return [];

  const { fontSize, fontStr } = getFontSpec(text, 1 / SKEL_SCALE);
  ctx.font = fontStr;
  const { x: drawX, y: drawY } = getCenteredDrawPos(ctx, text, fontSize, SKEL_SIZE);

  ctx.fillStyle = '#000000';
  ctx.fillText(text, drawX, drawY);

  const imgData = ctx.getImageData(0, 0, SKEL_SIZE, SKEL_SIZE).data;
  const grid = new Uint8Array(SKEL_SIZE * SKEL_SIZE);

  for (let y = 1; y < SKEL_SIZE - 1; y++) {
    for (let x = 1; x < SKEL_SIZE - 1; x++) {
      if (imgData[(y * SKEL_SIZE + x) * 4 + 3] > 120) {
        grid[y * SKEL_SIZE + x] = 1;
      }
    }
  }

  thinZhangSuen(grid, SKEL_SIZE, SKEL_SIZE);

  const pixelMap = new Map();
  for (let y = 1; y < SKEL_SIZE - 1; y++) {
    for (let x = 1; x < SKEL_SIZE - 1; x++) {
      const idx = y * SKEL_SIZE + x;
      if (grid[idx] === 1) {
        let deg = 0;
        for (const [dx, dy] of NEIGHBOR_OFFSETS) {
          if (grid[(y + dy) * SKEL_SIZE + (x + dx)] === 1) deg++;
        }
        pixelMap.set(idx, { idx, x, y, deg });
      }
    }
  }

  // Telusuri garis tengah secara berurutan (DFS) mulai dari ujung guratan
  const startOrder = Array.from(pixelMap.values()).sort((a, b) => a.deg - b.deg);
  const visited = new Set();
  const ordered = [];

  for (const startNode of startOrder) {
    if (visited.has(startNode.idx)) continue;
    const stack = [startNode];
    visited.add(startNode.idx);

    while (stack.length > 0) {
      const curr = stack.pop();
      ordered.push(curr);

      for (const [dx, dy] of NEIGHBOR_OFFSETS) {
        const nIdx = (curr.y + dy) * SKEL_SIZE + (curr.x + dx);
        if (pixelMap.has(nIdx) && !visited.has(nIdx)) {
          visited.add(nIdx);
          stack.push(pixelMap.get(nIdx));
        }
      }
    }
  }

  const minDist = text.length >= 2 ? 20 : 22;
  const minDistSq = minDist * minDist;
  const endpointMinDistSq = (minDist * 0.65) * (minDist * 0.65);
  const picked = [];

  const isFarEnough = (cx, cy, thresholdSq) => {
    for (const existing of picked) {
      const dx = cx - existing.x;
      const dy = cy - existing.y;
      if (dx * dx + dy * dy < thresholdSq) return false;
    }
    return true;
  };

  // Tahap 1: Pasang titik di semua ujung guratan (deg 0 atau 1) lebih dulu agar ujung huruf selalu penuh
  for (const node of ordered) {
    if (node.deg > 1) continue;
    const cx = node.x * SKEL_SCALE + SKEL_SCALE / 2;
    const cy = node.y * SKEL_SCALE + SKEL_SCALE / 2;
    if (node.deg === 0 || isFarEnough(cx, cy, endpointMinDistSq)) {
      picked.push({ id: picked.length, x: cx, y: cy });
    }
  }

  // Tahap 2: Isi sisa garis tengah huruf/angka dengan jarak merata
  for (const node of ordered) {
    const cx = node.x * SKEL_SCALE + SKEL_SCALE / 2;
    const cy = node.y * SKEL_SCALE + SKEL_SCALE / 2;
    if (isFarEnough(cx, cy, minDistSq)) {
      picked.push({ id: picked.length, x: cx, y: cy });
    }
  }

  return picked;
}

function drawGuideLayer(canvas, text) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  // Latar kertas buku tulis anak
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  // Garis panduan buku tulis
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#bae6fd';
  ctx.beginPath();
  ctx.moveTo(16, 72);
  ctx.lineTo(CANVAS_SIZE - 16, 72);
  ctx.moveTo(16, 288);
  ctx.lineTo(CANVAS_SIZE - 16, 288);
  ctx.stroke();

  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = '#fda4af';
  ctx.beginPath();
  ctx.moveTo(16, 180);
  ctx.lineTo(CANVAS_SIZE - 16, 180);
  ctx.stroke();
  ctx.restore();

  // Bentuk huruf / angka contoh
  const { fontSize, fontStr } = getFontSpec(text, 1);
  ctx.save();
  ctx.font = fontStr;
  const { x: drawX, y: drawY } = getCenteredDrawPos(ctx, text, fontSize, CANVAS_SIZE);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(text, drawX, drawY);

  ctx.setLineDash([7, 7]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#94a3b8';
  ctx.strokeText(text, drawX, drawY);
  ctx.restore();
}

export default function LatihanMenulis({
  initialLevel = 1,
  onBack,
  onChangeLevel,
  onComplete,
}) {
  const level = initialLevel;
  const [items, setItems] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [brushId, setBrushId] = useState('rainbow');
  const [checkpoints, setCheckpoints] = useState([]);
  const [coveredIds, setCoveredIds] = useState([]);
  const [isDone, setIsDone] = useState(false);
  const [roundResult, setRoundResult] = useState(null);
  const [seenCount, setSeenCount] = useState(0);

  const guideCanvasRef = useRef(null);
  const drawCanvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const checkpointsRef = useRef([]);
  const coveredSetRef = useRef(new Set());
  const isDoneRef = useRef(false);
  const hueRef = useRef(0);

  const deckKey = `tulis_lv${level}`;
  const currentBank = level === 1 ? LEVEL_1_ITEMS : LEVEL_2_ITEMS;

  const clearDrawingCanvas = useCallback(() => {
    const canvas = drawCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    }
    coveredSetRef.current = new Set();
    setCoveredIds([]);
    isDoneRef.current = false;
    setIsDone(false);
    isDrawingRef.current = false;
    lastPointRef.current = null;
  }, []);

  const startRound = useCallback(
    (selectedLevel) => {
      const bank = selectedLevel === 1 ? LEVEL_1_ITEMS : LEVEL_2_ITEMS;
      const key = `tulis_lv${selectedLevel}`;
      const picked = pickUnseenItems(key, bank, TOTAL_QUESTIONS, (item) => item.id);
      setItems(picked);
      setCurrentIndex(0);
      setRoundResult(null);
      setSeenCount(getSeenIds(key).length);
      clearDrawingCanvas();
      speak(`Ayo tulis ${picked[0].speakLabel}!`);
    },
    [clearDrawingCanvas]
  );

  useEffect(() => {
    startRound(level);
  }, [level, startRound]);

  const currentItem = items[currentIndex];

  useEffect(() => {
    if (!currentItem || roundResult) return;
    let active = true;

    const prepare = () => {
      if (!active) return;
      clearDrawingCanvas();
      drawGuideLayer(guideCanvasRef.current, currentItem.char);
      const pts = buildCheckpointsForChar(currentItem.char);
      checkpointsRef.current = pts;
      setCheckpoints(pts);
    };

    prepare();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (active && !isDoneRef.current && coveredSetRef.current.size === 0) {
          prepare();
        }
      });
    }

    return () => {
      active = false;
    };
  }, [currentItem, roundResult, clearDrawingCanvas]);

  if (!currentItem) return null;

  const getCanvasCoords = (e) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE,
    };
  };

  const getStrokeStyle = () => {
    if (brushId === 'rainbow') {
      hueRef.current = (hueRef.current + 5) % 360;
      return `hsl(${hueRef.current}, 92%, 52%)`;
    }
    const found = BRUSH_COLORS.find((b) => b.id === brushId);
    return found ? found.hex : '#0d9488';
  };

  const markHitsAlongSegment = (x1, y1, x2, y2) => {
    if (isDoneRef.current) return;
    const pts = checkpointsRef.current;
    if (pts.length === 0) return;

    const hitRadiusSq = HIT_RADIUS * HIT_RADIUS;
    let newlyHit = false;

    for (const pt of pts) {
      if (coveredSetRef.current.has(pt.id)) continue;
      if (pointToSegmentDistSq(pt.x, pt.y, x1, y1, x2, y2) <= hitRadiusSq) {
        coveredSetRef.current.add(pt.id);
        newlyHit = true;
      }
    }

    if (newlyHit) {
      const nextCoveredArr = Array.from(coveredSetRef.current);
      setCoveredIds(nextCoveredArr);

      // Wajib 100% semua titik tengah benar-benar tertutupi warna sebelum selesai
      if (nextCoveredArr.length >= pts.length) {
        isDoneRef.current = true;
        isDrawingRef.current = false;
        setIsDone(true);

        const updatedSeen = markAsSeen(deckKey, currentItem.id, currentBank.length);
        setSeenCount(updatedSeen.length);

        playSfx('win');
        speak(`Bagus sekali! Itu ${currentItem.speakLabel}!`);
      }
    }
  };

  const handlePointerDown = (e) => {
    if (isDoneRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasCoords(e);
    if (!pt) return;

    isDrawingRef.current = true;
    lastPointRef.current = pt;

    const ctx = drawCanvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.fillStyle = getStrokeStyle();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, BRUSH_WIDTH / 2, 0, Math.PI * 2);
      ctx.fill();
    }

    markHitsAlongSegment(pt.x, pt.y, pt.x, pt.y);
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current || isDoneRef.current) return;
    e.preventDefault();
    const pt = getCanvasCoords(e);
    const prev = lastPointRef.current;
    if (!pt || !prev) return;

    const ctx = drawCanvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = getStrokeStyle();
      ctx.lineWidth = BRUSH_WIDTH;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }

    markHitsAlongSegment(prev.x, prev.y, pt.x, pt.y);
    lastPointRef.current = pt;
  };

  const handlePointerUp = (e) => {
    if (!isDrawingRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleClearClick = () => {
    playSfx('click');
    clearDrawingCanvas();
    speak('Ayo coba tulis lagi ya!');
  };

  const handleNext = () => {
    playSfx('click');
    if (currentIndex + 1 < items.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      speak(`Ayo tulis ${items[nextIdx].speakLabel}!`);
    } else {
      const reward = onComplete(TOTAL_QUESTIONS);
      setRoundResult(reward);
      playSfx('win');
      speak('Yeeey! Tulisanmu rapi dan hebat sekali! Kamu dapat bintang dan stiker baru!');
    }
  };

  if (roundResult) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-3xl shadow-xl p-8 text-center border-4 border-yellow-300">
        <div className="text-7xl mb-4 animate-bounce">🎉</div>
        <h2 className="text-3xl font-extrabold text-teal-700 mb-2">Tulisanmu Rapi Sekali!</h2>
        <p className="text-lg text-gray-600 mb-6">
          Semua huruf dan angka berhasil kamu tebalkan dengan hebat!
        </p>

        <div className="flex justify-center items-center gap-2 bg-yellow-100 py-3 px-6 rounded-2xl mb-6">
          <Star className="w-8 h-8 text-yellow-500 fill-yellow-400" />
          <span className="text-2xl font-black text-yellow-700">+{TOTAL_QUESTIONS} Bintang</span>
        </div>

        {roundResult.newSticker && (
          <div className="bg-purple-50 border-2 border-purple-200 rounded-2xl p-4 mb-6">
            <p className="text-sm font-bold text-purple-600 flex items-center justify-center gap-1 mb-2">
              <Sparkles className="w-4 h-4" /> Stiker Baru Terbuka!
            </p>
            <div className="text-6xl mb-1">{roundResult.newSticker.emoji}</div>
            <p className="font-bold text-purple-800">{roundResult.newSticker.name}</p>
          </div>
        )}

        <div className="flex flex-wrap gap-3 justify-center">
          <button
            onClick={onBack}
            className="px-5 py-3.5 rounded-2xl bg-gray-200 hover:bg-gray-300 font-bold text-gray-700 text-base cursor-pointer"
          >
            Menu Utama
          </button>
          {onChangeLevel && (
            <button
              onClick={onChangeLevel}
              className="px-5 py-3.5 rounded-2xl bg-amber-100 hover:bg-amber-200 font-bold text-amber-800 text-base cursor-pointer"
            >
              Ganti Level
            </button>
          )}
          <button
            onClick={() => startRound(level)}
            className="px-6 py-3.5 rounded-2xl bg-green-500 hover:bg-green-600 text-white font-bold text-base flex items-center gap-2 shadow-lg cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" /> Main Lagi
          </button>
        </div>
      </div>
    );
  }

  const actualPercent =
    checkpoints.length > 0
      ? isDone
        ? 100
        : Math.min(99, Math.round((coveredIds.length / checkpoints.length) * 100))
      : 0;

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center justify-between gap-2 mb-4">
        <button
          onClick={() => {
            playSfx('click');
            onBack();
          }}
          className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-2xl shadow font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" /> Kembali
        </button>

        {/* Penanda Level Aktif (Ketuk untuk Ganti Level) */}
        <button
          type="button"
          onClick={() => onChangeLevel?.()}
          title="Ketuk untuk ganti level"
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl shadow font-extrabold text-xs sm:text-sm transition active:scale-95 cursor-pointer border-2 ${
            level === 1
              ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
              : 'bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100'
          }`}
        >
          <span>{level === 1 ? '🌱' : '🔥'}</span>
          <span>Level {level} ({level === 1 ? 'Mudah' : 'Sulit'})</span>
          <span className="underline opacity-75 ml-0.5">Ganti</span>
        </button>

        <div className="bg-white px-4 py-2 rounded-2xl shadow font-extrabold text-teal-600">
          {currentIndex + 1} / {TOTAL_QUESTIONS}
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-xl p-5 sm:p-6 text-center border-4 border-teal-200">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <span className="bg-teal-50 text-teal-700 border border-teal-200 text-xs font-black px-3 py-1 rounded-full">
            ✏️ {currentItem.kind} • {currentItem.hint}
          </span>
          <span className="text-xs font-bold bg-cyan-50 text-cyan-700 px-3 py-1 rounded-full border border-cyan-200">
            Selesai: {seenCount}/{currentBank.length}
          </span>
        </div>

        <div className="flex items-center justify-center gap-2 mb-3">
          <button
            type="button"
            onClick={() => speak(`Ayo tulis ${currentItem.speakLabel}!`)}
            className="flex items-center gap-2 bg-cyan-100 hover:bg-cyan-200 text-cyan-800 font-bold px-4 py-2 rounded-full transition cursor-pointer text-sm"
          >
            <Volume2 className="w-4 h-4" /> Dengarkan
          </button>

          {!isDone && (
            <button
              type="button"
              onClick={handleClearClick}
              className="flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold px-4 py-2 rounded-full transition cursor-pointer text-sm"
            >
              <Eraser className="w-4 h-4" /> Hapus
            </button>
          )}
        </div>

        <div className="max-w-[340px] mx-auto mb-3">
          <div className="flex justify-between text-xs font-extrabold text-teal-700 mb-1">
            <span>
              Progres Menebalkan ({coveredIds.length}/{checkpoints.length} titik)
            </span>
            <span>{actualPercent}%</span>
          </div>
          <div className="h-3.5 bg-gray-100 rounded-full overflow-hidden border border-gray-200 p-0.5">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                isDone
                  ? 'bg-gradient-to-r from-emerald-400 to-green-500'
                  : 'bg-gradient-to-r from-teal-400 via-cyan-400 to-sky-500'
              }`}
              style={{ width: `${Math.max(4, actualPercent)}%` }}
            />
          </div>
        </div>

        <div className="relative w-full max-w-[340px] aspect-square mx-auto rounded-3xl overflow-hidden border-4 border-teal-300 shadow-inner mb-4 touch-none select-none">
          <canvas
            ref={guideCanvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          <canvas
            ref={drawCanvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
          />

          {/* 1 Baris Titik Panduan Ramping Tepat di Tengah Guratan */}
          <svg
            viewBox={`0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}`}
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {checkpoints.map((pt) => {
              const hit = coveredIds.includes(pt.id);
              return (
                <circle
                  key={pt.id}
                  cx={pt.x}
                  cy={pt.y}
                  r={hit ? 3.5 : 4.5}
                  fill={hit ? '#22c55e' : '#f59e0b'}
                  fillOpacity={hit ? 0.8 : 0.85}
                  stroke="#ffffff"
                  strokeWidth="1.4"
                />
              );
            })}
          </svg>

          {isDone && (
            <div className="absolute inset-x-0 bottom-3 flex justify-center pointer-events-none">
              <div className="bg-green-500 text-white px-5 py-2 rounded-full font-black text-lg shadow-lg animate-bounce">
                ✨ Hebat! {currentItem.char} Selesai! ✨
              </div>
            </div>
          )}
        </div>

        {!isDone ? (
          <div>
            <p className="text-xs text-gray-500 font-bold mb-2">
              💡 Ikuti semua titik kuning di tengah huruf sampai semuanya berubah hijau!
            </p>
            <div className="flex items-center justify-center gap-2.5 flex-wrap">
              {BRUSH_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setBrushId(c.id);
                  }}
                  title={`Krayon ${c.label}`}
                  className={`w-10 h-10 rounded-full ${c.swatch} shadow-md transition cursor-pointer ${
                    brushId === c.id
                      ? 'ring-4 ring-teal-400 scale-115'
                      : 'opacity-80 hover:scale-105'
                  }`}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <button
              onClick={handleNext}
              className="w-full py-5 rounded-2xl bg-green-500 hover:bg-green-600 text-white text-2xl font-black shadow-lg border-b-4 border-green-700 active:scale-95 transition cursor-pointer"
            >
              {currentIndex + 1 < TOTAL_QUESTIONS ? 'Huruf Berikutnya ➡️' : 'Lihat Hadiah 🎁'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}