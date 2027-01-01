import { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Star,
  Award,
  Lock,
  X,
  Cloud,
  CloudOff,
  UserCircle2,
  LogOut,
} from 'lucide-react';
import { setMuted, getMuted, playSfx, speak } from './utils/sound';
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
} from './utils/storage';
import BacaSukuKata from './games/BacaSukuKata';
import HitungSeru from './games/HitungSeru';
import TebakPola from './games/TebakPola';
import JalurLogika from './games/JalurLogika';
import TangkapBalon from './games/TangkapBalon';

const GAME_MODULES = [
  {
    id: 'baca',
    title: 'Baca Suku Kata',
    desc: 'Susun suku kata jadi kata bergambar',
    emoji: '📖',
    color: 'from-pink-400 to-rose-500 border-rose-700',
    ready: true,
  },
  {
    id: 'hitung',
    title: 'Hitung Seru',
    desc: 'Tambah & kurang gambar 1–20',
    emoji: '🧮',
    color: 'from-sky-400 to-blue-500 border-blue-700',
    ready: true,
  },
  {
    id: 'pola',
    title: 'Tebak Pola',
    desc: 'Lanjutkan urutan gambar & logika',
    emoji: '🧩',
    color: 'from-amber-400 to-orange-500 border-orange-700',
    ready: true,
  },
  {
    id: 'logika',
    title: 'Jalur Logika',
    desc: 'Arahkan kelinci ke wortel',
    emoji: '🐰',
    color: 'from-emerald-400 to-green-500 border-green-700',
    ready: true,
  },
  {
    id: 'motorik',
    title: 'Tangkap Balon',
    desc: 'Cari huruf & angka melayang',
    emoji: '🎈',
    color: 'from-violet-400 to-purple-500 border-purple-700',
    ready: true,
  },
];

