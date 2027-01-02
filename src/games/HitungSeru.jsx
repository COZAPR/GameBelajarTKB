import { useState, useEffect, useCallback } from 'react';
import {
  Volume2,
  ArrowLeft,
  ArrowRight,
  Star,
  RotateCcw,
  RefreshCw,
  Award,
} from 'lucide-react';
import { speak, playSfx } from '../utils/sound';
import { shuffleArray, getSeenIds, markAsSeen } from '../utils/questionHistory';
import { LevelBadgeArt, GameSpriteArt } from '../components/StoryArt';

const THEMES = [
  { emoji: '🍎', name: 'apel' },
  { emoji: '🍌', name: 'pisang' },
  { emoji: '🍓', name: 'stroberi' },
  { emoji: '🍊', name: 'jeruk' },
  { emoji: '🍇', name: 'anggur' },
  { emoji: '🍉', name: 'semangka' },
  { emoji: '🍍', name: 'nanas' },
  { emoji: '🍒', name: 'ceri' },
  { emoji: '🐱', name: 'kucing' },
  { emoji: '🐰', name: 'kelinci' },
  { emoji: '🦆', name: 'bebek' },
  { emoji: '🐸', name: 'katak' },
  { emoji: '🐟', name: 'ikan' },
  { emoji: '🦋', name: 'kupu-kupu' },
  { emoji: '🐝', name: 'lebah' },
  { emoji: '🚗', name: 'mobil' },
  { emoji: '✈️', name: 'pesawat' },
  { emoji: '🚀', name: 'roket' },
  { emoji: '🎈', name: 'balon' },
  { emoji: '🍪', name: 'kue' },
  { emoji: '🍩', name: 'donat' },
  { emoji: '🍦', name: 'es krim' },
  { emoji: '⭐', name: 'bintang' },
  { emoji: '🌸', name: 'bunga' },
];

const TOTAL_QUESTIONS = 5;

function buildEquationPools(level) {
  const addPool = [];
  const subPool = [];

  if (level === 1) {
    for (let a = 1; a <= 9; a++) {
      for (let b = 1; b <= 10 - a; b++) {
        addPool.push({ id: `add_${a}_${b}`, type: 'add', a, b, answer: a + b });
      }
    }
    for (let a = 2; a <= 10; a++) {
      for (let b = 1; b < a; b++) {
        subPool.push({ id: `sub_${a}_${b}`, type: 'sub', a, b, answer: a - b });
      }
    }
  } else {
    for (let a = 2; a <= 12; a++) {
      for (let b = 2; b <= 12; b++) {
        const sum = a + b;
        if (sum >= 11 && sum <= 20) {
          addPool.push({ id: `add_${a}_${b}`, type: 'add', a, b, answer: sum });
        }
      }
    }
    for (let a = 11; a <= 20; a++) {
      for (let b = 2; b <= 10; b++) {
        const diff = a - b;
        if (diff >= 2) {
          subPool.push({ id: `sub_${a}_${b}`, type: 'sub', a, b, answer: diff });
        }
      }
    }
  }

  return { addPool, subPool, totalSize: addPool.length + subPool.length };
}

const POOLS_BY_LEVEL = {
  1: buildEquationPools(1),
  2: buildEquationPools(2),
};

function generateOptions(answer, maxLimit) {
  const choices = new Set([answer]);
  const nearNumbers = shuffleArray([
    answer - 3,
    answer - 2,
    answer - 1,
    answer + 1,
    answer + 2,
    answer + 3,
  ]).filter((n) => n >= 1 && n <= maxLimit + 2 && n !== answer);

  for (const num of nearNumbers) {
    if (choices.size >= 4) break;
    choices.add(num);
  }

  let fallback = 1;
  while (choices.size < 4) {
    if (!choices.has(fallback)) choices.add(fallback);
    fallback++;
  }

  return shuffleArray(Array.from(choices));
}

