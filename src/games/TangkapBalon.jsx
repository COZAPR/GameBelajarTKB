import { useState, useEffect, useCallback, useRef } from 'react';
import { Volume2, ArrowLeft, Star, RotateCcw, Sparkles } from 'lucide-react';
import { speak, playSfx } from '../utils/sound';
import { shuffleArray, getSeenIds, markAsSeen } from '../utils/questionHistory';

// Level 1: 26 Huruf Besar + 20 Angka (1–20) + 10 Suku Kata Dasar = 56 Target Unik
const UPPER_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => ({
  id: `L1_U_${ch}`,
  value: ch,
  kind: 'huruf',
  poolKey: 'upper',
  speakLabel: `huruf ${ch}`,
}));

const NUMBERS_1_20 = Array.from({ length: 20 }, (_, i) => ({
  id: `L1_N_${i + 1}`,
  value: String(i + 1),
  kind: 'angka',
  poolKey: 'num1',
  speakLabel: `angka ${i + 1}`,
}));

const SYLLABLES_LV1 = ['BA', 'BI', 'BU', 'BE', 'BO', 'CA', 'DA', 'KA', 'LA', 'MA'].map((syl) => ({
  id: `L1_S_${syl}`,
  value: syl,
  kind: 'suku kata',
  poolKey: 'syl1',
  speakLabel: `suku kata ${syl.toLowerCase()}`,
}));

// Level 2: 26 Huruf Kecil + 20 Angka (11–30) + 10 Suku Kata Lanjutan = 56 Target Unik
const LOWER_LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('').map((ch) => ({
  id: `L2_L_${ch}`,
  value: ch,
  kind: 'huruf kecil',
  poolKey: 'lower',
  speakLabel: `huruf kecil ${ch.toUpperCase()}`,
}));

const NUMBERS_11_30 = Array.from({ length: 20 }, (_, i) => ({
  id: `L2_N_${i + 11}`,
  value: String(i + 11),
  kind: 'angka',
  poolKey: 'num2',
  speakLabel: `angka ${i + 11}`,
}));

const SYLLABLES_LV2 = ['NA', 'PA', 'RA', 'SA', 'TA', 'MI', 'KU', 'RO', 'TO', 'SU'].map((syl) => ({
  id: `L2_S_${syl}`,
  value: syl,
  kind: 'suku kata',
  poolKey: 'syl2',
  speakLabel: `suku kata ${syl.toLowerCase()}`,
}));

const POOLS_MAP = {
  upper: UPPER_LETTERS,
  num1: NUMBERS_1_20,
  syl1: SYLLABLES_LV1,
  lower: LOWER_LETTERS,
  num2: NUMBERS_11_30,
  syl2: SYLLABLES_LV2,
};

const FULL_POOL_BY_LEVEL = {
  1: [...UPPER_LETTERS, ...NUMBERS_1_20, ...SYLLABLES_LV1],
  2: [...LOWER_LETTERS, ...NUMBERS_11_30, ...SYLLABLES_LV2],
};

const BALLOON_COLORS = [
  { bg: 'from-rose-400 to-red-500', border: 'border-red-600', knot: 'bg-red-600' },
  { bg: 'from-sky-400 to-blue-500', border: 'border-blue-600', knot: 'bg-blue-600' },
  { bg: 'from-amber-400 to-orange-500', border: 'border-orange-600', knot: 'bg-orange-600' },
  { bg: 'from-emerald-400 to-green-500', border: 'border-green-600', knot: 'bg-green-600' },
  { bg: 'from-violet-400 to-purple-500', border: 'border-purple-600', knot: 'bg-purple-600' },
  { bg: 'from-pink-400 to-fuchsia-500', border: 'border-fuchsia-600', knot: 'bg-fuchsia-600' },
];

const LANES = [14, 32, 50, 68, 86];
const TOTAL_QUESTIONS = 5;
const TARGETS_PER_QUESTION = 2;

