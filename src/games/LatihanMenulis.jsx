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
const TOTAL_QUESTIONS = 5;
const HIT_RADIUS = 26;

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

function getFontSpec(text) {
  const fontSize = text.length >= 2 ? 185 : 230;
  return {
    fontSize,
    fontStr: `700 ${fontSize}px "Fredoka", "Nunito", "Arial Rounded MT Bold", sans-serif`,
  };
}

function getCenteredDrawPos(ctx, text, fontSize) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const metrics = ctx.measureText(text);
  const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.72;
  const descent = metrics.actualBoundingBoxDescent || fontSize * 0.14;
  return {
    x: CANVAS_SIZE / 2,
    y: CANVAS_SIZE / 2 + (ascent - descent) / 2,
  };
}

function buildCheckpointsForChar(text) {
  const offscreen = document.createElement('canvas');
  offscreen.width = CANVAS_SIZE;
  offscreen.height = CANVAS_SIZE;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return [];

  const { fontSize, fontStr } = getFontSpec(text);
  ctx.font = fontStr;
  const { x: drawX, y: drawY } = getCenteredDrawPos(ctx, text, fontSize);

  ctx.fillStyle = '#000000';
  ctx.fillText(text, drawX, drawY);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#000000';
  ctx.strokeText(text, drawX, drawY);

  const imgData = ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE).data;
  const isSolid = (px, py) => {
    if (px < 0 || py < 0 || px >= CANVAS_SIZE || py >= CANVAS_SIZE) return false;
    return imgData[(py * CANVAS_SIZE + px) * 4 + 3] > 120;
  };

  // Utamakan titik di tengah guratan agar titik panduan tampil rapi
  const interior = [];
  const edges = [];

  for (let y = 14; y < CANVAS_SIZE - 14; y += 6) {
    for (let x = 14; x < CANVAS_SIZE - 14; x += 6) {
      if (!isSolid(x, y)) continue;
      if (
        isSolid(x - 5, y) &&
        isSolid(x + 5, y) &&
        isSolid(x, y - 5) &&
        isSolid(x, y + 5)
      ) {
        interior.push({ x, y });
      } else {
        edges.push({ x, y });
      }
    }
  }

  const candidates = [...interior, ...edges];
  const minDist = text.length >= 2 ? 25 : 22;
  const minDistSq = minDist * minDist;
  const picked = [];

  for (const pt of candidates) {
    let tooClose = false;
    for (const existing of picked) {
      const dx = pt.x - existing.x;
      const dy = pt.y - existing.y;
      if (dx * dx + dy * dy < minDistSq) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      picked.push({ id: picked.length, x: pt.x, y: pt.y });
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

  // Garis panduan buku tulis (atas, tengah putus-putus, bawah)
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

  // Huruf / angka contoh yang akan ditebalkan
  const { fontSize, fontStr } = getFontSpec(text);
  ctx.save();
  ctx.font = fontStr;
  const { x: drawX, y: drawY } = getCenteredDrawPos(ctx, text, fontSize);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(text, drawX, drawY);

  ctx.setLineDash([7, 7]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#94a3b8';
  ctx.strokeText(text, drawX, drawY);
  ctx.restore();
}

export default function LatihanMenulis({ onBack, onComplete }) {
  const [level, setLevel] = useState(1);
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

  // Siapkan panduan kanvas & titik checkpoint setiap berganti karakter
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

      const ratio = nextCoveredArr.length / pts.length;
      const nearlyAll = pts.length - nextCoveredArr.length <= 1;

      if (ratio >= 0.85 || (pts.length <= 12 && nearlyAll)) {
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
      ctx.arc(pt.x, pt.y, 13, 0, Math.PI * 2);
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
      ctx.lineWidth = 26;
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

  // Layar Selesai Ronde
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

        <div className="flex gap-3 justify-center">
          <button
            onClick={onBack}
            className="px-6 py-4 rounded-2xl bg-gray-200 hover:bg-gray-300 font-bold text-gray-700 text-lg cursor-pointer"
          >
            Menu Utama
          </button>
          <button
            onClick={() => startRound(level)}
            className="px-6 py-4 rounded-2xl bg-green-500 hover:bg-green-600 text-white font-bold text-lg flex items-center gap-2 shadow-lg cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" /> Main Lagi
          </button>
        </div>
      </div>
    );
  }

  const rawPercent =
    checkpoints.length > 0
      ? Math.min(100, Math.round((coveredIds.length / Math.max(1, Math.ceil(checkpoints.length * 0.85))) * 100))
      : 0;
  const displayPercent = isDone ? 100 : Math.min(99, rawPercent);

  return (
    <div className="max-w-xl mx-auto">
      {/* Bar Atas */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => {
            playSfx('click');
            onBack();
          }}
          className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-2xl shadow font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" /> Kembali
        </button>

        {/* Pilih Level */}
        <div className="flex bg-white p-1 rounded-2xl shadow">
          {[
            { id: 1, label: 'Level 1 (A–Z, 1–10)' },
            { id: 2, label: 'Level 2 (a–z, 11–20)' },
          ].map((lv) => (
            <button
              key={lv.id}
              onClick={() => {
                playSfx('click');
                setLevel(lv.id);
              }}
              className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl font-bold text-xs sm:text-sm transition cursor-pointer ${
                level === lv.id
                  ? 'bg-teal-500 text-white shadow'
                  : 'text-gray-600 hover:bg-teal-50'
              }`}
            >
              {lv.label}
            </button>
          ))}
        </div>

        {/* Progres Soal */}
        <div className="bg-white px-4 py-2 rounded-2xl shadow font-extrabold text-teal-600">
          {currentIndex + 1} / {TOTAL_QUESTIONS}
        </div>
      </div>

      {/* Kartu Menulis */}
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

        {/* Bar Progres Menebalkan */}
        <div className="max-w-[340px] mx-auto mb-3">
          <div className="flex justify-between text-xs font-extrabold text-teal-700 mb-1">
            <span>Progres Menebalkan</span>
            <span>{displayPercent}%</span>
          </div>
          <div className="h-3.5 bg-gray-100 rounded-full overflow-hidden border border-gray-200 p-0.5">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                isDone
                  ? 'bg-gradient-to-r from-emerald-400 to-green-500'
                  : 'bg-gradient-to-r from-teal-400 via-cyan-400 to-sky-500'
              }`}
              style={{ width: `${Math.max(4, displayPercent)}%` }}
            />
          </div>
        </div>

        {/* Papan Kanvas Menulis */}
        <div className="relative w-full max-w-[340px] aspect-square mx-auto rounded-3xl overflow-hidden border-4 border-teal-300 shadow-inner mb-4 touch-none select-none">
          {/* Lapisan 1: Buku Tulis & Huruf Panduan */}
          <canvas
            ref={guideCanvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          {/* Lapisan 2: Goresan Krayon Anak */}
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

          {/* Lapisan 3: Titik Panduan Interaktif (Berubah Hijau Saat Dilewati) */}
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
                  r={hit ? 4.5 : 5.5}
                  fill={hit ? '#22c55e' : '#f59e0b'}
                  fillOpacity={hit ? 0.85 : 0.78}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              );
            })}
          </svg>

          {/* Stempel Pujian Saat Selesai */}
          {isDone && (
            <div className="absolute inset-x-0 bottom-3 flex justify-center pointer-events-none">
              <div className="bg-green-500 text-white px-5 py-2 rounded-full font-black text-lg shadow-lg animate-bounce">
                ✨ Hebat! {currentItem.char} Selesai! ✨
              </div>
            </div>
          )}
        </div>

        {/* Pilihan Warna Krayon atau Tombol Lanjut */}
        {!isDone ? (
          <div>
            <p className="text-xs text-gray-500 font-bold mb-2">
              💡 Ikuti titik-titik kuning dengan jarimu sampai semua berubah hijau!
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