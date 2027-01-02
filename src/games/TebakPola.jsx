import { useState, useEffect, useCallback } from 'react';
import {
  Volume2,
  ArrowLeft,
  ArrowRight,
  Star,
  RotateCcw,
  Award,
} from 'lucide-react';
import { speak, playSfx } from '../utils/sound';
import { shuffleArray, getSeenIds, markAsSeen } from '../utils/questionHistory';
import { LevelBadgeArt, GameSpriteArt } from '../components/StoryArt';

// 8 Kategori x 8 Benda = 64 Gambar Variasi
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
      { emoji: '🍍', name: 'nanas' },
      { emoji: '🍒', name: 'ceri' },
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
      { emoji: '🦁', name: 'singa' },
      { emoji: '🐸', name: 'katak' },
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
      { emoji: '🚀', name: 'roket' },
      { emoji: '🚁', name: 'helikopter' },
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
      { emoji: '⚡', name: 'petir' },
      { emoji: '🌍', name: 'bumi' },
      { emoji: '❄️', name: 'salju' },
    ],
  },
  {
    id: 'makanan',
    label: 'makanan',
    items: [
      { emoji: '🍞', name: 'roti' },
      { emoji: '🍩', name: 'donat' },
      { emoji: '🍰', name: 'kue' },
      { emoji: '🧀', name: 'keju' },
      { emoji: '🍕', name: 'pizza' },
      { emoji: '🍦', name: 'es krim' },
      { emoji: '🥚', name: 'telur' },
      { emoji: '🍬', name: 'permen' },
    ],
  },
  {
    id: 'sayuran',
    label: 'sayuran',
    items: [
      { emoji: '🥕', name: 'wortel' },
      { emoji: '🌽', name: 'jagung' },
      { emoji: '🍅', name: 'tomat' },
      { emoji: '🥦', name: 'brokoli' },
      { emoji: '🍄', name: 'jamur' },
      { emoji: '🌶️', name: 'cabai' },
      { emoji: '🥒', name: 'mentimun' },
      { emoji: '🍆', name: 'terong' },
    ],
  },
  {
    id: 'sekolah',
    label: 'alat sekolah',
    items: [
      { emoji: '📖', name: 'buku' },
      { emoji: '✏️', name: 'pensil' },
      { emoji: '✂️', name: 'gunting' },
      { emoji: '📏', name: 'penggaris' },
      { emoji: '🎒', name: 'tas' },
      { emoji: '🔔', name: 'lonceng' },
      { emoji: '⏰', name: 'jam' },
      { emoji: '🔑', name: 'kunci' },
    ],
  },
  {
    id: 'alam',
    label: 'benda alam',
    items: [
      { emoji: '🌸', name: 'bunga' },
      { emoji: '🌳', name: 'pohon' },
      { emoji: '🍃', name: 'daun' },
      { emoji: '🌵', name: 'kaktus' },
      { emoji: '🔥', name: 'api' },
      { emoji: '💧', name: 'air' },
      { emoji: '🪨', name: 'batu' },
      { emoji: '🐚', name: 'kerang' },
    ],
  },
];

const ALL_ITEMS = ITEM_GROUPS.flatMap((g) => g.items);
const TOTAL_QUESTIONS = 5;

function buildSequenceOptions(patternItems, answer) {
  const uniqueMap = new Map();
  uniqueMap.set(answer.emoji, answer);
  for (const item of patternItems) {
    if (!uniqueMap.has(item.emoji)) {
      uniqueMap.set(item.emoji, item);
    }
  }

  const pool = shuffleArray(ALL_ITEMS);
  for (const item of pool) {
    if (uniqueMap.size >= 4) break;
    if (!uniqueMap.has(item.emoji)) {
      uniqueMap.set(item.emoji, item);
    }
  }

  return shuffleArray(Array.from(uniqueMap.values()));
}

