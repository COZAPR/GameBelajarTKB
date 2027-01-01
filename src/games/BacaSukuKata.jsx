import { useState, useEffect, useCallback } from 'react';
import { Volume2, ArrowLeft, Star, RotateCcw, Sparkles } from 'lucide-react';
import { speak, playSfx } from '../utils/sound';

const WORDS_LEVEL_1 = [
  { word: 'APEL', syllables: ['A', 'PEL'], emoji: '🍎', distractors: ['BU', 'MA'] },
  { word: 'BOLA', syllables: ['BO', 'LA'], emoji: '⚽', distractors: ['KI', 'TU'] },
  { word: 'BUKU', syllables: ['BU', 'KU'], emoji: '📖', distractors: ['SA', 'PI'] },
  { word: 'ROTI', syllables: ['RO', 'TI'], emoji: '🍞', distractors: ['ME', 'JA'] },
  { word: 'SUSU', syllables: ['SU', 'SU'], emoji: '🥛', distractors: ['KA', 'LI'] },
  { word: 'KUDA', syllables: ['KU', 'DA'], emoji: '🐴', distractors: ['PA', 'GI'] },
  { word: 'IKAN', syllables: ['I', 'KAN'], emoji: '🐟', distractors: ['TO', 'PI'] },
  { word: 'BAJU', syllables: ['BA', 'JU'], emoji: '👕', distractors: ['RU', 'SI'] },
  { word: 'TOPI', syllables: ['TO', 'PI'], emoji: '🧢', distractors: ['LA', 'MU'] },
  { word: 'KUCING', syllables: ['KU', 'CING'], emoji: '🐱', distractors: ['BA', 'LON'] },
];

const WORDS_LEVEL_2 = [
  { word: 'SEPATU', syllables: ['SE', 'PA', 'TU'], emoji: '👟', distractors: ['RI', 'KO'] },
  { word: 'KELINCI', syllables: ['KE', 'LIN', 'CI'], emoji: '🐰', distractors: ['BA', 'MO'] },
  { word: 'PESAWAT', syllables: ['PE', 'SA', 'WAT'], emoji: '✈️', distractors: ['TU', 'GI'] },
  { word: 'SEPEDA', syllables: ['SE', 'PE', 'DA'], emoji: '🚲', distractors: ['LU', 'KA'] },
  { word: 'JERAPAH', syllables: ['JE', 'RA', 'PAH'], emoji: '🦒', distractors: ['MI', 'NO'] },
  { word: 'KERETA', syllables: ['KE', 'RE', 'TA'], emoji: '🚂', distractors: ['SU', 'BI'] },
  { word: 'PELANGI', syllables: ['PE', 'LA', 'NGI'], emoji: '🌈', distractors: ['DU', 'KO'] },
  { word: 'GURITA', syllables: ['GU', 'RI', 'TA'], emoji: '🐙', distractors: ['PA', 'NE'] },
];

const TOTAL_QUESTIONS = 5;

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