function buildRoundTargets(level) {
  const deckKey = `balon_lv${level}`;
  const seenSet = new Set(getSeenIds(deckKey));

  const lettersPool = level === 1 ? UPPER_LETTERS : LOWER_LETTERS;
  const numbersPool = level === 1 ? NUMBERS_1_20 : NUMBERS_11_30;
  const syllablesPool = level === 1 ? SYLLABLES_LV1 : SYLLABLES_LV2;

  const unseenLetters = shuffleArray(lettersPool.filter((t) => !seenSet.has(t.id)));
  const unseenNumbers = shuffleArray(numbersPool.filter((t) => !seenSet.has(t.id)));
  const unseenSyllables = shuffleArray(syllablesPool.filter((t) => !seenSet.has(t.id)));

  let picked = [
    ...unseenLetters.slice(0, 2),
    ...unseenNumbers.slice(0, 2),
    ...unseenSyllables.slice(0, 1),
  ];

  if (picked.length < TOTAL_QUESTIONS) {
    const pickedIds = new Set(picked.map((t) => t.id));
    const remainingUnseen = shuffleArray(
      [...unseenLetters, ...unseenNumbers, ...unseenSyllables].filter(
        (t) => !pickedIds.has(t.id)
      )
    );
    picked = [...picked, ...remainingUnseen.slice(0, TOTAL_QUESTIONS - picked.length)];
  }

  if (picked.length < TOTAL_QUESTIONS) {
    const pickedIds = new Set(picked.map((t) => t.id));
    const fallback = shuffleArray(
      FULL_POOL_BY_LEVEL[level].filter((t) => !pickedIds.has(t.id))
    );
    picked = [...picked, ...fallback.slice(0, TOTAL_QUESTIONS - picked.length)];
  }

  return shuffleArray(picked);
}