function makeSequenceFromItems(id, patternType, a, b, c) {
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
  } else if (patternType === 'ABB') {
    sequence = [a, b, b, a, b, b];
    missingIndex = 5;
    badge = 'Pola 1 Lalu 2';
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
  } else if (patternType === 'AABB_MID') {
    sequence = [a, a, b, b, a, a];
    missingIndex = 3;
    badge = 'Isi Tengah Berpasangan';
  } else {
    sequence = [a, b, c, a, b, c];
    missingIndex = 4;
    badge = 'Isi Bagian Tengah';
  }

  const answer = sequence[missingIndex];

  return {
    id,
    mode: 'sequence',
    badge,
    sequence,
    missingIndex,
    answer,
    promptText:
      missingIndex === sequence.length - 1
        ? 'Gambar apa selanjutnya untuk mengisi tanda tanya?'
        : 'Gambar apa yang hilang di tengah urutan ini?',
    voicePrompt:
      missingIndex === sequence.length - 1
        ? 'Perhatikan urutannya ya! Gambar apa selanjutnya untuk mengisi tanda tanya?'
        : 'Perhatikan urutannya! Gambar apa yang tepat untuk mengisi tanda tanya di tengah?',
    successText: `Pas banget! Jawabannya ${answer.name}`,
    successVoice: `Hebat! Gambar yang tepat adalah ${answer.name}!`,
  };
}

function createStaticDecks() {
  const n = ALL_ITEMS.length;
  const level1 = [];
  const level2 = [];

  for (let i = 0; i < 18; i++) {
    const a = ALL_ITEMS[(i * 3) % n];
    const b = ALL_ITEMS[(i * 3 + 11) % n];
    level1.push(makeSequenceFromItems(`l1_abab_${i}`, 'ABAB', a, b, null));
  }
  for (let i = 0; i < 14; i++) {
    const a = ALL_ITEMS[(i * 4 + 5) % n];
    const b = ALL_ITEMS[(i * 4 + 22) % n];
    level1.push(makeSequenceFromItems(`l1_aabb_${i}`, 'AABB', a, b, null));
  }
  for (let i = 0; i < 12; i++) {
    const a = ALL_ITEMS[(i * 5 + 2) % n];
    const b = ALL_ITEMS[(i * 5 + 29) % n];
    level1.push(makeSequenceFromItems(`l1_abb_${i}`, 'ABB', a, b, null));
  }
  for (let i = 0; i < 16; i++) {
    const common = ALL_ITEMS[(i * 4 + 1) % n];
    const odd = ALL_ITEMS[(i * 4 + 35) % n];
    level1.push({
      id: `l1_odd_${i}`,
      mode: 'odd',
      badge: 'Cari yang Berbeda',
      baseCards: [
        { id: 'c1', item: common, isOdd: false },
        { id: 'c2', item: common, isOdd: false },
        { id: 'c3', item: common, isOdd: false },
        { id: 'odd', item: odd, isOdd: true },
      ],
      answer: odd,
      promptText: 'Mana satu gambar yang berbeda sendiri?',
      voicePrompt: 'Ayo lihat baik-baik! Mana satu gambar yang berbeda sendiri?',
      successText: `Ketemu! ${odd.name} berbeda sendiri`,
      successVoice: `Pintar! ${odd.name} berbeda sendiri!`,
    });
  }

  for (let i = 0; i < 12; i++) {
    const a = ALL_ITEMS[(i * 5) % n];
    const b = ALL_ITEMS[(i * 5 + 17) % n];
    const c = ALL_ITEMS[(i * 5 + 37) % n];
    level2.push(makeSequenceFromItems(`l2_abc_${i}`, 'ABC', a, b, c));
  }
  for (let i = 0; i < 10; i++) {
    const a = ALL_ITEMS[(i * 6 + 3) % n];
    const b = ALL_ITEMS[(i * 6 + 25) % n];
    level2.push(makeSequenceFromItems(`l2_aab_${i}`, 'AAB', a, b, null));
  }
  for (let i = 0; i < 8; i++) {
    const a = ALL_ITEMS[(i * 7 + 4) % n];
    const b = ALL_ITEMS[(i * 7 + 31) % n];
    level2.push(makeSequenceFromItems(`l2_ababmid_${i}`, 'ABAB_MID', a, b, null));
  }
  for (let i = 0; i < 8; i++) {
    const a = ALL_ITEMS[(i * 7 + 9) % n];
    const b = ALL_ITEMS[(i * 7 + 23) % n];
    const c = ALL_ITEMS[(i * 7 + 45) % n];
    level2.push(makeSequenceFromItems(`l2_abcmid_${i}`, 'ABC_MID', a, b, c));
  }
  for (let i = 0; i < 6; i++) {
    const a = ALL_ITEMS[(i * 9 + 6) % n];
    const b = ALL_ITEMS[(i * 9 + 28) % n];
    level2.push(makeSequenceFromItems(`l2_aabbmid_${i}`, 'AABB_MID', a, b, null));
  }
  ITEM_GROUPS.forEach((mainGroup, gIdx) => {
    for (let variant = 0; variant < 2; variant++) {
      const otherGroup = ITEM_GROUPS[(gIdx + 2 + variant * 3) % ITEM_GROUPS.length];
      const offset = variant * 3;
      const m1 = mainGroup.items[offset % mainGroup.items.length];
      const m2 = mainGroup.items[(offset + 1) % mainGroup.items.length];
      const m3 = mainGroup.items[(offset + 2) % mainGroup.items.length];
      const oddItem = otherGroup.items[(gIdx + variant * 4) % otherGroup.items.length];

      level2.push({
        id: `l2_cat_${gIdx}_${variant}`,
        mode: 'odd',
        badge: 'Beda Kelompok',
        baseCards: [
          { id: 'm1', item: m1, isOdd: false },
          { id: 'm2', item: m2, isOdd: false },
          { id: 'm3', item: m3, isOdd: false },
          { id: 'odd', item: oddItem, isOdd: true },
        ],
        answer: oddItem,
        promptText: `Mana satu gambar yang bukan ${mainGroup.label}?`,
        voicePrompt: `Ayo cari! Mana satu gambar yang bukan ${mainGroup.label}?`,
        successText: `Ketemu! ${oddItem.name} bukan ${mainGroup.label}`,
        successVoice: `Benar sekali! Itu ${oddItem.name}. Bukan ${mainGroup.label}!`,
      });
    }
  });

  return { 1: level1, 2: level2 };
}

