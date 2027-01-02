import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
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
import { getSeenIds, markAsSeen } from '../utils/questionHistory';

const DIRECTIONS = {
  UP: { id: 'UP', label: 'Atas', dr: -1, dc: 0, icon: ArrowUp, color: 'bg-sky-500 border-sky-700 hover:bg-sky-600' },
  DOWN: { id: 'DOWN', label: 'Bawah', dr: 1, dc: 0, icon: ArrowDown, color: 'bg-amber-500 border-amber-700 hover:bg-amber-600' },
  LEFT: { id: 'LEFT', label: 'Kiri', dr: 0, dc: -1, icon: ArrowLeft, color: 'bg-pink-500 border-pink-700 hover:bg-pink-600' },
  RIGHT: { id: 'RIGHT', label: 'Kanan', dr: 0, dc: 1, icon: ArrowRight, color: 'bg-emerald-500 border-emerald-700 hover:bg-emerald-600' },
};

const DIRS_LIST = [
  { dr: -1, dc: 0 },
  { dr: 1, dc: 0 },
  { dr: 0, dc: -1 },
  { dr: 0, dc: 1 },
];

const OBSTACLE_EMOJIS = ['🌳', '🪨', '🌲', '🍄'];
const TOTAL_QUESTIONS = 5;
const MAX_COMMANDS = 12;
const HISTORY_CAP = 500;

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Cari jarak terpendek (BFS) untuk memastikan peta 100% bisa diselesaikan
function getShortestPathLength(size, start, goal, obstacleSet) {
  const queue = [{ r: start.r, c: start.c, dist: 0 }];
  const visited = new Set([`${start.r},${start.c}`]);

  while (queue.length > 0) {
    const curr = queue.shift();
    if (curr.r === goal.r && curr.c === goal.c) {
      return curr.dist;
    }

    for (const d of DIRS_LIST) {
      const nr = curr.r + d.dr;
      const nc = curr.c + d.dc;
      const key = `${nr},${nc}`;
      if (
        nr >= 0 &&
        nr < size &&
        nc >= 0 &&
        nc < size &&
        !obstacleSet.has(key) &&
        !visited.has(key)
      ) {
        visited.add(key);
        queue.push({ r: nr, c: nc, dist: curr.dist + 1 });
      }
    }
  }

  return -1;
}

function hasStraightUnblockedLine(start, goal, obstacleSet) {
  if (start.r !== goal.r && start.c !== goal.c) return false;
  if (start.r === goal.r) {
    const minC = Math.min(start.c, goal.c);
    const maxC = Math.max(start.c, goal.c);
    for (let c = minC + 1; c < maxC; c++) {
      if (obstacleSet.has(`${start.r},${c}`)) return false;
    }
    return true;
  }
  const minR = Math.min(start.r, goal.r);
  const maxR = Math.max(start.r, goal.r);
  for (let r = minR + 1; r < maxR; r++) {
    if (obstacleSet.has(`${r},${start.c}`)) return false;
  }
  return true;
}

// Generator peta prosedural ribuan kombinasi unik & terjamin bisa diselesaikan
function generateUniquePuzzle(level, excludedIds) {
  const size = level === 1 ? 4 : 5;
  const minDist = level === 1 ? 3 : 5;
  const maxDist = level === 1 ? 6 : 9;
  const minObs = level === 1 ? 2 : 5;
  const maxObs = level === 1 ? 4 : 7;
  const requireTurn = level === 2 ? true : Math.random() < 0.85;

  for (let attempt = 0; attempt < 250; attempt++) {
    const start = { r: randInt(0, size - 1), c: randInt(0, size - 1) };
    const goal = { r: randInt(0, size - 1), c: randInt(0, size - 1) };

    if (start.r === goal.r && start.c === goal.c) continue;
    const manhattan = Math.abs(start.r - goal.r) + Math.abs(start.c - goal.c);
    if (manhattan < (level === 1 ? 2 : 3)) continue;

    const obsCount = randInt(minObs, maxObs);
    const obstacleSet = new Set();
    const obstacles = [];

    let guard = 0;
    while (obstacles.length < obsCount && guard < 60) {
      guard++;
      const r = randInt(0, size - 1);
      const c = randInt(0, size - 1);
      const key = `${r},${c}`;
      if (
        (r === start.r && c === start.c) ||
        (r === goal.r && c === goal.c) ||
        obstacleSet.has(key)
      ) {
        continue;
      }
      obstacleSet.add(key);
      obstacles.push({ r, c });
    }

    if (requireTurn && hasStraightUnblockedLine(start, goal, obstacleSet)) {
      continue;
    }

    const shortest = getShortestPathLength(size, start, goal, obstacleSet);
    if (shortest < minDist || shortest > maxDist) continue;

    obstacles.sort((a, b) => a.r - b.r || a.c - b.c);
    const sig = `lv${level}_${start.r}${start.c}_${goal.r}${goal.c}_${obstacles
      .map((o) => `${o.r}${o.c}`)
      .join('-')}`;

    if (excludedIds.has(sig)) continue;

    return {
      id: sig,
      size,
      start,
      goal,
      obstacles,
      minSteps: shortest,
    };
  }

  if (level === 1) {
    return {
      id: `fallback_lv1_${Date.now()}_${Math.random()}`,
      size: 4,
      start: { r: 3, c: 0 },
      goal: { r: 0, c: 3 },
      obstacles: [{ r: 2, c: 1 }, { r: 1, c: 2 }],
      minSteps: 6,
    };
  }
  return {
    id: `fallback_lv2_${Date.now()}_${Math.random()}`,
    size: 5,
    start: { r: 4, c: 0 },
    goal: { r: 0, c: 4 },
    obstacles: [{ r: 3, c: 1 }, { r: 2, c: 2 }, { r: 1, c: 3 }, { r: 4, c: 2 }, { r: 0, c: 2 }],
    minSteps: 8,
  };
}

