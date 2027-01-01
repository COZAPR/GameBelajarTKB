import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Volume2,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Star,
  RotateCcw,
  Sparkles,
  Play,
  Trash2,
  Delete,
} from 'lucide-react';
import { speak, playSfx } from '../utils/sound';

const DIRECTIONS = {
  UP: { id: 'UP', label: 'Atas', dr: -1, dc: 0, icon: ArrowUp, color: 'bg-sky-500 border-sky-700 hover:bg-sky-600' },
  DOWN: { id: 'DOWN', label: 'Bawah', dr: 1, dc: 0, icon: ArrowDown, color: 'bg-amber-500 border-amber-700 hover:bg-amber-600' },
  LEFT: { id: 'LEFT', label: 'Kiri', dr: 0, dc: -1, icon: ArrowLeft, color: 'bg-pink-500 border-pink-700 hover:bg-pink-600' },
  RIGHT: { id: 'RIGHT', label: 'Kanan', dr: 0, dc: 1, icon: ArrowRight, color: 'bg-emerald-500 border-emerald-700 hover:bg-emerald-600' },
};

const LEVEL_1_PUZZLES = [
  {
    size: 4,
    start: { r: 2, c: 0 },
    goal: { r: 2, c: 3 },
    obstacles: [{ r: 1, c: 1 }, { r: 3, c: 2 }],
  },
  {
    size: 4,
    start: { r: 0, c: 1 },
    goal: { r: 3, c: 1 },
    obstacles: [{ r: 1, c: 0 }, { r: 2, c: 2 }],
  },
  {
    size: 4,
    start: { r: 3, c: 0 },
    goal: { r: 1, c: 2 },
    obstacles: [{ r: 2, c: 1 }, { r: 3, c: 2 }],
  },
  {
    size: 4,
    start: { r: 0, c: 0 },
    goal: { r: 2, c: 2 },
    obstacles: [{ r: 1, c: 0 }, { r: 2, c: 1 }],
  },
  {
    size: 4,
    start: { r: 3, c: 3 },
    goal: { r: 1, c: 1 },
    obstacles: [{ r: 2, c: 2 }, { r: 3, c: 1 }],
  },
  {
    size: 4,
    start: { r: 1, c: 0 },
    goal: { r: 2, c: 3 },
    obstacles: [{ r: 1, c: 2 }, { r: 2, c: 0 }],
  },
  {
    size: 4,
    start: { r: 3, c: 2 },
    goal: { r: 0, c: 1 },
    obstacles: [{ r: 2, c: 2 }, { r: 0, c: 2 }],
  },
  {
    size: 4,
    start: { r: 0, c: 3 },
    goal: { r: 3, c: 1 },
    obstacles: [{ r: 1, c: 3 }, { r: 2, c: 2 }, { r: 0, c: 0 }],
  },
];

const LEVEL_2_PUZZLES = [
  {
    size: 5,
    start: { r: 4, c: 0 },
    goal: { r: 1, c: 3 },
    obstacles: [{ r: 3, c: 0 }, { r: 3, c: 2 }, { r: 1, c: 1 }, { r: 2, c: 3 }],
  },
  {
    size: 5,
    start: { r: 0, c: 0 },
    goal: { r: 3, c: 3 },
    obstacles: [{ r: 0, c: 2 }, { r: 1, c: 1 }, { r: 2, c: 1 }, { r: 2, c: 3 }, { r: 4, c: 2 }],
  },
  {
    size: 5,
    start: { r: 4, c: 4 },
    goal: { r: 1, c: 1 },
    obstacles: [{ r: 4, c: 2 }, { r: 3, c: 3 }, { r: 2, c: 1 }, { r: 1, c: 3 }, { r: 0, c: 1 }],
  },
  {
    size: 5,
    start: { r: 2, c: 0 },
    goal: { r: 2, c: 4 },
    obstacles: [{ r: 2, c: 1 }, { r: 2, c: 2 }, { r: 3, c: 1 }, { r: 3, c: 3 }, { r: 0, c: 4 }],
  },
  {
    size: 5,
    start: { r: 0, c: 4 },
    goal: { r: 4, c: 1 },
    obstacles: [{ r: 1, c: 4 }, { r: 0, c: 1 }, { r: 2, c: 2 }, { r: 3, c: 2 }, { r: 4, c: 3 }],
  },
  {
    size: 5,
    start: { r: 4, c: 2 },
    goal: { r: 0, c: 2 },
    obstacles: [{ r: 3, c: 2 }, { r: 2, c: 2 }, { r: 2, c: 1 }, { r: 1, c: 4 }, { r: 0, c: 0 }],
  },
  {
    size: 5,
    start: { r: 0, c: 1 },
    goal: { r: 4, c: 4 },
    obstacles: [{ r: 1, c: 1 }, { r: 2, c: 2 }, { r: 2, c: 3 }, { r: 3, c: 1 }, { r: 4, c: 2 }],
  },
  {
    size: 5,
    start: { r: 3, c: 0 },
    goal: { r: 0, c: 3 },
    obstacles: [{ r: 2, c: 0 }, { r: 3, c: 2 }, { r: 1, c: 1 }, { r: 1, c: 3 }, { r: 4, c: 3 }],
  },
];

