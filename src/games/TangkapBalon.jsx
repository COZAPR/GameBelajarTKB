import { useState, useEffect, useCallback, useRef } from 'react';
import { Volume2, ArrowLeft, Star, RotateCcw, Award } from 'lucide-react';
import { speak, playSfx } from '../utils/sound';
import { shuffleArray, getSeenIds, markAsSeen } from '../utils/questionHistory';
import { LevelBadgeArt, GameSpriteArt } from '../components/StoryArt';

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

// Palet Balon Hangat Bergaya Buku Cerita
const BALLOON_COLORS = [
  { bg: 'bg-[#E87A64]', border: 'border-[#C25944]', knot: 'bg-[#C25944]' },
  { bg: 'bg-[#5B9BD5]', border: 'border-[#3D79B0]', knot: 'bg-[#3D79B0]' },
  { bg: 'bg-[#E5A93B]', border: 'border-[#BC821F]', knot: 'bg-[#BC821F]' },
  { bg: 'bg-[#67AE7A]', border: 'border-[#48895A]', knot: 'bg-[#48895A]' },
  { bg: 'bg-[#9477C2]', border: 'border-[#70549E]', knot: 'bg-[#70549E]' },
  { bg: 'bg-[#4BA3A6]', border: 'border-[#337D80]', knot: 'bg-[#337D80]' },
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

function MiniBalloonDot({ filled }) {
  return (
    <svg viewBox="0 0 24 30" fill="none" className="w-5 h-6" aria-hidden="true">
      <ellipse
        cx="12"
        cy="11"
        rx="8"
        ry="9.5"
        fill={filled ? '#9477C2' : '#E7DEC9'}
        stroke={filled ? '#5E448A' : '#C5B8A0'}
        strokeWidth="2"
      />
      <path
        d="M12 20.5V28"
        stroke={filled ? '#5E448A' : '#C5B8A0'}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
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
      }, 650);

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
        playSfx('pop');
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
      <div className="max-w-lg mx-auto craft-surface rounded-[32px] p-7 sm:p-8 text-center border-2">
        <GameSpriteArt
          type="trophy"
          className="w-24 h-24 mx-auto mb-3 animate-storybook-breathe"
        />
        <h2 className="text-3xl font-bold text-[#3D332C] mb-2">Juara Tangkap Balon!</h2>
        <p className="text-base sm:text-lg text-[#786A5E] font-semibold mb-6">
          Kamu cepat dan fokus menangkap semua balon target.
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
              clearPendingTimeout();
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
                clearPendingTimeout();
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

  const currentTarget = targets[currentIndex];
  if (!currentTarget) return null;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-2 mb-4">
        <button
          type="button"
          onClick={() => {
            clearPendingTimeout();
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
            clearPendingTimeout();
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

        <div className="craft-surface px-4 py-2 rounded-2xl border-2 font-black text-[#5E448A]">
          {currentIndex + 1} / {TOTAL_QUESTIONS}
        </div>
      </div>

      <div className="craft-surface rounded-[32px] p-4 sm:p-6 border-2">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-xs font-extrabold bg-[#F2ECFA] text-[#5E448A] px-3 py-1 rounded-full border border-[#D4C3EC]">
            Tangkap Balon
          </span>
          <span className="text-xs font-bold bg-[#F6EFE2] text-[#786A5E] px-3 py-1 rounded-full border border-[#E5D7BF]">
            Target selesai: {seenCount}/{totalPoolSize}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F6F1FB] border-2 border-[#DDD0EE] rounded-2xl px-4 py-3 mb-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-16 h-16 rounded-2xl bg-[#9477C2] border-b-4 border-[#70549E] text-white flex items-center justify-center font-black shadow-sm ${
                currentTarget.value.length >= 2 ? 'text-3xl' : 'text-4xl'
              }`}
            >
              {currentTarget.value}
            </div>
            <div className="text-left">
              <p className="text-xs font-extrabold text-[#70549E] uppercase tracking-wide">
                Target Balon
              </p>
              <p className="text-lg sm:text-xl font-bold text-[#3D332C] capitalize">
                Cari {currentTarget.kind} {currentTarget.value}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                {Array.from({ length: TARGETS_PER_QUESTION }).map((_, idx) => (
                  <MiniBalloonDot key={idx} filled={idx < caughtCount} />
                ))}
                <span className="text-xs font-black text-[#5E448A] ml-1">
                  ({caughtCount}/{TARGETS_PER_QUESTION})
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => speak(`Ayo tangkap balon ${currentTarget.speakLabel}!`)}
            className="flex items-center gap-2 bg-[#FFFDF8] hover:bg-[#EFE7F8] text-[#5E448A] border-2 border-[#D4C3EC] font-bold px-4 py-2 rounded-full transition active:scale-95 cursor-pointer text-sm"
          >
            <Volume2 className="w-5 h-5" /> Dengarkan
          </button>
        </div>

        {/* Langit Kertas Hangat */}
        <div className="relative h-[360px] sm:h-[420px] rounded-[26px] overflow-hidden bg-gradient-to-b from-[#D5EBF5] via-[#EAF4F8] to-[#FAF3E0] border-3 border-[#BDD6E4] shadow-inner select-none touch-none">
          {/* Awan Kertas Halus */}
          <svg
            viewBox="0 0 140 60"
            fill="none"
            className="absolute top-5 left-5 w-28 opacity-80 pointer-events-none"
          >
            <path
              d="M20 48H116C125 48 132 42 132 34C132 27 126 21 119 20C115 10 106 4 95 4C84 4 75 10 71 18C67 15 62 13 56 13C44 13 35 21 33 32C25 32 17 37 17 43C17 46 18 48 20 48Z"
              fill="#FFFDF8"
              stroke="#DCE7EE"
              strokeWidth="2"
            />
          </svg>
          <svg
            viewBox="0 0 140 60"
            fill="none"
            className="absolute top-14 right-6 w-24 opacity-70 pointer-events-none"
          >
            <path
              d="M20 48H116C125 48 132 42 132 34C132 27 126 21 119 20C115 10 106 4 95 4C84 4 75 10 71 18C67 15 62 13 56 13C44 13 35 21 33 32C25 32 17 37 17 43C17 46 18 48 20 48Z"
              fill="#FFFDF8"
              stroke="#DCE7EE"
              strokeWidth="2"
            />
          </svg>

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
                className={`relative w-20 h-24 sm:w-22 sm:h-26 rounded-full ${b.color.bg} border-b-4 ${b.color.border} shadow-md flex items-center justify-center transition-transform ${
                  b.isWrong ? 'animate-shake ring-4 ring-[#D95D48]' : 'hover:scale-105'
                }`}
              >
                <div className="absolute top-3 left-3.5 w-3.5 h-6 rounded-full bg-white/35 -rotate-20 pointer-events-none" />
                <span
                  className={`font-black text-white drop-shadow-xs ${
                    b.value.length >= 2 ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
                  }`}
                >
                  {b.value}
                </span>
              </div>
              <div className={`w-3 h-2 rounded-b-full ${b.color.knot} -mt-0.5`} />
              <div className="w-0.5 h-7 bg-[#8A7B6E]/55" />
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
              className="absolute pointer-events-none flex flex-col items-center animate-sparkle-up"
            >
              <span className="text-xl font-black text-[#3B774B] bg-[#FFFDF8] border-2 border-[#67AE7A] px-3 py-1 rounded-full shadow-sm">
                {pop.value}!
              </span>
            </div>
          ))}

          {isTargetDone && (
            <div className="absolute inset-0 bg-[#FAF4E6]/65 backdrop-blur-[2px] flex items-center justify-center z-10">
              <div className="craft-surface border-3 border-[#67AE7A] rounded-3xl px-8 py-5 text-center">
                <p className="text-2xl font-bold text-[#2F6A40]">
                  Hebat! {currentTarget.value} tertangkap!
                </p>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-xs sm:text-sm text-[#786A5E] font-semibold mt-3">
          Ketuk balon yang bertuliskan <strong>{currentTarget.value}</strong> saat melayang ke atas.
        </p>
      </div>
    </div>
  );
}