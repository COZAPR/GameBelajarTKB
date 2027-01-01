import asyncio
import json
import re
from pathlib import Path
import edge_tts

VOICE = "id-ID-GadisNeural"
RATE = "+0%"
PITCH = "+4Hz"
OUT_DIR = Path("public/audio")
MANIFEST_PATH = OUT_DIR / "manifest.json"
CONCURRENCY = 8


def normalize_text(text: str) -> str:
    cleaned = re.sub(r"[^a-z0-9\s]", " ", str(text or "").lower())
    return re.sub(r"\s+", " ", cleaned).strip()


def extract_baca_data():
    """Baca langsung semua kata, suku kata, dan pengecoh dari src/games/BacaSukuKata.jsx."""
    words = set()
    syllables = set()
    baca_path = Path("src/games/BacaSukuKata.jsx")

    if baca_path.exists():
        content = baca_path.read_text(encoding="utf-8")
        for m in re.finditer(r"word:\s*'([^']+)'", content):
            words.add(m.group(1).lower())
        for m in re.finditer(r"(?:syllables|distractors):\s*\[([^\]]+)\]", content):
            for s in re.findall(r"'([^']+)'", m.group(1)):
                syllables.add(s.lower())

    if not words:
        words.update([
            "apel", "bola", "buku", "roti", "susu", "kuda", "ikan", "baju", "topi", "kucing",
            "sepatu", "kelinci", "pesawat", "sepeda", "jerapah", "kereta", "pelangi", "gurita",
        ])

    return words, syllables


def extract_sticker_names():
    """Baca langsung semua 40 nama stiker dari src/utils/storage.js."""
    names = set()
    storage_path = Path("src/utils/storage.js")
    if storage_path.exists():
        content = storage_path.read_text(encoding="utf-8")
        for m in re.finditer(r"name:\s*'([^']+)'", content):
            names.add(m.group(1))
    return names


def build_phrase_list():
    phrases = set()

    # 1. Menu Utama, Maskot, Profil, 40 Stiker, Tes Suara
    phrases.update([
        "Halo teman pintar! Ayo kita bermain sambil belajar hari ini!",
        "Wah, kamu rajin sekali! Mau main permainan yang mana nih?",
        "Kumpulkan bintang yang banyak ya, supaya koleksi stikermu makin lengkap!",
        "Belajar sambil bermain itu seru sekali! Semangat ya!",
        "Kamu pasti bisa! Pilih satu permainan favoritmu di bawah ya!",
        "Selamat datang kembali! Ayo kita bermain lagi!",
        "Halo teman baru! Selamat bermain sambil belajar!",
        "Halo! Ini adalah suara pemandu Petualangan Belajar TK B. Ayo kita main sambil belajar!",
    ])
    phrases.update(extract_sticker_names())

    # 2. Modul 1: Baca Suku Kata
    words, syllables = extract_baca_data()
    for w in words:
        phrases.add(w)
        phrases.add(f"Ayo susun kata, {w}")
        phrases.add(f"Hebat! {w}!")
    for s in syllables:
        phrases.add(s)

    phrases.update([
        "Yuk coba yang lain",
        "Yeeey! Kamu pintar sekali! Kamu dapat bintang dan stiker baru!",
    ])

    # 3. Modul 2: Hitung Seru
    hitung_themes = [
        "apel", "pisang", "stroberi", "jeruk", "anggur", "semangka", "nanas", "ceri",
        "kucing", "kelinci", "bebek", "katak", "ikan", "kupu-kupu", "lebah",
        "mobil", "pesawat", "roket", "balon", "kue", "donat", "es krim", "bintang", "bunga",
    ]
    for t in hitung_themes:
        phrases.add(f"Ayo hitung {t} ini! Ada berapa {t} semuanya?")
        phrases.add(f"Ada {t} yang diambil! Tinggal berapa {t} ya?")

    for n in range(1, 23):
        phrases.add(str(n))
        phrases.add(f"Bukan {n}")
        if n <= 20:
            phrases.add(f"Benar sekali! Jawabannya {n}!")

    phrases.update([
        "Yuk ketuk gambarnya untuk menghitung pelan-pelan",
        "Yeeey! Hebat sekali! Kamu jago berhitung dan dapat bintang serta stiker baru!",
    ])

    # 4. Modul 3: Tebak Pola
    pola_groups = {
        "buah": ["apel", "pisang", "anggur", "stroberi", "semangka", "jeruk", "nanas", "ceri"],
        "hewan": ["kucing", "kelinci", "gajah", "bebek", "kupu-kupu", "ikan", "singa", "katak"],
        "kendaraan": ["mobil", "bus", "kereta", "pesawat", "kapal", "sepeda", "roket", "helikopter"],
        "benda langit": ["bintang", "bulan", "matahari", "pelangi", "awan", "petir", "bumi", "salju"],
        "makanan": ["roti", "donat", "kue", "keju", "pizza", "es krim", "telur", "permen"],
        "sayuran": ["wortel", "jagung", "tomat", "brokoli", "jamur", "cabai", "mentimun", "terong"],
        "alat sekolah": ["buku", "pensil", "gunting", "penggaris", "tas", "lonceng", "jam", "kunci"],
        "benda alam": ["bunga", "pohon", "daun", "kaktus", "api", "air", "batu", "kerang"],
    }
    all_pola_items = [item for items in pola_groups.values() for item in items]
    for item in all_pola_items:
        phrases.add(item)
        phrases.add(f"Hebat! Gambar yang tepat adalah {item}!")
        phrases.add(f"Bukan {item}")
        phrases.add(f"Pintar! {item} berbeda sendiri!")
        phrases.add(f"Itu {item}")

    for group_label in pola_groups.keys():
        phrases.add(f"Ayo cari! Mana satu gambar yang bukan {group_label}?")
        phrases.add(f"Bukan {group_label}!")

    phrases.update([
        "Benar sekali!",
        "Perhatikan urutannya ya! Gambar apa selanjutnya untuk mengisi tanda tanya?",
        "Perhatikan urutannya! Gambar apa yang tepat untuk mengisi tanda tanya di tengah?",
        "Ayo lihat baik-baik! Mana satu gambar yang berbeda sendiri?",
        "Coba lihat lagi urutannya ya!",
        "Yuk cari yang berbeda!",
        "Yeeey! Kamu teliti dan pintar sekali! Kamu dapat bintang dan stiker baru!",
    ])

    # 5. Modul 4: Jalur Logika
    phrases.update([
        "Atas", "Bawah", "Kiri", "Kanan",
        "Susun panah arah untuk membantu kelinci mengambil wortel!",
        "Susun tombol panah agar kelinci bisa berjalan sampai ke wortel!",
        "Pilih tombol panah dulu ya!",
        "Hampir sampai! Coba tambah langkahnya lagi ya!",
        "Ups, keluar pagar! Yuk perbaiki panahnya!",
        "Aduh, ada penghalang! Yuk cari jalan lain!",
        "Horeee! Kelinci berhasil mendapatkan wortel!",
        "Yeeey! Hebat sekali! Kamu jago mencari jalan dan dapat bintang serta stiker baru!",
    ])

    # 6. Modul 5: Tangkap Balon
    balon_syllables = [
        "ba", "bi", "bu", "be", "bo", "ca", "da", "ka", "la", "ma",
        "na", "pa", "ra", "sa", "ta", "mi", "ku", "ro", "to", "su",
    ]
    balon_targets = (
        [f"huruf {chr(c)}" for c in range(ord("A"), ord("Z") + 1)]
        + [f"huruf kecil {chr(c)}" for c in range(ord("A"), ord("Z") + 1)]
        + [f"angka {n}" for n in range(1, 31)]
        + [f"suku kata {s}" for s in balon_syllables]
    )
    for t in balon_targets:
        phrases.add(f"Ayo tangkap 2 balon {t}!")
        phrases.add(f"Ayo tangkap balon {t}!")
        phrases.add(f"Hebat! Kamu berhasil menangkap {t}!")
        phrases.add(f"Itu {t}")
        phrases.add(f"Ayo cari {t}!")

    phrases.update([
        "Bagus! Tangkap satu lagi ya!",
        "Yeeey! Mata kamu jeli sekali! Kamu dapat bintang dan stiker baru!",
    ])

    # 7. Modul 6: Latihan Menulis (Tracing A-Z, a-z, 1-20)
    tulis_targets = (
        [f"huruf {chr(c)}" for c in range(ord("A"), ord("Z") + 1)]
        + [f"huruf kecil {chr(c)}" for c in range(ord("A"), ord("Z") + 1)]
        + [f"angka {n}" for n in range(1, 21)]
    )
    for t in tulis_targets:
        phrases.add(f"Ayo tulis {t}!")
        phrases.add(f"Bagus sekali! Itu {t}!")

    phrases.update([
        "Ayo coba tulis lagi ya!",
        "Yeeey! Tulisanmu rapi dan hebat sekali! Kamu dapat bintang dan stiker baru!",
    ])

    unique = {}
    for p in sorted(phrases):
        k = normalize_text(p)
        if k and k not in unique:
            unique[k] = p
    return unique


