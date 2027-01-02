import { useState, useEffect, useCallback } from 'react';
import { Volume2, ArrowLeft, Star, RotateCcw, Sparkles } from 'lucide-react';
import { speak, playSfx } from '../utils/sound';
import {
  shuffleArray,
  pickUnseenItems,
  markAsSeen,
  getSeenIds,
} from '../utils/questionHistory';

// 60 Kata Level 1 (2 Suku Kata — 12 Ronde Penuh Tanpa Ulang)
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
  { word: 'SAPI', syllables: ['SA', 'PI'], emoji: '🐄', distractors: ['BO', 'LA'] },
  { word: 'AYAM', syllables: ['A', 'YAM'], emoji: '🐔', distractors: ['KU', 'DA'] },
  { word: 'BEBEK', syllables: ['BE', 'BEK'], emoji: '🦆', distractors: ['RO', 'TI'] },
  { word: 'GAJAH', syllables: ['GA', 'JAH'], emoji: '🐘', distractors: ['MA', 'TA'] },
  { word: 'SINGA', syllables: ['SI', 'NGA'], emoji: '🦁', distractors: ['BU', 'KU'] },
  { word: 'RUSA', syllables: ['RU', 'SA'], emoji: '🦌', distractors: ['TO', 'PI'] },
  { word: 'PANDA', syllables: ['PAN', 'DA'], emoji: '🐼', distractors: ['SU', 'MI'] },
  { word: 'ZEBRA', syllables: ['ZEB', 'RA'], emoji: '🦓', distractors: ['KO', 'LI'] },
  { word: 'KATAK', syllables: ['KA', 'TAK'], emoji: '🐸', distractors: ['BI', 'RU'] },
  { word: 'ULAR', syllables: ['U', 'LAR'], emoji: '🐍', distractors: ['ME', 'JA'] },
  { word: 'SEMUT', syllables: ['SE', 'MUT'], emoji: '🐜', distractors: ['PA', 'DI'] },
  { word: 'LEBAH', syllables: ['LE', 'BAH'], emoji: '🐝', distractors: ['KU', 'CI'] },
  { word: 'PAUS', syllables: ['PA', 'US'], emoji: '🐳', distractors: ['BO', 'LA'] },
  { word: 'HIU', syllables: ['HI', 'U'], emoji: '🦈', distractors: ['SA', 'TU'] },
  { word: 'MONYET', syllables: ['MO', 'NYET'], emoji: '🐒', distractors: ['KA', 'KI'] },
  { word: 'DOMBA', syllables: ['DOM', 'BA'], emoji: '🐑', distractors: ['TI', 'GA'] },
  { word: 'BURUNG', syllables: ['BU', 'RUNG'], emoji: '🐦', distractors: ['MA', 'NA'] },
  { word: 'PISANG', syllables: ['PI', 'SANG'], emoji: '🍌', distractors: ['RO', 'DA'] },
  { word: 'JERUK', syllables: ['JE', 'RUK'], emoji: '🍊', distractors: ['BA', 'TU'] },
  { word: 'ANGGUR', syllables: ['ANG', 'GUR'], emoji: '🍇', distractors: ['SU', 'KA'] },
  { word: 'MANGGA', syllables: ['MANG', 'GA'], emoji: '🥭', distractors: ['TE', 'LI'] },
  { word: 'NANAS', syllables: ['NA', 'NAS'], emoji: '🍍', distractors: ['KO', 'PI'] },
  { word: 'MELON', syllables: ['ME', 'LON'], emoji: '🍈', distractors: ['SA', 'PI'] },
  { word: 'CERI', syllables: ['CE', 'RI'], emoji: '🍒', distractors: ['BU', 'KU'] },
  { word: 'JAGUNG', syllables: ['JA', 'GUNG'], emoji: '🌽', distractors: ['TO', 'KO'] },
  { word: 'WORTEL', syllables: ['WOR', 'TEL'], emoji: '🥕', distractors: ['BA', 'JU'] },
  { word: 'TOMAT', syllables: ['TO', 'MAT'], emoji: '🍅', distractors: ['LA', 'GI'] },
  { word: 'CABAI', syllables: ['CA', 'BAI'], emoji: '🌶️', distractors: ['RU', 'MA'] },
  { word: 'JAMUR', syllables: ['JA', 'MUR'], emoji: '🍄', distractors: ['PI', 'TA'] },
  { word: 'NASI', syllables: ['NA', 'SI'], emoji: '🍚', distractors: ['BO', 'LU'] },
  { word: 'TELUR', syllables: ['TE', 'LUR'], emoji: '🥚', distractors: ['KA', 'YA'] },
  { word: 'KEJU', syllables: ['KE', 'JU'], emoji: '🧀', distractors: ['MA', 'DU'] },
  { word: 'MADU', syllables: ['MA', 'DU'], emoji: '🍯', distractors: ['SO', 'TO'] },
  { word: 'DONAT', syllables: ['DO', 'NAT'], emoji: '🍩', distractors: ['RI', 'BU'] },
  { word: 'KOPI', syllables: ['KO', 'PI'], emoji: '☕', distractors: ['LA', 'MA'] },
  { word: 'MOBIL', syllables: ['MO', 'BIL'], emoji: '🚗', distractors: ['KA', 'PA'] },
  { word: 'KAPAL', syllables: ['KA', 'PAL'], emoji: '⛵', distractors: ['TU', 'LI'] },
  { word: 'ROKET', syllables: ['RO', 'KET'], emoji: '🚀', distractors: ['SI', 'PA'] },
  { word: 'RUMAH', syllables: ['RU', 'MAH'], emoji: '🏠', distractors: ['BE', 'LA'] },
  { word: 'KURSI', syllables: ['KUR', 'SI'], emoji: '🪑', distractors: ['ME', 'JA'] },
  { word: 'PINTU', syllables: ['PIN', 'TU'], emoji: '🚪', distractors: ['BA', 'WA'] },
  { word: 'LAMPU', syllables: ['LAM', 'PU'], emoji: '💡', distractors: ['KO', 'TA'] },
  { word: 'KUNCI', syllables: ['KUN', 'CI'], emoji: '🔑', distractors: ['SA', 'PA'] },
  { word: 'BUNGA', syllables: ['BU', 'NGA'], emoji: '🌸', distractors: ['DA', 'UN'] },
  { word: 'BULAN', syllables: ['BU', 'LAN'], emoji: '🌙', distractors: ['A', 'WAN'] },
  { word: 'BINTANG', syllables: ['BIN', 'TANG'], emoji: '⭐', distractors: ['RA', 'JA'] },
  { word: 'AWAN', syllables: ['A', 'WAN'], emoji: '☁️', distractors: ['HU', 'JAN'] },
  { word: 'PAYUNG', syllables: ['PA', 'YUNG'], emoji: '☂️', distractors: ['TO', 'PI'] },
  { word: 'BALON', syllables: ['BA', 'LON'], emoji: '🎈', distractors: ['KU', 'DA'] },
  { word: 'PENSIL', syllables: ['PEN', 'SIL'], emoji: '✏️', distractors: ['BU', 'KU'] },
];