export default function App() {
  const [activeGame, setActiveGame] = useState(null);
  const [muted, setMutedState] = useState(getMuted());
  const [activeProfile, setActiveProfile] = useState(() => getSavedProfile());
  const [progress, setProgress] = useState(() =>
    loadCachedProgress(getSavedProfile()?.id || 'guest')
  );
  const [showStickers, setShowStickers] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(() => !getSavedProfile());

  const [inputName, setInputName] = useState('');
  const [inputPin, setInputPin] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_OPTIONS[0]);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileInfo, setProfileInfo] = useState('');

  useEffect(() => {
    if (!activeProfile?.id) {
      setProgress(loadCachedProgress('guest'));
      return;
    }
    setProgress(loadCachedProgress(activeProfile.id));
    const unsubscribe = subscribeProgress(activeProfile.id, (syncedData) => {
      setProgress(syncedData);
    });
    return () => unsubscribe();
  }, [activeProfile]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) playSfx('click');
  };

  const handleOpenGame = (mod) => {
    if (!mod.ready) {
      playSfx('click');
      speak(`Permainan ${mod.title} segera hadir ya!`);
      return;
    }
    playSfx('click');
    setActiveGame(mod.id);
  };

  const handleGameComplete = (starsEarned) => {
    const result = addReward(activeProfile, progress, starsEarned);
    setProgress(result.progress);
    return result;
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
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
      setActiveProfile(result.profile);
      setProgress(result.progress);
      playSfx('win');
      speak(
        result.isExisting
          ? `Selamat datang kembali, ${result.profile.name}!`
          : `Halo ${result.profile.name}, selamat bermain!`
      );
      setShowProfileModal(false);
      setInputName('');
      setInputPin('');
    } catch {
      setProfileError('Gagal terhubung ke cloud. Periksa koneksi internet atau konfigurasi Firebase.');
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleSwitchProfile = () => {
    playSfx('click');
    saveActiveProfile(null);
    setActiveProfile(null);
    setProfileInfo('Profil keluar. Masukkan nama & PIN lain untuk berganti akun.');
    setShowProfileModal(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-100 via-indigo-50 to-amber-100 p-4 sm:p-6 flex flex-col">
      <header className="max-w-4xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 mb-6 bg-white/85 backdrop-blur px-4 py-3 rounded-3xl shadow-md">
        <div
          onClick={() => setActiveGame(null)}
          className="flex items-center gap-2 cursor-pointer"
        >
          <span className="text-3xl">🎒</span>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-indigo-700 leading-tight">
              Petualangan TK B
            </h1>
            <p className="text-xs text-gray-500 font-semibold">Main Sambil Belajar</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              playSfx('click');
              setProfileError('');
              setProfileInfo('');
              setShowProfileModal(true);
            }}
            className="flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 px-3 py-2 rounded-2xl border-2 border-indigo-200 text-indigo-800 font-bold text-sm cursor-pointer"
            title="Profil & Sinkronisasi Cloud"
          >
            {activeProfile ? (
              <>
                <span className="text-lg leading-none">{activeProfile.avatar}</span>
                <span className="max-w-[75px] truncate">{activeProfile.name}</span>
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

          <div className="flex items-center gap-1 bg-yellow-100 px-3 py-2 rounded-2xl border-2 border-yellow-300">
            <Star className="w-5 h-5 text-yellow-500 fill-yellow-400" />
            <span className="font-black text-yellow-800">{progress.stars}</span>
          </div>

          <button
            onClick={() => {
              playSfx('click');
              setShowStickers(true);
            }}
            className="flex items-center gap-1 bg-purple-100 hover:bg-purple-200 px-3 py-2 rounded-2xl border-2 border-purple-300 text-purple-800 font-bold cursor-pointer"
          >
            <Award className="w-5 h-5 text-purple-600" />
            <span className="hidden sm:inline">Stiker</span>
            <span>({progress.stickers.length})</span>
          </button>

          <button
            onClick={toggleMute}
            className="p-2.5 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer"
            title={muted ? 'Nyalakan Suara' : 'Matikan Suara'}
          >
            {muted ? (
              <VolumeX className="w-5 h-5 text-red-500" />
            ) : (
              <Volume2 className="w-5 h-5 text-green-600" />
            )}
          </button>
        </div>
      </header>

      <main className="max-w-4xl w-full mx-auto flex-1">
        {activeGame === 'baca' ? (
          <BacaSukuKata
            onBack={() => setActiveGame(null)}
            onComplete={handleGameComplete}
          />
        ) : activeGame === 'hitung' ? (
          <HitungSeru
            onBack={() => setActiveGame(null)}
            onComplete={handleGameComplete}
          />
        ) : activeGame === 'pola' ? (
          <TebakPola
            onBack={() => setActiveGame(null)}
            onComplete={handleGameComplete}
          />
        ) : activeGame === 'logika' ? (
          <JalurLogika
            onBack={() => setActiveGame(null)}
            onComplete={handleGameComplete}
          />
        ) : activeGame === 'motorik' ? (
          <TangkapBalon
            onBack={() => setActiveGame(null)}
            onComplete={handleGameComplete}
          />
        ) : (
          <div>
            <div className="text-center mb-6">
              <h2 className="text-2xl sm:text-3xl font-black text-indigo-800 mb-1">
                {activeProfile
                  ? `Halo ${activeProfile.name}, Mau Main Apa? 🌟`
                  : 'Mau Main Apa Hari Ini? 🌟'}
              </h2>
              <p className="text-gray-600 font-medium">
                Pilih permainan di bawah untuk mengumpulkan bintang dan stiker!
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {GAME_MODULES.map((mod) => (
                <button
                  key={mod.id}
                  onClick={() => handleOpenGame(mod)}
                  className={`relative text-left p-6 rounded-3xl bg-gradient-to-br ${mod.color} text-white shadow-lg border-b-4 transition-all cursor-pointer ${
                    mod.ready
                      ? 'hover:scale-[1.02] active:scale-95'
                      : 'opacity-75 grayscale-[30%]'
                  }`}
                >
                  {!mod.ready && (
                    <span className="absolute top-4 right-4 bg-black/25 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Tahap Berikutnya
                    </span>
                  )}
                  <div className="text-5xl mb-3">{mod.emoji}</div>
                  <h3 className="text-2xl font-black mb-1">{mod.title}</h3>
                  <p className="text-white/90 text-sm font-medium">{mod.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="text-center text-xs text-gray-500 mt-8 font-semibold">
        Petualangan Belajar TK B • Created by HRD
      </footer>

      {showStickers && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border-4 border-purple-300">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-2xl font-black text-purple-700">🏆 Buku Stikerku</h3>
              <button
                onClick={() => setShowStickers(false)}
                className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {ALL_STICKERS.map((sticker) => {
                const unlocked = progress.stickers.includes(sticker.id);
                return (
                  <div
                    key={sticker.id}
                    className={`p-3 rounded-2xl text-center border-2 ${
                      unlocked
                        ? 'bg-purple-50 border-purple-300'
                        : 'bg-gray-100 border-gray-200 opacity-50'
                    }`}
                  >
                    <div className="text-4xl mb-1">{unlocked ? sticker.emoji : '❓'}</div>
                    <p className="text-xs font-bold text-gray-700 truncate">
                      {unlocked ? sticker.name : 'Terkunci'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showProfileModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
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
                <div className="text-7xl">{activeProfile.avatar}</div>
                <div>
                  <p className="text-2xl font-black text-gray-800">{activeProfile.name}</p>
                  <p className="text-sm text-emerald-600 font-bold flex items-center justify-center gap-1 mt-1">
                    {isFirebaseReady && activeProfile.isCloud ? (
                      <>
                        <Cloud className="w-4 h-4" /> Tersinkron otomatis antar HP, iPad & PC
                      </>
                    ) : (
                      <>
                        <CloudOff className="w-4 h-4 text-gray-500" /> Mode Lokal (Firebase belum aktif)
                      </>
                    )}
                  </p>
                </div>

                <div className="bg-indigo-50 rounded-2xl p-3 text-xs text-indigo-800 text-left">
                  Untuk membuka progres yang sama di perangkat lain, cukup masukkan <strong>Nama</strong> dan <strong>PIN 4 angka</strong> yang sama.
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
                  Masukkan <strong>Nama</strong> & <strong>PIN 4 angka</strong> agar bintang dan stiker bisa sinkron di HP, iPad, dan PC.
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