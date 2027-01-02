const INK = '#3D332C';

/* Ikon Tas Sekolah Buku Cerita untuk Header */
export function BrandBackpackArt({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M23 16C23 10.5 27 7 32 7C37 7 41 10.5 41 16" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <rect x="11" y="25" width="7" height="19" rx="3.5" fill="#E5A93B" stroke={INK} strokeWidth="2.8" />
      <rect x="46" y="25" width="7" height="19" rx="3.5" fill="#E5A93B" stroke={INK} strokeWidth="2.8" />
      <rect x="15" y="15" width="34" height="41" rx="13" fill="#E87A64" stroke={INK} strokeWidth="3" />
      <path d="M16 26C16 19 22 15 32 15C42 15 48 19 48 26V30C48 33 44 35 32 35C20 35 16 33 16 30V26Z" fill="#F29B82" stroke={INK} strokeWidth="2.8" />
      <rect x="22" y="38" width="20" height="13" rx="5" fill="#FFFDF8" stroke={INK} strokeWidth="2.6" />
      <line x1="26" y1="43" x2="38" y2="43" stroke="#5B9BD5" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="32" cy="31" r="3" fill="#E5A93B" stroke={INK} strokeWidth="2.2" />
    </svg>
  );
}

/* Latar Pemandangan Kertas Buku Cerita (Bukit Halus, Awan Kertas, Matahari Hangat) */
export function StoryScenery() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      {/* Matahari Kertas Hangat */}
      <svg
        viewBox="0 0 140 140"
        fill="none"
        className="absolute -top-6 right-[6%] w-28 h-28 sm:w-36 sm:h-36 opacity-80"
      >
        <circle cx="70" cy="70" r="34" fill="#F9DA8B" stroke="#E5B24C" strokeWidth="2.5" strokeDasharray="6 6" />
        <circle cx="70" cy="70" r="24" fill="#FCE6A8" />
      </svg>

      {/* Awan Kertas Kiri */}
      <svg
        viewBox="0 0 180 80"
        fill="none"
        className="absolute top-16 left-[4%] w-32 sm:w-44 opacity-75 animate-cloud-drift"
      >
        <path
          d="M28 60H148C160 60 168 52 168 42C168 33 161 25 151 24C147 12 135 5 121 5C108 5 96 12 91 22C86 18 80 16 73 16C58 16 46 26 44 40C34 40 24 46 24 54C24 58 26 60 28 60Z"
          fill="#FFFDF8"
          stroke="#E7DEC9"
          strokeWidth="2.5"
        />
      </svg>

      {/* Awan Kertas Kanan */}
      <svg
        viewBox="0 0 160 72"
        fill="none"
        className="absolute top-36 right-[10%] w-28 sm:w-36 opacity-65 animate-cloud-drift"
        style={{ animationDelay: '-7s' }}
      >
        <path
          d="M24 54H134C144 54 150 47 150 38C150 30 144 24 136 23C132 13 122 6 110 6C98 6 88 12 84 21C78 17 70 16 63 18C52 21 44 30 43 40C33 40 22 45 22 50C22 53 23 54 24 54Z"
          fill="#FFFDF8"
          stroke="#E7DEC9"
          strokeWidth="2.5"
        />
      </svg>

      {/* Perbukitan Kertas di Bawah Layar */}
      <svg
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        fill="none"
        className="absolute bottom-0 inset-x-0 w-full h-28 sm:h-40 opacity-70"
      >
        <path
          d="M0 145C240 65 460 190 740 120C1020 50 1240 140 1440 95V220H0V145Z"
          fill="#DFECD9"
        />
        <path
          d="M0 175C310 115 580 205 920 150C1160 112 1320 165 1440 145V220H0V175Z"
          fill="#CDE2C5"
        />
      </svg>
    </div>
  );
}

