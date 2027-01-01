import { useState, useEffect, useCallback } from 'react';
import { Volume2, ArrowLeft, Star, RotateCcw, Sparkles } from 'lucide-react';
import { speak, playSfx } from '../utils/sound';

const ITEM_GROUPS = [
  {
    id: 'buah',
    label: 'buah',
    items: [
      { emoji: '🍎', name: 'apel' },
      { emoji: '🍌', name: 'pisang' },
      { emoji: '🍇', name: 'anggur' },
      { emoji: '🍓', name: 'stroberi' },
      { emoji: '🍉', name: 'semangka' },
      { emoji: '🍊', name: 'jeruk' },
    ],
  },
  {
    id: 'hewan',
    label: 'hewan',
    items: [
      { emoji: '🐱', name: 'kucing' },
      { emoji: '🐰', name: 'kelinci' },
      { emoji: '🐘', name: 'gajah' },
      { emoji: '🦆', name: 'bebek' },
      { emoji: '🦋', name: 'kupu-kupu' },
      { emoji: '🐟', name: 'ikan' },
    ],
  },
  {
    id: 'kendaraan',
    label: 'kendaraan',
    items: [
      { emoji: '🚗', name: 'mobil' },
      { emoji: '🚌', name: 'bus' },
      { emoji: '🚂', name: 'kereta' },
      { emoji: '✈️', name: 'pesawat' },
      { emoji: '⛵', name: 'kapal' },
      { emoji: '🚲', name: 'sepeda' },
    ],
  },
  {
    id: 'langit',
    label: 'benda langit',
    items: [
      { emoji: '⭐', name: 'bintang' },
      { emoji: '🌙', name: 'bulan' },
      { emoji: '☀️', name: 'matahari' },
      { emoji: '🌈', name: 'pelangi' },
      { emoji: '☁️', name: 'awan' },
      { emoji: '🚀', name: 'roket' },
    ],
  },
];

const ALL_ITEMS = ITEM_GROUPS.flatMap((g) => g.items);
const TOTAL_QUESTIONS = 5;

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

function buildSequenceOptions(patternItems, answer) {
  const uniqueMap = new Map();
  uniqueMap.set(answer.emoji, answer);
  for (const item of patternItems) {
    if (!uniqueMap.has(item.emoji)) {
      uniqueMap.set(item.emoji, item);
    }
  }

  const pool = shuffle(ALL_ITEMS);
  for (const item of pool) {
    if (uniqueMap.size >= 4) break;
    if (!uniqueMap.has(item.emoji)) {
      uniqueMap.set(item.emoji, item);
    }
  }

  return shuffle(Array.from(uniqueMap.values()));
}

function createSequenceQuestion(patternType) {
  const picked = shuffle(ALL_ITEMS);
  const a = picked[0];
  const b = picked[1];
  const c = picked[2];

  let sequence = [];
  let missingIndex = 4;
  let badge = 'Lanjutkan Pola';

  if (patternType === 'ABAB') {
    sequence = [a, b, a, b, a];
    missingIndex = 4;
    badge = 'Pola Selang-Seling';
  } else if (patternType === 'AABB') {
    sequence = [a, a, b, b, a, a];
    missingIndex = 5;
    badge = 'Pola Berpasangan';
  } else if (patternType === 'ABC') {
    sequence = [a, b, c, a, b, c];
    missingIndex = 5;
    badge = 'Pola 3 Gambar';
  } else if (patternType === 'AAB') {
    sequence = [a, a, b, a, a, b];
    missingIndex = 5;
    badge = 'Pola 2 Lalu 1';
  } else if (patternType === 'ABAB_MID') {
    sequence = [a, b, a, b, a, b];
    missingIndex = 3;
    badge = 'Isi Bagian Tengah';
  } else {
    sequence = [a, b, c, a, b, c];
    missingIndex = 4;
    badge = 'Isi Bagian Tengah';
  }

  const answer = sequence[missingIndex];
  const options = buildSequenceOptions(sequence, answer);

  return {
    mode: 'sequence',
    badge,
    sequence,
    missingIndex,
    answer,
    options,
    promptText:
      missingIndex === sequence.length - 1
        ? 'Gambar apa selanjutnya untuk mengisi tanda tanya?'
        : 'Gambar apa yang hilang di tengah urutan ini?',
    voicePrompt:
      missingIndex === sequence.length - 1
        ? 'Perhatikan urutannya ya! Gambar apa selanjutnya untuk mengisi tanda tanya?'
        : 'Perhatikan urutannya! Gambar apa yang tepat untuk mengisi tanda tanya di tengah?',
    successText: `Benar! Jawabannya ${answer.name}`,
    successVoice: `Hebat! Gambar yang tepat adalah ${answer.name}!`,
  };
}

