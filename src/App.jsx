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
  Play,
  CheckCircle2,
  Mic,
  Shuffle,
  Palette,
  ArrowLeft,
  Bell,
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
import {
  BrandBackpackArt,
  AvatarArt,
  GameModuleArt,
  LevelBadgeArt,
  RankBadgeArt,
  StoryScenery,
} from './components/StoryArt';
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
    desc: 'Susun potongan suku kata jadi kata bergambar',
    badge: 'Membaca',
    cardBg: 'bg-[#E87A64]',
    cardBorder: 'border-[#C25944]',
    pillText: 'text-[#B54C38]',
    ready: true,
    levels: {
      1: {
        subtitle: '2 Suku Kata',
        detail: 'Kata ringan sehari-hari seperti apel, bola, buku, dan roti',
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
    desc: 'Tambah dan kurang gambar dari 1 sampai 20',
    badge: 'Berhitung',
    cardBg: 'bg-[#5B9BD5]',
    cardBorder: 'border-[#3D79B0]',
    pillText: 'text-[#31689B]',
    ready: true,
    levels: {
      1: {
        subtitle: 'Angka 1 – 10',
        detail: 'Tambah dan kurang dasar dengan gambar yang bisa diketuk',
      },
      2: {
        subtitle: 'Angka 1 – 20',
        detail: 'Hitungan lebih besar untuk melatih ketelitian berhitung',
      },
    },
  },
  {
    id: 'pola',
    title: 'Tebak Pola',
    desc: 'Lanjutkan urutan gambar dan temukan yang beda',
    badge: 'Pola & Fokus',
    cardBg: 'bg-[#E5A93B]',
    cardBorder: 'border-[#BC821F]',
    pillText: 'text-[#9D6B14]',
    ready: true,
    levels: {
      1: {
        subtitle: 'Pola Dasar',
        detail: 'Pola selang-seling, berpasangan, dan cari satu yang beda',
      },
      2: {
        subtitle: 'Pola Lanjutan',
        detail: 'Pola tiga gambar, isi bagian tengah, dan beda kelompok',
      },
    },
  },
  {
    id: 'logika',
    title: 'Jalur Logika',
    desc: 'Bantu kelinci mencari jalan menuju wortel',
    badge: 'Pre-Coding',
    cardBg: 'bg-[#67AE7A]',
    cardBorder: 'border-[#48895A]',
    pillText: 'text-[#3B774B]',
    ready: true,
    levels: {
      1: {
        subtitle: 'Papan 4 × 4',
        detail: 'Jalur singkat dengan sedikit rintangan untuk pemula',
      },
      2: {
        subtitle: 'Papan 5 × 5',
        detail: 'Kebun lebih luas dengan jalan berbelok dan lebih seru',
      },
    },
  },
  {
    id: 'motorik',
    title: 'Tangkap Balon',
    desc: 'Tangkap balon huruf, angka, dan suku kata',
    badge: 'Motorik',
    cardBg: 'bg-[#9477C2]',
    cardBorder: 'border-[#70549E]',
    pillText: 'text-[#5E448A]',
    ready: true,
    levels: {
      1: {
        subtitle: 'Gerakan Santai',
        detail: 'Huruf besar A–Z, angka 1–20, dan suku kata dasar',
      },
      2: {
        subtitle: 'Gerakan Cepat',
        detail: 'Huruf kecil a–z, angka 11–30, dan balon melayang cepat',
      },
    },
  },
  {
    id: 'tulis',
    title: 'Latihan Menulis',
    desc: 'Tebalkan huruf A–Z dan angka 1–20 dengan rapi',
    badge: 'Menulis',
    cardBg: 'bg-[#4BA3A6]',
    cardBorder: 'border-[#337D80]',
    pillText: 'text-[#296B6D]',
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
  '#E87A64',
  '#E5A93B',
  '#67AE7A',
  '#5B9BD5',
  '#9477C2',
  '#4BA3A6',
];

const CONFETTI_PIECES = Array.from({ length: 32 }, (_, i) => ({
  id: i,
  left: ((i * 29 + 7) % 96) + 2,
  delay: ((i * 7) % 10) * 0.08,
  duration: 2.2 + ((i * 5) % 9) * 0.16,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  size: 10 + (i % 3) * 4,
  isCircle: i % 3 === 0,
}));

function getRankInfo(stars) {
  if (stars < 15) return { title: 'Petualang Cilik', next: 15, prev: 0 };
  if (stars < 35) return { title: 'Anak Cerdas', next: 35, prev: 15 };
  if (stars < 60) return { title: 'Bintang Hebat', next: 60, prev: 35 };
  if (stars < 100) return { title: 'Juara TK B', next: 100, prev: 60 };
  return { title: 'Super Jenius', next: 100, prev: 100 };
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
  const [mascotMood, setMascotMood] = useState('normal');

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
    setMascotMood('happy');
    requestAnimationFrame(() => setMascotJumping(true));

    const nextMsg = MASCOT_CHEERS[Math.floor(Math.random() * MASCOT_CHEERS.length)];
    setMascotMessage(nextMsg);
    speak(nextMsg);

    setTimeout(() => {
      setMascotMood('normal');
    }, 1800);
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
    <div className="relative min-h-screen storybook-paper p-3 sm:p-6 flex flex-col overflow-x-hidden">
      {/* Pemandangan Kertas Buku Cerita */}
      <StoryScenery />

      {/* Konfeti Kertas Warna Hangat */}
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
                borderRadius: c.isCircle ? '9999px' : '3px',
                animationDelay: `${c.delay}s`,
                animationDuration: `${c.duration}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Header Buku Cerita */}
      <header className="relative z-10 max-w-4xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 mb-5 craft-surface px-4 py-3 rounded-[26px] border-2">
        <button
          type="button"
          onClick={() => {
            ensureBgmStarted();
            playSfx('click');
            handleBackToMenu();
          }}
          className="flex items-center gap-2.5 cursor-pointer group text-left"
        >
          <BrandBackpackArt className="w-10 h-10 sm:w-11 sm:h-11 group-hover:scale-105 transition-transform" />
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#3D332C] leading-tight">
              Petualangan TK B
            </h1>
            <p className="text-xs text-[#8A7B6E] font-bold">Main Sambil Belajar</p>
          </div>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              ensureBgmStarted();
              playSfx('click');
              setProfileError('');
              setProfileInfo('');
              setShowProfileModal(true);
            }}
            className="flex items-center gap-1.5 bg-[#F6EFE2] hover:bg-[#EFE4D1] px-3 py-1.5 rounded-2xl border-2 border-[#E3D5BC] text-[#3D332C] font-bold text-sm cursor-pointer active:scale-95 transition"
            title="Profil & Sinkronisasi Cloud"
          >
            {activeProfile ? (
              <>
                <AvatarArt avatar={activeProfile.avatar} className="w-6 h-6 shrink-0" />
                <span className="max-w-[74px] truncate">{activeProfile.name}</span>
                {isFirebaseReady && activeProfile.isCloud ? (
                  <Cloud className="w-4 h-4 text-[#4E9A67] shrink-0" />
                ) : (
                  <CloudOff className="w-4 h-4 text-[#9C8E81] shrink-0" />
                )}
              </>
            ) : (
              <>
                <UserCircle2 className="w-5 h-5 text-[#6D5E52]" />
                <span>Masuk</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-1.5 bg-[#FDF2D0] px-3 py-2 rounded-2xl border-2 border-[#EBD28C]">
            <Star className="w-4 h-4 text-[#D69620] fill-[#F2C04B]" />
            <span className="font-black text-sm text-[#7A5410]">{progress.stars}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              ensureBgmStarted();
              playSfx('click');
              setShowStickers(true);
            }}
            className="flex items-center gap-1.5 bg-[#F2ECFA] hover:bg-[#E7DDF6] px-3 py-2 rounded-2xl border-2 border-[#D4C3EC] text-[#5B4383] font-bold text-sm cursor-pointer active:scale-95 transition"
            title="Buku & Papan Tempel Stiker"
          >
            <Award className="w-4 h-4 text-[#7E60B0]" />
            <span className="hidden sm:inline">Stiker</span>
            <span>
              ({progress.stickers.length}/{ALL_STICKERS.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const nextBgm = !audioSettings.bgmEnabled;
              updateAudioSettings({ bgmEnabled: nextBgm });
              playSfx('click');
            }}
            className={`p-2 rounded-2xl border-2 transition active:scale-95 cursor-pointer ${
              audioSettings.bgmEnabled
                ? 'bg-[#E7F4EA] border-[#B6DABF] text-[#3F8053] hover:bg-[#D9ECDD]'
                : 'bg-[#F2ECE2] border-[#E0D6C6] text-[#A29587] hover:bg-[#E9E0D2]'
            }`}
            title={audioSettings.bgmEnabled ? 'Matikan Musik Latar' : 'Nyalakan Musik Latar'}
          >
            <Music className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              ensureBgmStarted();
              playSfx('click');
              setShowAudioModal(true);
            }}
            className="flex items-center gap-1.5 bg-[#E6F1F8] hover:bg-[#D7E8F4] px-3 py-2 rounded-2xl border-2 border-[#BCD6E8] text-[#32648C] font-bold text-sm cursor-pointer active:scale-95 transition"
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
          /* Layar Pemilihan Level Bergaya Buku Cerita */
          <div className="max-w-2xl mx-auto">
            <div className="mb-4">
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  handleBackToMenu();
                }}
                className="flex items-center gap-2 craft-surface px-4 py-2.5 rounded-2xl border-2 font-bold text-[#4A3F35] hover:bg-[#F7EFE0] cursor-pointer active:scale-95 transition"
              >
                <ArrowLeft className="w-5 h-5" /> Kembali ke Menu
              </button>
            </div>

            <div className="craft-surface rounded-[32px] p-6 sm:p-8 text-center border-2">
              <div className="w-24 h-24 sm:w-28 sm:h-28 mx-auto mb-3 rounded-3xl bg-[#F8F0E0] border-2 border-[#E6D9C2] flex items-center justify-center animate-storybook-breathe">
                <GameModuleArt id={activeModuleObj.id} className="w-20 h-20 sm:w-24 sm:h-24" />
              </div>

              <span className="inline-block bg-[#F3E9D6] text-[#6D5B4B] text-xs font-extrabold px-3.5 py-1 rounded-full mb-2">
                {activeModuleObj.badge}
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#3D332C] mb-1">
                {activeModuleObj.title}
              </h2>
              <p className="text-[#786A5E] font-bold text-base sm:text-lg mb-7">
                Mau mulai dari level yang mana?
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                {/* Kartu Level 1 (Mudah) */}
                <button
                  type="button"
                  onClick={() => handleSelectLevel(1)}
                  className="group text-left p-6 rounded-[28px] bg-[#67AE7A] text-white shadow-md border-b-[6px] border-[#48895A] hover:-translate-y-1 active:translate-y-1 active:border-b-2 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-16 h-16 rounded-2xl bg-[#FFFDF8]/95 border-2 border-[#48895A]/30 flex items-center justify-center shadow-sm">
                      <LevelBadgeArt level={1} className="w-12 h-12" />
                    </div>
                    <span className="bg-[#FFFDF8] text-[#3B774B] px-3.5 py-1 rounded-full text-xs font-black tracking-wide">
                      MUDAH
                    </span>
                  </div>

                  <h3 className="text-3xl font-bold mb-1">Level 1</h3>
                  <p className="text-[#EFFAF2] font-extrabold text-base mb-1.5">
                    {activeModuleObj.levels[1].subtitle}
                  </p>
                  <p className="text-white/90 text-sm font-semibold mb-5 leading-snug">
                    {activeModuleObj.levels[1].detail}
                  </p>

                  <div className="inline-flex items-center gap-1.5 bg-[#FFFDF8] text-[#3B774B] px-5 py-2 rounded-full text-sm font-black shadow-sm group-hover:scale-105 transition-transform">
                    <Play className="w-4 h-4 fill-current" /> MULAI MUDAH
                  </div>
                </button>

                {/* Kartu Level 2 (Sulit) */}
                <button
                  type="button"
                  onClick={() => handleSelectLevel(2)}
                  className="group text-left p-6 rounded-[28px] bg-[#E87A64] text-white shadow-md border-b-[6px] border-[#C25944] hover:-translate-y-1 active:translate-y-1 active:border-b-2 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-16 h-16 rounded-2xl bg-[#FFFDF8]/95 border-2 border-[#C25944]/30 flex items-center justify-center shadow-sm">
                      <LevelBadgeArt level={2} className="w-12 h-12" />
                    </div>
                    <span className="bg-[#FFFDF8] text-[#B54C38] px-3.5 py-1 rounded-full text-xs font-black tracking-wide">
                      SULIT
                    </span>
                  </div>

                  <h3 className="text-3xl font-bold mb-1">Level 2</h3>
                  <p className="text-[#FFF3EE] font-extrabold text-base mb-1.5">
                    {activeModuleObj.levels[2].subtitle}
                  </p>
                  <p className="text-white/90 text-sm font-semibold mb-5 leading-snug">
                    {activeModuleObj.levels[2].detail}
                  </p>

                  <div className="inline-flex items-center gap-1.5 bg-[#FFFDF8] text-[#B54C38] px-5 py-2 rounded-full text-sm font-black shadow-sm group-hover:scale-105 transition-transform">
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
            {/* Banner Teman Belajar Bergaya Buku Cerita */}
            <div className="craft-surface rounded-[30px] p-4 sm:p-5 border-2 flex flex-col sm:flex-row items-center gap-4">
              <button
                type="button"
                onClick={handleMascotTap}
                className="relative shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-[26px] bg-[#FDF1D6] border-2 border-[#E6CFA0] flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition"
                title="Ketuk untuk menyapa"
              >
                <div
                  className={
                    mascotJumping ? 'animate-mascot-jump' : 'animate-storybook-breathe'
                  }
                >
                  <AvatarArt
                    avatar={activeProfile?.avatar || '🦊'}
                    mood={mascotMood}
                    className="w-20 h-20 sm:w-24 sm:h-24"
                  />
                </div>
                <span className="absolute -bottom-2.5 bg-[#E87A64] text-white text-[10px] font-black px-2.5 py-0.5 rounded-full border-2 border-[#FFFDF8]">
                  SAPA AKU
                </span>
              </button>

              <div className="flex-1 text-center sm:text-left w-full">
                <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2 mb-2">
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#3D332C]">
                    {activeProfile ? `Halo, ${activeProfile.name}!` : 'Halo, Petualang Cilik!'}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 bg-[#FDF2D0] border-2 border-[#EBD28C] text-[#7A5410] text-xs sm:text-sm font-extrabold px-3 py-1 rounded-full">
                    <RankBadgeArt stars={progress.stars} className="w-4 h-4" />
                    {rank.title}
                  </span>
                </div>

                <div className="bg-[#F8F1E3] border-2 border-[#E9DEC8] rounded-2xl px-4 py-2.5 mb-3 text-[#4E4238] font-bold text-sm sm:text-base">
                  “{mascotMessage}”
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[160px] flex items-center gap-2">
                    <div className="flex-1 h-4 bg-[#EFE7D8] rounded-full overflow-hidden border border-[#DFD2BA] p-0.5">
                      <div
                        className="h-full rounded-full bg-[#E5A93B] transition-all duration-500"
                        style={{ width: `${Math.max(8, rankPercent)}%` }}
                      />
                    </div>
                    <span className="text-xs font-black text-[#8B6217] shrink-0">
                      {rank.next === rank.prev
                        ? 'Peringkat Tertinggi'
                        : `${progress.stars}/${rank.next} Bintang`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      ensureBgmStarted();
                      playSfx('click');
                      setShowStickers(true);
                    }}
                    className="inline-flex items-center gap-1.5 bg-[#9477C2] hover:bg-[#8264B3] text-white text-xs font-black px-4 py-2 rounded-2xl border-b-4 border-[#6E529C] active:translate-y-0.5 active:border-b-2 transition cursor-pointer"
                  >
                    <Palette className="w-4 h-4" /> Papan Stiker
                  </button>
                </div>
              </div>
            </div>

            {/* Grid 6 Permainan (Kartu Kertas Hangat + Ilustrasi SVG Kustom) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {GAME_MODULES.map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => handleOpenGame(mod)}
                  className={`group relative text-left p-5 sm:p-6 rounded-[28px] ${mod.cardBg} text-white shadow-md border-b-[6px] ${mod.cardBorder} transition-all duration-200 cursor-pointer hover:-translate-y-1 hover:shadow-lg active:translate-y-1 active:border-b-2 overflow-hidden`}
                >
                  <div className="flex items-start justify-between mb-3.5 relative z-10">
                    <div className="w-18 h-18 rounded-2xl bg-[#FFFDF8]/95 border-2 border-black/10 shadow-sm flex items-center justify-center group-hover:scale-105 transition-transform">
                      <GameModuleArt id={mod.id} className="w-15 h-15" />
                    </div>
                    <span className="bg-black/15 px-3 py-1 rounded-full text-xs font-extrabold tracking-wide">
                      {mod.badge}
                    </span>
                  </div>

                  <h3 className="text-2xl font-bold mb-1 relative z-10">
                    {mod.title}
                  </h3>
                  <p className="text-white/90 text-sm font-semibold mb-4 relative z-10 leading-snug">
                    {mod.desc}
                  </p>

                  <div
                    className={`inline-flex items-center gap-1.5 bg-[#FFFDF8] ${mod.pillText} px-4 py-1.5 rounded-full text-xs font-black shadow-sm group-hover:scale-105 transition-transform relative z-10`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> MAIN YUK
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="relative z-10 text-center text-xs text-[#8A7B6E] mt-8 font-bold">
        Petualangan Belajar TK B • Dibuat oleh HRD
      </footer>

      {/* Modal Pengaturan Suara & 3 Pilihan Musik Akustik */}
      {showAudioModal && (
        <div className="fixed inset-0 bg-[#3D332C]/45 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="craft-surface rounded-[30px] max-w-md w-full max-h-[90vh] overflow-y-auto p-6 border-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-2xl font-bold text-[#3D332C] flex items-center gap-2">
                <SlidersHorizontal className="w-6 h-6 text-[#5B9BD5]" /> Pengaturan Suara
              </h3>
              <button
                type="button"
                onClick={() => setShowAudioModal(false)}
                className="p-2 rounded-full bg-[#F3EBD9] hover:bg-[#E8DEC7] text-[#4A3F35] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Musik Latar Akustik */}
              <div className="bg-[#EEF6EF] border-2 border-[#C8E0CC] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Music className="w-5 h-5 text-[#48895A]" />
                    <div>
                      <span className="font-black text-[#2F5E3C] block leading-tight">
                        Musik Latar Akustik
                      </span>
                      {audioSettings.bgmEnabled && (
                        <span className="text-[11px] font-bold text-[#48895A]">
                          Diputar: {currentTrackObj.name}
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
                        ? 'bg-[#67AE7A] text-white'
                        : 'bg-[#D6CFC4] text-[#6B6158]'
                    }`}
                  >
                    {audioSettings.bgmEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-[#3B774B] mb-1">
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
                    className="w-full accent-[#67AE7A] cursor-pointer disabled:opacity-40"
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
                      ? 'bg-[#67AE7A] border-[#48895A] text-white'
                      : 'bg-[#FFFDF8] border-[#C8E0CC] text-[#3B774B] hover:bg-[#E1F0E3]'
                  }`}
                >
                  <Shuffle className="w-4 h-4" />
                  Acak Otomatis (Berganti Tiap Beberapa Saat)
                </button>

                <div>
                  <p className="text-[11px] font-extrabold text-[#3B774B] mb-1.5">
                    Pilih Suasana Instrumen:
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
                              ? 'bg-[#48895A] border-[#366B44] text-white'
                              : isAutoPlayingThis
                              ? 'bg-[#DCEEE0] border-[#8EC09B] text-[#2F5E3C]'
                              : 'bg-[#FFFDF8] border-[#C8E0CC] text-[#2F5E3C] hover:bg-[#E3F1E5]'
                          }`}
                        >
                          <div className="text-xs font-black leading-tight">{track.name}</div>
                          <div
                            className={`text-[10px] font-semibold mt-1 leading-tight ${
                              isManualSelected ? 'text-[#E3F5E7]' : 'text-[#558A63]'
                            }`}
                          >
                            {isManualSelected
                              ? 'Dipilih'
                              : isAutoPlayingThis
                              ? 'Diputar'
                              : 'Pilih'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Suara Pemandu */}
              <div className="bg-[#EEF5FA] border-2 border-[#C5DCEB] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {audioSettings.voiceEnabled ? (
                      <Volume2 className="w-5 h-5 text-[#3D79B0]" />
                    ) : (
                      <VolumeX className="w-5 h-5 text-[#C25944]" />
                    )}
                    <span className="font-black text-[#2C5880]">Suara Pemandu</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateAudioSettings({ voiceEnabled: !audioSettings.voiceEnabled });
                      playSfx('click');
                    }}
                    className={`px-4 py-1.5 rounded-full font-black text-xs transition cursor-pointer ${
                      audioSettings.voiceEnabled
                        ? 'bg-[#5B9BD5] text-white'
                        : 'bg-[#D6CFC4] text-[#6B6158]'
                    }`}
                  >
                    {audioSettings.voiceEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-[#3D79B0] mb-1">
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
                    className="w-full accent-[#5B9BD5] cursor-pointer disabled:opacity-40"
                  />
                </div>

                {audioSettings.naturalVoiceReady ? (
                  <div className="flex items-center gap-2 bg-[#FFFDF8] border border-[#C8E0CC] text-[#3B774B] text-xs font-bold px-3 py-2 rounded-xl">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Suara Pemandu Natural Aktif</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {browserVoices.length > 0 && (
                      <div>
                        <label className="block text-xs font-bold text-[#2C5880] mb-1">
                          Suara Cadangan Browser:
                        </label>
                        <select
                          value={audioSettings.selectedVoiceURI}
                          onChange={(e) =>
                            updateAudioSettings({ selectedVoiceURI: e.target.value })
                          }
                          className="w-full text-xs font-bold bg-[#FFFDF8] border-2 border-[#C5DCEB] rounded-xl px-3 py-2 text-[#3D332C]"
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
                  className="w-full py-2.5 rounded-xl bg-[#5B9BD5] hover:bg-[#498AC6] text-white font-black text-sm flex items-center justify-center gap-2 border-b-4 border-[#3D79B0] cursor-pointer active:translate-y-0.5 transition"
                >
                  <Mic className="w-4 h-4" /> Tes Suara Pemandu
                </button>
              </div>

              {/* Efek Suara Kayu */}
              <div className="flex items-center justify-between bg-[#FCF5E3] border-2 border-[#E9D7AC] rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-[#BC821F]" />
                  <span className="font-black text-[#7A5410]">Efek Suara Tombol</span>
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
                      ? 'bg-[#E5A93B] text-white'
                      : 'bg-[#D6CFC4] text-[#6B6158]'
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
        <div className="fixed inset-0 bg-[#3D332C]/45 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="craft-surface rounded-[30px] max-w-md w-full p-6 border-2">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-2xl font-bold text-[#3D332C]">
                {activeProfile ? 'Profil Pemain' : 'Simpan Progres Cloud'}
              </h3>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="p-2 rounded-full bg-[#F3EBD9] hover:bg-[#E8DEC7] text-[#4A3F35] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeProfile ? (
              <div className="text-center space-y-4 py-2">
                <div className="w-28 h-28 mx-auto rounded-3xl bg-[#FDF1D6] border-2 border-[#E6CFA0] flex items-center justify-center animate-storybook-breathe">
                  <AvatarArt avatar={activeProfile.avatar} mood="happy" className="w-24 h-24" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-[#3D332C]">{activeProfile.name}</p>
                  <p className="text-sm text-[#48895A] font-bold flex items-center justify-center gap-1 mt-1">
                    {isFirebaseReady && activeProfile.isCloud ? (
                      <>
                        <Cloud className="w-4 h-4" /> Tersinkron otomatis antar HP, iPad & PC
                      </>
                    ) : (
                      <>
                        <CloudOff className="w-4 h-4 text-[#8A7B6E]" /> Mode Lokal (Firebase belum
                        aktif)
                      </>
                    )}
                  </p>
                </div>

                <div className="bg-[#F6EFE2] border border-[#E5D7BF] rounded-2xl p-3 text-xs text-[#5E5044] text-left">
                  Untuk membuka progres yang sama di perangkat lain, cukup masukkan{' '}
                  <strong>Nama</strong> dan <strong>PIN 4 angka</strong> yang sama.
                </div>

                <button
                  type="button"
                  onClick={handleSwitchProfile}
                  className="w-full py-3 rounded-2xl bg-[#FCECE8] hover:bg-[#F7DCD5] text-[#B54C38] font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Ganti Profil Anak
                </button>
              </div>
            ) : (
              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <p className="text-sm text-[#6E6054]">
                  Masukkan <strong>Nama</strong> & <strong>PIN 4 angka</strong> agar bintang dan
                  stiker bisa sinkron di HP, iPad, dan PC.
                </p>

                {profileInfo && (
                  <div className="bg-[#EAF3FA] text-[#31689B] text-xs font-semibold p-3 rounded-xl">
                    {profileInfo}
                  </div>
                )}

                {profileError && (
                  <div className="bg-[#FCECE8] text-[#B54C38] text-xs font-bold p-3 rounded-xl">
                    {profileError}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-bold text-[#4A3F35] mb-1">
                    Nama Panggilan Anak
                  </label>
                  <input
                    type="text"
                    value={inputName}
                    onChange={(e) => setInputName(e.target.value)}
                    placeholder="Contoh: Alya"
                    maxLength={15}
                    className="w-full px-4 py-3 rounded-2xl bg-[#FFFDF8] border-2 border-[#E3D5BC] focus:border-[#5B9BD5] focus:outline-none font-bold text-[#3D332C]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#4A3F35] mb-1">
                    PIN Rahasia (4 Angka)
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={inputPin}
                    onChange={(e) => setInputPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="Contoh: 1234"
                    maxLength={4}
                    className="w-full px-4 py-3 rounded-2xl bg-[#FFFDF8] border-2 border-[#E3D5BC] focus:border-[#5B9BD5] focus:outline-none font-bold tracking-widest text-[#3D332C]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#4A3F35] mb-2">
                    Pilih Karakter Teman Belajar
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {AVATAR_OPTIONS.map((emoji) => (
                      <button
                        type="button"
                        key={emoji}
                        onClick={() => {
                          playSfx('click');
                          setSelectedAvatar(emoji);
                        }}
                        className={`p-2 rounded-2xl border-2 flex items-center justify-center transition cursor-pointer ${
                          selectedAvatar === emoji
                            ? 'bg-[#FDF1D6] border-[#E5A93B] scale-105'
                            : 'bg-[#FAF5EB] border-[#E7DCC6] hover:bg-[#F3EBD9]'
                        }`}
                      >
                        <AvatarArt avatar={emoji} className="w-11 h-11" />
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loadingProfile}
                  className="w-full py-3.5 rounded-2xl bg-[#67AE7A] hover:bg-[#589E6B] disabled:opacity-50 text-white font-black text-lg border-b-4 border-[#48895A] cursor-pointer active:translate-y-0.5 transition"
                >
                  {loadingProfile ? 'Menghubungkan...' : 'Mulai Bermain'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="w-full py-2 text-sm font-bold text-[#8A7B6E] hover:text-[#4A3F35] cursor-pointer"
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