/* Avatar Hewan & Karakter Bergaya Buku Cerita (Kompatibel 100% dengan AVATAR_OPTIONS Firebase) */
export function AvatarArt({ avatar = '🦊', mood = 'normal', className = 'w-16 h-16' }) {
  const isHappy = mood === 'happy' || mood === 'celebrate';

  // Singa
  if (avatar === '🦁') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <circle cx="40" cy="41" r="29" fill="#D97B38" stroke={INK} strokeWidth="2.8" strokeDasharray="10 4" />
        <circle cx="40" cy="41" r="26" fill="#E39042" stroke={INK} strokeWidth="2.8" />
        <circle cx="21" cy="24" r="7" fill="#F4C776" stroke={INK} strokeWidth="2.6" />
        <circle cx="59" cy="24" r="7" fill="#F4C776" stroke={INK} strokeWidth="2.6" />
        <circle cx="40" cy="42" r="20" fill="#F8D284" stroke={INK} strokeWidth="2.8" />
        <ellipse cx="32" cy="40" rx="2.7" ry="3.2" fill={INK} className="animate-eye-blink" />
        <ellipse cx="48" cy="40" rx="2.7" ry="3.2" fill={INK} className="animate-eye-blink" />
        <circle cx="26" cy="45" r="3.4" fill="#F29B82" opacity="0.65" />
        <circle cx="54" cy="45" r="3.4" fill="#F29B82" opacity="0.65" />
        <path d="M36 46H44L40 50Z" fill="#7D4C32" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <path d={isHappy ? 'M34 52C36 56 44 56 46 52' : 'M35 53C38 55 42 55 45 53'} stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  // Kelinci
  if (avatar === '🐰') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <ellipse cx="29" cy="20" rx="6.5" ry="15" transform="rotate(-10 29 20)" fill="#FFFDF8" stroke={INK} strokeWidth="2.8" />
        <ellipse cx="29" cy="21" rx="3" ry="9" transform="rotate(-10 29 21)" fill="#F7B7B2" />
        <ellipse cx="51" cy="20" rx="6.5" ry="15" transform="rotate(10 51 20)" fill="#FFFDF8" stroke={INK} strokeWidth="2.8" />
        <ellipse cx="51" cy="21" rx="3" ry="9" transform="rotate(10 51 21)" fill="#F7B7B2" />
        <circle cx="40" cy="48" r="22" fill="#FFFDF8" stroke={INK} strokeWidth="2.8" />
        <ellipse cx="32" cy="45" rx="2.7" ry="3.2" fill={INK} className="animate-eye-blink" />
        <ellipse cx="48" cy="45" rx="2.7" ry="3.2" fill={INK} className="animate-eye-blink" />
        <circle cx="25" cy="51" r="3.8" fill="#F7B7B2" opacity="0.7" />
        <circle cx="55" cy="51" r="3.8" fill="#F7B7B2" opacity="0.7" />
        <ellipse cx="40" cy="50" rx="3.2" ry="2.2" fill="#E87A64" />
        <path d={isHappy ? 'M34 55C37 59 43 59 46 55' : 'M36 55C38 57 42 57 44 55'} stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
      </svg>
    );
  }

  // Dinosaurus
  if (avatar === '🦖') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <path d="M26 17L32 10L36 18L44 11L47 19L55 16L54 25" fill="#E5A93B" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        <rect x="18" y="21" width="44" height="44" rx="20" fill="#77B882" stroke={INK} strokeWidth="2.8" />
        <ellipse cx="40" cy="55" rx="14" ry="8" fill="#C9E4C5" />
        <circle cx="31" cy="39" r="3.2" fill={INK} className="animate-eye-blink" />
        <circle cx="49" cy="39" r="3.2" fill={INK} className="animate-eye-blink" />
        <circle cx="25" cy="45" r="3.5" fill="#F29B82" opacity="0.65" />
        <circle cx="55" cy="45" r="3.5" fill="#F29B82" opacity="0.65" />
        <path d={isHappy ? 'M33 48C36 53 44 53 47 48' : 'M34 49C37 52 43 52 46 49'} stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  // Unicorn
  if (avatar === '🦄') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <path d="M40 8L34 25H46L40 8Z" fill="#F2C96B" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M22 25L18 14L30 20" fill="#FFFDF8" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M58 25L62 14L50 20" fill="#FFFDF8" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <circle cx="40" cy="45" r="22" fill="#FFFDF8" stroke={INK} strokeWidth="2.8" />
        <path d="M24 31C31 23 48 23 56 32C49 34 33 34 24 31Z" fill="#B592D6" stroke={INK} strokeWidth="2.4" />
        <ellipse cx="32" cy="44" rx="2.6" ry="3.1" fill={INK} className="animate-eye-blink" />
        <ellipse cx="48" cy="44" rx="2.6" ry="3.1" fill={INK} className="animate-eye-blink" />
        <circle cx="25" cy="49" r="3.6" fill="#F5A7B8" opacity="0.7" />
        <circle cx="55" cy="49" r="3.6" fill="#F5A7B8" opacity="0.7" />
        <ellipse cx="40" cy="54" rx="11" ry="7" fill="#FBE3EA" stroke={INK} strokeWidth="2.2" />
        <path d="M36 55C38 57 42 57 44 55" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  // Kucing
  if (avatar === '🐱') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <path d="M20 35L18 15L34 24" fill="#F3B86A" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M60 35L62 15L46 24" fill="#F3B86A" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <circle cx="40" cy="45" r="22" fill="#F6C57D" stroke={INK} strokeWidth="2.8" />
        <line x1="36" y1="24" x2="36" y2="30" stroke="#D1883C" strokeWidth="3" strokeLinecap="round" />
        <line x1="40" y1="23" x2="40" y2="31" stroke="#D1883C" strokeWidth="3" strokeLinecap="round" />
        <line x1="44" y1="24" x2="44" y2="30" stroke="#D1883C" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="32" cy="44" rx="2.7" ry="3.2" fill={INK} className="animate-eye-blink" />
        <ellipse cx="48" cy="44" rx="2.7" ry="3.2" fill={INK} className="animate-eye-blink" />
        <path d="M37 49H43L40 52Z" fill="#E87A64" />
        <path d="M34 54C36 56 39 55 40 53C41 55 44 56 46 54" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <line x1="15" y1="47" x2="24" y2="48" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <line x1="16" y1="53" x2="24" y2="52" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <line x1="56" y1="48" x2="65" y2="47" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <line x1="56" y1="52" x2="64" y2="53" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // Panda
  if (avatar === '🐼') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <circle cx="22" cy="24" r="9" fill="#463E39" stroke={INK} strokeWidth="2.8" />
        <circle cx="58" cy="24" r="9" fill="#463E39" stroke={INK} strokeWidth="2.8" />
        <circle cx="40" cy="45" r="22" fill="#FFFDF8" stroke={INK} strokeWidth="2.8" />
        <ellipse cx="31" cy="43" rx="6.5" ry="7.5" transform="rotate(-14 31 43)" fill="#463E39" />
        <ellipse cx="49" cy="43" rx="6.5" ry="7.5" transform="rotate(14 49 43)" fill="#463E39" />
        <circle cx="31.5" cy="42.5" r="2.2" fill="#FFFDF8" className="animate-eye-blink" />
        <circle cx="48.5" cy="42.5" r="2.2" fill="#FFFDF8" className="animate-eye-blink" />
        <ellipse cx="40" cy="50" rx="3.5" ry="2.4" fill="#463E39" />
        <path d={isHappy ? 'M35 55C37 58 43 58 45 55' : 'M36 55C38 57 42 57 44 55'} stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  // Roket
  if (avatar === '🚀') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <path d="M26 52L16 61L27 60" fill="#E87A64" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M54 52L64 61L53 60" fill="#E87A64" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M33 61C34 69 40 73 40 73C40 73 46 69 47 61Z" fill="#F2B84B" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M40 10C51 20 55 37 53 59H27C25 37 29 20 40 10Z" fill="#FFFDF8" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M40 10C46 15 50 22 51.5 28H28.5C30 22 34 15 40 10Z" fill="#E87A64" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <circle cx="40" cy="40" r="8.5" fill="#7AC2DC" stroke={INK} strokeWidth="2.6" />
        <circle cx="37.5" cy="38" r="2.2" fill="#FFFDF8" opacity="0.85" />
      </svg>
    );
  }

  // Kupu-kupu
  if (avatar === '🦋') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <ellipse cx="24" cy="35" rx="15" ry="12" transform="rotate(-18 24 35)" fill="#7AB5DF" stroke={INK} strokeWidth="2.6" />
        <ellipse cx="56" cy="35" rx="15" ry="12" transform="rotate(18 56 35)" fill="#7AB5DF" stroke={INK} strokeWidth="2.6" />
        <ellipse cx="27" cy="52" rx="11" ry="9" transform="rotate(15 27 52)" fill="#F3B86A" stroke={INK} strokeWidth="2.6" />
        <ellipse cx="53" cy="52" rx="11" ry="9" transform="rotate(-15 53 52)" fill="#F3B86A" stroke={INK} strokeWidth="2.6" />
        <circle cx="22" cy="34" r="4" fill="#FFFDF8" opacity="0.7" />
        <circle cx="58" cy="34" r="4" fill="#FFFDF8" opacity="0.7" />
        <rect x="36" y="24" width="8" height="36" rx="4" fill="#5E4D42" stroke={INK} strokeWidth="2.5" />
        <path d="M38 24C35 17 31 15 28 16" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M42 24C45 17 49 15 52 16" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  // Default: Kiko si Rubah (Maskot Utama Buku Cerita)
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <path d="M18 37L17 13L35 24" fill="#E67E45" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M21 31L21 19L30 25" fill="#FBE5C8" />
      <path d="M62 37L63 13L45 24" fill="#E67E45" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M59 31L59 19L50 25" fill="#FBE5C8" />
      <ellipse cx="40" cy="46" rx="24" ry="21" fill="#E67E45" stroke={INK} strokeWidth="2.8" />
      <path d="M17 47C22 43 32 45 40 53C48 45 58 43 63 47C61 59 52 67 40 67C28 67 19 59 17 47Z" fill="#FFFDF8" stroke={INK} strokeWidth="2.4" />
      <ellipse cx="31" cy="43" rx="2.7" ry="3.2" fill={INK} className="animate-eye-blink" />
      <ellipse cx="49" cy="43" rx="2.7" ry="3.2" fill={INK} className="animate-eye-blink" />
      <circle cx="24" cy="49" r="3.5" fill="#F29B82" opacity="0.65" />
      <circle cx="56" cy="49" r="3.5" fill="#F29B82" opacity="0.65" />
      <ellipse cx="40" cy="52" rx="3.8" ry="2.8" fill={INK} />
      <path d={isHappy ? 'M34 57C37 61 43 61 46 57' : 'M36 58C38 60 42 60 44 58'} stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
    </svg>
  );
}