async def generate_one(sem, key, text, filename, out_path):
    async with sem:
        for attempt in range(3):
            try:
                communicate = edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH)
                await communicate.save(str(out_path))
                return key, filename, True
            except Exception as err:
                if attempt == 2:
                    print(f"\n[GAGAL] {text}: {err}")
                    return key, filename, False
                await asyncio.sleep(1.0)


async def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest = {}
    if MANIFEST_PATH.exists():
        try:
            manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        except Exception:
            manifest = {}

    phrases_map = build_phrase_list()
    total = len(phrases_map)
    print(f"Total frasa suara pemandu: {total}")

    used_numbers = set()
    for fname in manifest.values():
        m = re.match(r"v_(\d+)\.mp3$", fname)
        if m:
            used_numbers.add(int(m.group(1)))

    next_num = 1
    tasks = []
    sem = asyncio.Semaphore(CONCURRENCY)

    for key, text in phrases_map.items():
        if key in manifest and (OUT_DIR / manifest[key]).exists():
            continue
        while next_num in used_numbers:
            next_num += 1
        filename = f"v_{next_num:04d}.mp3"
        used_numbers.add(next_num)
        next_num += 1
        tasks.append(generate_one(sem, key, text, filename, OUT_DIR / filename))

    if not tasks:
        print("Semua file suara manusiawi sudah lengkap!")
    else:
        print(f"Membuat {len(tasks)} file suara baru ({VOICE})... File lama dilewati otomatis.")
        done = 0
        for coro in asyncio.as_completed(tasks):
            key, filename, ok = await coro
            done += 1
            if ok:
                manifest[key] = filename
            if done % 25 == 0 or done == len(tasks):
                print(f"Progres: {done}/{len(tasks)} file baru selesai...")

    MANIFEST_PATH.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"\nSELESAI! Total {len(manifest)} suara manusiawi siap dipakai di {OUT_DIR}")


if __name__ == "__main__":
    asyncio.run(main())