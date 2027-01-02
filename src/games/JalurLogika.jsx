import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Volume2,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Star,
  RotateCcw,
  Award,
  Play,
  Trash2,
  Delete,
} from 'lucide-react';
import { speak, playSfx } from '../utils/sound';
import { getSeenIds, markAsSeen } from '../utils/questionHistory';
import { AvatarArt, GameSpriteArt, LevelBadgeArt } from '../components/StoryArt';

const DIRECTIONS = {
  UP: {
    id: 'UP',
    label: 'Atas',
    dr: -1,
    dc: 0,
    icon: ArrowUp,
    color: 'bg-[#5B9BD5] border-[#3D79B0] hover:bg-[#498AC6]',
  },
  DOWN: {
    id: 'DOWN',
    label: 'Bawah',
    dr: 1,
    dc: 0,
    icon: ArrowDown,
    color: 'bg-[#E5A93B] border-[#BC821F] hover:bg-[#D79B2D]',
  },
  LEFT: {
    id: 'LEFT',
    label: 'Kiri',
    dr: 0,
    dc: -1,
    icon: ArrowLeft,
    color: 'bg-[#E87A64] border-[#C25944] hover:bg-[#DC6B55]',
  },
  RIGHT: {
    id: 'RIGHT',
    label: 'Kanan',
    dr: 0,
    dc: 1,
    icon: ArrowRight,
    color: 'bg-[#67AE7A] border-[#48895A] hover:bg-[#589E6B]',
  },
};

const DIRS_LIST = [
  { dr: -1, dc: 0 },
  { dr: 1, dc: 0 },
  { dr: 0, dc: -1 },
  { dr: 0, dc: 1 },
];

const OBSTACLE_SPRITES = ['tree', 'rock', 'pine', 'mushroom'];
const TOTAL_QUESTIONS = 5;
const MAX_COMMANDS = 12;
const HISTORY_CAP = 500;

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Cari jarak terpendek (BFS) agar peta 100% terjamin bisa diselesaikan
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