// 60 Kata Level 2 (3 Suku Kata — 12 Ronde Penuh Tanpa Ulang)
const WORDS_LEVEL_2 = [
  { word: 'SEPATU', syllables: ['SE', 'PA', 'TU'], emoji: '👟', distractors: ['RI', 'KO'] },
  { word: 'KELINCI', syllables: ['KE', 'LIN', 'CI'], emoji: '🐰', distractors: ['BA', 'MO'] },
  { word: 'PESAWAT', syllables: ['PE', 'SA', 'WAT'], emoji: '✈️', distractors: ['TU', 'GI'] },
  { word: 'SEPEDA', syllables: ['SE', 'PE', 'DA'], emoji: '🚲', distractors: ['LU', 'KA'] },
  { word: 'JERAPAH', syllables: ['JE', 'RA', 'PAH'], emoji: '🦒', distractors: ['MI', 'NO'] },
  { word: 'KERETA', syllables: ['KE', 'RE', 'TA'], emoji: '🚂', distractors: ['SU', 'BI'] },
  { word: 'PELANGI', syllables: ['PE', 'LA', 'NGI'], emoji: '🌈', distractors: ['DU', 'KO'] },
  { word: 'GURITA', syllables: ['GU', 'RI', 'TA'], emoji: '🐙', distractors: ['PA', 'NE'] },
  { word: 'SEMANGKA', syllables: ['SE', 'MANG', 'KA'], emoji: '🍉', distractors: ['BU', 'LO'] },
  { word: 'ALPUKAT', syllables: ['AL', 'PU', 'KAT'], emoji: '🥑', distractors: ['ME', 'RI'] },
  { word: 'KELAPA', syllables: ['KE', 'LA', 'PA'], emoji: '🥥', distractors: ['BU', 'TI'] },
  { word: 'BROKOLI', syllables: ['BRO', 'KO', 'LI'], emoji: '🥦', distractors: ['SA', 'TU'] },
  { word: 'MENTIMUN', syllables: ['MEN', 'TI', 'MUN'], emoji: '🥒', distractors: ['BA', 'RU'] },
  { word: 'STROBERI', syllables: ['STRO', 'BE', 'RI'], emoji: '🍓', distractors: ['MA', 'NU'] },
  { word: 'PAPRIKA', syllables: ['PA', 'PRI', 'KA'], emoji: '🫑', distractors: ['LO', 'MI'] },
  { word: 'COKELAT', syllables: ['CO', 'KE', 'LAT'], emoji: '🍫', distractors: ['SI', 'PA'] },
  { word: 'HAMBURGER', syllables: ['HAM', 'BUR', 'GER'], emoji: '🍔', distractors: ['TO', 'LA'] },
  { word: 'SPAGETI', syllables: ['SPA', 'GE', 'TI'], emoji: '🍝', distractors: ['RU', 'KA'] },
  { word: 'KEPITING', syllables: ['KE', 'PI', 'TING'], emoji: '🦀', distractors: ['MA', 'SO'] },
  { word: 'HARIMAU', syllables: ['HA', 'RI', 'MAU'], emoji: '🐯', distractors: ['BO', 'TE'] },
  { word: 'BERUANG', syllables: ['BE', 'RU', 'ANG'], emoji: '🐻', distractors: ['KA', 'LI'] },
  { word: 'BUAYA', syllables: ['BU', 'A', 'YA'], emoji: '🐊', distractors: ['TE', 'NI'] },
  { word: 'KOALA', syllables: ['KO', 'A', 'LA'], emoji: '🐨', distractors: ['MI', 'SU'] },
  { word: 'KANGURU', syllables: ['KA', 'NGU', 'RU'], emoji: '🦘', distractors: ['PE', 'TI'] },
  { word: 'GORILA', syllables: ['GO', 'RI', 'LA'], emoji: '🦍', distractors: ['BA', 'MU'] },
  { word: 'MERPATI', syllables: ['MER', 'PA', 'TI'], emoji: '🕊️', distractors: ['SU', 'LO'] },
  { word: 'BELALANG', syllables: ['BE', 'LA', 'LANG'], emoji: '🦗', distractors: ['KU', 'PI'] },
  { word: 'FLAMINGO', syllables: ['FLA', 'MI', 'NGO'], emoji: '🦩', distractors: ['TA', 'RU'] },
  { word: 'PERAHU', syllables: ['PE', 'RA', 'HU'], emoji: '🛶', distractors: ['KO', 'SI'] },
  { word: 'AMBULANS', syllables: ['AM', 'BU', 'LANS'], emoji: '🚑', distractors: ['TE', 'KI'] },
  { word: 'PARASUT', syllables: ['PA', 'RA', 'SUT'], emoji: '🪂', distractors: ['MO', 'LE'] },
  { word: 'ISTANA', syllables: ['IS', 'TA', 'NA'], emoji: '🏰', distractors: ['BU', 'RO'] },
  { word: 'SEKOLAH', syllables: ['SE', 'KO', 'LAH'], emoji: '🏫', distractors: ['MI', 'PA'] },
  { word: 'MENARA', syllables: ['ME', 'NA', 'RA'], emoji: '🗼', distractors: ['KU', 'TI'] },
  { word: 'BENDERA', syllables: ['BEN', 'DE', 'RA'], emoji: '🚩', distractors: ['SU', 'PA'] },
  { word: 'KAMERA', syllables: ['KA', 'ME', 'RA'], emoji: '📷', distractors: ['TO', 'LI'] },
  { word: 'TELEPON', syllables: ['TE', 'LE', 'PON'], emoji: '☎️', distractors: ['BA', 'SU'] },
  { word: 'KOMPUTER', syllables: ['KOM', 'PU', 'TER'], emoji: '💻', distractors: ['MA', 'NI'] },
  { word: 'RADIO', syllables: ['RA', 'DI', 'O'], emoji: '📻', distractors: ['KE', 'TU'] },
  { word: 'BATERAI', syllables: ['BA', 'TE', 'RAI'], emoji: '🔋', distractors: ['LO', 'MI'] },
  { word: 'MAHKOTA', syllables: ['MAH', 'KO', 'TA'], emoji: '👑', distractors: ['RU', 'SI'] },
  { word: 'CELANA', syllables: ['CE', 'LA', 'NA'], emoji: '👖', distractors: ['PO', 'KU'] },
  { word: 'KEMEJA', syllables: ['KE', 'ME', 'JA'], emoji: '👔', distractors: ['SA', 'TU'] },
  { word: 'PIALA', syllables: ['PI', 'A', 'LA'], emoji: '🏆', distractors: ['BO', 'RE'] },
  { word: 'MEDALI', syllables: ['ME', 'DA', 'LI'], emoji: '🏅', distractors: ['KU', 'PA'] },
  { word: 'BIOLA', syllables: ['BI', 'O', 'LA'], emoji: '🎻', distractors: ['TE', 'NU'] },
  { word: 'PIANO', syllables: ['PI', 'A', 'NO'], emoji: '🎹', distractors: ['SA', 'RE'] },
  { word: 'TEROMPET', syllables: ['TE', 'ROM', 'PET'], emoji: '🎺', distractors: ['KA', 'LU'] },
  { word: 'PERMATA', syllables: ['PER', 'MA', 'TA'], emoji: '💎', distractors: ['BU', 'NI'] },
  { word: 'BONEKA', syllables: ['BO', 'NE', 'KA'], emoji: '🧸', distractors: ['LI', 'SU'] },
  { word: 'JENDELA', syllables: ['JEN', 'DE', 'LA'], emoji: '🪟', distractors: ['KO', 'PA'] },
  { word: 'KERANJANG', syllables: ['KE', 'RAN', 'JANG'], emoji: '🧺', distractors: ['MI', 'TU'] },
  { word: 'PENGGARIS', syllables: ['PENG', 'GA', 'RIS'], emoji: '📏', distractors: ['BA', 'LO'] },
  { word: 'KALENDER', syllables: ['KA', 'LEN', 'DER'], emoji: '📅', distractors: ['SU', 'PI'] },
  { word: 'TELESKOP', syllables: ['TE', 'LES', 'KOP'], emoji: '🔭', distractors: ['MA', 'RI'] },
  { word: 'POLISI', syllables: ['PO', 'LI', 'SI'], emoji: '👮', distractors: ['BA', 'TA'] },
  { word: 'PETANI', syllables: ['PE', 'TA', 'NI'], emoji: '🧑‍🌾', distractors: ['KO', 'MU'] },
  { word: 'PELUKIS', syllables: ['PE', 'LU', 'KIS'], emoji: '🧑‍🎨', distractors: ['RA', 'TO'] },
  { word: 'ASTRONOT', syllables: ['AS', 'TRO', 'NOT'], emoji: '🧑‍🚀', distractors: ['MI', 'KA'] },
  { word: 'PENYANYI', syllables: ['PE', 'NYA', 'NYI'], emoji: '🧑‍🎤', distractors: ['BO', 'LA'] },
];