export default function TangkapBalon({
  initialLevel = 1,
  onBack,
  onChangeLevel,
  onComplete,
}) {
  const level = initialLevel;
  const [targets, setTargets] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  const [balloons, setBalloons] = useState([]);
  const [popEffects, setPopEffects] = useState([]);
  const [isTargetDone, setIsTargetDone] = useState(false);
  const [roundResult, setRoundResult] = useState(null);
  const [seenCount, setSeenCount] = useState(0);

  const balloonsRef = useRef([]);
  const lastSpawnRef = useRef(0);
  const lastLaneRef = useRef(-1);
  const nextIdRef = useRef(1);
  const caughtRef = useRef(0);
  const transitioningRef = useRef(false);
  const targetRef = useRef(null);
  const levelRef = useRef(level);
  const currentIndexRef = useRef(0);
  const targetsRef = useRef([]);
  const onCompleteRef = useRef(onComplete);
  const timeoutRef = useRef(null);

  const totalPoolSize = FULL_POOL_BY_LEVEL[level].length;

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const clearPendingTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearPendingTimeout();
  }, [clearPendingTimeout]);

  // Menjaga proporsi balon target di layar tetap di kisaran 50%–60%
  const createBalloon = useCallback(
    (target, lv, existingList, startY = 108, mode = 'auto') => {
      const maxOnScreen = lv === 1 ? 5 : 6;
      const maxTargetsOnScreen = Math.floor(maxOnScreen * 0.6); // 3 dari 5 (60%) atau 3 dari 6 (50%)
      const maxDistractorsOnScreen = Math.ceil(maxOnScreen * 0.5); // 3 dari 5 atau 3 dari 6

      const activeTargetCount = existingList.filter((b) => b.value === target.value).length;
      const activeDistractorCount = existingList.length - activeTargetCount;

      let shouldBeTarget = false;
      if (mode === 'target') {
        shouldBeTarget = true;
      } else if (mode === 'distractor') {
        shouldBeTarget = false;
      } else if (activeTargetCount === 0) {
        shouldBeTarget = true;
      } else if (activeTargetCount >= maxTargetsOnScreen) {
        shouldBeTarget = false;
      } else if (activeDistractorCount >= maxDistractorsOnScreen) {
        shouldBeTarget = true;
      } else {
        shouldBeTarget = Math.random() < 0.55;
      }

      let item = target;
      if (!shouldBeTarget) {
        const activeValues = new Set(existingList.map((b) => b.value));
        const pool = (POOLS_MAP[target.poolKey] || []).filter((x) => x.value !== target.value);
        const freshPool = pool.filter((x) => !activeValues.has(x.value));
        const pickFrom = freshPool.length > 0 ? freshPool : pool;
        item = pickFrom[Math.floor(Math.random() * pickFrom.length)];
      }

      const availableLanes = LANES.map((_, idx) => idx).filter(
        (idx) => idx !== lastLaneRef.current
      );
      const laneIdx = availableLanes[Math.floor(Math.random() * availableLanes.length)];
      lastLaneRef.current = laneIdx;

      const jitterX = (Math.random() - 0.5) * 6;
      const baseSpeed = lv === 1 ? 15 : 21;
      const speed = baseSpeed + Math.random() * 6;
      const color = BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)];

      return {
        id: nextIdRef.current++,
        value: item.value,
        speakLabel: item.speakLabel,
        baseX: LANES[laneIdx] + jitterX,
        x: LANES[laneIdx] + jitterX,
        y: startY,
        speed,
        phase: Math.random() * Math.PI * 2,
        swayAmp: 2.2 + Math.random() * 1.8,
        color,
        isWrong: false,
      };
    },
    []
  );

  const setupTargetStage = useCallback(
    (targetItem, lv, idx) => {
      clearPendingTimeout();
      targetRef.current = targetItem;
      levelRef.current = lv;
      currentIndexRef.current = idx;
      caughtRef.current = 0;
      transitioningRef.current = false;

      setCaughtCount(0);
      setIsTargetDone(false);
      setPopEffects([]);

      // Munculkan 4 balon awal seimbang (2 target + 2 pengecoh = 50%)
      const initial = [];
      initial.push(createBalloon(targetItem, lv, initial, 84, 'target'));
      initial.push(createBalloon(targetItem, lv, initial, 98, 'distractor'));
      initial.push(createBalloon(targetItem, lv, initial, 112, 'target'));
      initial.push(createBalloon(targetItem, lv, initial, 126, 'distractor'));

      balloonsRef.current = initial;
      setBalloons(initial);
      lastSpawnRef.current = performance.now();

      speak(`Ayo tangkap ${TARGETS_PER_QUESTION} balon ${targetItem.speakLabel}!`);
    },
    [clearPendingTimeout, createBalloon]
  );

  const startRound = useCallback(
    (selectedLevel) => {
      clearPendingTimeout();
      const picked = buildRoundTargets(selectedLevel);
      targetsRef.current = picked;
      setTargets(picked);
      setCurrentIndex(0);
      setRoundResult(null);
      setSeenCount(getSeenIds(`balon_lv${selectedLevel}`).length);
      setupTargetStage(picked[0], selectedLevel, 0);
    },
    [clearPendingTimeout, setupTargetStage]
  );

  useEffect(() => {
    startRound(level);
  }, [level, startRound]);

  useEffect(() => {
    if (roundResult || targets.length === 0) return;

    let rafId;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const currentTarget = targetRef.current;
      const lv = levelRef.current;

      if (currentTarget && !transitioningRef.current) {
        let nextList = balloonsRef.current
          .map((b) => {
            const nextY = b.y - b.speed * dt;
            const nextX = b.baseX + Math.sin(now / 650 + b.phase) * b.swayAmp;
            return { ...b, y: nextY, x: nextX };
          })
          .filter((b) => b.y > -20);

        const maxOnScreen = lv === 1 ? 5 : 6;
        const spawnInterval = lv === 1 ? 1150 : 900;

        if (nextList.length < maxOnScreen && now - lastSpawnRef.current >= spawnInterval) {
          lastSpawnRef.current = now;
          nextList = [...nextList, createBalloon(currentTarget, lv, nextList, 108, 'auto')];
        }

        balloonsRef.current = nextList;
        setBalloons(nextList);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [roundResult, targets, createBalloon]);

  const handlePopBalloon = (e, balloon) => {
    e.preventDefault();
    if (transitioningRef.current || !targetRef.current) return;

    const exists = balloonsRef.current.some((b) => b.id === balloon.id);
    if (!exists) return;

    const currentTarget = targetRef.current;

    if (balloon.value === currentTarget.value) {
      balloonsRef.current = balloonsRef.current.filter((b) => b.id !== balloon.id);
      setBalloons([...balloonsRef.current]);

      const popId = `pop-${balloon.id}-${Date.now()}`;
      setPopEffects((prev) => [
        ...prev,
        { id: popId, x: balloon.x, y: balloon.y, value: balloon.value },
      ]);
      setTimeout(() => {
        setPopEffects((prev) => prev.filter((p) => p.id !== popId));
      }, 600);

      const nextCaught = caughtRef.current + 1;
      caughtRef.current = nextCaught;
      setCaughtCount(nextCaught);

      if (nextCaught >= TARGETS_PER_QUESTION) {
        transitioningRef.current = true;
        setIsTargetDone(true);

        const lv = levelRef.current;
        const updatedSeen = markAsSeen(
          `balon_lv${lv}`,
          currentTarget.id,
          FULL_POOL_BY_LEVEL[lv].length
        );
        setSeenCount(updatedSeen.length);

        playSfx('win');
        speak(`Hebat! Kamu berhasil menangkap ${currentTarget.speakLabel}!`);

        clearPendingTimeout();
        timeoutRef.current = setTimeout(() => {
          const nextIdx = currentIndexRef.current + 1;
          if (nextIdx < targetsRef.current.length) {
            setCurrentIndex(nextIdx);
            setupTargetStage(targetsRef.current[nextIdx], levelRef.current, nextIdx);
          } else {
            const reward = onCompleteRef.current(TOTAL_QUESTIONS);
            setRoundResult(reward);
            playSfx('win');
            speak('Yeeey! Mata kamu jeli sekali! Kamu dapat bintang dan stiker baru!');
          }
        }, 1450);
      } else {
        playSfx('correct');
        speak('Bagus! Tangkap satu lagi ya!', 0.96);
      }
    } else {
      playSfx('wrong');
      balloonsRef.current = balloonsRef.current.map((b) =>
        b.id === balloon.id ? { ...b, isWrong: true } : b
      );
      setBalloons([...balloonsRef.current]);

      speak(`Itu ${balloon.speakLabel}. Ayo cari ${currentTarget.speakLabel}!`, 0.96);

      setTimeout(() => {
        balloonsRef.current = balloonsRef.current.map((b) =>
          b.id === balloon.id ? { ...b, isWrong: false } : b
        );
        setBalloons([...balloonsRef.current]);
      }, 420);
    }
  };

  if (roundResult) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-3xl shadow-xl p-8 text-center border-4 border-yellow-300">
        <div className="text-7xl mb-4 animate-bounce">🎉</div>
        <h2 className="text-3xl font-extrabold text-purple-700 mb-2">Juara Tangkap Balon!</h2>
        <p className="text-lg text-gray-600 mb-6">
          Kamu sangat cepat dan fokus menangkap semua balon target!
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
              clearPendingTimeout();
              onBack();
            }}
            className="px-5 py-3.5 rounded-2xl bg-gray-200 hover:bg-gray-300 font-bold text-gray-700 text-base cursor-pointer"
          >
            Menu Utama
          </button>
          {onChangeLevel && (
            <button
              onClick={() => {
                clearPendingTimeout();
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

  const currentTarget = targets[currentIndex];
  if (!currentTarget) return null;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-2 mb-4">
        <button
          onClick={() => {
            clearPendingTimeout();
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
            clearPendingTimeout();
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

        <div className="bg-white px-4 py-2 rounded-2xl shadow font-extrabold text-purple-600">
          {currentIndex + 1} / {TOTAL_QUESTIONS}
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-xl p-4 sm:p-6 border-4 border-purple-200">
        <div className="flex justify-end mb-2">
          <span className="text-xs font-bold bg-purple-50 text-purple-700 px-3 py-1 rounded-full border border-purple-200">
            Target selesai: {seenCount}/{totalPoolSize}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 bg-purple-50 border-2 border-purple-200 rounded-2xl px-4 py-3 mb-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white flex items-center justify-center font-black shadow-md ${
                currentTarget.value.length >= 2 ? 'text-3xl' : 'text-4xl'
              }`}
            >
              {currentTarget.value}
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-purple-500 uppercase tracking-wide">
                Target Balon
              </p>
              <p className="text-lg sm:text-xl font-black text-purple-900 capitalize">
                Cari {currentTarget.kind} {currentTarget.value}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                {Array.from({ length: TARGETS_PER_QUESTION }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`text-xl transition-all ${
                      idx < caughtCount ? 'scale-110 opacity-100' : 'opacity-30 grayscale'
                    }`}
                  >
                    🎈
                  </span>
                ))}
                <span className="text-xs font-bold text-purple-700 ml-1">
                  ({caughtCount}/{TARGETS_PER_QUESTION})
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => speak(`Ayo tangkap balon ${currentTarget.speakLabel}!`)}
            className="flex items-center gap-2 bg-white hover:bg-purple-100 text-purple-700 border-2 border-purple-200 font-bold px-4 py-2 rounded-full transition cursor-pointer text-sm shadow-sm"
          >
            <Volume2 className="w-5 h-5" /> Dengarkan
          </button>
        </div>

        <div className="relative h-[360px] sm:h-[420px] rounded-3xl overflow-hidden bg-gradient-to-b from-sky-300 via-sky-200 to-indigo-100 border-4 border-sky-200 shadow-inner select-none touch-none">
          <div className="absolute top-5 left-6 text-5xl opacity-50 pointer-events-none">☁️</div>
          <div className="absolute top-12 right-8 text-6xl opacity-45 pointer-events-none">☁️</div>
          <div className="absolute bottom-8 left-1/3 text-5xl opacity-35 pointer-events-none">☁️</div>

          {balloons.map((b) => (
            <button
              key={b.id}
              type="button"
              onPointerDown={(e) => handlePopBalloon(e, b)}
              style={{
                left: `${b.x}%`,
                top: `${b.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute flex flex-col items-center cursor-pointer focus:outline-none active:scale-90"
            >
              <div
                className={`relative w-20 h-24 sm:w-22 sm:h-26 rounded-full bg-gradient-to-br ${b.color.bg} border-b-4 ${b.color.border} shadow-lg flex items-center justify-center transition-transform ${
                  b.isWrong ? 'animate-shake ring-4 ring-red-400' : 'hover:scale-105'
                }`}
              >
                <div className="absolute top-3 left-3.5 w-3.5 h-6 rounded-full bg-white/40 -rotate-20 pointer-events-none" />
                <span
                  className={`font-black text-white drop-shadow ${
                    b.value.length >= 2 ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
                  }`}
                >
                  {b.value}
                </span>
              </div>
              <div className={`w-3 h-2 rounded-b-full ${b.color.knot} -mt-0.5`} />
              <div className="w-0.5 h-7 bg-white/80" />
            </button>
          ))}

          {popEffects.map((pop) => (
            <div
              key={pop.id}
              style={{
                left: `${pop.x}%`,
                top: `${pop.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute pointer-events-none flex flex-col items-center animate-ping"
            >
              <span className="text-5xl">✨</span>
              <span className="text-xl font-black text-yellow-600 bg-white/90 px-2 rounded-full shadow">
                {pop.value}!
              </span>
            </div>
          ))}

          {isTargetDone && (
            <div className="absolute inset-0 bg-white/55 backdrop-blur-[2px] flex items-center justify-center z-10">
              <div className="bg-white border-4 border-green-400 rounded-3xl px-8 py-5 shadow-2xl text-center animate-bounce">
                <div className="text-5xl mb-1">🌟</div>
                <p className="text-2xl font-black text-green-600">
                  Hebat! {currentTarget.value} Tertangkap!
                </p>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-xs sm:text-sm text-gray-500 font-semibold mt-3">
          💡 Ketuk balon yang bertuliskan <strong>{currentTarget.value}</strong> saat melayang ke atas!
        </p>
      </div>
    </div>
  );
}