const DECKS_BY_LEVEL = createStaticDecks();

function buildRound(level) {
  const deckKey = `pola_lv${level}`;
  const fullDeck = DECKS_BY_LEVEL[level];
  const seenSet = new Set(getSeenIds(deckKey));

  const unseenSeq = shuffleArray(
    fullDeck.filter((q) => q.mode === 'sequence' && !seenSet.has(q.id))
  );
  const unseenOdd = shuffleArray(
    fullDeck.filter((q) => q.mode === 'odd' && !seenSet.has(q.id))
  );

  const targetOdd = Math.random() > 0.4 ? 2 : 1;
  const targetSeq = TOTAL_QUESTIONS - targetOdd;

  let picked = [
    ...unseenSeq.slice(0, targetSeq),
    ...unseenOdd.slice(0, targetOdd),
  ];

  if (picked.length < TOTAL_QUESTIONS) {
    const pickedIds = new Set(picked.map((q) => q.id));
    const remainingUnseen = shuffleArray(
      [...unseenSeq, ...unseenOdd].filter((q) => !pickedIds.has(q.id))
    );
    picked = [...picked, ...remainingUnseen.slice(0, TOTAL_QUESTIONS - picked.length)];
  }

  if (picked.length < TOTAL_QUESTIONS) {
    const pickedIds = new Set(picked.map((q) => q.id));
    const fallback = shuffleArray(fullDeck.filter((q) => !pickedIds.has(q.id)));
    picked = [...picked, ...fallback.slice(0, TOTAL_QUESTIONS - picked.length)];
  }

  return shuffleArray(picked).map((q) => {
    if (q.mode === 'sequence') {
      return {
        ...q,
        options: buildSequenceOptions(q.sequence, q.answer),
      };
    }
    return {
      ...q,
      cards: shuffleArray(q.baseCards),
    };
  });
}

