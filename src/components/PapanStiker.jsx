import { useState, useRef } from 'react';
import { X, Trash2, Plus, Minus, Award, Palette, Sparkles } from 'lucide-react';
import { ALL_STICKERS, STICKER_CATEGORIES } from '../utils/storage';
import { playSfx, speak } from '../utils/sound';

const SCENES = [
  {
    id: 'taman',
    name: 'Taman Dino',
    emoji: '🏞️',
    bgClass: 'bg-gradient-to-b from-sky-300 via-sky-200 to-emerald-400',
    groundClass: 'bg-emerald-500/80',
    decorations: [
      { emoji: '☀️', cls: 'top-3 right-5 text-4xl opacity-90' },
      { emoji: '☁️', cls: 'top-4 left-6 text-4xl opacity-75' },
      { emoji: '⛰️', cls: 'bottom-12 left-4 text-5xl opacity-55' },
      { emoji: '🌳', cls: 'bottom-8 right-6 text-5xl opacity-75' },
      { emoji: '🌼', cls: 'bottom-3 left-1/3 text-2xl opacity-80' },
    ],
  },
  {
    id: 'angkasa',
    name: 'Antariksa',
    emoji: '🌌',
    bgClass: 'bg-gradient-to-b from-slate-900 via-indigo-950 to-purple-900',
    groundClass: 'bg-indigo-950/60',
    decorations: [
      { emoji: '✨', cls: 'top-4 left-8 text-2xl opacity-80' },
      { emoji: '🌟', cls: 'top-10 right-10 text-3xl opacity-85' },
      { emoji: '🪐', cls: 'top-14 left-1/4 text-4xl opacity-60' },
      { emoji: '🌙', cls: 'bottom-16 right-8 text-4xl opacity-70' },
      { emoji: '✨', cls: 'bottom-8 left-12 text-2xl opacity-75' },
    ],
  },
  {
    id: 'laut',
    name: 'Bawah Laut',
    emoji: '🌊',
    bgClass: 'bg-gradient-to-b from-cyan-400 via-sky-500 to-blue-800',
    groundClass: 'bg-amber-300/80',
    decorations: [
      { emoji: '🫧', cls: 'top-5 left-10 text-3xl opacity-75' },
      { emoji: '🫧', cls: 'top-12 right-12 text-2xl opacity-70' },
      { emoji: '🪸', cls: 'bottom-4 left-6 text-4xl opacity-85' },
      { emoji: '🌿', cls: 'bottom-4 right-8 text-4xl opacity-80' },
      { emoji: '🐚', cls: 'bottom-2 left-1/2 text-2xl opacity-85' },
    ],
  },
  {
    id: 'pelangi',
    name: 'Dunia Pelangi',
    emoji: '🌈',
    bgClass: 'bg-gradient-to-b from-pink-200 via-amber-100 to-lime-200',
    groundClass: 'bg-lime-400/75',
    decorations: [
      { emoji: '🌈', cls: 'top-3 left-1/2 -translate-x-1/2 text-6xl opacity-70' },
      { emoji: '☁️', cls: 'top-6 left-5 text-4xl opacity-85' },
      { emoji: '☁️', cls: 'top-6 right-5 text-4xl opacity-85' },
      { emoji: '🌸', cls: 'bottom-4 left-10 text-3xl opacity-85' },
      { emoji: '🌷', cls: 'bottom-4 right-10 text-3xl opacity-85' },
    ],
  },
];

const STICKER_MAP = Object.fromEntries(ALL_STICKERS.map((s) => [s.id, s]));