function createOddSameQuestion() {
  const [common, odd] = shuffle(ALL_ITEMS);
  const cards = shuffle([
    { id: 'c1', item: common, isOdd: false },
    { id: 'c2', item: common, isOdd: false },
    { id: 'c3', item: common, isOdd: false },
    { id: 'odd', item: odd, isOdd: true },
  ]);

  return {
    mode: 'odd',
    badge: 'Cari yang Berbeda',
    cards,
    answer: odd,
    promptText: 'Mana 1 gambar yang berbeda sendiri?',
    voicePrompt: 'Ayo lihat baik-baik! Mana satu gambar yang berbeda sendiri?',
    successText: `Betul! ${odd.name.toUpperCase()} berbeda sendiri`,
    successVoice: `Pintar! ${odd.name} berbeda sendiri!`,
  };
}

function createOddCategoryQuestion() {
  const [mainGroup, otherGroup] = shuffle(ITEM_GROUPS);
  const mainItems = shuffle(mainGroup.items).slice(0, 3);
  const oddItem = shuffle(otherGroup.items)[0];

  const cards = shuffle([
    { id: 'm1', item: mainItems[0], isOdd: false },
    { id: 'm2', item: mainItems[1], isOdd: false },
    { id: 'm3', item: mainItems[2], isOdd: false },
    { id: 'odd', item: oddItem, isOdd: true },
  ]);

  return {
    mode: 'odd',
    badge: 'Beda Kelompok',
    cards,
    answer: oddItem,
    promptText: `Mana 1 gambar yang BUKAN ${mainGroup.label}?`,
    voicePrompt: `Ayo cari! Mana satu gambar yang bukan ${mainGroup.label}?`,
    successText: `Hebat! ${oddItem.name.toUpperCase()} bukan ${mainGroup.label}`,
    successVoice: `Benar sekali! ${oddItem.name} bukan ${mainGroup.label}!`,
  };
}

function buildRound(level) {
  if (level === 1) {
    const builders = shuffle([
      () => createSequenceQuestion('ABAB'),
      () => createSequenceQuestion('ABAB'),
      () => createSequenceQuestion('AABB'),
      () => createOddSameQuestion(),
      () => createOddSameQuestion(),
    ]);
    return builders.map((fn) => fn());
  }

  const builders = shuffle([
    () => createSequenceQuestion('ABC'),
    () => createSequenceQuestion('AAB'),
    () => createSequenceQuestion(Math.random() > 0.5 ? 'ABAB_MID' : 'ABC_MID'),
    () => createOddCategoryQuestion(),
    () => createOddCategoryQuestion(),
  ]);
  return builders.map((fn) => fn());
}

