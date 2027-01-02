import { useState, useEffect, useCallback } from 'react';
import {
  Volume2,
  VolumeX,
  Music,
  SlidersHorizontal,
  Star,
  Award,
  X,
  Cloud,
  CloudOff,
  UserCircle2,
  LogOut,
  Sparkles,
  Play,
  CheckCircle2,
  Mic,
  Shuffle,
  Palette,
  ArrowLeft,
} from 'lucide-react';
import {
  BGM_TRACKS,
  getAudioSettings,
  updateAudioSettings,
  selectBgmTrack,
  enableAutoRandomBgm,
  subscribeAudioSettings,
  ensureBgmStarted,
  initAutoPauseAudio,
  initVoiceManifest,
  getAvailableVoices,
  stopCurrentSpeech,
  playSfx,
  speak,
} from './utils/sound';
import { isFirebaseReady } from './utils/firebase';
import {
  AVATAR_OPTIONS,
  ALL_STICKERS,
  getSavedProfile,
  saveActiveProfile,
  loadCachedProgress,
  loginOrCreateProfile,
  subscribeProgress,
  addReward,
  saveStickerBoard,
} from './utils/storage';
import {
  setHistoryProfile,
  applyCloudHistory,
} from './utils/questionHistory';
import PapanStiker from './components/PapanStiker';
import BacaSukuKata from './games/BacaSukuKata';
import HitungSeru from './games/HitungSeru';
import TebakPola from './games/TebakPola';
import JalurLogika from './games/JalurLogika';
import TangkapBalon from './games/TangkapBalon';
import LatihanMenulis from './games/LatihanMenulis';

const GAME_MODULES = [
  {
    id: 'baca',
    title: 'Baca Suku Kata',
    desc: 'Susun suku kata jadi kata bergambar',
    emoji: '📖',
    badge: 'Membaca',
    color: 'from-pink-400 via-rose-400 to-rose-500 border-rose-700',
    ready: true,
    levels: {
      1: {
        subtitle: '2 Suku Kata',
        detail: 'Kata sederhana seperti apel, bola, buku, dan roti',
      },
      2: {
        subtitle: '3 Suku Kata',
        detail: 'Kata lebih panjang seperti sepatu, kelinci, dan pesawat',
      },
    },
  },
  {
    id: 'hitung',
    title: 'Hitung Seru',
    desc: 'Tambah & kurang gambar 1–20',
    emoji: '🧮',
    badge: 'Berhitung',
    color: 'from-sky-400 via-blue-400 to-blue-500 border-blue-700',
    ready: true,
    levels: {
      1: {
        subtitle: 'Angka 1 – 10',
        detail: 'Penjumlahan & pengurangan dasar dengan bantuan gambar',
      },
      2: {
        subtitle: 'Angka 1 – 20',
        detail: 'Hitungan angka lebih besar untuk tantangan ekstra',
      },
    },
  },
  {
    id: 'pola',
    title: 'Tebak Pola',
    desc: 'Lanjutkan urutan gambar & logika',
    emoji: '🧩',
    badge: 'Pola & Fokus',
    color: 'from-amber-400 via-orange-400 to-orange-500 border-orange-700',
    ready: true,
    levels: {
      1: {
        subtitle: 'Pola Dasar',
        detail: 'Pola selang-seling, berpasangan & cari 1 gambar beda',
      },
      2: {
        subtitle: 'Pola Lanjutan',
        detail: 'Pola 3 gambar, isi bagian tengah & beda kelompok',
      },
    },
  },
  {
    id: 'logika',
    title: 'Jalur Logika',
    desc: 'Arahkan kelinci ke wortel',
    emoji: '🐰',
    badge: 'Pre-Coding',
    color: 'from-emerald-400 via-green-400 to-green-500 border-green-700',
    ready: true,
    levels: {
      1: {
        subtitle: 'Papan 4 × 4',
        detail: 'Jalur pendek dengan sedikit rintangan untuk pemula',
      },
      2: {
        subtitle: 'Papan 5 × 5',
        detail: 'Papan lebih luas dengan jalur berbelok & lebih seru',
      },
    },
  },
  {
    id: 'motorik',
    title: 'Tangkap Balon',
    desc: 'Cari huruf, angka & suku kata',
    emoji: '🎈',
    badge: 'Motorik',
    color: 'from-violet-400 via-purple-400 to-purple-500 border-purple-700',
    ready: true,
    levels: {
      1: {
        subtitle: 'Gerakan Santai',
        detail: 'Huruf besar A–Z, angka 1–20 & suku kata dasar',
      },
      2: {
        subtitle: 'Gerakan Cepat',
        detail: 'Huruf kecil a–z, angka 11–30 & balon lebih cepat',
      },
    },
  },
  {
    id: 'tulis',
    title: 'Latihan Menulis',
    desc: 'Tebalkan huruf A–Z & angka 1–20',
    emoji: '✏️',
    badge: 'Menulis',
    color: 'from-teal-400 via-cyan-400 to-cyan-500 border-cyan-700',
    ready: true,
    levels: {
      1: {
        subtitle: 'Huruf Besar & 1–10',
        detail: 'Menebalkan huruf kapital A–Z dan angka 1 sampai 10',
      },
      2: {
        subtitle: 'Huruf Kecil & 11–20',
        detail: 'Menebalkan huruf kecil a–z dan angka 11 sampai 20',
      },
    },
  },
];