// Hitung jejak langkah sementara (tracking preview) saat anak menyusun panah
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
      setFeedback(`Maksimal ${MAX_COMMANDS} langkah ya. Coba hapus langkah yang tidak perlu.`);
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
      setFeedback('Ketuk tombol panah dulu supaya kelinci tahu harus jalan ke mana.');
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
        setFeedback('Hampir sampai! Kelinci belum sampai ke wortel. Coba tambah atau ubah langkahnya.');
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
          ? 'Kelinci hampir keluar pagar kebun. Yuk perbaiki langkahnya.'
          : 'Ada penghalang di depan kelinci. Yuk cari jalan memutar.';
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
      <div className="max-w-lg mx-auto craft-surface rounded-[32px] p-7 sm:p-8 text-center border-2">
        <GameSpriteArt
          type="trophy"
          className="w-24 h-24 mx-auto mb-3 animate-storybook-breathe"
        />
        <h2 className="text-3xl font-bold text-[#3D332C] mb-2">Jago Cari Jalan!</h2>
        <p className="text-base sm:text-lg text-[#786A5E] font-semibold mb-6">
          Kelinci berhasil mengumpulkan semua wortel berkat kamu.
        </p>

        <div className="inline-flex justify-center items-center gap-2 bg-[#FDF2D0] border-2 border-[#EBD28C] py-3 px-6 rounded-2xl mb-6">
          <Star className="w-7 h-7 text-[#D69620] fill-[#F2C04B]" />
          <span className="text-2xl font-black text-[#7A5410]">
            +{TOTAL_QUESTIONS} Bintang
          </span>
        </div>

        {roundResult.newSticker && (
          <div className="bg-[#F5EFFB] border-2 border-[#D4C3EC] rounded-2xl p-4 mb-6">
            <p className="text-xs font-black text-[#5B4383] uppercase tracking-wide flex items-center justify-center gap-1.5 mb-2">
              <Award className="w-4 h-4" /> Stiker Baru Terbuka
            </p>
            <div className="text-6xl mb-1">{roundResult.newSticker.emoji}</div>
            <p className="font-bold text-[#3D332C]">{roundResult.newSticker.name}</p>
          </div>
        )}

        <div className="flex flex-wrap gap-3 justify-center">
          <button
            type="button"
            onClick={() => {
              clearTimer();
              onBack();
            }}
            className="px-5 py-3.5 rounded-2xl bg-[#F2ECE2] hover:bg-[#E7DEC9] border-2 border-[#DDD0B8] font-bold text-[#4A3F35] text-base cursor-pointer active:scale-95 transition"
          >
            Menu Utama
          </button>
          {onChangeLevel && (
            <button
              type="button"
              onClick={() => {
                clearTimer();
                onChangeLevel();
              }}
              className="px-5 py-3.5 rounded-2xl bg-[#FCF5E3] hover:bg-[#F5E8C7] border-2 border-[#E9D7AC] font-bold text-[#8A5D12] text-base cursor-pointer active:scale-95 transition"
            >
              Ganti Level
            </button>
          )}
          <button
            type="button"
            onClick={() => startRound(level)}
            className="px-6 py-3.5 rounded-2xl bg-[#67AE7A] hover:bg-[#589E6B] text-white font-bold text-base flex items-center gap-2 border-b-4 border-[#48895A] active:translate-y-0.5 active:border-b-2 transition cursor-pointer"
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
          type="button"
          onClick={() => {
            clearTimer();
            playSfx('click');
            onBack();
          }}
          className="flex items-center gap-2 craft-surface px-4 py-2.5 rounded-2xl border-2 font-bold text-[#4A3F35] hover:bg-[#F7EFE0] cursor-pointer active:scale-95 transition"
        >
          <ArrowLeft className="w-5 h-5" /> Kembali
        </button>

        <button
          type="button"
          onClick={() => {
            clearTimer();
            onChangeLevel?.();
          }}
          title="Ketuk untuk ganti level"
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl font-extrabold text-xs sm:text-sm transition active:scale-95 cursor-pointer border-2 ${
            level === 1
              ? 'bg-[#EEF6EF] border-[#B6DABF] text-[#3B774B] hover:bg-[#E1F0E3]'
              : 'bg-[#FCECE8] border-[#EAB6A9] text-[#B54C38] hover:bg-[#F8DDD6]'
          }`}
        >
          <LevelBadgeArt level={level} className="w-5 h-5" />
          <span>Level {level} ({level === 1 ? 'Mudah' : 'Sulit'})</span>
          <span className="underline opacity-75 ml-0.5">Ganti</span>
        </button>

        <div className="craft-surface px-4 py-2 rounded-2xl border-2 font-black text-[#3B774B]">
          {currentIndex + 1} / {TOTAL_QUESTIONS}
        </div>
      </div>

      <div className="craft-surface rounded-[32px] p-5 sm:p-6 text-center border-2">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
          <button
            type="button"
            onClick={() => speak('Susun tombol panah agar kelinci bisa berjalan sampai ke wortel!')}
            className="flex items-center gap-2 bg-[#E6F1F8] hover:bg-[#D7E8F4] text-[#31689B] border-2 border-[#BCD6E8] font-bold px-4 py-1.5 rounded-full transition active:scale-95 cursor-pointer text-xs sm:text-sm"
          >
            <Volume2 className="w-4 h-4" /> Dengarkan Petunjuk
          </button>

          <span className="text-xs font-bold bg-[#F6EFE2] text-[#786A5E] px-3 py-1 rounded-full border border-[#E5D7BF]">
            Peta selesai: {seenCount}
          </span>
        </div>

        {/* Papan Kebun Bergaya Buku Cerita + Tracking Garis Putus-Putus */}
        <div className="flex justify-center mb-4">
          <div className="bg-[#CFE3C7] p-2.5 sm:p-3 rounded-[26px] border-3 border-[#A7C79C] shadow-inner">
            <div className="relative">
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
                        ? '#3B774B'
                        : preview.blockedPos || preview.outOfBoundsAt
                        ? '#C25944'
                        : '#5B9BD5'
                    }
                    strokeWidth="9"
                    strokeDasharray="13 11"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeOpacity="0.65"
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
                      ? 'w-16 h-16 sm:w-20 sm:h-20'
                      : 'w-13 h-13 sm:w-16 sm:h-16';
                  const spriteSize =
                    currentPuzzle.size === 4
                      ? 'w-12 h-12 sm:w-15 sm:h-15'
                      : 'w-10 h-10 sm:w-12 sm:h-12';

                  return (
                    <div
                      key={cellKey}
                      className={`${cellSize} rounded-2xl flex items-center justify-center transition-all relative ${
                        isRabbit && isSolved
                          ? 'bg-[#FDF2D0] ring-3 ring-[#E5A93B] scale-105'
                          : isBlockedHere
                          ? 'bg-[#FCECE8] ring-3 ring-[#D95D48]'
                          : isPreviewEnd && isGoal
                          ? 'bg-[#E2F3E5] ring-3 ring-[#48895A]'
                          : isPreviewEnd
                          ? 'bg-[#E6F1F8] ring-3 ring-[#5B9BD5]'
                          : isVisited
                          ? 'bg-[#E1F1D6]'
                          : stepNums
                          ? 'bg-[#EFF6FB]'
                          : isChecker
                          ? 'bg-[#FAF8F1]'
                          : 'bg-[#EEF5E8]'
                      }`}
                    >
                      {obs && (
                        <GameSpriteArt
                          type={OBSTACLE_SPRITES[(r * 3 + c) % OBSTACLE_SPRITES.length]}
                          className={`${spriteSize} relative z-20 select-none`}
                        />
                      )}

                      {!obs && isGoal && !isRabbit && (
                        <GameSpriteArt
                          type="carrot"
                          className={`${spriteSize} relative z-20 select-none animate-storybook-breathe`}
                        />
                      )}

                      {isRabbit && (
                        <div
                          className={`relative z-20 select-none ${
                            isCrashed ? 'animate-shake' : isSolved ? 'animate-mascot-jump' : ''
                          }`}
                        >
                          <AvatarArt
                            avatar="🐰"
                            mood={isSolved ? 'celebrate' : 'normal'}
                            className={spriteSize}
                          />
                        </div>
                      )}

                      {isPreviewEnd && !isRabbit && !isGoal && !obs && (
                        <div className="relative z-20 select-none opacity-55 scale-90">
                          <AvatarArt avatar="🐰" className={spriteSize} />
                        </div>
                      )}

                      {stepNums && !isPreviewEnd && !isRabbit && !isGoal && !obs && (
                        <span className="relative z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#5B9BD5] text-white text-xs sm:text-sm font-black flex items-center justify-center shadow-sm border-2 border-[#FFFDF8]">
                          {latestStep}
                        </span>
                      )}

                      {stepNums && (isPreviewEnd || isRabbit || isGoal) && (
                        <span
                          className={`absolute -top-1.5 -right-1.5 z-30 w-6 h-6 rounded-full text-white text-xs font-black flex items-center justify-center shadow-sm border-2 border-[#FFFDF8] ${
                            isGoal ? 'bg-[#48895A]' : 'bg-[#3D79B0]'
                          }`}
                        >
                          {latestStep}
                        </span>
                      )}

                      {(isBlockedHere || isOobHere) && (
                        <span
                          className="absolute -bottom-1.5 -right-1.5 z-30 w-6 h-6 rounded-full bg-[#D95D48] text-white text-xs font-black flex items-center justify-center shadow-sm border-2 border-[#FFFDF8]"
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

        {/* Status Tracking Singkat */}
        {showPreview && !feedback && (
          <div className="mb-3">
            {preview.reachesGoal ? (
              <span className="inline-block bg-[#E7F4EA] border border-[#B6DABF] text-[#2F6A40] text-xs font-black px-3.5 py-1.5 rounded-full">
                Jejak sudah sampai ke wortel! Tekan Jalankan Kelinci.
              </span>
            ) : preview.blockedPos ? (
              <span className="inline-block bg-[#FCECE8] border border-[#EAB6A9] text-[#B54C38] text-xs font-black px-3.5 py-1.5 rounded-full">
                Langkah ke-{preview.blockedPos.step} menabrak penghalang. Coba hapus & belokkan.
              </span>
            ) : preview.outOfBoundsAt ? (
              <span className="inline-block bg-[#FCECE8] border border-[#EAB6A9] text-[#B54C38] text-xs font-black px-3.5 py-1.5 rounded-full">
                Langkah ke-{preview.outOfBoundsAt.step} keluar pagar. Coba hapus & ganti arah.
              </span>
            ) : (
              <span className="inline-block bg-[#EAF3FA] border border-[#C5DCEB] text-[#31689B] text-xs font-bold px-3.5 py-1.5 rounded-full">
                Lihat bayangan kelinci untuk tahu posisi langkahmu sekarang.
              </span>
            )}
          </div>
        )}

        {feedback && (
          <div className="bg-[#FCF5E3] border-2 border-[#E9D7AC] text-[#8A5D12] font-bold text-sm px-4 py-2.5 rounded-2xl mb-4">
            {feedback}
          </div>
        )}

        <div className="bg-[#FAF3E3] border-2 border-[#E8D9BE] rounded-2xl p-3 mb-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs sm:text-sm font-extrabold text-[#5E5044]">
              Urutan Langkah Kelinci ({commands.length}/{MAX_COMMANDS}):
            </span>
            {commands.length > 0 && !isRunning && !isSolved && (
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleRemoveLast}
                  className="flex items-center gap-1 text-xs font-bold bg-[#FCF5E3] hover:bg-[#F5E8C7] text-[#8A5D12] border border-[#E5CFA0] px-2.5 py-1 rounded-xl cursor-pointer"
                  title="Hapus 1 langkah terakhir"
                >
                  <Delete className="w-3.5 h-3.5" /> Hapus 1
                </button>
                <button
                  type="button"
                  onClick={handleClearCommands}
                  className="flex items-center gap-1 text-xs font-bold bg-[#FCECE8] hover:bg-[#F7DCD5] text-[#B54C38] border border-[#EAB6A9] px-2.5 py-1 rounded-xl cursor-pointer"
                  title="Hapus semua langkah"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Ulangi
                </button>
              </div>
            )}
          </div>

          {commands.length === 0 ? (
            <p className="text-sm text-[#9A8B7C] font-semibold py-2">
              Ketuk tombol panah di bawah untuk menyusun jalan kelinci.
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
                    className={`w-11 h-11 rounded-xl flex items-center justify-center text-white font-black border-b-4 transition-all cursor-pointer ${
                      DIRECTIONS[dirId].color
                    } ${isActive ? 'ring-3 ring-[#E5A93B] scale-110' : 'opacity-95 hover:opacity-100'}`}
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
                className="w-24 h-16 rounded-2xl bg-[#5B9BD5] hover:bg-[#498AC6] disabled:opacity-50 text-white font-black border-b-[5px] border-[#3D79B0] active:translate-y-0.5 active:border-b-2 flex flex-col items-center justify-center cursor-pointer transition"
              >
                <ArrowUp className="w-7 h-7 stroke-[3]" />
                <span className="text-xs leading-none">Atas</span>
              </button>

              <div className="flex items-center justify-center gap-2 sm:gap-3">
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => handleAddCommand('LEFT')}
                  className="w-24 h-16 rounded-2xl bg-[#E87A64] hover:bg-[#DC6B55] disabled:opacity-50 text-white font-black border-b-[5px] border-[#C25944] active:translate-y-0.5 active:border-b-2 flex flex-col items-center justify-center cursor-pointer transition"
                >
                  <ArrowLeft className="w-7 h-7 stroke-[3]" />
                  <span className="text-xs leading-none">Kiri</span>
                </button>

                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => handleAddCommand('DOWN')}
                  className="w-24 h-16 rounded-2xl bg-[#E5A93B] hover:bg-[#D79B2D] disabled:opacity-50 text-white font-black border-b-[5px] border-[#BC821F] active:translate-y-0.5 active:border-b-2 flex flex-col items-center justify-center cursor-pointer transition"
                >
                  <ArrowDown className="w-7 h-7 stroke-[3]" />
                  <span className="text-xs leading-none">Bawah</span>
                </button>

                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => handleAddCommand('RIGHT')}
                  className="w-24 h-16 rounded-2xl bg-[#67AE7A] hover:bg-[#589E6B] disabled:opacity-50 text-white font-black border-b-[5px] border-[#48895A] active:translate-y-0.5 active:border-b-2 flex flex-col items-center justify-center cursor-pointer transition"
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
              className="w-full py-4 rounded-2xl bg-[#9477C2] hover:bg-[#8264B3] disabled:opacity-50 text-white text-xl sm:text-2xl font-black border-b-[5px] border-[#70549E] active:translate-y-0.5 active:border-b-2 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-6 h-6 fill-white" />
              {isRunning ? 'Kelinci Sedang Jalan...' : 'Jalankan Kelinci'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="inline-block bg-[#E7F4EA] border-2 border-[#B6DABF] text-[#2F6A40] px-6 py-2 rounded-2xl text-xl sm:text-2xl font-black">
              Hore! Kelinci berhasil dapat wortel!
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="w-full py-4.5 rounded-2xl bg-[#67AE7A] hover:bg-[#589E6B] text-white text-xl sm:text-2xl font-black border-b-[5px] border-[#48895A] active:translate-y-0.5 active:border-b-2 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {currentIndex + 1 < TOTAL_QUESTIONS ? 'Soal Berikutnya' : 'Lihat Hadiah'}
              </span>
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}