export default function TebakPola({
  initialLevel = 1,
  onBack,
  onChangeLevel,
  onComplete,
}) {
  const level = initialLevel;
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [wrongKey, setWrongKey] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [roundResult, setRoundResult] = useState(null);
  const [seenCount, setSeenCount] = useState(0);

  const deckKey = `pola_lv${level}`;
  const totalPoolSize = DECKS_BY_LEVEL[level].length;

  const startRound = useCallback((selectedLevel) => {
    const picked = buildRound(selectedLevel);
    setQuestions(picked);
    setCurrentIndex(0);
    setWrongKey(null);
    setIsAnswered(false);
    setRoundResult(null);
    setSeenCount(getSeenIds(`pola_lv${selectedLevel}`).length);
    speak(picked[0].voicePrompt);
  }, []);

  useEffect(() => {
    startRound(level);
  }, [level, startRound]);

  const currentQ = questions[currentIndex];
  if (!currentQ) return null;

  const handleTapPatternItem = (item) => {
    playSfx('click');
    speak(item.name, 0.96);
  };

  const handleSequenceChoice = (opt) => {
    if (isAnswered) return;

    if (opt.emoji === currentQ.answer.emoji) {
      setIsAnswered(true);
      const updatedSeen = markAsSeen(deckKey, currentQ.id, totalPoolSize);
      setSeenCount(updatedSeen.length);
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
      const updatedSeen = markAsSeen(deckKey, currentQ.id, totalPoolSize);
      setSeenCount(updatedSeen.length);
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
      <div className="max-w-lg mx-auto craft-surface rounded-[32px] p-7 sm:p-8 text-center border-2">
        <GameSpriteArt
          type="trophy"
          className="w-24 h-24 mx-auto mb-3 animate-storybook-breathe"
        />
        <h2 className="text-3xl font-bold text-[#3D332C] mb-2">Detektif Pola!</h2>
        <p className="text-base sm:text-lg text-[#786A5E] font-semibold mb-6">
          Matamu teliti banget, semua pola berhasil ditebak.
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

        <div className="craft-surface px-4 py-2 rounded-2xl border-2 font-black text-[#9D6B14]">
          {currentIndex + 1} / {TOTAL_QUESTIONS}
        </div>
      </div>

      <div className="craft-surface rounded-[32px] p-5 sm:p-8 text-center border-2">
        <div className="flex items-center justify-between gap-2 mb-4">
          <span className="bg-[#FCF5E3] text-[#9D6B14] border border-[#EBD28C] text-xs font-extrabold px-3.5 py-1 rounded-full">
            {currentQ.badge}
          </span>
          <span className="text-xs font-bold bg-[#F6EFE2] text-[#786A5E] px-3 py-1 rounded-full border border-[#E5D7BF]">
            Pola selesai: {seenCount}/{totalPoolSize}
          </span>
        </div>

        <div className="flex justify-center mb-4">
          <button
            type="button"
            onClick={() => speak(currentQ.voicePrompt)}
            className="flex items-center gap-2 bg-[#E6F1F8] hover:bg-[#D7E8F4] text-[#31689B] border-2 border-[#BCD6E8] font-bold px-4 py-1.5 rounded-full transition active:scale-95 cursor-pointer text-xs sm:text-sm"
          >
            <Volume2 className="w-4 h-4" /> Dengarkan Soal
          </button>
        </div>

        <h3 className="text-xl sm:text-2xl font-bold text-[#3D332C] mb-6">
          {currentQ.promptText}
        </h3>

        {currentQ.mode === 'sequence' ? (
          <>
            <div className="bg-[#FAF3E3] border-2 border-[#E8D9BE] rounded-2xl p-4 mb-3 flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
              {currentQ.sequence.map((item, idx) => {
                const isMissing = idx === currentQ.missingIndex;
                if (isMissing) {
                  return (
                    <div
                      key={idx}
                      className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center border-3 transition-all ${
                        isAnswered
                          ? 'bg-[#E7F4EA] border-[#67AE7A] scale-110'
                          : 'bg-[#FDF6E2] border-[#E5A93B] border-dashed'
                      }`}
                    >
                      {isAnswered ? (
                        <span className="text-4xl sm:text-5xl">{currentQ.answer.emoji}</span>
                      ) : (
                        <span className="text-3xl sm:text-4xl font-black text-[#BC821F]">?</span>
                      )}
                    </div>
                  );
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleTapPatternItem(item)}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#FFFDF8] border-2 border-[#E5D7BF] shadow-xs flex items-center justify-center text-4xl sm:text-5xl hover:scale-105 active:scale-95 transition cursor-pointer"
                    title={`Ketuk untuk dengar: ${item.name}`}
                  >
                    {item.emoji}
                  </button>
                );
              })}
            </div>

            <p className="text-xs sm:text-sm text-[#786A5E] font-semibold mb-6">
              Ketuk gambar di atas untuk mendengar urutannya satu per satu.
            </p>

            {!isAnswered ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {currentQ.options.map((opt) => (
                  <button
                    key={opt.emoji}
                    type="button"
                    onClick={() => handleSequenceChoice(opt)}
                    className={`h-24 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                      wrongKey === opt.emoji
                        ? 'bg-[#D95D48] text-white animate-shake border-b-4 border-[#A63D2B]'
                        : 'bg-[#E5A93B] hover:bg-[#D79B2D] text-white active:translate-y-0.5 active:border-b-2 border-b-[5px] border-[#BC821F] shadow-sm'
                    }`}
                  >
                    <span className="text-4xl sm:text-5xl leading-none">{opt.emoji}</span>
                    <span className="text-xs font-extrabold capitalize opacity-95">{opt.name}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="inline-block bg-[#E7F4EA] border-2 border-[#B6DABF] text-[#2F6A40] px-6 py-2 rounded-2xl text-xl sm:text-2xl font-black">
                  {currentQ.successText}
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
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 max-w-md mx-auto mb-6">
              {currentQ.cards.map((card) => {
                const isWinnerCard = isAnswered && card.isOdd;
                const isDimmed = isAnswered && !card.isOdd;

                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleOddChoice(card)}
                    className={`h-32 sm:h-36 rounded-3xl flex flex-col items-center justify-center gap-2 border-3 transition-all cursor-pointer ${
                      isWinnerCard
                        ? 'bg-[#E7F4EA] border-[#67AE7A] scale-105'
                        : isDimmed
                        ? 'bg-[#F3ECE0] border-[#E4D8C3] opacity-45 cursor-default'
                        : wrongKey === card.id
                        ? 'bg-[#FCECE8] border-[#D95D48] animate-shake'
                        : 'bg-[#FAF3E3] hover:bg-[#F5E8C7] border-[#E5D2AA] active:scale-95 shadow-xs'
                    }`}
                  >
                    <span className="text-6xl sm:text-7xl leading-none">{card.item.emoji}</span>
                    <span className="text-sm font-extrabold text-[#4A3F35] capitalize">
                      {card.item.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {isAnswered && (
              <div className="space-y-4">
                <div className="inline-block bg-[#E7F4EA] border-2 border-[#B6DABF] text-[#2F6A40] px-6 py-2 rounded-2xl text-xl sm:text-2xl font-black">
                  {currentQ.successText}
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
          </>
        )}
      </div>
    </div>
  );
}