const TOTAL_QUESTIONS = 5;

export default function BacaSukuKata({
  initialLevel = 1,
  onBack,
  onChangeLevel,
  onComplete,
}) {
  const level = initialLevel;
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [filledSlots, setFilledSlots] = useState([]);
  const [options, setOptions] = useState([]);
  const [wrongId, setWrongId] = useState(null);
  const [isWordComplete, setIsWordComplete] = useState(false);
  const [roundResult, setRoundResult] = useState(null);
  const [seenCount, setSeenCount] = useState(0);

  const deckKey = `baca_lv${level}`;
  const currentBank = level === 1 ? WORDS_LEVEL_1 : WORDS_LEVEL_2;

  const setupQuestion = useCallback((item) => {
    setFilledSlots([]);
    setIsWordComplete(false);
    setWrongId(null);

    const allChoices = [...item.syllables, ...item.distractors].map((text, idx) => ({
      id: `${idx}-${text}-${Math.random()}`,
      text,
      used: false,
    }));
    setOptions(shuffleArray(allChoices));
    speak(`Ayo susun kata, ${item.word.toLowerCase()}`);
  }, []);

  const startRound = useCallback(
    (selectedLevel) => {
      const bank = selectedLevel === 1 ? WORDS_LEVEL_1 : WORDS_LEVEL_2;
      const key = `baca_lv${selectedLevel}`;
      const picked = pickUnseenItems(key, bank, TOTAL_QUESTIONS, (item) => item.word);
      setQuestions(picked);
      setCurrentIndex(0);
      setRoundResult(null);
      setSeenCount(getSeenIds(key).length);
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
        const updatedSeen = markAsSeen(deckKey, currentItem.word, currentBank.length);
        setSeenCount(updatedSeen.length);
        playSfx('win');
        speak(`Hebat! ${currentItem.word.toLowerCase()}!`);
      } else {
        speak(opt.text.toLowerCase(), 0.96);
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

        <div className="flex flex-wrap gap-3 justify-center">
          <button
            onClick={onBack}
            className="px-5 py-3.5 rounded-2xl bg-gray-200 hover:bg-gray-300 font-bold text-gray-700 text-base cursor-pointer"
          >
            Menu Utama
          </button>
          {onChangeLevel && (
            <button
              onClick={onChangeLevel}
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

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center justify-between gap-2 mb-4">
        <button
          onClick={() => {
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
          onClick={() => onChangeLevel?.()}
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

        <div className="bg-white px-4 py-2 rounded-2xl shadow font-extrabold text-pink-600">
          {currentIndex + 1} / {TOTAL_QUESTIONS}
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 text-center border-4 border-pink-200">
        <div className="flex justify-end mb-2">
          <span className="text-xs font-bold bg-pink-50 text-pink-600 px-3 py-1 rounded-full border border-pink-200">
            Kata selesai: {seenCount}/{currentBank.length}
          </span>
        </div>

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