const MASCOT_CHEERS = [
  'Halo teman pintar! Ayo kita bermain sambil belajar hari ini!',
  'Wah, kamu rajin sekali! Mau main permainan yang mana nih?',
  'Kumpulkan bintang yang banyak ya, supaya koleksi stikermu makin lengkap!',
  'Belajar sambil bermain itu seru sekali! Semangat ya!',
  'Kamu pasti bisa! Pilih satu permainan favoritmu di bawah ya!',
];

const CONFETTI_COLORS = [
  '#f43f5e',
  '#f59e0b',
  '#10b981',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#facc15',
];

const CONFETTI_PIECES = Array.from({ length: 36 }, (_, i) => ({
  id: i,
  left: ((i * 29 + 7) % 96) + 2,
  delay: ((i * 7) % 10) * 0.08,
  duration: 2.1 + ((i * 5) % 9) * 0.16,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  size: 10 + (i % 3) * 4,
  isCircle: i % 3 === 0,
}));

function getRankInfo(stars) {
  if (stars < 15) return { title: 'Petualang Cilik', emoji: '🌱', next: 15, prev: 0 };
  if (stars < 35) return { title: 'Anak Cerdas', emoji: '🌟', next: 35, prev: 15 };
  if (stars < 60) return { title: 'Bintang Hebat', emoji: '🚀', next: 60, prev: 35 };
  if (stars < 100) return { title: 'Juara TK B', emoji: '🏆', next: 100, prev: 60 };
  return { title: 'Super Jenius', emoji: '👑', next: 100, prev: 100 };
}