/* Ilustrasi Kustom 6 Modul Game (Gaya Buku Cerita & Mainan Kayu) */
export function GameModuleArt({ id, className = 'w-16 h-16' }) {
  if (id === 'baca') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <path d="M12 24C12 20 15 18 19 18H37C39 18 40 20 40 22V58C40 58 34 55 26 55C18 55 12 58 12 58V24Z" fill="#FFFDF8" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M68 24C68 20 65 18 61 18H43C41 18 40 20 40 22V58C40 58 46 55 54 55C62 55 68 58 68 58V24Z" fill="#FFF8EA" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <rect x="17" y="25" width="16" height="16" rx="4" fill="#F4C776" stroke={INK} strokeWidth="2.2" />
        <path d="M22 37L25 29L28 37M23 35H27" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="18" y1="47" x2="33" y2="47" stroke="#D1C3AC" strokeWidth="3" strokeLinecap="round" />
        <line x1="47" y1="28" x2="62" y2="28" stroke="#5B9BD5" strokeWidth="3" strokeLinecap="round" />
        <line x1="47" y1="36" x2="60" y2="36" stroke="#D1C3AC" strokeWidth="3" strokeLinecap="round" />
        <line x1="47" y1="44" x2="58" y2="44" stroke="#D1C3AC" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'hitung') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <rect x="13" y="16" width="54" height="48" rx="10" fill="#F5E4C3" stroke={INK} strokeWidth="3" />
        <rect x="19" y="22" width="42" height="36" rx="5" fill="#FFFDF8" stroke={INK} strokeWidth="2.2" />
        <line x1="20" y1="31" x2="60" y2="31" stroke="#A6937C" strokeWidth="2.5" />
        <line x1="20" y1="41" x2="60" y2="41" stroke="#A6937C" strokeWidth="2.5" />
        <line x1="20" y1="51" x2="60" y2="51" stroke="#A6937C" strokeWidth="2.5" />
        <circle cx="29" cy="31" r="4.5" fill="#E87A64" stroke={INK} strokeWidth="2" />
        <circle cx="39" cy="31" r="4.5" fill="#E87A64" stroke={INK} strokeWidth="2" />
        <circle cx="51" cy="31" r="4.5" fill="#E5A93B" stroke={INK} strokeWidth="2" />
        <circle cx="28" cy="41" r="4.5" fill="#67AE7A" stroke={INK} strokeWidth="2" />
        <circle cx="48" cy="41" r="4.5" fill="#5B9BD5" stroke={INK} strokeWidth="2" />
        <circle cx="32" cy="51" r="4.5" fill="#9678C4" stroke={INK} strokeWidth="2" />
        <circle cx="43" cy="51" r="4.5" fill="#9678C4" stroke={INK} strokeWidth="2" />
        <circle cx="53" cy="51" r="4.5" fill="#E87A64" stroke={INK} strokeWidth="2" />
      </svg>
    );
  }

  if (id === 'pola') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <rect x="13" y="13" width="24" height="24" rx="7" fill="#FFFDF8" stroke={INK} strokeWidth="2.8" />
        <circle cx="25" cy="25" r="7" fill="#E87A64" stroke={INK} strokeWidth="2.2" />
        <rect x="43" y="13" width="24" height="24" rx="7" fill="#FFFDF8" stroke={INK} strokeWidth="2.8" />
        <path d="M55 18L62 31H48L55 18Z" fill="#5B9BD5" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <rect x="13" y="43" width="24" height="24" rx="7" fill="#FFFDF8" stroke={INK} strokeWidth="2.8" />
        <path d="M25 48L32 61H18L25 48Z" fill="#67AE7A" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <rect x="43" y="43" width="24" height="24" rx="7" fill="#FBE6A2" stroke={INK} strokeWidth="2.8" strokeDasharray="5 4" />
        <path d="M52 52C52 50 53.5 49 55.3 49C57 49 58.3 50 58.3 51.6C58.3 53 57 53.8 55.8 54.6C55.2 55 55 55.4 55 56.4" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="55" cy="60.5" r="1.6" fill={INK} />
      </svg>
    );
  }

  if (id === 'logika') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <ellipse cx="40" cy="62" rx="28" ry="8" fill="#B7D9A8" stroke={INK} strokeWidth="2.4" />
        <path d="M23 59C29 52 36 53 45 55" stroke="#FFFDF8" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="5 6" />
        {/* Kelinci mini */}
        <ellipse cx="22" cy="27" rx="3.5" ry="9" transform="rotate(-10 22 27)" fill="#FFFDF8" stroke={INK} strokeWidth="2.4" />
        <ellipse cx="32" cy="27" rx="3.5" ry="9" transform="rotate(10 32 27)" fill="#FFFDF8" stroke={INK} strokeWidth="2.4" />
        <circle cx="27" cy="43" r="12" fill="#FFFDF8" stroke={INK} strokeWidth="2.6" />
        <circle cx="23.5" cy="42" r="1.8" fill={INK} />
        <circle cx="30.5" cy="42" r="1.8" fill={INK} />
        <circle cx="27" cy="45.5" r="2" fill="#E87A64" />
        {/* Wortel */}
        <path d="M56 32L66 25M57 32L62 21M55 31L55 21" stroke="#4F9A65" strokeWidth="3" strokeLinecap="round" />
        <path d="M47 55L53 33C54 30 62 32 61 36L50 56C49 58 46.5 57 47 55Z" fill="#EE8336" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
    );
  }

  if (id === 'motorik') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <path d="M26 52C26 60 29 64 27 70" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M53 50C53 58 50 64 52 70" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M40 46C40 55 41 62 40 70" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="26" cy="36" rx="13" ry="16" fill="#E87A64" stroke={INK} strokeWidth="2.6" />
        <ellipse cx="54" cy="34" rx="13" ry="16" fill="#E5A93B" stroke={INK} strokeWidth="2.6" />
        <ellipse cx="40" cy="29" rx="14" ry="17" fill="#FFFDF8" stroke={INK} strokeWidth="2.8" />
        <ellipse cx="40" cy="29" rx="10" ry="13" fill="#7AC2DC" opacity="0.45" />
        <path d="M35 34L40 22L45 34M37 31H43" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // Latihan Menulis (Krayon & Kertas)
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <rect x="13" y="16" width="44" height="50" rx="8" fill="#FFFDF8" stroke={INK} strokeWidth="2.8" />
      <line x1="20" y1="30" x2="50" y2="30" stroke="#BBDDF0" strokeWidth="2.2" />
      <line x1="20" y1="42" x2="50" y2="42" stroke="#F4B7B2" strokeWidth="2.2" strokeDasharray="4 4" />
      <line x1="20" y1="54" x2="50" y2="54" stroke="#BBDDF0" strokeWidth="2.2" />
      <path d="M23 51C26 34 33 34 35 51M25 45H33" stroke="#4CA6A8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Krayon Miring */}
      <g transform="rotate(32 54 44)">
        <rect x="48" y="22" width="12" height="34" rx="3" fill="#E87A64" stroke={INK} strokeWidth="2.6" />
        <rect x="48" y="30" width="12" height="16" fill="#FBE6A2" stroke={INK} strokeWidth="2.2" />
        <path d="M48 56L54 66L60 56H48Z" fill="#E87A64" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/* Ilustrasi Lencana Level (Mudah / Sulit) */
