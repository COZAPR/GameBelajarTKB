import { useState, useEffect, useCallback } from 'react';
import { Volume2, ArrowLeft, Star, RotateCcw, Sparkles, RefreshCw } from 'lucide-react';
import { speak, playSfx } from '../utils/sound';
import { shuffleArray, getSeenIds, markAsSeen } from '../utils/questionHistory';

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
    // 45 soal penjumlahan unik (hasil 2–10)
    for (let a = 1; a <= 9; a++) {
      for (let b = 1; b <= 10 - a; b++) {
        addPool.push({ id: `add_${a}_${b}`, type: 'add', a, b, answer: a + b });
      }
    }
    // 45 soal pengurangan unik (bilangan 2–10, hasil 1–9)
    for (let a = 2; a <= 10; a++) {
      for (let b = 1; b < a; b++) {
        subPool.push({ id: `sub_${a}_${b}`, type: 'sub', a, b, answer: a - b });
      }
    }
  } else {
    // 83 soal penjumlahan unik (hasil 11–20)
    for (let a = 2; a <= 12; a++) {
      for (let b = 2; b <= 12; b++) {
        const sum = a + b;
        if (sum >= 11 && sum <= 20) {
          addPool.push({ id: `add_${a}_${b}`, type: 'add', a, b, answer: sum });
        }
      }
    }
    // 89 soal pengurangan unik (bilangan 11–20, dikurangi 2–10)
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

  // Seimbangkan penjumlahan dan pengurangan (3+2 atau 2+3) dari soal yang belum pernah dimainkan
  const targetAdd = Math.random() > 0.5 ? 3 : 2;
  const targetSub = TOTAL_QUESTIONS - targetAdd;

  let picked = [
    ...unseenAdd.slice(0, targetAdd),
    ...unseenSub.slice(0, targetSub),
  ];

  // Jika salah satu jenis habis lebih dulu, isi dulu dari jenis lain yang masih baru
  if (picked.length < TOTAL_QUESTIONS) {
    const pickedIds = new Set(picked.map((q) => q.id));
    const remainingUnseen = shuffleArray(
      [...unseenAdd, ...unseenSub].filter((q) => !pickedIds.has(q.id))
    );
    picked = [...picked, ...remainingUnseen.slice(0, TOTAL_QUESTIONS - picked.length)];
  }

  // Jika seluruh soal baru sudah hampir habis, lengkapi dari sisa bank soal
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

export default function HitungSeru({ onBack, onComplete }) {
  const [level, setLevel] = useState(1);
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
      <div className="max-w-lg mx-auto bg-white rounded-3xl shadow-xl p-8 text-center border-4 border-yellow-300">
        <div className="text-7xl mb-4 animate-bounce">🎉</div>
        <h2 className="text-3xl font-extrabold text-sky-700 mb-2">Jago Berhitung!</h2>
        <p className="text-lg text-gray-600 mb-6">Semua soal hitungan berhasil kamu selesaikan!</p>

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

  const totalVisualItems = currentQ.type === 'add' ? currentQ.a + currentQ.b : currentQ.a;
  const emojiSizeClass =
    totalVisualItems > 15
      ? 'text-2xl sm:text-3xl'
      : totalVisualItems > 11
      ? 'text-3xl sm:text-4xl'
      : 'text-4xl sm:text-5xl';

  return (
    <div className="max-w-2xl mx-auto">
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

        <div className="flex bg-white p-1 rounded-2xl shadow">
          {[
            { id: 1, label: 'Level 1 (1–10)' },
            { id: 2, label: 'Level 2 (1–20)' },
          ].map((lv) => (
            <button
              key={lv.id}
              onClick={() => {
                playSfx('click');
                setLevel(lv.id);
              }}
              className={`px-3 sm:px-4 py-1.5 rounded-xl font-bold text-xs sm:text-sm transition cursor-pointer ${
                level === lv.id
                  ? 'bg-sky-500 text-white shadow'
                  : 'text-gray-600 hover:bg-sky-50'
              }`}
            >
              {lv.label}
            </button>
          ))}
        </div>

        <div className="bg-white px-4 py-2 rounded-2xl shadow font-extrabold text-sky-600">
          {currentIndex + 1} / {TOTAL_QUESTIONS}
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-xl p-5 sm:p-7 text-center border-4 border-sky-200">
        <div className="flex justify-end mb-2">
          <span className="text-xs font-bold bg-sky-50 text-sky-600 px-3 py-1 rounded-full border border-sky-200">
            Soal selesai: {seenCount}/{totalPoolSize}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 mb-5">
          <button
            onClick={() => speakQuestion(currentQ)}
            className="flex items-center gap-2 bg-sky-100 hover:bg-sky-200 text-sky-700 font-bold px-4 py-2 rounded-full transition cursor-pointer text-sm sm:text-base"
          >
            <Volume2 className="w-5 h-5" /> Dengarkan Soal
          </button>

          {countedKeys.length > 0 && !isAnswered && (
            <button
              onClick={() => {
                playSfx('click');
                setCountedKeys([]);
              }}
              className="flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold px-3.5 py-2 rounded-full transition cursor-pointer text-xs sm:text-sm"
            >
              <RefreshCw className="w-4 h-4" /> Hitung Ulang ({countedKeys.length})
            </button>
          )}
        </div>

        <div className="flex items-center justify-center gap-3 sm:gap-4 mb-5">
          <span className="text-4xl sm:text-5xl font-black text-sky-700">{currentQ.a}</span>
          <span
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-3xl font-black text-white shadow ${
              currentQ.type === 'add' ? 'bg-emerald-500' : 'bg-rose-500'
            }`}
          >
            {currentQ.type === 'add' ? '+' : '−'}
          </span>
          <span className="text-4xl sm:text-5xl font-black text-sky-700">{currentQ.b}</span>
          <span className="text-4xl sm:text-5xl font-black text-gray-400">=</span>
          <span
            className={`min-w-[64px] h-14 sm:h-16 px-3 rounded-2xl flex items-center justify-center text-4xl sm:text-5xl font-black border-4 transition-all ${
              isAnswered
                ? 'bg-green-100 border-green-400 text-green-700 scale-110'
                : 'bg-yellow-50 border-yellow-400 border-dashed text-yellow-500'
            }`}
          >
            {isAnswered ? currentQ.answer : '?'}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-gray-500 font-semibold mb-3">
          {currentQ.type === 'add'
            ? '💡 Ketuk gambarnya satu per satu untuk membantu menghitung!'
            : '💡 Gambar yang disilang sudah diambil. Ketuk gambar yang tersisa untuk menghitung!'}
        </p>

        {currentQ.type === 'add' ? (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-7">
            <div className="w-full sm:flex-1 bg-sky-50 border-2 border-sky-200 rounded-2xl p-3 flex flex-wrap justify-center gap-2">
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
                        ? 'bg-yellow-200/80 ring-2 ring-yellow-400 scale-105'
                        : 'hover:bg-sky-100'
                    }`}
                  >
                    <span className={`${emojiSizeClass} leading-none block`}>
                      {currentQ.theme.emoji}
                    </span>
                    {order !== -1 && (
                      <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-sky-600 text-white text-xs font-black flex items-center justify-center shadow">
                        {order + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <span className="text-3xl font-black text-emerald-500">+</span>

            <div className="w-full sm:flex-1 bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-3 flex flex-wrap justify-center gap-2">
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
                        ? 'bg-yellow-200/80 ring-2 ring-yellow-400 scale-105'
                        : 'hover:bg-emerald-100'
                    }`}
                  >
                    <span className={`${emojiSizeClass} leading-none block`}>
                      {currentQ.theme.emoji}
                    </span>
                    {order !== -1 && (
                      <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center shadow">
                        {order + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-rose-50/70 border-2 border-rose-200 rounded-2xl p-4 mb-7 flex flex-wrap justify-center gap-2.5">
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
                    <span className="absolute inset-0 flex items-center justify-center text-2xl sm:text-3xl font-black text-rose-600">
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
                      ? 'bg-yellow-200/80 ring-2 ring-yellow-400 scale-105'
                      : 'hover:bg-rose-100'
                  }`}
                >
                  <span className={`${emojiSizeClass} leading-none block`}>
                    {currentQ.theme.emoji}
                  </span>
                  {order !== -1 && (
                    <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-sky-600 text-white text-xs font-black flex items-center justify-center shadow">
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
                onClick={() => handleSelectOption(opt)}
                className={`h-20 rounded-2xl text-3xl sm:text-4xl font-black shadow-md transition-all cursor-pointer ${
                  wrongAnswer === opt
                    ? 'bg-red-400 text-white animate-shake'
                    : 'bg-gradient-to-b from-sky-400 to-blue-500 hover:from-sky-500 hover:to-blue-600 text-white active:scale-95 border-b-4 border-blue-700'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-2xl sm:text-3xl font-black text-green-600">
              ✨ Benar! Jawabannya {currentQ.answer} ✨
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