export default function BacaSukuKata({ onBack, onComplete }) {
  const [level, setLevel] = useState(1);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [filledSlots, setFilledSlots] = useState([]);
  const [options, setOptions] = useState([]);
  const [wrongId, setWrongId] = useState(null);
  const [isWordComplete, setIsWordComplete] = useState(false);
  const [roundResult, setRoundResult] = useState(null);

  const setupQuestion = useCallback((item) => {
    setFilledSlots([]);
    setIsWordComplete(false);
    setWrongId(null);

    const allChoices = [...item.syllables, ...item.distractors].map((text, idx) => ({
      id: `${idx}-${text}-${Math.random()}`,
      text,
      used: false,
    }));
    setOptions(shuffle(allChoices));
    speak(`Ayo susun kata, ${item.word.toLowerCase()}`);
  }, []);

  const startRound = useCallback(
    (selectedLevel) => {
      const bank = selectedLevel === 1 ? WORDS_LEVEL_1 : WORDS_LEVEL_2;
      const picked = shuffle(bank).slice(0, TOTAL_QUESTIONS);
      setQuestions(picked);
      setCurrentIndex(0);
      setRoundResult(null);
      setupQuestion(picked[0]);
    },
    [setupQuestion]
  );

  useEffect(() => {
    startRound(level);
  }, [level, startRound]);

  const currentItem = questions[currentIndex];
  if (!currentItem) return null;

  const handleOptionClick = (opt) => {
    if (opt.used || isWordComplete) return;

    const targetSyllable = currentItem.syllables[filledSlots.length];

    if (opt.text === targetSyllable) {
      playSfx('correct');
      const nextFilled = [...filledSlots, opt.text];
      setFilledSlots(nextFilled);
      setOptions((prev) =>
        prev.map((item) => (item.id === opt.id ? { ...item, used: true } : item))
      );

      if (nextFilled.length === currentItem.syllables.length) {
        setIsWordComplete(true);
        playSfx('win');
        speak(`Hebat! ${currentItem.word.toLowerCase()}!`);
      } else {
        speak(opt.text.toLowerCase(), 0.9);
      }
    } else {
      playSfx('wrong');
      setWrongId(opt.id);
      speak(`${opt.text.toLowerCase()}. Yuk coba yang lain`);
      setTimeout(() => setWrongId(null), 400);
    }
  };

  const handleNext = () => {
    playSfx('click');
    if (currentIndex + 1 < questions.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setupQuestion(questions[nextIdx]);
    } else {
      const reward = onComplete(TOTAL_QUESTIONS);
      setRoundResult(reward);
      playSfx('win');
      speak('Yeeey! Kamu pintar sekali! Kamu dapat bintang dan stiker baru!');
    }
  };

  if (roundResult) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-3xl shadow-xl p-8 text-center border-4 border-yellow-300">
        <div className="text-7xl mb-4 animate-bounce">🎉</div>
        <h2 className="text-3xl font-extrabold text-purple-700 mb-2">Hebat Sekali!</h2>
        <p className="text-lg text-gray-600 mb-6">Kamu berhasil membaca semua kata!</p>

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
    <div className="max-w-xl mx-auto">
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
          {[1, 2].map((lv) => (
            <button
              key={lv}
              onClick={() => {
                playSfx('click');
                setLevel(lv);
              }}
              className={`px-4 py-1.5 rounded-xl font-bold text-sm transition cursor-pointer ${
                level === lv
                  ? 'bg-pink-500 text-white shadow'
                  : 'text-gray-600 hover:bg-pink-50'
              }`}
            >
              Level {lv}
            </button>
          ))}
        </div>

        <div className="bg-white px-4 py-2 rounded-2xl shadow font-extrabold text-pink-600">
          {currentIndex + 1} / {TOTAL_QUESTIONS}
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 text-center border-4 border-pink-200">
        <div className="flex flex-col items-center mb-6">
          <button
            onClick={() => speak(currentItem.word.toLowerCase())}
            className="text-8xl sm:text-9xl hover:scale-105 transition active:scale-95 cursor-pointer mb-3"
            title="Ketuk untuk dengar suara"
          >
            {currentItem.emoji}
          </button>
          <button
            onClick={() => speak(currentItem.word.toLowerCase())}
            className="flex items-center gap-2 bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold px-5 py-2.5 rounded-full transition cursor-pointer"
          >
            <Volume2 className="w-5 h-5" /> Dengarkan Kata
          </button>
        </div>

        <div className="flex justify-center gap-3 mb-8 flex-wrap">
          {currentItem.syllables.map((_, idx) => {
            const filledText = filledSlots[idx];
            return (
              <div
                key={idx}
                className={`min-w-[82px] h-20 px-4 rounded-2xl flex items-center justify-center text-3xl font-black border-4 transition-all ${
                  filledText
                    ? 'bg-green-100 border-green-400 text-green-700 scale-105'
                    : idx === filledSlots.length
                    ? 'bg-yellow-50 border-yellow-400 border-dashed text-yellow-500'
                    : 'bg-gray-50 border-gray-200 text-gray-300'
                }`}
              >
                {filledText || '?'}
              </div>
            );
          })}
        </div>

        {!isWordComplete ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {options.map((opt) => (
              <button
                key={opt.id}
                disabled={opt.used}
                onClick={() => handleOptionClick(opt)}
                className={`h-20 rounded-2xl text-2xl sm:text-3xl font-black shadow-md transition-all cursor-pointer ${
                  opt.used
                    ? 'bg-gray-100 text-gray-300 shadow-none scale-95 cursor-default'
                    : wrongId === opt.id
                    ? 'bg-red-400 text-white animate-shake'
                    : 'bg-gradient-to-b from-pink-400 to-pink-500 hover:from-pink-500 hover:to-pink-600 text-white active:scale-95 border-b-4 border-pink-700'
                }`}
              >
                {opt.text}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-3xl font-black text-green-600 tracking-wide">
              ✨ {currentItem.word} ✨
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