export default function TebakPola({ onBack, onComplete }) {
  const [level, setLevel] = useState(1);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [wrongKey, setWrongKey] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [roundResult, setRoundResult] = useState(null);

  const startRound = useCallback((selectedLevel) => {
    const picked = buildRound(selectedLevel);
    setQuestions(picked);
    setCurrentIndex(0);
    setWrongKey(null);
    setIsAnswered(false);
    setRoundResult(null);
    speak(picked[0].voicePrompt);
  }, []);

  useEffect(() => {
    startRound(level);
  }, [level, startRound]);

  const currentQ = questions[currentIndex];
  if (!currentQ) return null;

  const handleTapPatternItem = (item) => {
    playSfx('click');
    speak(item.name, 0.95);
  };

  const handleSequenceChoice = (opt) => {
    if (isAnswered) return;

    if (opt.emoji === currentQ.answer.emoji) {
      setIsAnswered(true);
      playSfx('win');
      speak(currentQ.successVoice);
    } else {
      playSfx('wrong');
      setWrongKey(opt.emoji);
      speak(`Bukan ${opt.name}. Coba lihat lagi urutannya ya!`);
      setTimeout(() => setWrongKey(null), 400);
    }
  };

  const handleOddChoice = (card) => {
    if (isAnswered) return;

    if (card.isOdd) {
      setIsAnswered(true);
      playSfx('win');
      speak(currentQ.successVoice);
    } else {
      playSfx('wrong');
      setWrongKey(card.id);
      speak(`Itu ${card.item.name}. Yuk cari yang berbeda!`);
      setTimeout(() => setWrongKey(null), 400);
    }
  };

  const handleNext = () => {
    playSfx('click');
    if (currentIndex + 1 < questions.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setWrongKey(null);
      setIsAnswered(false);
      speak(questions[nextIdx].voicePrompt);
    } else {
      const reward = onComplete(TOTAL_QUESTIONS);
      setRoundResult(reward);
      playSfx('win');
      speak('Yeeey! Kamu teliti dan pintar sekali! Kamu dapat bintang dan stiker baru!');
    }
  };

  if (roundResult) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-3xl shadow-xl p-8 text-center border-4 border-yellow-300">
        <div className="text-7xl mb-4 animate-bounce">🎉</div>
        <h2 className="text-3xl font-extrabold text-orange-600 mb-2">Detektif Pola Hebat!</h2>
        <p className="text-lg text-gray-600 mb-6">
          Kamu berhasil menyelesaikan semua tantangan pola!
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
            playSfx('click');
            onBack();
          }}
          className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-2xl shadow font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" /> Kembali
        </button>

        {/* Pilih Level */}
        <div className="flex bg-white p-1 rounded-2xl shadow">
          {[1, 2].map((lv) => (
            <button
              key={lv}
              onClick={() => {
                playSfx('click');
                setLevel(lv);
              }}
              className={`px-4 py-1.5 rounded-xl font-bold text-sm transition cursor-pointer ${
                level === lv
                  ? 'bg-orange-500 text-white shadow'
                  : 'text-gray-600 hover:bg-orange-50'
              }`}
            >
              Level {lv}
            </button>
          ))}
        </div>

        {/* Progres Soal */}
        <div className="bg-white px-4 py-2 rounded-2xl shadow font-extrabold text-orange-600">
          {currentIndex + 1} / {TOTAL_QUESTIONS}
        </div>
      </div>

      {/* Kartu Soal */}
      <div className="bg-white rounded-3xl shadow-xl p-5 sm:p-8 text-center border-4 border-amber-200">
        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          <span className="bg-amber-100 text-amber-800 text-xs sm:text-sm font-black px-3.5 py-1.5 rounded-full">
            🧩 {currentQ.badge}
          </span>
          <button
            onClick={() => speak(currentQ.voicePrompt)}
            className="flex items-center gap-2 bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold px-4 py-1.5 rounded-full transition cursor-pointer text-xs sm:text-sm"
          >
            <Volume2 className="w-4 h-4" /> Dengarkan Soal
          </button>
        </div>

        <h3 className="text-xl sm:text-2xl font-black text-gray-800 mb-6">
          {currentQ.promptText}
        </h3>

        {currentQ.mode === 'sequence' ? (
          <>
            {/* Barisan Pola */}
            <div className="bg-amber-50/80 border-2 border-amber-200 rounded-2xl p-4 mb-3 flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
              {currentQ.sequence.map((item, idx) => {
                const isMissing = idx === currentQ.missingIndex;
                if (isMissing) {
                  return (
                    <div
                      key={idx}
                      className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center border-4 transition-all ${
                        isAnswered
                          ? 'bg-green-100 border-green-400 scale-110'
                          : 'bg-yellow-100 border-orange-400 border-dashed animate-pulse'
                      }`}
                    >
                      {isAnswered ? (
                        <span className="text-4xl sm:text-5xl">{currentQ.answer.emoji}</span>
                      ) : (
                        <span className="text-3xl sm:text-4xl font-black text-orange-500">?</span>
                      )}
                    </div>
                  );
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleTapPatternItem(item)}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border-2 border-amber-200 shadow-sm flex items-center justify-center text-4xl sm:text-5xl hover:scale-105 active:scale-95 transition cursor-pointer"
                    title={`Ketuk untuk dengar: ${item.name}`}
                  >
                    {item.emoji}
                  </button>
                );
              })}
            </div>

            <p className="text-xs sm:text-sm text-gray-500 font-semibold mb-6">
              💡 Ketuk gambar di atas untuk mendengar urutannya satu per satu!
            </p>

            {/* Pilihan Jawaban Pola */}
            {!isAnswered ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {currentQ.options.map((opt) => (
                  <button
                    key={opt.emoji}
                    onClick={() => handleSequenceChoice(opt)}
                    className={`h-24 rounded-2xl flex flex-col items-center justify-center gap-1 shadow-md transition-all cursor-pointer ${
                      wrongKey === opt.emoji
                        ? 'bg-red-400 text-white animate-shake'
                        : 'bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white active:scale-95 border-b-4 border-orange-700'
                    }`}
                  >
                    <span className="text-4xl sm:text-5xl leading-none">{opt.emoji}</span>
                    <span className="text-xs font-bold capitalize opacity-95">{opt.name}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-2xl sm:text-3xl font-black text-green-600">
                  ✨ {currentQ.successText} ✨
                </div>
                <button
                  onClick={handleNext}
                  className="w-full py-5 rounded-2xl bg-green-500 hover:bg-green-600 text-white text-2xl font-black shadow-lg border-b-4 border-green-700 active:scale-95 transition cursor-pointer"
                >
                  {currentIndex + 1 < TOTAL_QUESTIONS ? 'Soal Berikutnya ➡️' : 'Lihat Hadiah 🎁'}
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Mode Cari yang Berbeda (Grid 2x2 Besar) */}
            <div className="grid grid-cols-2 gap-4 max-w-md mx-auto mb-6">
              {currentQ.cards.map((card) => {
                const isWinnerCard = isAnswered && card.isOdd;
                const isDimmed = isAnswered && !card.isOdd;

                return (
                  <button
                    key={card.id}
                    disabled={isAnswered}
                    onClick={() => handleOddChoice(card)}
                    className={`h-32 sm:h-36 rounded-3xl flex flex-col items-center justify-center gap-2 border-4 shadow-md transition-all cursor-pointer ${
                      isWinnerCard
                        ? 'bg-green-100 border-green-500 scale-105'
                        : isDimmed
                        ? 'bg-gray-100 border-gray-200 opacity-45 cursor-default'
                        : wrongKey === card.id
                        ? 'bg-red-100 border-red-400 animate-shake'
                        : 'bg-amber-50 hover:bg-amber-100 border-amber-300 active:scale-95'
                    }`}
                  >
                    <span className="text-6xl sm:text-7xl leading-none">{card.item.emoji}</span>
                    <span className="text-sm font-extrabold text-gray-700 capitalize">
                      {card.item.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {isAnswered && (
              <div className="space-y-4">
                <div className="text-2xl sm:text-3xl font-black text-green-600">
                  ✨ {currentQ.successText} ✨
                </div>
                <button
                  onClick={handleNext}
                  className="w-full py-5 rounded-2xl bg-green-500 hover:bg-green-600 text-white text-2xl font-black shadow-lg border-b-4 border-green-700 active:scale-95 transition cursor-pointer"
                >
                  {currentIndex + 1 < TOTAL_QUESTIONS ? 'Soal Berikutnya ➡️' : 'Lihat Hadiah 🎁'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}