function buildRound(level) {
  const deckKey = `hitung_lv${level}`;
  const { addPool, subPool } = POOLS_BY_LEVEL[level];
  const seenSet = new Set(getSeenIds(deckKey));
  const maxLimit = level === 1 ? 10 : 20;

  const unseenAdd = shuffleArray(addPool.filter((q) => !seenSet.has(q.id)));
  const unseenSub = shuffleArray(subPool.filter((q) => !seenSet.has(q.id)));

  const targetAdd = Math.random() > 0.5 ? 3 : 2;
  const targetSub = TOTAL_QUESTIONS - targetAdd;

  let picked = [
    ...unseenAdd.slice(0, targetAdd),
    ...unseenSub.slice(0, targetSub),
  ];

  if (picked.length < TOTAL_QUESTIONS) {
    const pickedIds = new Set(picked.map((q) => q.id));
    const remainingUnseen = shuffleArray(
      [...unseenAdd, ...unseenSub].filter((q) => !pickedIds.has(q.id))
    );
    picked = [...picked, ...remainingUnseen.slice(0, TOTAL_QUESTIONS - picked.length)];
  }

  if (picked.length < TOTAL_QUESTIONS) {
    const pickedIds = new Set(picked.map((q) => q.id));
    const fallbackPool = shuffleArray(
      [...addPool, ...subPool].filter((q) => !pickedIds.has(q.id))
    );
    picked = [...picked, ...fallbackPool.slice(0, TOTAL_QUESTIONS - picked.length)];
  }

  const pickedThemes = shuffleArray(THEMES).slice(0, TOTAL_QUESTIONS);

  return shuffleArray(picked).map((eq, idx) => ({
    ...eq,
    theme: pickedThemes[idx],
    options: generateOptions(eq.answer, maxLimit),
  }));
}