export function LevelBadgeArt({ level = 1, className = 'w-14 h-14' }) {
  if (level === 1) {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path d="M32 50V28" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M32 34C22 34 15 27 16 17C26 17 32 23 32 34Z" fill="#8CD095" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M32 31C42 31 49 24 48 14C38 14 32 20 32 31Z" fill="#67AE7A" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M20 48H44L41 57H23L20 48Z" fill="#D98B5F" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path d="M22 44L17 58L28 53L32 58L36 53L47 58L42 44" fill="#E87A64" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="32" cy="29" r="18" fill="#F5C754" stroke={INK} strokeWidth="2.8" />
      <path d="M32 18L35.4 24.8L43 26L37.5 31.3L38.8 38.8L32 35.2L25.2 38.8L26.5 31.3L21 26L28.6 24.8L32 18Z" fill="#FFFDF8" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

/* Lencana Peringkat Bintang */
export function RankBadgeArt({ stars = 0, className = 'w-5 h-5' }) {
  const color = stars >= 100 ? '#E5A93B' : stars >= 60 ? '#E87A64' : stars >= 35 ? '#5B9BD5' : '#67AE7A';
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 4L19.6 11.4L27.8 12.6L21.9 18.3L23.3 26.5L16 22.6L8.7 26.5L10.1 18.3L4.2 12.6L12.4 11.4L16 4Z"
        fill={color}
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* Sprite Buku Cerita untuk Modul Game (Dipakai juga di Paket 2) */
export function GameSpriteArt({ type, className = 'w-12 h-12' }) {
  if (type === 'carrot') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path d="M35 20L46 11M34 20L38 8M32 20L27 10" stroke="#539E68" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M18 52L27 22C29 18 41 21 39 27L23 54C21 57 17 55 18 52Z" fill="#EE8336" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <line x1="28" y1="30" x2="34" y2="32" stroke="#FFFDF8" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
        <line x1="25" y1="39" x2="30" y2="41" stroke="#FFFDF8" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  }
  if (type === 'tree') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect x="27" y="38" width="10" height="17" rx="3" fill="#A6744E" stroke={INK} strokeWidth="2.6" />
        <circle cx="32" cy="25" r="15" fill="#67AE7A" stroke={INK} strokeWidth="2.6" />
        <circle cx="23" cy="31" r="10" fill="#7AC08C" stroke={INK} strokeWidth="2.4" />
        <circle cx="41" cy="31" r="10" fill="#599C6B" stroke={INK} strokeWidth="2.4" />
      </svg>
    );
  }
  if (type === 'pine') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect x="28" y="44" width="8" height="11" rx="2" fill="#A6744E" stroke={INK} strokeWidth="2.5" />
        <path d="M32 10L47 32H17L32 10Z" fill="#599C6B" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M32 22L50 45H14L32 22Z" fill="#67AE7A" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      </svg>
    );
  }
  if (type === 'rock') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path d="M12 46C12 34 21 24 33 24C44 24 52 33 52 46C52 50 49 52 45 52H18C14 52 12 50 12 46Z" fill="#B5AFA6" stroke={INK} strokeWidth="2.6" />
        <path d="M22 34C25 30 30 29 34 30" stroke="#FFFDF8" strokeWidth="2.6" strokeLinecap="round" opacity="0.65" />
      </svg>
    );
  }
  if (type === 'mushroom') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect x="25" y="34" width="14" height="19" rx="5" fill="#FFF8EA" stroke={INK} strokeWidth="2.6" />
        <path d="M12 36C12 22 21 14 32 14C43 14 52 22 52 36H12Z" fill="#E06757" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <circle cx="25" cy="25" r="3.5" fill="#FFFDF8" />
        <circle cx="38" cy="22" r="3" fill="#FFFDF8" />
        <circle cx="42" cy="31" r="2.8" fill="#FFFDF8" />
      </svg>
    );
  }
  if (type === 'trophy') {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <path d="M24 22H14C14 34 20 39 27 39" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M56 22H66C66 34 60 39 53 39" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M23 16H57V32C57 43 50 51 40 51C30 51 23 43 23 32V16Z" fill="#F2C04B" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <rect x="35" y="51" width="10" height="11" fill="#E5A93B" stroke={INK} strokeWidth="2.8" />
        <rect x="24" y="61" width="32" height="8" rx="4" fill="#B57B4C" stroke={INK} strokeWidth="2.8" />
        <path d="M40 24L42.5 29.5L48.5 30.3L44 34.4L45.1 40.3L40 37.5L34.9 40.3L36 34.4L31.5 30.3L37.5 29.5L40 24Z" fill="#FFFDF8" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  return <AvatarArt avatar="🐰" mood="happy" className={className} />;
}