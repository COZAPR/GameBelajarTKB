import { useState, useRef, useEffect } from 'react';
import {
  X,
  Award,
  Palette,
  Trash2,
  Lock,
  Plus,
  Minus,
  Volume2,
  RotateCcw,
} from 'lucide-react';
import { ALL_STICKERS, STICKER_CATEGORIES } from '../utils/storage';
import { playSfx, speak } from '../utils/sound';

const BOARD_SCENES = [
  { id: 'taman', label: 'Taman Bukit', accent: '#67AE7A' },
  { id: 'angkasa', label: 'Langit Malam', accent: '#5B7DB1' },
  { id: 'pantai', label: 'Pantai Cerah', accent: '#4BA3A6' },
  { id: 'hutan', label: 'Lembah Purba', accent: '#C68B59' },
];

const STICKER_MAP = new Map(ALL_STICKERS.map((s) => [s.id, s]));

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/* Latar Pemandangan Papan Tempel Bergaya Buku Cerita (SVG Kustom) */
function BoardSceneArt({ sceneId }) {
  if (sceneId === 'angkasa') {
    return (
      <svg
        viewBox="0 0 600 340"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <rect width="600" height="340" fill="#2F3B59" />
        <circle cx="95" cy="70" r="28" fill="#F9DA8B" />
        <circle cx="107" cy="64" r="24" fill="#2F3B59" />
        {/* Planet Cincin Kertas */}
        <circle cx="485" cy="96" r="24" fill="#E88B6E" stroke="#3D332C" strokeWidth="2.5" />
        <ellipse
          cx="485"
          cy="98"
          rx="42"
          ry="10"
          transform="rotate(-14 485 98)"
          stroke="#F4D38B"
          strokeWidth="4.5"
        />
        {/* Bintang-bintang halus */}
        {[
          [185, 58, 3.2],
          [260, 42, 2.6],
          [340, 82, 3.5],
          [405, 48, 2.4],
          [545, 54, 3],
          [60, 145, 2.5],
          [215, 132, 2.8],
          [380, 148, 2.4],
          [530, 165, 3],
        ].map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill="#FFFDF5" opacity="0.85" />
        ))}
        {/* Bukit Bulan Bawah */}
        <path
          d="M0 278C110 236 225 292 340 264C450 236 530 274 600 256V340H0V278Z"
          fill="#435275"
        />
        <path
          d="M0 302C140 276 280 318 425 292C510 276 565 296 600 288V340H0V302Z"
          fill="#52648B"
        />
      </svg>
    );
  }

  if (sceneId === 'pantai') {
    return (
      <svg
        viewBox="0 0 600 340"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <rect width="600" height="340" fill="#DCEFF6" />
        <circle cx="515" cy="64" r="30" fill="#F9DA8B" stroke="#E5B24C" strokeWidth="2.5" strokeDasharray="6 6" />
        <circle cx="515" cy="64" r="21" fill="#FCE7AE" />
        {/* Awan kertas */}
        <path
          d="M65 82H165C174 82 180 76 180 69C180 62 174 56 167 55C163 46 154 40 143 40C133 40 124 46 120 54C116 51 111 49 105 49C93 49 84 57 82 67C74 67 62 72 62 78C62 81 63 82 65 82Z"
          fill="#FFFDF8"
          stroke="#DCE7EE"
          strokeWidth="2"
        />
        {/* Laut toska hangat */}
        <rect x="0" y="196" width="600" height="68" fill="#7AC2C8" />
        <path
          d="M0 218Q45 206 90 218T180 218T270 218T360 218T450 218T540 218T600 218"
          stroke="#BFE5E8"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Pasir krem hangat */}
        <path
          d="M0 250C145 232 285 268 440 248C515 238 565 246 600 242V340H0V250Z"
          fill="#F5DFB5"
        />
        <path
          d="M0 278C175 262 340 296 600 274V340H0V278Z"
          fill="#EED2A0"
        />
      </svg>
    );
  }

  if (sceneId === 'hutan') {
    return (
      <svg
        viewBox="0 0 600 340"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <rect width="600" height="340" fill="#F6EBDA" />
        <circle cx="95" cy="72" r="26" fill="#F4C776" />
        {/* Gunung Purba */}
        <path d="M350 245L445 96L540 245H350Z" fill="#C48F68" stroke="#3D332C" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M417 140L445 96L473 140L456 132L445 144L433 132L417 140Z" fill="#E87A64" />
        <path d="M85 250L185 130L285 250H85Z" fill="#B6C9A5" />
        {/* Lembah Hijau Sage */}
        <path
          d="M0 238C130 202 275 262 425 224C505 204 558 228 600 218V340H0V238Z"
          fill="#9EC496"
        />
        <path
          d="M0 272C165 246 330 296 600 264V340H0V272Z"
          fill="#82B17B"
        />
      </svg>
    );
  }

  // Default: Taman Bukit Pagi
  return (
    <svg
      viewBox="0 0 600 340"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      <rect width="600" height="340" fill="#E6F2F6" />
      <circle cx="510" cy="68" r="30" fill="#F9DA8B" stroke="#E5B24C" strokeWidth="2.5" strokeDasharray="6 6" />
      <circle cx="510" cy="68" r="20" fill="#FCE7AE" />
      {/* Awan Kertas */}
      <path
        d="M52 84H152C161 84 167 78 167 71C167 64 161 58 154 57C150 48 141 42 130 42C120 42 111 48 107 56C103 53 98 51 92 51C80 51 71 59 69 69C61 69 49 74 49 80C49 83 50 84 52 84Z"
        fill="#FFFDF8"
        stroke="#DCE7EE"
        strokeWidth="2"
      />
      <path
        d="M275 68H355C362 68 367 63 367 57C367 52 362 47 356 46C353 39 346 34 337 34C329 34 322 39 318 45C315 43 310 42 306 42C296 42 289 48 287 56C280 56 272 60 272 65C272 67 273 68 275 68Z"
        fill="#FFFDF8"
        stroke="#DCE7EE"
        strokeWidth="2"
      />
      {/* Perbukitan Taman */}
      <path
        d="M0 230C125 186 250 256 385 214C475 186 545 216 600 202V340H0V230Z"
        fill="#B7D9A8"
      />
      <path
        d="M0 268C165 236 330 296 600 258V340H0V268Z"
        fill="#96C78A"
      />
      {/* Jalan Setapak Krem */}
      <path
        d="M275 340C285 304 306 286 324 268C334 258 340 252 345 246"
        stroke="#F6E9CE"
        strokeWidth="24"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

export default function PapanStiker({
  unlockedIds = [],
  board = { sceneId: 'taman', items: [] },
  onSaveBoard,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('album'); // 'album' | 'papan'
  const [selectedCategory, setSelectedCategory] = useState('semua');
  const [selectedUid, setSelectedUid] = useState(null);

  const safeSceneId = BOARD_SCENES.some((s) => s.id === board?.sceneId)
    ? board.sceneId
    : 'taman';
  const safeBoardItems = Array.isArray(board?.items) ? board.items : [];

  const [sceneId, setSceneId] = useState(safeSceneId);
  const [placedItems, setPlacedItems] = useState(safeBoardItems);

  const boardRef = useRef(null);
  const dragRef = useRef(null);
  const placedItemsRef = useRef(placedItems);

  useEffect(() => {
    placedItemsRef.current = placedItems;
  }, [placedItems]);

  // Sinkronkan bila ada pembaruan real-time dari Firebase saat tidak sedang menyeret stiker
  useEffect(() => {
    if (dragRef.current) return;
    setSceneId(safeSceneId);
    setPlacedItems(safeBoardItems);
  }, [board, safeSceneId]); // eslint-disable-line react-hooks/exhaustive-deps

  const unlockedSet = new Set(unlockedIds);
  const unlockedStickers = ALL_STICKERS.filter((s) => unlockedSet.has(s.id));

  const filteredAlbumStickers =
    selectedCategory === 'semua'
      ? ALL_STICKERS
      : ALL_STICKERS.filter((s) => s.category === selectedCategory);

  const commitBoard = (nextScene, nextItems) => {
    setSceneId(nextScene);
    setPlacedItems(nextItems);
    placedItemsRef.current = nextItems;
    onSaveBoard?.({ sceneId: nextScene, items: nextItems });
  };

  const handleSelectScene = (nextSceneId) => {
    playSfx('click');
    commitBoard(nextSceneId, placedItemsRef.current);
  };

  const handleAddStickerToBoard = (sticker, switchToBoard = false) => {
    if (!unlockedSet.has(sticker.id)) return;
    playSfx('pop');
    speak(sticker.name, 0.98);

    const newItem = {
      uid: `${sticker.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      stickerId: sticker.id,
      x: Math.round(24 + Math.random() * 52),
      y: Math.round(26 + Math.random() * 48),
      scale: 1,
    };

    const nextItems = [...placedItemsRef.current, newItem];
    commitBoard(sceneId, nextItems);
    setSelectedUid(newItem.uid);
    if (switchToBoard) {
      setActiveTab('papan');
    }
  };

  const handleResizeSelected = (delta) => {
    if (!selectedUid) return;
    playSfx('click');
    const nextItems = placedItemsRef.current.map((item) => {
      if (item.uid !== selectedUid) return item;
      const currScale = Number(item.scale) || 1;
      return {
        ...item,
        scale: Number(clamp(currScale + delta, 0.7, 1.8).toFixed(2)),
      };
    });
    commitBoard(sceneId, nextItems);
  };

  const handleDeleteSelected = () => {
    if (!selectedUid) return;
    playSfx('click');
    const nextItems = placedItemsRef.current.filter((item) => item.uid !== selectedUid);
    setSelectedUid(null);
    commitBoard(sceneId, nextItems);
  };

  const handleClearBoard = () => {
    if (placedItemsRef.current.length === 0) return;
    playSfx('click');
    setSelectedUid(null);
    commitBoard(sceneId, []);
  };

  const getBoardPercentCoords = (e) => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: clamp(((e.clientX - rect.left) / rect.width) * 100, 7, 93),
      y: clamp(((e.clientY - rect.top) / rect.height) * 100, 10, 90),
    };
  };

  const handleStickerPointerDown = (e, item) => {
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    setSelectedUid(item.uid);
    playSfx('click');

    const pt = getBoardPercentCoords(e);
    if (!pt) return;

    dragRef.current = {
      uid: item.uid,
      offsetX: pt.x - item.x,
      offsetY: pt.y - item.y,
      moved: false,
    };
  };

  const handleStickerPointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    e.preventDefault();

    const pt = getBoardPercentCoords(e);
    if (!pt) return;

    const nextX = clamp(pt.x - drag.offsetX, 7, 93);
    const nextY = clamp(pt.y - drag.offsetY, 10, 90);
    drag.moved = true;

    const nextItems = placedItemsRef.current.map((item) =>
      item.uid === drag.uid
        ? { ...item, x: Math.round(nextX * 10) / 10, y: Math.round(nextY * 10) / 10 }
        : item
    );
    placedItemsRef.current = nextItems;
    setPlacedItems(nextItems);
  };

  const handleStickerPointerUp = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const didMove = drag.moved;
    dragRef.current = null;

    if (didMove) {
      commitBoard(sceneId, placedItemsRef.current);
    }
  };

  const selectedItem = placedItems.find((item) => item.uid === selectedUid) || null;
  const selectedStickerInfo = selectedItem ? STICKER_MAP.get(selectedItem.stickerId) : null;

  return (
    <div className="fixed inset-0 bg-[#3D332C]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50">
      <div className="craft-surface rounded-[30px] max-w-3xl w-full max-h-[92vh] flex flex-col border-2 overflow-hidden">
        {/* Header Modal */}
        <div className="flex items-center justify-between gap-2 px-5 py-4 bg-[#F7EFE0] border-b-2 border-[#E7DCC6]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#9477C2] text-white flex items-center justify-center border-b-3 border-[#70549E]">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-[#3D332C] leading-tight">
                Dunia Stiker
              </h3>
              <p className="text-xs font-bold text-[#786A5E]">
                Terkumpul {unlockedIds.length} dari {ALL_STICKERS.length} stiker
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playSfx('click');
              onClose();
            }}
            className="p-2 rounded-full bg-[#EFE4D1] hover:bg-[#E5D5BC] text-[#4A3F35] cursor-pointer active:scale-95 transition"
            title="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigasi: Buku Koleksi & Papan Tempel */}
        <div className="px-5 pt-3 pb-2 bg-[#FFFDF8] border-b border-[#EFE6D4] flex gap-2">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setActiveTab('album');
            }}
            className={`flex-1 py-2.5 px-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer border-2 ${
              activeTab === 'album'
                ? 'bg-[#9477C2] border-[#70549E] text-white shadow-xs'
                : 'bg-[#FAF3E3] border-[#E7DCC6] text-[#5E5044] hover:bg-[#F3E9D4]'
            }`}
          >
            <Award className="w-4 h-4" />
            Buku Koleksi ({unlockedIds.length}/{ALL_STICKERS.length})
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setActiveTab('papan');
            }}
            className={`flex-1 py-2.5 px-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer border-2 ${
              activeTab === 'papan'
                ? 'bg-[#67AE7A] border-[#48895A] text-white shadow-xs'
                : 'bg-[#FAF3E3] border-[#E7DCC6] text-[#5E5044] hover:bg-[#F3E9D4]'
            }`}
          >
            <Palette className="w-4 h-4" />
            Papan Tempel ({placedItems.length})
          </button>
        </div>

        {/* Isi Konten */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-[#FFFDF8]">
          {activeTab === 'album' ? (
            <div className="space-y-4">
              {/* Filter 6 Kategori */}
              <div className="flex flex-wrap gap-1.5">
                {STICKER_CATEGORIES.map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        playSfx('click');
                        setSelectedCategory(cat.id);
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-extrabold border-2 transition cursor-pointer ${
                        isActive
                          ? 'bg-[#5B9BD5] border-[#3D79B0] text-white'
                          : 'bg-[#FAF3E3] border-[#E7DCC6] text-[#5E5044] hover:bg-[#F2E7D0]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Grid 40 Stiker */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {filteredAlbumStickers.map((sticker) => {
                  const isUnlocked = unlockedSet.has(sticker.id);
                  return (
                    <div
                      key={sticker.id}
                      className={`rounded-2xl p-3 border-2 text-center flex flex-col items-center justify-between transition ${
                        isUnlocked
                          ? 'bg-[#FAF4E6] border-[#E5D5B8]'
                          : 'bg-[#F5F1E8] border-[#EAE2D2] opacity-70'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={!isUnlocked}
                        onClick={() => {
                          playSfx('click');
                          speak(sticker.name, 0.98);
                        }}
                        className={`w-full flex flex-col items-center ${
                          isUnlocked ? 'cursor-pointer group' : 'cursor-default'
                        }`}
                        title={isUnlocked ? 'Ketuk untuk dengar nama stiker' : 'Belum terbuka'}
                      >
                        {isUnlocked ? (
                          <span className="text-5xl mb-1.5 group-hover:scale-110 transition-transform select-none">
                            {sticker.emoji}
                          </span>
                        ) : (
                          <div className="w-12 h-12 my-1 rounded-2xl bg-[#EAE2D2] flex items-center justify-center text-[#9E9082]">
                            <Lock className="w-5 h-5" />
                          </div>
                        )}
                        <span className="text-xs font-extrabold text-[#3D332C] leading-tight flex items-center gap-1">
                          {isUnlocked ? (
                            <>
                              {sticker.name}
                              <Volume2 className="w-3 h-3 text-[#5B9BD5] shrink-0" />
                            </>
                          ) : (
                            'Terkunci'
                          )}
                        </span>
                      </button>

                      {isUnlocked && (
                        <button
                          type="button"
                          onClick={() => handleAddStickerToBoard(sticker, true)}
                          className="mt-2 w-full py-1 rounded-xl bg-[#EEF6EF] hover:bg-[#DCEEE0] border border-[#B6DABF] text-[#3B774B] text-[11px] font-black cursor-pointer active:scale-95 transition"
                        >
                          + Tempel
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="text-center text-xs font-bold text-[#8A7B6E] pt-1">
                Selesaikan permainan untuk membuka semua {ALL_STICKERS.length} stiker koleksimu.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Pemilih 4 Latar Pemandangan */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {BOARD_SCENES.map((scene) => {
                    const active = sceneId === scene.id;
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => handleSelectScene(scene.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-extrabold border-2 transition cursor-pointer ${
                          active
                            ? 'bg-[#3D332C] border-[#3D332C] text-[#FFFDF8]'
                            : 'bg-[#FAF3E3] border-[#E7DCC6] text-[#5E5044] hover:bg-[#F2E7D0]'
                        }`}
                      >
                        {scene.label}
                      </button>
                    );
                  })}
                </div>

                {placedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearBoard}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-extrabold bg-[#FCECE8] hover:bg-[#F7DCD5] text-[#B54C38] border border-[#EAB6A9] cursor-pointer active:scale-95 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Bersihkan Papan
                  </button>
                )}
              </div>

              {/* Kanvas Papan Tempel Interaktif */}
              <div
                ref={boardRef}
                onPointerDown={() => setSelectedUid(null)}
                className="relative w-full aspect-[16/10] sm:aspect-[16/9] rounded-[24px] overflow-hidden border-3 border-[#D9CBB2] shadow-inner select-none touch-none"
              >
                <BoardSceneArt sceneId={sceneId} />

                {placedItems.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-4">
                    <div className="bg-[#FFFDF8]/90 border-2 border-[#E5D7BF] rounded-2xl px-4 py-2.5 text-center shadow-xs">
                      <p className="text-sm font-extrabold text-[#4A3F35]">
                        Ketuk stiker di bawah untuk menempelkannya di sini!
                      </p>
                      <p className="text-xs font-semibold text-[#786A5E]">
                        Stiker yang sudah ditempel bisa digeser dengan jari.
                      </p>
                    </div>
                  </div>
                )}

                {placedItems.map((item) => {
                  const st = STICKER_MAP.get(item.stickerId);
                  if (!st) return null;
                  const isSelected = selectedUid === item.uid;
                  const scale = Number(item.scale) || 1;

                  return (
                    <button
                      key={item.uid}
                      type="button"
                      onPointerDown={(e) => handleStickerPointerDown(e, item)}
                      onPointerMove={handleStickerPointerMove}
                      onPointerUp={handleStickerPointerUp}
                      onPointerCancel={handleStickerPointerUp}
                      style={{
                        left: `${item.x}%`,
                        top: `${item.y}%`,
                        transform: `translate(-50%, -50%) scale(${scale})`,
                      }}
                      className={`absolute cursor-grab active:cursor-grabbing touch-none focus:outline-none rounded-2xl p-1 transition-shadow ${
                        isSelected
                          ? 'ring-3 ring-[#FFFDF8] bg-[#3D332C]/15 shadow-md z-20'
                          : 'z-10 hover:scale-105'
                      }`}
                      title={st.name}
                    >
                      <span
                        className="text-5xl sm:text-6xl leading-none block select-none"
                        style={{
                          filter: 'drop-shadow(0 3px 3px rgba(61,51,44,0.22))',
                        }}
                      >
                        {st.emoji}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Bilah Kontrol Stiker Terpilih */}
              {selectedItem && selectedStickerInfo && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FAF3E3] border-2 border-[#E5D5B8] rounded-2xl px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{selectedStickerInfo.emoji}</span>
                    <span className="text-sm font-black text-[#3D332C]">
                      {selectedStickerInfo.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleResizeSelected(-0.18)}
                      className="p-2 rounded-xl bg-[#FFFDF8] hover:bg-[#EFE4D1] border border-[#DFD2BA] text-[#4A3F35] cursor-pointer active:scale-95"
                      title="Perkecil stiker"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResizeSelected(0.18)}
                      className="p-2 rounded-xl bg-[#FFFDF8] hover:bg-[#EFE4D1] border border-[#DFD2BA] text-[#4A3F35] cursor-pointer active:scale-95"
                      title="Perbesar stiker"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteSelected}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FCECE8] hover:bg-[#F7DCD5] border border-[#EAB6A9] text-[#B54C38] text-xs font-black cursor-pointer active:scale-95"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Lepas
                    </button>
                  </div>
                </div>
              )}

              {/* Laci Stiker Terbuka untuk Ditempel */}
              <div className="bg-[#FAF4E6] border-2 border-[#E7DCC6] rounded-2xl p-3">
                <p className="text-xs font-extrabold text-[#6E6054] mb-2">
                  Stiker Siap Tempel ({unlockedStickers.length}):
                </p>

                {unlockedStickers.length === 0 ? (
                  <p className="text-xs font-semibold text-[#8A7B6E] py-3 text-center">
                    Belum ada stiker yang terbuka. Selesaikan 1 permainan untuk dapat stiker pertamamu!
                  </p>
                ) : (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {unlockedStickers.map((sticker) => (
                      <button
                        key={sticker.id}
                        type="button"
                        onClick={() => handleAddStickerToBoard(sticker, false)}
                        className="shrink-0 w-16 py-2 px-1 rounded-2xl bg-[#FFFDF8] hover:bg-[#F5EBD6] border-2 border-[#E5D7BF] flex flex-col items-center gap-0.5 cursor-pointer active:scale-95 transition"
                        title={`Tempel ${sticker.name}`}
                      >
                        <span className="text-3xl leading-none">{sticker.emoji}</span>
                        <span className="text-[10px] font-bold text-[#5E5044] truncate w-full text-center">
                          {sticker.name.split(' ')[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}