export default function PapanStiker({
  unlockedIds,
  board,
  onSaveBoard,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState(
    unlockedIds.length > 0 ? 'papan' : 'koleksi'
  );
  const [activeCategory, setActiveCategory] = useState('semua');
  const [selectedUid, setSelectedUid] = useState(null);
  const [draggingUid, setDraggingUid] = useState(null);

  const canvasRef = useRef(null);
  const boardRef = useRef(board);
  boardRef.current = board;

  const scene = SCENES.find((s) => s.id === board.sceneId) || SCENES[0];
  const unlockedStickers = ALL_STICKERS.filter((s) => unlockedIds.includes(s.id));

  const filteredCollection =
    activeCategory === 'semua'
      ? ALL_STICKERS
      : ALL_STICKERS.filter((s) => s.category === activeCategory);

  const handleChangeScene = (sceneId) => {
    playSfx('click');
    onSaveBoard({ ...board, sceneId });
  };

  const handlePlaceSticker = (sticker) => {
    playSfx('mascot');
    speak(sticker.name);
    const newItem = {
      uid: `${sticker.id}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      stickerId: sticker.id,
      x: 24 + Math.random() * 52,
      y: 22 + Math.random() * 52,
      scale: 1,
    };
    const nextItems = [...(board.items || []), newItem];
    onSaveBoard({ ...board, items: nextItems });
    setSelectedUid(newItem.uid);
  };

  const handleResizeSelected = (delta) => {
    if (!selectedUid) return;
    playSfx('click');
    const nextItems = (board.items || []).map((item) => {
      if (item.uid !== selectedUid) return item;
      const nextScale = Math.max(0.65, Math.min(1.75, Number((item.scale + delta).toFixed(2))));
      return { ...item, scale: nextScale };
    });
    onSaveBoard({ ...board, items: nextItems });
  };

  const handleDeleteSelected = () => {
    if (!selectedUid) return;
    playSfx('click');
    const nextItems = (board.items || []).filter((item) => item.uid !== selectedUid);
    onSaveBoard({ ...board, items: nextItems });
    setSelectedUid(null);
  };

  const handleClearBoard = () => {
    if (!board.items || board.items.length === 0) return;
    playSfx('click');
    onSaveBoard({ ...board, items: [] });
    setSelectedUid(null);
  };

  const updateItemPosition = (uid, clientX, clientY) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    const rawX = ((clientX - rect.left) / rect.width) * 100;
    const rawY = ((clientY - rect.top) / rect.height) * 100;
    const clampedX = Math.max(8, Math.min(92, rawX));
    const clampedY = Math.max(10, Math.min(90, rawY));

    const current = boardRef.current;
    const nextItems = (current.items || []).map((item) =>
      item.uid === uid
        ? { ...item, x: Number(clampedX.toFixed(1)), y: Number(clampedY.toFixed(1)) }
        : item
    );
    onSaveBoard({ ...current, items: nextItems });
  };

  const handlePointerDownItem = (e, item) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedUid(item.uid);
    setDraggingUid(item.uid);
    playSfx('click');
  };

  const handlePointerMoveItem = (e, item) => {
    if (draggingUid !== item.uid) return;
    e.stopPropagation();
    updateItemPosition(item.uid, e.clientX, e.clientY);
  };

  const handlePointerUpItem = (e, item) => {
    if (draggingUid !== item.uid) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDraggingUid(null);
  };

  return (
    <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 z-50">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border-4 border-purple-300 overflow-hidden">
        {/* Header Modal */}
        <div className="flex items-center justify-between px-5 py-4 bg-purple-50 border-b-2 border-purple-100">
          <div className="flex items-center gap-2">
            <span className="text-3xl">🎨</span>
            <div>
              <h3 className="text-xl sm:text-2xl font-black text-purple-800 leading-tight">
                Dunia Stikerku
              </h3>
              <p className="text-xs font-bold text-purple-500">
                Terkumpul {unlockedIds.length} dari {ALL_STICKERS.length} stiker
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              playSfx('click');
              onClose();
            }}
            className="p-2 rounded-full bg-white hover:bg-purple-100 text-purple-700 shadow-sm cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pilihan Tab: Papan Tempel vs Koleksi */}
        <div className="flex gap-2 px-5 pt-3 pb-2 bg-white">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setActiveTab('papan');
            }}
            className={`flex-1 py-2.5 rounded-2xl font-black text-sm flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'papan'
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-md'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <Palette className="w-4 h-4" /> Papan Tempel ({(board.items || []).length})
          </button>
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setActiveTab('koleksi');
            }}
            className={`flex-1 py-2.5 rounded-2xl font-black text-sm flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'koleksi'
                ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-md'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <Award className="w-4 h-4" /> Koleksi ({unlockedIds.length}/{ALL_STICKERS.length})
          </button>
        </div>

        {/* Isi Modal */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 pb-5 pt-2">
          {activeTab === 'papan' ? (
            <div className="space-y-3">
              {/* Pilihan Pemandangan Latar */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex gap-1.5 flex-wrap">
                  {SCENES.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => handleChangeScene(sc.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 transition cursor-pointer ${
                        scene.id === sc.id
                          ? 'bg-purple-600 text-white shadow'
                          : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
                      }`}
                    >
                      <span>{sc.emoji}</span>
                      <span>{sc.name}</span>
                    </button>
                  ))}
                </div>

                {(board.items || []).length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearBoard}
                    className="text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Bersihkan
                  </button>
                )}
              </div>

              {/* Kanvas Papan Tempel Interaktif */}
              <div
                ref={canvasRef}
                onPointerDown={() => setSelectedUid(null)}
                className={`relative h-[260px] sm:h-[310px] rounded-3xl overflow-hidden border-4 border-purple-200 shadow-inner select-none touch-none ${scene.bgClass}`}
              >
                {/* Lapisan Tanah/Dasar */}
                <div
                  className={`absolute bottom-0 inset-x-0 h-16 rounded-t-[50%] pointer-events-none ${scene.groundClass}`}
                />

                {/* Dekorasi Pemandangan */}
                {scene.decorations.map((dec, i) => (
                  <span key={i} className={`absolute pointer-events-none ${dec.cls}`}>
                    {dec.emoji}
                  </span>
                ))}

                {/* Pesan Kosong */}
                {(!board.items || board.items.length === 0) && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-4">
                    <div className="bg-white/85 backdrop-blur-xs px-4 py-2.5 rounded-2xl text-center shadow">
                      <p className="text-sm font-black text-purple-700">
                        Ketuk stiker di bawah untuk menempelkannya di sini! ✨
                      </p>
                      <p className="text-xs font-semibold text-gray-600">
                        Kamu juga bisa menggeser posisi stiker dengan jari atau mouse.
                      </p>
                    </div>
                  </div>
                )}

                {/* Stiker yang Sudah Ditempel */}
                {(board.items || []).map((item) => {
                  const info = STICKER_MAP[item.stickerId];
                  if (!info) return null;
                  const isSelected = selectedUid === item.uid;
                  const isDragging = draggingUid === item.uid;

                  return (
                    <div
                      key={item.uid}
                      onPointerDown={(e) => handlePointerDownItem(e, item)}
                      onPointerMove={(e) => handlePointerMoveItem(e, item)}
                      onPointerUp={(e) => handlePointerUpItem(e, item)}
                      onPointerCancel={(e) => handlePointerUpItem(e, item)}
                      style={{
                        left: `${item.x}%`,
                        top: `${item.y}%`,
                        transform: `translate(-50%, -50%) scale(${item.scale || 1})`,
                      }}
                      className={`absolute cursor-grab active:cursor-grabbing p-1.5 rounded-2xl transition-shadow ${
                        isSelected
                          ? 'ring-4 ring-yellow-400 bg-white/30 z-20'
                          : 'z-10 hover:scale-105'
                      } ${isDragging ? 'scale-110' : ''}`}
                      title={`Geser ${info.name}`}
                    >
                      <span className="text-5xl sm:text-6xl leading-none block drop-shadow-md">
                        {info.emoji}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Bar Aksi Stiker Terpilih (Perbesar, Perkecil, Hapus) */}
              {selectedUid && (
                <div className="flex items-center justify-center gap-2 bg-yellow-50 border-2 border-yellow-300 rounded-2xl py-2 px-3">
                  <span className="text-xs font-black text-yellow-800 mr-1">
                    Atur Stiker:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleResizeSelected(-0.2)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-yellow-300 hover:bg-yellow-100 text-yellow-900 font-black text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" /> Kecilkan
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResizeSelected(0.2)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-yellow-300 hover:bg-yellow-100 text-yellow-900 font-black text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Besarkan
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    className="px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-black text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Hapus
                  </button>
                </div>
              )}

              {/* Laci Stiker yang Dimiliki Anak */}
              <div className="bg-purple-50/80 border-2 border-purple-200 rounded-2xl p-3">
                <p className="text-xs font-black text-purple-700 mb-2 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Stikermu (ketuk untuk tempel ke papan):
                </p>
                {unlockedStickers.length === 0 ? (
                  <p className="text-xs font-semibold text-gray-500 py-3 text-center">
                    Belum ada stiker yang terbuka. Selesaikan 1 permainan dulu untuk dapat stiker pertamamu! 🌟
                  </p>
                ) : (
                  <div className="flex gap-2 overflow-x-auto pb-1.5">
                    {unlockedStickers.map((sticker) => (
                      <button
                        key={sticker.id}
                        type="button"
                        onClick={() => handlePlaceSticker(sticker)}
                        className="shrink-0 w-20 p-2 rounded-2xl bg-white hover:bg-yellow-50 border-2 border-purple-200 hover:border-purple-400 active:scale-90 transition text-center shadow-xs cursor-pointer"
                      >
                        <div className="text-3xl leading-none mb-1">{sticker.emoji}</div>
                        <p className="text-[10px] font-bold text-gray-700 truncate">
                          {sticker.name}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Filter Kategori Stiker */}
              <div className="flex gap-1.5 flex-wrap">
                {STICKER_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setActiveCategory(cat.id);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 transition cursor-pointer ${
                      activeCategory === cat.id
                        ? 'bg-indigo-600 text-white shadow'
                        : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                    }`}
                  >
                    <span>{cat.emoji}</span>
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>

              {/* Grid Koleksi 40 Stiker */}
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {filteredCollection.map((sticker) => {
                  const unlocked = unlockedIds.includes(sticker.id);
                  return (
                    <button
                      key={sticker.id}
                      type="button"
                      onClick={() => {
                        if (unlocked) {
                          playSfx('mascot');
                          speak(sticker.name);
                        }
                      }}
                      className={`p-3 rounded-2xl text-center border-2 transition ${
                        unlocked
                          ? 'bg-purple-50 border-purple-300 hover:scale-105 active:scale-95 cursor-pointer shadow-xs'
                          : 'bg-gray-100 border-gray-200 opacity-50 cursor-default'
                      }`}
                    >
                      <div className="text-4xl mb-1">{unlocked ? sticker.emoji : '❓'}</div>
                      <p className="text-xs font-bold text-gray-700 truncate">
                        {unlocked ? sticker.name : 'Terkunci'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}