function buildRoundPuzzles(level) {
  const deckKey = `logika_lv${level}`;
  const excluded = new Set(getSeenIds(deckKey));
  const result = [];

  for (let i = 0; i < TOTAL_QUESTIONS; i++) {
    const puzzle = generateUniquePuzzle(level, excluded);
    excluded.add(puzzle.id);
    result.push(puzzle);
  }
  return result;
}

// Hitung jejak langkah sementara (tracking preview) setiap kali anak menyusun panah
function computePreviewPath(puzzle, commands) {
  if (!puzzle || commands.length === 0) {
    return {
      points: [],
      cellSteps: new Map(),
      endPos: null,
      blockedPos: null,
      outOfBoundsAt: null,
      reachesGoal: false,
    };
  }

  const points = [{ r: puzzle.start.r, c: puzzle.start.c }];
  const cellSteps = new Map();
  let curr = { r: puzzle.start.r, c: puzzle.start.c };
  let blockedPos = null;
  let outOfBoundsAt = null;
  let reachesGoal = false;

  const obstacleSet = new Set(puzzle.obstacles.map((o) => `${o.r}-${o.c}`));

  for (let i = 0; i < commands.length; i++) {
    const dir = DIRECTIONS[commands[i]];
    const nr = curr.r + dir.dr;
    const nc = curr.c + dir.dc;

    if (nr < 0 || nr >= puzzle.size || nc < 0 || nc >= puzzle.size) {
      outOfBoundsAt = { r: curr.r, c: curr.c, step: i + 1 };
      break;
    }

    if (obstacleSet.has(`${nr}-${nc}`)) {
      blockedPos = { r: nr, c: nc, step: i + 1 };
      break;
    }

    curr = { r: nr, c: nc };
    points.push(curr);
    const key = `${nr}-${nc}`;
    const prevSteps = cellSteps.get(key) || [];
    cellSteps.set(key, [...prevSteps, i + 1]);

    if (nr === puzzle.goal.r && nc === puzzle.goal.c) {
      reachesGoal = true;
      break;
    }
  }

  return {
    points,
    cellSteps,
    endPos: points.length > 1 ? points[points.length - 1] : null,
    blockedPos,
    outOfBoundsAt,
    reachesGoal,
  };
}