const TOTAL_QUESTIONS = 5;
const MAX_COMMANDS = 12;

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

export default function JalurLogika({ onBack, onComplete }) {
  const [level, setLevel] = useState(1);
  const [puzzles, setPuzzles] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [commands, setCommands] = useState([]);
  const [rabbitPos, setRabbitPos] = useState({ r: 0, c: 0 });
  const [visitedCells, setVisitedCells] = useState([]);
  const [activeStep, setActiveStep] = useState(-1);
  const [isRunning, setIsRunning] = useState(false);
  const [isCrashed, setIsCrashed] = useState(false);
  const [isSolved, setIsSolved] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [roundResult, setRoundResult] = useState(null);

  const timerRef = useRef(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  const loadPuzzle = useCallback(
    (puzzle) => {
      clearTimer();
      setCommands([]);
      setRabbitPos(puzzle.start);
      setVisitedCells([]);
      setActiveStep(-1);
      setIsRunning(false);
      setIsCrashed(false);
      setIsSolved(false);
      setFeedback('');
      speak('Susun panah arah untuk membantu kelinci mengambil wortel!');
    },
    [clearTimer]
  );

  const startRound = useCallback(
    (selectedLevel) => {
      const bank = selectedLevel === 1 ? LEVEL_1_PUZZLES : LEVEL_2_PUZZLES;
      const picked = shuffle(bank).slice(0, TOTAL_QUESTIONS);
      setPuzzles(picked);
      setCurrentIndex(0);
      setRoundResult(null);
      loadPuzzle(picked[0]);
    },
    [loadPuzzle]
  );

  useEffect(() => {
    startRound(level);
  }, [level, startRound]);

  const currentPuzzle = puzzles[currentIndex];
  if (!currentPuzzle) return null;

  const isObstacle = (r, c) =>
    currentPuzzle.obstacles.some((obs) => obs.r === r && obs.c === c);

  const handleAddCommand = (dirId) => {
    if (isRunning || isSolved) return;
    if (commands.length >= MAX_COMMANDS) {
      playSfx('wrong');
      setFeedback(`Maksimal ${MAX_COMMANDS} langkah ya! Coba hapus langkah yang tidak perlu.`);
      return;
    }
    playSfx('click');
    setFeedback('');
    setCommands((prev) => [...prev, dirId]);
    speak(DIRECTIONS[dirId].label, 1.05);
  };

  const handleRemoveLast = () => {
    if (isRunning || isSolved || commands.length === 0) return;
    playSfx('click');
    setFeedback('');
    setCommands((prev) => prev.slice(0, -1));
  };

  const handleRemoveAt = (idx) => {
    if (isRunning || isSolved) return;
    playSfx('click');
    setFeedback('');
    setCommands((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleClearCommands = () => {
    if (isRunning || isSolved || commands.length === 0) return;
    playSfx('click');
    setFeedback('');
    setCommands([]);
  };

  const handleRun = () => {
    if (isRunning || isSolved) return;

    if (commands.length === 0) {
      playSfx('wrong');
      setFeedback('Ketuk tombol panah dulu supaya kelinci tahu harus jalan ke mana!');
      speak('Pilih tombol panah dulu ya!');
      return;
    }

    clearTimer();
    setIsRunning(true);
    setIsCrashed(false);
    setFeedback('');
    setRabbitPos(currentPuzzle.start);
    setVisitedCells([`${currentPuzzle.start.r}-${currentPuzzle.start.c}`]);

    const runStep = (stepIdx, pos) => {
      if (stepIdx >= commands.length) {
        playSfx('wrong');
        setFeedback('Hampir sampai! Kelinci belum sampai ke wortel. Yuk tambah atau ubah langkahnya!');
        speak('Hampir sampai! Coba tambah langkahnya lagi ya!');
        timerRef.current = setTimeout(() => {
          setRabbitPos(currentPuzzle.start);
          setVisitedCells([]);
          setActiveStep(-1);
          setIsRunning(false);
        }, 950);
        return;
      }

      setActiveStep(stepIdx);
      const dir = DIRECTIONS[commands[stepIdx]];
      const nextR = pos.r + dir.dr;
      const nextC = pos.c + dir.dc;

      const outOfBounds =
        nextR < 0 ||
        nextR >= currentPuzzle.size ||
        nextC < 0 ||
        nextC >= currentPuzzle.size;

      if (outOfBounds || isObstacle(nextR, nextC)) {
        playSfx('wrong');
        setIsCrashed(true);
        const msg = outOfBounds
          ? 'Ups! Kelinci keluar pagar kebun. Yuk perbaiki langkahnya!'
          : 'Ups! Ada penghalang di depan kelinci. Yuk cari jalan memutar!';
        setFeedback(msg);
        speak(outOfBounds ? 'Ups, keluar pagar! Yuk perbaiki panahnya!' : 'Aduh, ada penghalang! Yuk cari jalan lain!');

        timerRef.current = setTimeout(() => {
          setRabbitPos(currentPuzzle.start);
          setVisitedCells([]);
          setActiveStep(-1);
          setIsCrashed(false);
          setIsRunning(false);
        }, 950);
        return;
      }

      const nextPos = { r: nextR, c: nextC };
      playSfx('click');
      setRabbitPos(nextPos);
      setVisitedCells((prev) => [...prev, `${nextR}-${nextC}`]);

      if (nextR === currentPuzzle.goal.r && nextC === currentPuzzle.goal.c) {
        setIsSolved(true);
        setIsRunning(false);
        setActiveStep(-1);
        setFeedback('');
        playSfx('win');
        speak('Horeee! Kelinci berhasil mendapatkan wortel!');
        return;
      }

      timerRef.current = setTimeout(() => {
        runStep(stepIdx + 1, nextPos);
      }, 450);
    };

    timerRef.current = setTimeout(() => {
      runStep(0, currentPuzzle.start);
    }, 250);
  };

  const handleNext = () => {
    playSfx('click');
    if (currentIndex + 1 < puzzles.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      loadPuzzle(puzzles[nextIdx]);
    } else {
      const reward = onComplete(TOTAL_QUESTIONS);
      setRoundResult(reward);
      playSfx('win');
      speak('Yeeey! Hebat sekali! Kamu jago mencari jalan dan dapat bintang serta stiker baru!');
    }
  };

  // Layar Selesai Ronde
  if (roundResult) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-3xl shadow-xl p-8 text-center border-4 border-yellow-300">
        <div className="text-7xl mb-4 animate-bounce">🎉</div>
        <h2 className="text-3xl font-extrabold text-emerald-700 mb-2">Jago Logika!</h2>
        <p className="text-lg text-gray-600 mb-6">
          Kelinci berhasil mengumpulkan semua wortel berkat kamu!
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

  return (
    <div className="max-w-2xl mx-auto">
      {/* Bar Atas */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => {
            clearTimer();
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
            { id: 1, label: 'Level 1 (4×4)' },
            { id: 2, label: 'Level 2 (5×5)' },
          ].map((lv) => (
            <button
              key={lv.id}
              onClick={() => {
                playSfx('click');
                setLevel(lv.id);
              }}
              className={`px-3 sm:px-4 py-1.5 rounded-xl font-bold text-xs sm:text-sm transition cursor-pointer ${
                level === lv.id
                  ? 'bg-emerald-500 text-white shadow'
                  : 'text-gray-600 hover:bg-emerald-50'
              }`}
            >
              {lv.label}
            </button>
          ))}
        </div>

        {/* Progres Soal */}
        <div className="bg-white px-4 py-2 rounded-2xl shadow font-extrabold text-emerald-600">
          {currentIndex + 1} / {TOTAL_QUESTIONS}
        </div>
      </div>

      {/* Kartu Utama */}
      <div className="bg-white rounded-3xl shadow-xl p-5 sm:p-6 text-center border-4 border-emerald-200">
        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          <button
            onClick={() => speak('Susun tombol panah agar kelinci bisa berjalan sampai ke wortel!')}
            className="flex items-center gap-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold px-4 py-1.5 rounded-full transition cursor-pointer text-xs sm:text-sm"
          >
            <Volume2 className="w-4 h-4" /> Dengarkan Petunjuk
          </button>
        </div>

        {/* Papan Kebun Grid */}
        <div className="flex justify-center mb-5">
          <div
            className="grid gap-1.5 sm:gap-2 bg-emerald-200 p-2.5 sm:p-3 rounded-3xl border-4 border-emerald-300 shadow-inner"
            style={{
              gridTemplateColumns: `repeat(${currentPuzzle.size}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: currentPuzzle.size * currentPuzzle.size }).map((_, index) => {
              const r = Math.floor(index / currentPuzzle.size);
              const c = index % currentPuzzle.size;
              const isRabbit = rabbitPos.r === r && rabbitPos.c === c;
              const isGoal = currentPuzzle.goal.r === r && currentPuzzle.goal.c === c;
              const obs = isObstacle(r, c);
              const isVisited = visitedCells.includes(`${r}-${c}`);
              const isChecker = (r + c) % 2 === 0;

              const cellSize =
                currentPuzzle.size === 4
                  ? 'w-16 h-16 sm:w-20 sm:h-20 text-4xl sm:text-5xl'
                  : 'w-13 h-13 sm:w-16 sm:h-16 text-3xl sm:text-4xl';

              return (
                <div
                  key={`${r}-${c}`}
                  className={`${cellSize} rounded-2xl flex items-center justify-center transition-all relative ${
                    isRabbit && isSolved
                      ? 'bg-yellow-200 ring-4 ring-yellow-400 scale-105'
                      : isVisited
                      ? 'bg-lime-200'
                      : isChecker
                      ? 'bg-emerald-50'
                      : 'bg-green-100/80'
                  }`}
                >
                  {obs && <span className="select-none">{(r + c) % 2 === 0 ? '🌳' : '🪨'}</span>}

                  {!obs && isGoal && !isRabbit && (
                    <span className="animate-bounce select-none">🥕</span>
                  )}

                  {isRabbit && (
                    <span
                      className={`select-none transition-transform ${
                        isCrashed ? 'animate-shake' : isSolved ? 'animate-bounce' : ''
                      }`}
                    >
                      {isSolved ? '🥳' : '🐰'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Pesan Umpan Balik */}
        {feedback && (
          <div className="bg-amber-50 border-2 border-amber-300 text-amber-800 font-bold text-sm px-4 py-2.5 rounded-2xl mb-4">
            {feedback}
          </div>
        )}

        {/* Daftar Urutan Langkah Anak */}
        <div className="bg-gray-50 border-2 border-gray-200 rounded-2xl p-3 mb-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs sm:text-sm font-extrabold text-gray-600">
              Urutan Langkah Kelinci ({commands.length}/{MAX_COMMANDS}):
            </span>
            {commands.length > 0 && !isRunning && !isSolved && (
              <div className="flex gap-1.5">
                <button
                  onClick={handleRemoveLast}
                  className="flex items-center gap-1 text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-800 px-2.5 py-1 rounded-xl cursor-pointer"
                  title="Hapus 1 langkah terakhir"
                >
                  <Delete className="w-3.5 h-3.5" /> Hapus 1
                </button>
                <button
                  onClick={handleClearCommands}
                  className="flex items-center gap-1 text-xs font-bold bg-red-100 hover:bg-red-200 text-red-700 px-2.5 py-1 rounded-xl cursor-pointer"
                  title="Hapus semua langkah"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Ulangi
                </button>
              </div>
            )}
          </div>

          {commands.length === 0 ? (
            <p className="text-sm text-gray-400 font-semibold py-2">
              Ketuk tombol panah di bawah untuk menyusun jalan...
            </p>
          ) : (
            <div className="flex flex-wrap justify-center gap-2">
              {commands.map((dirId, idx) => {
                const DirIcon = DIRECTIONS[dirId].icon;
                const isActive = activeStep === idx;
                return (
                  <button
                    key={`${dirId}-${idx}`}
                    type="button"
                    disabled={isRunning || isSolved}
                    onClick={() => handleRemoveAt(idx)}
                    title="Ketuk untuk menghapus langkah ini"
                    className={`w-11 h-11 rounded-xl flex items-center justify-center text-white font-black shadow transition-all cursor-pointer ${
                      DIRECTIONS[dirId].color
                    } ${isActive ? 'ring-4 ring-yellow-400 scale-115' : 'opacity-95 hover:opacity-100'}`}
                  >
                    <DirIcon className="w-6 h-6 stroke-[3]" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Kontrol Panah & Tombol Jalan atau Tombol Lanjut */}
        {!isSolved ? (
          <div className="space-y-4">
            {/* Tombol 4 Arah Besar (D-Pad Ergonomis untuk Anak) */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                disabled={isRunning}
                onClick={() => handleAddCommand('UP')}
                className="w-24 h-16 rounded-2xl bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white font-black shadow-md border-b-4 border-sky-700 active:scale-95 flex flex-col items-center justify-center cursor-pointer"
              >
                <ArrowUp className="w-7 h-7 stroke-[3]" />
                <span className="text-xs leading-none">Atas</span>
              </button>

              <div className="flex items-center justify-center gap-2 sm:gap-3">
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => handleAddCommand('LEFT')}
                  className="w-24 h-16 rounded-2xl bg-pink-500 hover:bg-pink-600 disabled:opacity-50 text-white font-black shadow-md border-b-4 border-pink-700 active:scale-95 flex flex-col items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="w-7 h-7 stroke-[3]" />
                  <span className="text-xs leading-none">Kiri</span>
                </button>

                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => handleAddCommand('DOWN')}
                  className="w-24 h-16 rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-black shadow-md border-b-4 border-amber-700 active:scale-95 flex flex-col items-center justify-center cursor-pointer"
                >
                  <ArrowDown className="w-7 h-7 stroke-[3]" />
                  <span className="text-xs leading-none">Bawah</span>
                </button>

                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => handleAddCommand('RIGHT')}
                  className="w-24 h-16 rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-black shadow-md border-b-4 border-emerald-700 active:scale-95 flex flex-col items-center justify-center cursor-pointer"
                >
                  <ArrowRight className="w-7 h-7 stroke-[3]" />
                  <span className="text-xs leading-none">Kanan</span>
                </button>
              </div>
            </div>

            {/* Tombol Jalankan Kelinci */}
            <button
              type="button"
              disabled={isRunning}
              onClick={handleRun}
              className="w-full py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xl sm:text-2xl font-black shadow-lg border-b-4 border-indigo-800 active:scale-95 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-6 h-6 fill-white" />
              {isRunning ? 'Kelinci Sedang Jalan...' : 'Jalankan Kelinci! 🐰'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-2xl sm:text-3xl font-black text-green-600">
              ✨ Horeee! Kelinci Dapat Wortel! 🥕 ✨
            </div>
            <button
              onClick={handleNext}
              className="w-full py-5 rounded-2xl bg-green-500 hover:bg-green-600 text-white text-2xl font-black shadow-lg border-b-4 border-green-700 active:scale-95 transition cursor-pointer"
            >
              {currentIndex + 1 < TOTAL_QUESTIONS ? 'Soal Berikutnya ➡️' : 'Lihat Hadiah 🎁'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}