export default function HitungSeru({
  initialLevel = 1,
  onBack,
  onChangeLevel,
  onComplete,
}) {
  const level = initialLevel;
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [countedKeys, setCountedKeys] = useState([]);
  const [wrongAnswer, setWrongAnswer] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [roundResult, setRoundResult] = useState(null);
  const [seenCount, setSeenCount] = useState(0);

  const deckKey = `hitung_lv${level}`;
  const totalPoolSize = POOLS_BY_LEVEL[level].totalSize;

  const speakQuestion = useCallback((q) => {
    if (!q) return;
    if (q.type === 'add') {
      speak(`Ayo hitung ${q.theme.name} ini! Ada berapa ${q.theme.name} semuanya?`);
    } else {
      speak(`Ada ${q.theme.name} yang diambil! Tinggal berapa ${q.theme.name} ya?`);
    }
  }, []);

  const startRound = useCallback(
    (selectedLevel) => {
      const nextQuestions = buildRound(selectedLevel);
      setQuestions(nextQuestions);
      setCurrentIndex(0);
      setCountedKeys([]);
      setWrongAnswer(null);
      setIsAnswered(false);
      setRoundResult(null);
      setSeenCount(getSeenIds(`hitung_lv${selectedLevel}`).length);
      speakQuestion(nextQuestions[0]);
    },
    [speakQuestion]
  );

  useEffect(() => {
    startRound(level);
  }, [level, startRound]);

  const currentQ = questions[currentIndex];
  if (!currentQ) return null;

  const handleTapItem = (key) => {
    if (isAnswered) return;
    const existingIndex = countedKeys.indexOf(key);
    if (existingIndex !== -1) {
      playSfx('click');
      speak(String(existingIndex + 1), 1.0);
      return;
    }
    const nextCounted = [...countedKeys, key];
    setCountedKeys(nextCounted);
    playSfx('click');
    speak(String(nextCounted.length), 1.0);
  };

  const handleSelectOption = (num) => {
    if (isAnswered) return;

    if (num === currentQ.answer) {
      setIsAnswered(true);
      const updatedSeen = markAsSeen(deckKey, currentQ.id, totalPoolSize);
      setSeenCount(updatedSeen.length);
      playSfx('win');
      speak(`Benar sekali! Jawabannya ${currentQ.answer}!`);
    } else {
      playSfx('wrong');
      setWrongAnswer(num);
      speak(`Bukan ${num}. Yuk ketuk gambarnya untuk menghitung pelan-pelan`);
      setTimeout(() => setWrongAnswer(null), 400);
    }
  };

  const handleNext = () => {
    playSfx('click');
    if (currentIndex + 1 < questions.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setCountedKeys([]);
      setWrongAnswer(null);
      setIsAnswered(false);
      speakQuestion(questions[nextIdx]);
    } else {
      const reward = onComplete(TOTAL_QUESTIONS);
      setRoundResult(reward);
      playSfx('win');
      speak('Yeeey! Hebat sekali! Kamu jago berhitung dan dapat bintang serta stiker baru!');
    }
  };

  if (roundResult) {
    return (
      <div className="max-w-lg mx-auto craft-surface rounded-[32px] p-7 sm:p-8 text-center border-2">
        <GameSpriteArt
          type="trophy"
          className="w-24 h-24 mx-auto mb-3 animate-storybook-breathe"
        />
        <h2 className="text-3xl font-bold text-[#3D332C] mb-2">Jago Berhitung!</h2>
        <p className="text-base sm:text-lg text-[#786A5E] font-semibold mb-6">
          Semua hitungan berhasil kamu jawab dengan teliti.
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
            onClick={onBack}
            className="px-5 py-3.5 rounded-2xl bg-[#F2ECE2] hover:bg-[#E7DEC9] border-2 border-[#DDD0B8] font-bold text-[#4A3F35] text-base cursor-pointer active:scale-95 transition"
          >
            Menu Utama
          </button>
          {onChangeLevel && (
            <button
              type="button"
              onClick={onChangeLevel}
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

  const totalVisualItems = currentQ.type === 'add' ? currentQ.a + currentQ.b : currentQ.a;
  const emojiSizeClass =
    totalVisualItems > 15
      ? 'text-2xl sm:text-3xl'
      : totalVisualItems > 11
      ? 'text-3xl sm:text-4xl'
      : 'text-4xl sm:text-5xl';

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-2 mb-4">
        <button
          type="button"
          onClick={() => {
            playSfx('click');
            onBack();
          }}
          className="flex items-center gap-2 craft-surface px-4 py-2.5 rounded-2xl border-2 font-bold text-[#4A3F35] hover:bg-[#F7EFE0] cursor-pointer active:scale-95 transition"
        >
          <ArrowLeft className="w-5 h-5" /> Kembali
        </button>

        <button
          type="button"
          onClick={() => onChangeLevel?.()}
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

        <div className="craft-surface px-4 py-2 rounded-2xl border-2 font-black text-[#31689B]">
          {currentIndex + 1} / {TOTAL_QUESTIONS}
        </div>
      </div>

      <div className="craft-surface rounded-[32px] p-5 sm:p-7 text-center border-2">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-xs font-extrabold bg-[#E6F1F8] text-[#31689B] px-3 py-1 rounded-full border border-[#BCD6E8]">
            Hitung Seru
          </span>
          <span className="text-xs font-bold bg-[#F6EFE2] text-[#786A5E] px-3 py-1 rounded-full border border-[#E5D7BF]">
            Soal selesai: {seenCount}/{totalPoolSize}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 mb-5">
          <button
            type="button"
            onClick={() => speakQuestion(currentQ)}
            className="flex items-center gap-2 bg-[#E6F1F8] hover:bg-[#D7E8F4] text-[#31689B] border-2 border-[#BCD6E8] font-bold px-4 py-2 rounded-full transition active:scale-95 cursor-pointer text-sm sm:text-base"
          >
            <Volume2 className="w-5 h-5" /> Dengarkan Soal
          </button>

          {countedKeys.length > 0 && !isAnswered && (
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setCountedKeys([]);
              }}
              className="flex items-center gap-1.5 bg-[#FCF5E3] hover:bg-[#F5E8C7] text-[#8A5D12] border-2 border-[#E9D7AC] font-bold px-3.5 py-2 rounded-full transition active:scale-95 cursor-pointer text-xs sm:text-sm"
            >
              <RefreshCw className="w-4 h-4" /> Hitung Ulang ({countedKeys.length})
            </button>
          )}
        </div>

        <div className="flex items-center justify-center gap-3 sm:gap-4 mb-5">
          <span className="text-4xl sm:text-5xl font-black text-[#3D332C]">{currentQ.a}</span>
          <span
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-3xl font-black text-white shadow-sm ${
              currentQ.type === 'add' ? 'bg-[#67AE7A]' : 'bg-[#E87A64]'
            }`}
          >
            {currentQ.type === 'add' ? '+' : '−'}
          </span>
          <span className="text-4xl sm:text-5xl font-black text-[#3D332C]">{currentQ.b}</span>
          <span className="text-4xl sm:text-5xl font-black text-[#A89A8B]">=</span>
          <span
            className={`min-w-[64px] h-14 sm:h-16 px-3 rounded-2xl flex items-center justify-center text-4xl sm:text-5xl font-black border-3 transition-all ${
              isAnswered
                ? 'bg-[#E7F4EA] border-[#67AE7A] text-[#2F6A40] scale-110'
                : 'bg-[#FDF6E2] border-[#E5A93B] border-dashed text-[#BC821F]'
            }`}
          >
            {isAnswered ? currentQ.answer : '?'}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-[#786A5E] font-semibold mb-3">
          {currentQ.type === 'add'
            ? 'Ketuk gambarnya satu per satu untuk membantu menghitung.'
            : 'Gambar yang disilang sudah diambil. Ketuk gambar yang tersisa untuk menghitung.'}
        </p>

        {currentQ.type === 'add' ? (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-7">
            <div className="w-full sm:flex-1 bg-[#F2F7FB] border-2 border-[#C8DCEB] rounded-2xl p-3 flex flex-wrap justify-center gap-2">
              {Array.from({ length: currentQ.a }).map((_, idx) => {
                const key = `a-${idx}`;
                const order = countedKeys.indexOf(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleTapItem(key)}
                    className={`relative p-1.5 rounded-xl transition cursor-pointer active:scale-90 ${
                      order !== -1
                        ? 'bg-[#FDF2D0] ring-2 ring-[#E5A93B] scale-105'
                        : 'hover:bg-[#E4EFF7]'
                    }`}
                  >
                    <span className={`${emojiSizeClass} leading-none block`}>
                      {currentQ.theme.emoji}
                    </span>
                    {order !== -1 && (
                      <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#5B9BD5] text-white text-xs font-black flex items-center justify-center shadow-sm">
                        {order + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <span className="text-3xl font-black text-[#48895A]">+</span>

            <div className="w-full sm:flex-1 bg-[#EFF7F1] border-2 border-[#C2DEC9] rounded-2xl p-3 flex flex-wrap justify-center gap-2">
              {Array.from({ length: currentQ.b }).map((_, idx) => {
                const key = `b-${idx}`;
                const order = countedKeys.indexOf(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleTapItem(key)}
                    className={`relative p-1.5 rounded-xl transition cursor-pointer active:scale-90 ${
                      order !== -1
                        ? 'bg-[#FDF2D0] ring-2 ring-[#E5A93B] scale-105'
                        : 'hover:bg-[#DFEFE3]'
                    }`}
                  >
                    <span className={`${emojiSizeClass} leading-none block`}>
                      {currentQ.theme.emoji}
                    </span>
                    {order !== -1 && (
                      <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#48895A] text-white text-xs font-black flex items-center justify-center shadow-sm">
                        {order + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-[#FDF3F0] border-2 border-[#EFCAC0] rounded-2xl p-4 mb-7 flex flex-wrap justify-center gap-2.5">
            {Array.from({ length: currentQ.a }).map((_, idx) => {
              const isRemoved = idx >= currentQ.answer;
              const key = `s-${idx}`;
              const order = countedKeys.indexOf(key);

              if (isRemoved) {
                return (
                  <div
                    key={key}
                    className="relative p-1.5 rounded-xl opacity-35 grayscale select-none"
                    title="Sudah diambil"
                  >
                    <span className={`${emojiSizeClass} leading-none block`}>
                      {currentQ.theme.emoji}
                    </span>
                    <span className="absolute inset-0 flex items-center justify-center text-2xl sm:text-3xl font-black text-[#C25944]">
                      ✕
                    </span>
                  </div>
                );
              }

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleTapItem(key)}
                  className={`relative p-1.5 rounded-xl transition cursor-pointer active:scale-90 ${
                    order !== -1
                      ? 'bg-[#FDF2D0] ring-2 ring-[#E5A93B] scale-105'
                      : 'hover:bg-[#F9E3DC]'
                  }`}
                >
                  <span className={`${emojiSizeClass} leading-none block`}>
                    {currentQ.theme.emoji}
                  </span>
                  {order !== -1 && (
                    <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#5B9BD5] text-white text-xs font-black flex items-center justify-center shadow-sm">
                      {order + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {!isAnswered ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {currentQ.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleSelectOption(opt)}
                className={`h-20 rounded-2xl text-3xl sm:text-4xl font-black transition-all cursor-pointer ${
                  wrongAnswer === opt
                    ? 'bg-[#D95D48] text-white animate-shake border-b-4 border-[#A63D2B]'
                    : 'bg-[#5B9BD5] hover:bg-[#498AC6] text-white active:translate-y-0.5 active:border-b-2 border-b-[5px] border-[#3D79B0] shadow-sm'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="inline-block bg-[#E7F4EA] border-2 border-[#B6DABF] text-[#2F6A40] px-6 py-2 rounded-2xl text-xl sm:text-2xl font-black">
              Tepat! Jawabannya {currentQ.answer}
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