export default function App() {
  const [activeGame, setActiveGame] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [audioSettings, setAudioSettings] = useState(() => getAudioSettings());
  const [browserVoices, setBrowserVoices] = useState([]);
  const [activeProfile, setActiveProfile] = useState(() => getSavedProfile());
  const [progress, setProgress] = useState(() =>
    loadCachedProgress(getSavedProfile()?.id || 'guest')
  );

  const [showStickers, setShowStickers] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(() => !getSavedProfile());
  const [showAudioModal, setShowAudioModal] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const [mascotMessage, setMascotMessage] = useState(MASCOT_CHEERS[0]);
  const [mascotJumping, setMascotJumping] = useState(false);
  const [mascotSparkles, setMascotSparkles] = useState([]);

  const [inputName, setInputName] = useState('');
  const [inputPin, setInputPin] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_OPTIONS[0]);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileInfo, setProfileInfo] = useState('');

  useEffect(() => {
    initAutoPauseAudio();
    initVoiceManifest();
    const unsub = subscribeAudioSettings((next) => setAudioSettings(next));

    const refreshVoices = () => setBrowserVoices(getAvailableVoices());
    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }

    const unlockAudio = () => {
      ensureBgmStarted();
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });

    return () => {
      unsub();
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  useEffect(() => {
    if (!activeProfile?.id) {
      const guestData = loadCachedProgress('guest');
      setProgress(guestData);
      setHistoryProfile(null, null);
      return;
    }

    const cached = loadCachedProgress(activeProfile.id);
    setProgress(cached);
    setHistoryProfile(activeProfile.id, cached.seenHistory);

    const unsubscribe = subscribeProgress(activeProfile.id, (syncedData) => {
      setProgress(syncedData);
      if (syncedData.seenHistory) {
        applyCloudHistory(activeProfile.id, syncedData.seenHistory);
      } else {
        setHistoryProfile(activeProfile.id, null);
      }
    });

    return () => unsubscribe();
  }, [activeProfile]);

  const triggerConfetti = useCallback(() => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 3200);
  }, []);

  const handleBackToMenu = useCallback(() => {
    stopCurrentSpeech();
    setActiveGame(null);
    setSelectedLevel(null);
  }, []);

  const handleChangeLevel = useCallback(() => {
    stopCurrentSpeech();
    playSfx('click');
    setSelectedLevel(null);
  }, []);

  const handleMascotTap = () => {
    ensureBgmStarted();
    playSfx('mascot');
    setMascotJumping(false);
    requestAnimationFrame(() => setMascotJumping(true));

    const nextMsg = MASCOT_CHEERS[Math.floor(Math.random() * MASCOT_CHEERS.length)];
    setMascotMessage(nextMsg);
    speak(nextMsg);

    const burstId = Date.now();
    setMascotSparkles((prev) => [...prev, burstId]);
    setTimeout(() => {
      setMascotSparkles((prev) => prev.filter((id) => id !== burstId));
    }, 800);
  };

  const handleOpenGame = (mod) => {
    ensureBgmStarted();
    stopCurrentSpeech();
    playSfx('click');
    setActiveGame(mod.id);
    setSelectedLevel(null);
  };

  const handleSelectLevel = (lv) => {
    ensureBgmStarted();
    playSfx('click');
    setSelectedLevel(lv);
  };

  const handleGameComplete = (starsEarned) => {
    const result = addReward(activeProfile, progress, starsEarned);
    setProgress(result.progress);
    triggerConfetti();
    return result;
  };

  const handleSaveBoard = (nextBoard) => {
    const updated = saveStickerBoard(activeProfile, progress, nextBoard);
    setProgress(updated);
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    ensureBgmStarted();
    setProfileError('');
    setProfileInfo('');

    const cleanName = inputName.trim();
    const cleanPin = inputPin.trim();
    const alphaNumName = cleanName.replace(/[^a-z0-9]/gi, '');

    if (alphaNumName.length < 2) {
      setProfileError('Masukkan nama minimal 2 huruf atau angka.');
      return;
    }
    if (!/^\d{4}$/.test(cleanPin)) {
      setProfileError('PIN harus berupa 4 angka (contoh: 1234).');
      return;
    }

    setLoadingProfile(true);
    try {
      const result = await loginOrCreateProfile(cleanName, cleanPin, selectedAvatar);
      setHistoryProfile(result.profile.id, result.progress.seenHistory);
      setActiveProfile(result.profile);
      setProgress(result.progress);
      playSfx('win');
      triggerConfetti();
      speak(
        result.isExisting
          ? 'Selamat datang kembali! Ayo kita bermain lagi!'
          : 'Halo teman baru! Selamat bermain sambil belajar!'
      );
      setShowProfileModal(false);
      setInputName('');
      setInputPin('');
    } catch {
      setProfileError(
        'Gagal terhubung ke cloud. Periksa koneksi internet atau konfigurasi Firebase.'
      );
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleSwitchProfile = () => {
    stopCurrentSpeech();
    playSfx('click');
    saveActiveProfile(null);
    setHistoryProfile(null, null);
    setActiveProfile(null);
    setActiveGame(null);
    setSelectedLevel(null);
    setProfileInfo('Profil keluar. Masukkan nama & PIN lain untuk berganti akun.');
    setShowProfileModal(true);
  };

  const rank = getRankInfo(progress.stars);
  const rankPercent =
    rank.next === rank.prev
      ? 100
      : Math.min(100, Math.round(((progress.stars - rank.prev) / (rank.next - rank.prev)) * 100));

  const currentTrackObj =
    BGM_TRACKS.find((t) => t.id === audioSettings.activeBgmTrack) || BGM_TRACKS[0];

  const activeModuleObj = GAME_MODULES.find((m) => m.id === activeGame) || null;

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-sky-200 via-indigo-50 to-amber-100 p-3 sm:p-6 flex flex-col overflow-hidden">
      {/* Latar Langit Interaktif */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-12 left-[6%] text-6xl sm:text-7xl opacity-55 animate-cloud-drift">
          ☁️
        </div>
        <div
          className="absolute top-28 right-[8%] text-5xl sm:text-7xl opacity-50 animate-cloud-drift"
          style={{ animationDelay: '-9s' }}
        >
          ☁️
        </div>
        <div
          className="absolute bottom-24 left-[10%] text-5xl opacity-40 animate-cloud-drift"
          style={{ animationDelay: '-15s' }}
        >
          ☁️
        </div>
        <div className="absolute top-20 left-[44%] text-3xl animate-twinkle">✨</div>
        <div
          className="absolute top-44 right-[28%] text-2xl animate-twinkle"
          style={{ animationDelay: '1.1s' }}
        >
          ⭐
        </div>
        <div
          className="absolute bottom-32 right-[12%] text-4xl opacity-45 animate-float-slow"
          style={{ animationDelay: '0.6s' }}
        >
          🌈
        </div>
      </div>

      {/* Hujan Konfeti */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
          {CONFETTI_PIECES.map((c) => (
            <div
              key={c.id}
              className="absolute top-0 animate-confetti"
              style={{
                left: `${c.left}%`,
                width: `${c.size}px`,
                height: `${c.isCircle ? c.size : c.size * 1.4}px`,
                backgroundColor: c.color,
                borderRadius: c.isCircle ? '9999px' : '4px',
                animationDelay: `${c.delay}s`,
                animationDuration: `${c.duration}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Header */}
      <header className="relative z-10 max-w-4xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 mb-5 bg-white/90 backdrop-blur px-4 py-3 rounded-3xl shadow-lg border-2 border-white">
        <div
          onClick={() => {
            ensureBgmStarted();
            playSfx('click');
            handleBackToMenu();
          }}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <span className="text-3xl sm:text-4xl group-hover:scale-110 transition-transform">
            🎒
          </span>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-indigo-700 leading-tight">
              Petualangan TK B
            </h1>
            <p className="text-xs text-indigo-400 font-bold">Main Sambil Belajar</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <button
            onClick={() => {
              ensureBgmStarted();
              playSfx('click');
              setProfileError('');
              setProfileInfo('');
              setShowProfileModal(true);
            }}
            className="flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 px-3 py-2 rounded-2xl border-2 border-indigo-200 text-indigo-800 font-bold text-sm cursor-pointer active:scale-95 transition"
            title="Profil & Sinkronisasi Cloud"
          >
            {activeProfile ? (
              <>
                <span className="text-lg leading-none">{activeProfile.avatar}</span>
                <span className="max-w-[72px] truncate">{activeProfile.name}</span>
                {isFirebaseReady && activeProfile.isCloud ? (
                  <Cloud className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <CloudOff className="w-4 h-4 text-gray-400 shrink-0" />
                )}
              </>
            ) : (
              <>
                <UserCircle2 className="w-5 h-5 text-indigo-500" />
                <span>Masuk</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-1 bg-yellow-100 px-3 py-2 rounded-2xl border-2 border-yellow-300 shadow-sm">
            <Star className="w-5 h-5 text-yellow-500 fill-yellow-400" />
            <span className="font-black text-yellow-800">{progress.stars}</span>
          </div>

          <button
            onClick={() => {
              ensureBgmStarted();
              playSfx('click');
              setShowStickers(true);
            }}
            className="flex items-center gap-1 bg-purple-100 hover:bg-purple-200 px-3 py-2 rounded-2xl border-2 border-purple-300 text-purple-800 font-bold cursor-pointer active:scale-95 transition"
            title="Buku & Papan Tempel Stiker"
          >
            <Award className="w-5 h-5 text-purple-600" />
            <span className="hidden sm:inline">Stiker</span>
            <span>
              ({progress.stickers.length}/{ALL_STICKERS.length})
            </span>
          </button>

          <button
            onClick={() => {
              const nextBgm = !audioSettings.bgmEnabled;
              updateAudioSettings({ bgmEnabled: nextBgm });
              playSfx('click');
            }}
            className={`p-2.5 rounded-2xl border-2 transition active:scale-95 cursor-pointer ${
              audioSettings.bgmEnabled
                ? 'bg-emerald-100 border-emerald-300 text-emerald-700 hover:bg-emerald-200'
                : 'bg-gray-100 border-gray-200 text-gray-400 hover:bg-gray-200'
            }`}
            title={audioSettings.bgmEnabled ? 'Matikan Musik Latar' : 'Nyalakan Musik Latar'}
          >
            <Music className="w-5 h-5" />
          </button>

          <button
            onClick={() => {
              ensureBgmStarted();
              playSfx('click');
              setShowAudioModal(true);
            }}
            className="flex items-center gap-1.5 bg-sky-100 hover:bg-sky-200 px-3 py-2 rounded-2xl border-2 border-sky-300 text-sky-800 font-bold text-sm cursor-pointer active:scale-95 transition"
            title="Pengaturan Suara & Pilih Lagu"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Suara</span>
          </button>
        </div>
      </header>

      {/* Konten Utama */}
      <main className="relative z-10 max-w-4xl w-full mx-auto flex-1">
        {activeGame && selectedLevel === null && activeModuleObj ? (
          /* Layar Pemilihan Level Besar di Awal Permainan */
          <div className="max-w-2xl mx-auto">
            <div className="mb-4">
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  handleBackToMenu();
                }}
                className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-2xl shadow font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" /> Kembali ke Menu
              </button>
            </div>

            <div className="bg-white/95 backdrop-blur rounded-3xl shadow-xl p-6 sm:p-8 text-center border-4 border-indigo-200">
              <div className="text-7xl sm:text-8xl mb-3 animate-float-slow select-none">
                {activeModuleObj.emoji}
              </div>
              <span className="inline-block bg-indigo-100 text-indigo-700 text-xs font-black px-3.5 py-1 rounded-full mb-2">
                {activeModuleObj.badge}
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-indigo-900 mb-1">
                {activeModuleObj.title}
              </h2>
              <p className="text-gray-600 font-bold text-base sm:text-lg mb-7">
                Pilih level permainan dulu yuk!
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                {/* Kartu Level 1 (Mudah) */}
                <button
                  type="button"
                  onClick={() => handleSelectLevel(1)}
                  className="group text-left p-6 rounded-3xl bg-gradient-to-br from-emerald-400 via-green-400 to-emerald-500 text-white shadow-xl border-b-[6px] border-emerald-700 hover:-translate-y-1.5 hover:shadow-2xl active:translate-y-1 active:border-b-2 transition-all cursor-pointer relative overflow-hidden"
                >
                  <div className="absolute -right-5 -top-5 w-24 h-24 rounded-full bg-white/15 pointer-events-none group-hover:scale-125 transition-transform" />

                  <div className="flex items-center justify-between mb-3 relative z-10">
                    <span className="text-5xl drop-shadow-sm">🌱</span>
                    <span className="bg-white text-emerald-700 px-3.5 py-1 rounded-full text-xs font-black tracking-wide shadow-sm">
                      MUDAH
                    </span>
                  </div>

                  <h3 className="text-3xl font-black mb-1 relative z-10 drop-shadow-sm">
                    Level 1
                  </h3>
                  <p className="text-emerald-50 font-black text-base mb-1.5 relative z-10">
                    {activeModuleObj.levels[1].subtitle}
                  </p>
                  <p className="text-white/90 text-sm font-semibold mb-5 relative z-10">
                    {activeModuleObj.levels[1].detail}
                  </p>

                  <div className="inline-flex items-center gap-1.5 bg-white text-emerald-700 px-5 py-2 rounded-full text-sm font-black shadow group-hover:scale-105 transition-transform relative z-10">
                    <Play className="w-4 h-4 fill-current" /> MULAI MUDAH
                  </div>
                </button>

                {/* Kartu Level 2 (Sulit) */}
                <button
                  type="button"
                  onClick={() => handleSelectLevel(2)}
                  className="group text-left p-6 rounded-3xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-white shadow-xl border-b-[6px] border-rose-700 hover:-translate-y-1.5 hover:shadow-2xl active:translate-y-1 active:border-b-2 transition-all cursor-pointer relative overflow-hidden"
                >
                  <div className="absolute -right-5 -top-5 w-24 h-24 rounded-full bg-white/15 pointer-events-none group-hover:scale-125 transition-transform" />

                  <div className="flex items-center justify-between mb-3 relative z-10">
                    <span className="text-5xl drop-shadow-sm">🔥</span>
                    <span className="bg-white text-rose-600 px-3.5 py-1 rounded-full text-xs font-black tracking-wide shadow-sm">
                      SULIT
                    </span>
                  </div>

                  <h3 className="text-3xl font-black mb-1 relative z-10 drop-shadow-sm">
                    Level 2
                  </h3>
                  <p className="text-amber-50 font-black text-base mb-1.5 relative z-10">
                    {activeModuleObj.levels[2].subtitle}
                  </p>
                  <p className="text-white/90 text-sm font-semibold mb-5 relative z-10">
                    {activeModuleObj.levels[2].detail}
                  </p>

                  <div className="inline-flex items-center gap-1.5 bg-white text-rose-600 px-5 py-2 rounded-full text-sm font-black shadow group-hover:scale-105 transition-transform relative z-10">
                    <Play className="w-4 h-4 fill-current" /> MULAI SULIT
                  </div>
                </button>
              </div>
            </div>
          </div>
        ) : activeGame === 'baca' ? (
          <BacaSukuKata
            key={`baca-${selectedLevel}`}
            initialLevel={selectedLevel}
            onBack={handleBackToMenu}
            onChangeLevel={handleChangeLevel}
            onComplete={handleGameComplete}
          />
        ) : activeGame === 'hitung' ? (
          <HitungSeru
            key={`hitung-${selectedLevel}`}
            initialLevel={selectedLevel}
            onBack={handleBackToMenu}
            onChangeLevel={handleChangeLevel}
            onComplete={handleGameComplete}
          />
        ) : activeGame === 'pola' ? (
          <TebakPola
            key={`pola-${selectedLevel}`}
            initialLevel={selectedLevel}
            onBack={handleBackToMenu}
            onChangeLevel={handleChangeLevel}
            onComplete={handleGameComplete}
          />
        ) : activeGame === 'logika' ? (
          <JalurLogika
            key={`logika-${selectedLevel}`}
            initialLevel={selectedLevel}
            onBack={handleBackToMenu}
            onChangeLevel={handleChangeLevel}
            onComplete={handleGameComplete}
          />
        ) : activeGame === 'motorik' ? (
          <TangkapBalon
            key={`motorik-${selectedLevel}`}
            initialLevel={selectedLevel}
            onBack={handleBackToMenu}
            onChangeLevel={handleChangeLevel}
            onComplete={handleGameComplete}
          />
        ) : activeGame === 'tulis' ? (
          <LatihanMenulis
            key={`tulis-${selectedLevel}`}
            initialLevel={selectedLevel}
            onBack={handleBackToMenu}
            onChangeLevel={handleChangeLevel}
            onComplete={handleGameComplete}
          />
        ) : (
          <div className="space-y-6">
            {/* Banner Maskot Interaktif + Papan Stiker */}
            <div className="bg-white/90 backdrop-blur rounded-3xl p-4 sm:p-5 shadow-lg border-4 border-sky-200 flex flex-col sm:flex-row items-center gap-4">
              <button
                type="button"
                onClick={handleMascotTap}
                className="relative shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-amber-200 via-yellow-200 to-orange-200 border-4 border-amber-300 shadow-md flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition"
                title="Ketuk aku!"
              >
                <span
                  className={`text-6xl sm:text-7xl select-none ${
                    mascotJumping ? 'animate-mascot-jump' : 'animate-float-slow'
                  }`}
                >
                  {activeProfile?.avatar || '🦉'}
                </span>
                <span className="absolute -bottom-2 bg-orange-500 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full shadow">
                  KETUK AKU!
                </span>

                {mascotSparkles.map((id) => (
                  <span
                    key={id}
                    className="absolute -top-3 right-0 text-2xl pointer-events-none animate-sparkle-up"
                  >
                    ✨⭐
                  </span>
                ))}
              </button>

              <div className="flex-1 text-center sm:text-left w-full">
                <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2 mb-1.5">
                  <h2 className="text-2xl sm:text-3xl font-black text-indigo-800">
                    {activeProfile ? `Halo ${activeProfile.name}! 👋` : 'Halo Petualang Cilik! 👋'}
                  </h2>
                  <span className="inline-flex items-center gap-1 bg-amber-100 border-2 border-amber-300 text-amber-800 text-xs sm:text-sm font-black px-3 py-1 rounded-full">
                    <span>{rank.emoji}</span> {rank.title}
                  </span>
                </div>

                <div className="bg-indigo-50 border-2 border-indigo-100 rounded-2xl px-4 py-2.5 mb-3 text-indigo-900 font-bold text-sm sm:text-base">
                  “{mascotMessage}”
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[160px] flex items-center gap-2">
                    <div className="flex-1 h-4 bg-gray-100 rounded-full overflow-hidden border border-gray-200 p-0.5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-yellow-400 via-amber-400 to-orange-500 transition-all duration-500"
                        style={{ width: `${Math.max(8, rankPercent)}%` }}
                      />
                    </div>
                    <span className="text-xs font-black text-amber-700 shrink-0">
                      {rank.next === rank.prev
                        ? 'Level Maksimal! 👑'
                        : `${progress.stars}/${rank.next} ⭐`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      ensureBgmStarted();
                      playSfx('click');
                      setShowStickers(true);
                    }}
                    className="inline-flex items-center gap-1.5 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white text-xs font-black px-3.5 py-2 rounded-2xl shadow active:scale-95 transition cursor-pointer"
                  >
                    <Palette className="w-4 h-4" /> Hias Papan Stiker
                  </button>
                </div>
              </div>
            </div>

            {/* Grid 6 Permainan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {GAME_MODULES.map((mod, idx) => (
                <button
                  key={mod.id}
                  onClick={() => handleOpenGame(mod)}
                  className={`group relative text-left p-6 rounded-3xl bg-gradient-to-br ${mod.color} text-white shadow-xl border-b-[6px] transition-all duration-200 cursor-pointer hover:-translate-y-1.5 hover:shadow-2xl active:translate-y-1 active:border-b-2 overflow-hidden`}
                >
                  <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15 pointer-events-none group-hover:scale-125 transition-transform duration-300" />

                  <div className="flex items-start justify-between mb-3 relative z-10">
                    <div
                      className="text-6xl drop-shadow-md animate-float-slow"
                      style={{ animationDelay: `${idx * 0.35}s` }}
                    >
                      {mod.emoji}
                    </div>
                    <span className="bg-white/25 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-black tracking-wide">
                      {mod.badge}
                    </span>
                  </div>

                  <h3 className="text-2xl font-black mb-1 relative z-10 drop-shadow-sm">
                    {mod.title}
                  </h3>
                  <p className="text-white/95 text-sm font-bold mb-4 relative z-10">
                    {mod.desc}
                  </p>

                  <div className="inline-flex items-center gap-1.5 bg-white text-gray-800 px-4 py-1.5 rounded-full text-xs font-black shadow group-hover:scale-105 transition-transform relative z-10">
                    <Play className="w-3.5 h-3.5 fill-current" /> MAIN YUK!
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="relative z-10 text-center text-xs text-indigo-700/70 mt-8 font-bold">
        Petualangan Belajar TK B • Created by HRD
      </footer>

      {/* Modal Pengaturan Suara & 3 Pilihan Musik Latar */}
      {showAudioModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border-4 border-sky-300">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-2xl font-black text-sky-700 flex items-center gap-2">
                <SlidersHorizontal className="w-6 h-6" /> Pengaturan Suara
              </h3>
              <button
                onClick={() => setShowAudioModal(false)}
                className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Music className="w-5 h-5 text-emerald-600" />
                    <div>
                      <span className="font-black text-emerald-900 block leading-tight">
                        Musik Latar
                      </span>
                      {audioSettings.bgmEnabled && (
                        <span className="text-[11px] font-bold text-emerald-600">
                          Diputar: {currentTrackObj.emoji} {currentTrackObj.name}
                          {audioSettings.bgmMode === 'auto' ? ' (Acak)' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateAudioSettings({ bgmEnabled: !audioSettings.bgmEnabled });
                      playSfx('click');
                    }}
                    className={`px-4 py-1.5 rounded-full font-black text-xs transition cursor-pointer ${
                      audioSettings.bgmEnabled
                        ? 'bg-emerald-500 text-white shadow'
                        : 'bg-gray-300 text-gray-600'
                    }`}
                  >
                    {audioSettings.bgmEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-emerald-700 mb-1">
                    <span>Volume Musik</span>
                    <span>{Math.round(audioSettings.bgmVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={Math.round(audioSettings.bgmVolume * 100)}
                    disabled={!audioSettings.bgmEnabled}
                    onChange={(e) =>
                      updateAudioSettings({ bgmVolume: Number(e.target.value) / 100 })
                    }
                    className="w-full accent-emerald-500 cursor-pointer disabled:opacity-40"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    enableAutoRandomBgm();
                  }}
                  className={`w-full py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 border-2 transition cursor-pointer ${
                    audioSettings.bgmEnabled && audioSettings.bgmMode === 'auto'
                      ? 'bg-emerald-500 border-emerald-600 text-white shadow'
                      : 'bg-white border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  <Shuffle className="w-4 h-4" />
                  Acak Otomatis (Berganti Tiap Beberapa Saat)
                </button>

                <div>
                  <p className="text-[11px] font-extrabold text-emerald-800 mb-1.5">
                    Atau Pilih Lagu Sesuai Mood:
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {BGM_TRACKS.map((track) => {
                      const isManualSelected =
                        audioSettings.bgmEnabled &&
                        audioSettings.bgmMode === 'manual' &&
                        audioSettings.bgmTrack === track.id;
                      const isAutoPlayingThis =
                        audioSettings.bgmEnabled &&
                        audioSettings.bgmMode === 'auto' &&
                        audioSettings.activeBgmTrack === track.id;

                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => {
                            playSfx('click');
                            selectBgmTrack(track.id);
                          }}
                          className={`p-2.5 rounded-2xl border-2 text-center transition cursor-pointer active:scale-95 ${
                            isManualSelected
                              ? 'bg-emerald-600 border-emerald-700 text-white shadow-md'
                              : isAutoPlayingThis
                              ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                              : 'bg-white border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                          }`}
                        >
                          <div className="text-2xl leading-none mb-1">{track.emoji}</div>
                          <div className="text-xs font-black leading-tight">{track.name}</div>
                          <div
                            className={`text-[10px] font-semibold mt-0.5 leading-tight ${
                              isManualSelected ? 'text-emerald-100' : 'text-emerald-600'
                            }`}
                          >
                            {isManualSelected
                              ? 'Dipilih'
                              : isAutoPlayingThis
                              ? 'Diputar...'
                              : track.desc.split(' ')[0]}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="bg-sky-50 border-2 border-sky-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {audioSettings.voiceEnabled ? (
                      <Volume2 className="w-5 h-5 text-sky-600" />
                    ) : (
                      <VolumeX className="w-5 h-5 text-red-500" />
                    )}
                    <span className="font-black text-sky-900">Suara Pemandu</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateAudioSettings({ voiceEnabled: !audioSettings.voiceEnabled });
                      playSfx('click');
                    }}
                    className={`px-4 py-1.5 rounded-full font-black text-xs transition cursor-pointer ${
                      audioSettings.voiceEnabled
                        ? 'bg-sky-500 text-white shadow'
                        : 'bg-gray-300 text-gray-600'
                    }`}
                  >
                    {audioSettings.voiceEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-sky-700 mb-1">
                    <span>Volume Suara & Efek</span>
                    <span>{Math.round(audioSettings.voiceVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={Math.round(audioSettings.voiceVolume * 100)}
                    disabled={!audioSettings.voiceEnabled}
                    onChange={(e) =>
                      updateAudioSettings({ voiceVolume: Number(e.target.value) / 100 })
                    }
                    className="w-full accent-sky-500 cursor-pointer disabled:opacity-40"
                  />
                </div>

                {audioSettings.naturalVoiceReady ? (
                  <div className="flex items-center gap-2 bg-white border border-emerald-200 text-emerald-700 text-xs font-bold px-3 py-2 rounded-xl">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Suara Pemandu Natural (MP3) Aktif!</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {browserVoices.length > 0 && (
                      <div>
                        <label className="block text-xs font-bold text-sky-800 mb-1">
                          Pilih Suara Cadangan Browser:
                        </label>
                        <select
                          value={audioSettings.selectedVoiceURI}
                          onChange={(e) =>
                            updateAudioSettings({ selectedVoiceURI: e.target.value })
                          }
                          className="w-full text-xs font-bold bg-white border-2 border-sky-200 rounded-xl px-3 py-2 text-gray-700"
                        >
                          <option value="">Otomatis Terbaik ({browserVoices[0]?.name})</option>
                          {browserVoices.map((v) => (
                            <option key={v.voiceURI} value={v.voiceURI}>
                              {v.name} ({v.lang})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    speak(
                      'Halo! Ini adalah suara pemandu Petualangan Belajar TK B. Ayo kita main sambil belajar!'
                    )
                  }
                  className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-black text-sm flex items-center justify-center gap-2 shadow cursor-pointer active:scale-95 transition"
                >
                  <Mic className="w-4 h-4" /> Tes Suara Pemandu
                </button>
              </div>

              <div className="flex items-center justify-between bg-amber-50 border-2 border-amber-200 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  <span className="font-black text-amber-900">Efek Suara Tombol</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !audioSettings.sfxEnabled;
                    updateAudioSettings({ sfxEnabled: next });
                    if (next) playSfx('correct');
                  }}
                  className={`px-4 py-1.5 rounded-full font-black text-xs transition cursor-pointer ${
                    audioSettings.sfxEnabled
                      ? 'bg-amber-500 text-white shadow'
                      : 'bg-gray-300 text-gray-600'
                  }`}
                >
                  {audioSettings.sfxEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Dunia Stiker (40 Stiker + Papan Tempel Interaktif) */}
      {showStickers && (
        <PapanStiker
          unlockedIds={progress.stickers}
          board={progress.stickerBoard || { sceneId: 'taman', items: [] }}
          onSaveBoard={handleSaveBoard}
          onClose={() => setShowStickers(false)}
        />
      )}

      {/* Modal Profil & Sinkronisasi */}
      {showProfileModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border-4 border-indigo-300">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-2xl font-black text-indigo-700">
                {activeProfile ? 'Profil Pemain' : 'Simpan Progres Cloud ☁️'}
              </h3>
              <button
                onClick={() => setShowProfileModal(false)}
                className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeProfile ? (
              <div className="text-center space-y-4 py-2">
                <div className="text-7xl animate-float-slow">{activeProfile.avatar}</div>
                <div>
                  <p className="text-2xl font-black text-gray-800">{activeProfile.name}</p>
                  <p className="text-sm text-emerald-600 font-bold flex items-center justify-center gap-1 mt-1">
                    {isFirebaseReady && activeProfile.isCloud ? (
                      <>
                        <Cloud className="w-4 h-4" /> Tersinkron otomatis antar HP, iPad & PC
                      </>
                    ) : (
                      <>
                        <CloudOff className="w-4 h-4 text-gray-500" /> Mode Lokal (Firebase belum
                        aktif)
                      </>
                    )}
                  </p>
                </div>

                <div className="bg-indigo-50 rounded-2xl p-3 text-xs text-indigo-800 text-left">
                  Untuk membuka progres yang sama di perangkat lain, cukup masukkan{' '}
                  <strong>Nama</strong> dan <strong>PIN 4 angka</strong> yang sama.
                </div>

                <button
                  onClick={handleSwitchProfile}
                  className="w-full py-3 rounded-2xl bg-red-50 hover:bg-red-100 text-red-600 font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Ganti Profil Anak
                </button>
              </div>
            ) : (
              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <p className="text-sm text-gray-600">
                  Masukkan <strong>Nama</strong> & <strong>PIN 4 angka</strong> agar bintang dan
                  stiker bisa sinkron di HP, iPad, dan PC.
                </p>

                {profileInfo && (
                  <div className="bg-blue-50 text-blue-700 text-xs font-semibold p-3 rounded-xl">
                    {profileInfo}
                  </div>
                )}

                {profileError && (
                  <div className="bg-red-50 text-red-600 text-xs font-bold p-3 rounded-xl">
                    {profileError}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">
                    Nama Panggilan Anak
                  </label>
                  <input
                    type="text"
                    value={inputName}
                    onChange={(e) => setInputName(e.target.value)}
                    placeholder="Contoh: Alya"
                    maxLength={15}
                    className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-indigo-400 focus:outline-none font-bold text-gray-800"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">
                    PIN Rahasia (4 Angka)
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={inputPin}
                    onChange={(e) => setInputPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="Contoh: 1234"
                    maxLength={4}
                    className="w-full px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-indigo-400 focus:outline-none font-bold tracking-widest text-gray-800"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Pilih Karakter (untuk profil baru)
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {AVATAR_OPTIONS.map((emoji) => (
                      <button
                        type="button"
                        key={emoji}
                        onClick={() => setSelectedAvatar(emoji)}
                        className={`text-3xl py-2 rounded-2xl border-2 transition cursor-pointer ${
                          selectedAvatar === emoji
                            ? 'bg-indigo-100 border-indigo-500 scale-105'
                            : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loadingProfile}
                  className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black text-lg shadow-md cursor-pointer"
                >
                  {loadingProfile ? 'Menghubungkan...' : 'Mulai Bermain 🚀'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="w-full py-2 text-sm font-bold text-gray-500 hover:text-gray-700 cursor-pointer"
                >
                  Lewati dulu (Main tanpa sinkronisasi)
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}