export default function JalurLogika({
  initialLevel = 1,
  onBack,
  onChangeLevel,
  onComplete,
}) {
  const level = initialLevel;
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
  const [seenCount, setSeenCount] = useState(0);

  const timerRef = useRef(null);
  const deckKey = `logika_lv${level}`;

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
      const picked = buildRoundPuzzles(selectedLevel);
      setPuzzles(picked);
      setCurrentIndex(0);
      setRoundResult(null);
      setSeenCount(getSeenIds(`logika_lv${selectedLevel}`).length);
      loadPuzzle(picked[0]);
    },
    [loadPuzzle]
  );

  useEffect(() => {
    startRound(level);
  }, [level, startRound]);

  const currentPuzzle = puzzles[currentIndex];

  const preview = useMemo(
    () => computePreviewPath(currentPuzzle, commands),
    [currentPuzzle, commands]
  );

  if (!currentPuzzle) return null;

  const showPreview = !isRunning && !isSolved && commands.length > 0;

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
    speak(DIRECTIONS[dirId].label, 1.0);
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
        speak(
          outOfBounds
            ? 'Ups, keluar pagar! Yuk perbaiki panahnya!'
            : 'Aduh, ada penghalang! Yuk cari jalan lain!'
        );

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
        const updatedSeen = markAsSeen(deckKey, currentPuzzle.id, HISTORY_CAP);
        setSeenCount(updatedSeen.length);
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

        <div className="flex flex-wrap gap-3 justify-center">
          <button
            onClick={() => {
              clearTimer();
              onBack();
            }}
            className="px-5 py-3.5 rounded-2xl bg-gray-200 hover:bg-gray-300 font-bold text-gray-700 text-base cursor-pointer"
          >
            Menu Utama
          </button>
          {onChangeLevel && (
            <button
              onClick={() => {
                clearTimer();
                onChangeLevel();
              }}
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

  const polylinePoints = preview.points
    .map((pt) => `${pt.c * 100 + 50},${pt.r * 100 + 50}`)
    .join(' ');

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-2 mb-4">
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

        {/* Penanda Level Aktif (Ketuk untuk Ganti Level) */}
        <button
          type="button"
          onClick={() => {
            clearTimer();
            onChangeLevel?.();
          }}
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

        <div className="bg-white px-4 py-2 rounded-2xl shadow font-extrabold text-emerald-600">
          {currentIndex + 1} / {TOTAL_QUESTIONS}
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-xl p-5 sm:p-6 text-center border-4 border-emerald-200">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
          <button
            onClick={() => speak('Susun tombol panah agar kelinci bisa berjalan sampai ke wortel!')}
            className="flex items-center gap-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold px-4 py-1.5 rounded-full transition cursor-pointer text-xs sm:text-sm"
          >
            <Volume2 className="w-4 h-4" /> Dengarkan Petunjuk
          </button>

          <span className="text-xs font-bold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200">
            Peta unik selesai: {seenCount} (∞ Variasi)
          </span>
        </div>

        {/* Papan Kebun Grid + Tracking Garis Putus-Putus */}
        <div className="flex justify-center mb-5">
          <div className="bg-emerald-200 p-2.5 sm:p-3 rounded-3xl border-4 border-emerald-300 shadow-inner">
            <div className="relative">
              {/* Garis Putus-Putus Tracking Rencana Langkah Kelinci */}
              {showPreview && preview.points.length > 1 && (
                <svg
                  viewBox={`0 0 ${currentPuzzle.size * 100} ${currentPuzzle.size * 100}`}
                  className="absolute inset-0 w-full h-full pointer-events-none z-10"
                >
                  <polyline
                    points={polylinePoints}
                    fill="none"
                    stroke={
                      preview.reachesGoal
                        ? '#16a34a'
                        : preview.blockedPos || preview.outOfBoundsAt
                        ? '#ef4444'
                        : '#6366f1'
                    }
                    strokeWidth="9"
                    strokeDasharray="13 11"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeOpacity="0.6"
                  />
                </svg>
              )}

              <div
                className="grid gap-1.5 sm:gap-2 relative"
                style={{
                  gridTemplateColumns: `repeat(${currentPuzzle.size}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: currentPuzzle.size * currentPuzzle.size }).map((_, index) => {
                  const r = Math.floor(index / currentPuzzle.size);
                  const c = index % currentPuzzle.size;
                  const cellKey = `${r}-${c}`;
                  const isRabbit = rabbitPos.r === r && rabbitPos.c === c;
                  const isGoal = currentPuzzle.goal.r === r && currentPuzzle.goal.c === c;
                  const obs = isObstacle(r, c);
                  const isVisited = visitedCells.includes(cellKey);
                  const isChecker = (r + c) % 2 === 0;

                  const stepNums = showPreview ? preview.cellSteps.get(cellKey) : null;
                  const latestStep = stepNums ? stepNums[stepNums.length - 1] : null;
                  const isPreviewEnd =
                    showPreview &&
                    preview.endPos &&
                    preview.endPos.r === r &&
                    preview.endPos.c === c;
                  const isBlockedHere =
                    showPreview &&
                    preview.blockedPos &&
                    preview.blockedPos.r === r &&
                    preview.blockedPos.c === c;
                  const isOobHere =
                    showPreview &&
                    preview.outOfBoundsAt &&
                    preview.outOfBoundsAt.r === r &&
                    preview.outOfBoundsAt.c === c;

                  const cellSize =
                    currentPuzzle.size === 4
                      ? 'w-16 h-16 sm:w-20 sm:h-20 text-4xl sm:text-5xl'
                      : 'w-13 h-13 sm:w-16 sm:h-16 text-3xl sm:text-4xl';

                  return (
                    <div
                      key={cellKey}
                      className={`${cellSize} rounded-2xl flex items-center justify-center transition-all relative ${
                        isRabbit && isSolved
                          ? 'bg-yellow-200 ring-4 ring-yellow-400 scale-105'
                          : isBlockedHere
                          ? 'bg-red-100 ring-3 ring-red-400'
                          : isPreviewEnd && isGoal
                          ? 'bg-emerald-100 ring-4 ring-emerald-400'
                          : isPreviewEnd
                          ? 'bg-indigo-100/90 ring-3 ring-indigo-400 ring-dashed'
                          : isVisited
                          ? 'bg-lime-200'
                          : stepNums
                          ? 'bg-indigo-50/90'
                          : isChecker
                          ? 'bg-emerald-50'
                          : 'bg-green-100/80'
                      }`}
                    >
                      {obs && (
                        <span className="select-none relative z-20">
                          {OBSTACLE_EMOJIS[(r * 3 + c) % OBSTACLE_EMOJIS.length]}
                        </span>
                      )}

                      {!obs && isGoal && !isRabbit && (
                        <span className="animate-bounce select-none relative z-20">🥕</span>
                      )}

                      {isRabbit && (
                        <span
                          className={`select-none relative z-20 transition-transform ${
                            isCrashed ? 'animate-shake' : isSolved ? 'animate-bounce' : ''
                          }`}
                        >
                          {isSolved ? '🥳' : '🐰'}
                        </span>
                      )}

                      {isPreviewEnd && !isRabbit && !isGoal && !obs && (
                        <span className="select-none relative z-20 opacity-50 scale-90 animate-pulse">
                          🐰
                        </span>
                      )}

                      {stepNums && !isPreviewEnd && !isRabbit && !isGoal && !obs && (
                        <span className="relative z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-indigo-500 text-white text-xs sm:text-sm font-black flex items-center justify-center shadow-md border-2 border-white">
                          {latestStep}
                        </span>
                      )}

                      {stepNums && (isPreviewEnd || isRabbit || isGoal) && (
                        <span
                          className={`absolute -top-1.5 -right-1.5 z-30 w-6 h-6 rounded-full text-white text-xs font-black flex items-center justify-center shadow border-2 border-white ${
                            isGoal ? 'bg-emerald-500' : 'bg-indigo-600'
                          }`}
                        >
                          {latestStep}
                        </span>
                      )}

                      {(isBlockedHere || isOobHere) && (
                        <span
                          className="absolute -bottom-1.5 -right-1.5 z-30 w-6 h-6 rounded-full bg-red-500 text-white text-xs font-black flex items-center justify-center shadow border-2 border-white"
                          title="Langkah ini menabrak penghalang atau keluar pagar"
                        >
                          ✕
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {showPreview && !feedback && (
          <div className="mb-3">
            {preview.reachesGoal ? (
              <span className="inline-block bg-emerald-100 text-emerald-800 text-xs font-black px-3.5 py-1.5 rounded-full">
                ✨ Jejak sudah sampai ke wortel! Tekan Jalankan Kelinci!
              </span>
            ) : preview.blockedPos ? (
              <span className="inline-block bg-red-100 text-red-700 text-xs font-black px-3.5 py-1.5 rounded-full">
                ⚠️ Langkah ke-{preview.blockedPos.step} menabrak penghalang! Coba hapus & belokkan ya.
              </span>
            ) : preview.outOfBoundsAt ? (
              <span className="inline-block bg-red-100 text-red-700 text-xs font-black px-3.5 py-1.5 rounded-full">
                ⚠️ Langkah ke-{preview.outOfBoundsAt.step} keluar pagar! Coba hapus & ganti arah ya.
              </span>
            ) : (
              <span className="inline-block bg-indigo-50 text-indigo-700 text-xs font-bold px-3.5 py-1.5 rounded-full">
                🐾 Lihat bayangan kelinci untuk tahu posisi langkahmu sekarang!
              </span>
            )}
          </div>
        )}

        {feedback && (
          <div className="bg-amber-50 border-2 border-amber-300 text-amber-800 font-bold text-sm px-4 py-2.5 rounded-2xl mb-4">
            {feedback}
          </div>
        )}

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

        {!isSolved ? (
          <div className="space-y-4">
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