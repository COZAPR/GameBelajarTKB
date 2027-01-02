import base64
import io
import json
import os
import re
import shutil
import subprocess
import sys
import time
import wave
from pathlib import Path
from google import genai
from google.genai import types

# ==============================================================================
# PENGATURAN SUARA GEMINI TTS
# Pilihan karakter suara ramah anak yang bisa dicoba:
# - "Aoede"  : Wanita hangat, ramah, ekspresif seperti guru TK (Rekomendasi)
# - "Leda"   : Wanita ceria, ringan, terdengar muda & luwes
# - "Kore"   : Wanita jernih, tegas namun bersahabat
# - "Zephyr" : Cerah, bersemangat, cocok untuk suasana bermain
# - "Puck"   : Ceria & playful (karakter suara cowok/teman bermain)
# ==============================================================================
VOICE_NAME = "Aoede"
MODEL_NAME = "gemini-2.5-flash-preview-tts"

# Jeda antar request (detik) agar aman dari batas per menit (RPM) gratis
DELAY_SECONDS = 6.5

OUT_DIR = Path("public/audio")
MANIFEST_PATH = OUT_DIR / "manifest.json"
HAS_FFMPEG = shutil.which("ffmpeg") is not None


def normalize_text(text: str) -> str:
    cleaned = re.sub(r"[^a-z0-9\s]", " ", str(text or "").lower())
    return re.sub(r"\s+", " ", cleaned).strip()


def load_api_key() -> str:
    for env_name in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
        val = os.environ.get(env_name, "").strip()
        if val:
            return val

    env_path = Path(".env")
    if env_path.exists():
        for line in env_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k in ("GEMINI_API_KEY", "GOOGLE_API_KEY") and v:
                return v

    return ""


def extract_baca_data():
    """Baca langsung semua 120 kata, suku kata, dan pengecoh dari BacaSukuKata.jsx."""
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
    """Baca langsung semua 40 nama stiker dari storage.js."""
    names = set()
    storage_path = Path("src/utils/storage.js")
    if storage_path.exists():
        content = storage_path.read_text(encoding="utf-8")
        for m in re.finditer(r"name:\s*'([^']+)'", content):
            names.add(m.group(1))
    return names


def build_prioritized_phrases():
    tier1 = []
    tier2 = []
    tier3 = []

    def add(bucket, text, style):
        bucket.append((text, style))

    # --- TIER 1: Kalimat utama yang paling sering terdengar ---
    for t in [
        "Halo teman pintar! Ayo kita bermain sambil belajar hari ini!",
        "Wah, kamu rajin sekali! Mau main permainan yang mana nih?",
        "Kumpulkan bintang yang banyak ya, supaya koleksi stikermu makin lengkap!",
        "Belajar sambil bermain itu seru sekali! Semangat ya!",
        "Kamu pasti bisa! Pilih satu permainan favoritmu di bawah ya!",
        "Selamat datang kembali! Ayo kita bermain lagi!",
        "Halo teman baru! Selamat bermain sambil belajar!",
        "Halo! Ini adalah suara pemandu Petualangan Belajar TK B. Ayo kita main sambil belajar!",
    ]:
        add(tier1, t, "greeting")

    for t in [
        "Yeeey! Kamu pintar sekali! Kamu dapat bintang dan stiker baru!",
        "Yeeey! Hebat sekali! Kamu jago berhitung dan dapat bintang serta stiker baru!",
        "Yeeey! Kamu teliti dan pintar sekali! Kamu dapat bintang dan stiker baru!",
        "Yeeey! Hebat sekali! Kamu jago mencari jalan dan dapat bintang serta stiker baru!",
        "Yeeey! Mata kamu jeli sekali! Kamu dapat bintang dan stiker baru!",
        "Yeeey! Tulisanmu rapi dan hebat sekali! Kamu dapat bintang dan stiker baru!",
        "Horeee! Kelinci berhasil mendapatkan wortel!",
        "Benar sekali!",
        "Bagus! Tangkap satu lagi ya!",
    ]:
        add(tier1, t, "praise")

    for t in [
        "Yuk coba yang lain",
        "Yuk ketuk gambarnya untuk menghitung pelan-pelan",
        "Coba lihat lagi urutannya ya!",
        "Yuk cari yang berbeda!",
        "Pilih tombol panah dulu ya!",
        "Hampir sampai! Coba tambah langkahnya lagi ya!",
        "Ups, keluar pagar! Yuk perbaiki panahnya!",
        "Aduh, ada penghalang! Yuk cari jalan lain!",
        "Ayo coba tulis lagi ya!",
    ]:
        add(tier1, t, "encourage")

    for t in [
        "Perhatikan urutannya ya! Gambar apa selanjutnya untuk mengisi tanda tanya?",
        "Perhatikan urutannya! Gambar apa yang tepat untuk mengisi tanda tanya di tengah?",
        "Ayo lihat baik-baik! Mana satu gambar yang berbeda sendiri?",
        "Susun panah arah untuk membantu kelinci mengambil wortel!",
        "Susun tombol panah agar kelinci bisa berjalan sampai ke wortel!",
    ]:
        add(tier1, t, "question")

    # --- TIER 2: Arah, Angka, Jawaban Hitung, dan 40 Nama Stiker ---
    for d in ["Atas", "Bawah", "Kiri", "Kanan"]:
        add(tier2, d, "word")

    for n in range(1, 23):
        add(tier2, str(n), "word")
        add(tier2, f"Bukan {n}", "encourage")
        if n <= 20:
            add(tier2, f"Benar sekali! Jawabannya {n}!", "praise")

    for name in sorted(extract_sticker_names()):
        add(tier2, name, "praise")

    # --- TIER 3: Semua Variasi 6 Modul ---
    words, syllables = extract_baca_data()
    for w in sorted(words):
        add(tier3, w, "word")
        add(tier3, f"Ayo susun kata, {w}", "question")
        add(tier3, f"Hebat! {w}!", "praise")
    for s in sorted(syllables):
        add(tier3, s, "syllable")

    hitung_themes = [
        "apel", "pisang", "stroberi", "jeruk", "anggur", "semangka", "nanas", "ceri",
        "kucing", "kelinci", "bebek", "katak", "ikan", "kupu-kupu", "lebah",
        "mobil", "pesawat", "roket", "balon", "kue", "donat", "es krim", "bintang", "bunga",
    ]
    for t in hitung_themes:
        add(tier3, f"Ayo hitung {t} ini! Ada berapa {t} semuanya?", "question")
        add(tier3, f"Ada {t} yang diambil! Tinggal berapa {t} ya?", "question")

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
        add(tier3, item, "word")
        add(tier3, f"Hebat! Gambar yang tepat adalah {item}!", "praise")
        add(tier3, f"Bukan {item}", "encourage")
        add(tier3, f"Pintar! {item} berbeda sendiri!", "praise")
        add(tier3, f"Itu {item}", "encourage")

    for group_label in pola_groups.keys():
        add(tier3, f"Ayo cari! Mana satu gambar yang bukan {group_label}?", "question")
        add(tier3, f"Bukan {group_label}!", "praise")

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
        add(tier3, f"Ayo tangkap 2 balon {t}!", "question")
        add(tier3, f"Ayo tangkap balon {t}!", "question")
        add(tier3, f"Hebat! Kamu berhasil menangkap {t}!", "praise")
        add(tier3, f"Itu {t}", "encourage")
        add(tier3, f"Ayo cari {t}!", "question")

    tulis_targets = (
        [f"huruf {chr(c)}" for c in range(ord("A"), ord("Z") + 1)]
        + [f"huruf kecil {chr(c)}" for c in range(ord("A"), ord("Z") + 1)]
        + [f"angka {n}" for n in range(1, 21)]
    )
    for t in tulis_targets:
        add(tier3, f"Ayo tulis {t}!", "question")
        add(tier3, f"Bagus sekali! Itu {t}!", "praise")

    seen = set()
    ordered = []
    for text, style in tier1 + tier2 + tier3:
        key = normalize_text(text)
        if key and key not in seen:
            seen.add(key)
            ordered.append((key, text, style))
    return ordered


def build_tts_prompt(text: str, style: str) -> str:
    instructions = {
        "greeting": (
            "Ucapkan dalam bahasa Indonesia yang sangat natural, hangat, ceria, dan luwes "
            "seperti kakak pendongeng atau guru TK yang sedang menyapa anak usia 5 tahun. "
            "Gunakan intonasi naik-turun yang hidup dan jangan terdengar seperti robot:"
        ),
        "praise": (
            "Ucapkan dalam bahasa Indonesia dengan nada sangat senang, antusias, dan bangga "
            "seperti guru TK yang sedang memuji anak usia 5 tahun dengan tulus dan ekspresif:"
        ),
        "encourage": (
            "Ucapkan dalam bahasa Indonesia dengan nada lembut, ramah, sabar, dan menyemangati "
            "anak usia 5 tahun, santai seperti obrolan sehari-hari:"
        ),
        "question": (
            "Ucapkan dalam bahasa Indonesia dengan nada ramah, penasaran, dan mengajak bermain "
            "seperti pemandu game anak yang ceria dan ekspresif:"
        ),
        "word": (
            "Ucapkan kata atau angka bahasa Indonesia ini dengan jelas, ramah, hangat, dan "
            "ceria untuk anak TK:"
        ),
        "syllable": (
            "Ucapkan suku kata bahasa Indonesia ini dengan pelafalan yang sangat jelas, lembut, "
            "dan ramah untuk anak belajar membaca:"
        ),
    }
    guide = instructions.get(style, instructions["question"])
    return f"{guide}\n\"{text}\""


def parse_sample_rate(mime_type: str) -> int:
    m = re.search(r"rate=(\d+)", str(mime_type or ""))
    return int(m.group(1)) if m else 24000


def save_pcm_audio(pcm_bytes: bytes, sample_rate: int, out_path: Path):
    wav_buffer = io.BytesIO()
    with wave.open(wav_buffer, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)
    wav_bytes = wav_buffer.getvalue()

    if out_path.suffix.lower() == ".mp3" and HAS_FFMPEG:
        proc = subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-f",
                "wav",
                "-i",
                "pipe:0",
                "-codec:a",
                "libmp3lame",
                "-b:a",
                "96k",
                str(out_path),
            ],
            input=wav_bytes,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            check=False,
        )
        if proc.returncode == 0 and out_path.exists() and out_path.stat().st_size > 0:
            return
        fallback_path = out_path.with_suffix(".wav")
        fallback_path.write_bytes(wav_bytes)
        raise RuntimeError(f"FFmpeg gagal, tersimpan sebagai {fallback_path.name}")
    else:
        out_path.write_bytes(wav_bytes)


def generate_gemini_audio(client: genai.Client, text: str, style: str):
    prompt = build_tts_prompt(text, style)
    response = client.models.generate_content(
        model=MODEL_NAME,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_modalities=["AUDIO"],
            speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(
                        voice_name=VOICE_NAME
                    )
                )
            ),
        ),
    )

    for cand in getattr(response, "candidates", []) or []:
        content = getattr(cand, "content", None)
        if not content:
            continue
        for part in getattr(content, "parts", []) or []:
            inline = getattr(part, "inline_data", None)
            if inline and getattr(inline, "data", None):
                data = inline.data
                if isinstance(data, str):
                    data = base64.b64decode(data)
                rate = parse_sample_rate(getattr(inline, "mime_type", ""))
                return data, rate

    raise RuntimeError("Respons Gemini tidak berisi data audio.")


def save_manifest(manifest: dict):
    MANIFEST_PATH.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def main():
    api_key = load_api_key()
    if not api_key:
        print("=" * 65)
        print("GEMINI_API_KEY belum ditemukan!")
        print("Tambahkan baris ini ke file .env di folder D:\\GameBelajarTKB :")
        print("  GEMINI_API_KEY=AIzaSy...kunci_api_anda...")
        print("Ambil API Key gratis di: https://aistudio.google.com/apikey")
        print("=" * 65)
        sys.exit(1)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest = {}
    if MANIFEST_PATH.exists():
        try:
            manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        except Exception:
            manifest = {}

    phrases = build_prioritized_phrases()
    ext = ".mp3" if HAS_FFMPEG else ".wav"

    used_nums = set()
    for fname in manifest.values():
        m = re.match(r"g_(\d+)\.(?:mp3|wav)$", str(fname))
        if m:
            used_nums.add(int(m.group(1)))

    queue = []
    already_done = 0
    for key, text, style in phrases:
        existing = manifest.get(key, "")
        if existing.startswith("g_") and (OUT_DIR / existing).exists():
            already_done += 1
            continue
        queue.append((key, text, style))

    print("=" * 65)
    print(f"Gemini TTS Voice Generator | Suara: {VOICE_NAME} | Format: {ext.upper()}")
    print(f"Total frasa game     : {len(phrases)}")
    print(f"Sudah Gemini TTS     : {already_done}")
    print(f"Sisa yang diproses   : {len(queue)}")
    print("=" * 65)

    if not queue:
        print("Semua suara game sudah 100% menggunakan Gemini TTS!")
        return

    # Kunci ke API v1beta agar speechConfig dikenali penuh oleh Gemini TTS
    client = genai.Client(
        api_key=api_key,
        http_options={"api_version": "v1beta"},
    )
    next_num = 1
    generated_now = 0
    consecutive_rate_limits = 0

    try:
        for idx, (key, text, style) in enumerate(queue, start=1):
            while next_num in used_nums:
                next_num += 1
            filename = f"g_{next_num:04d}{ext}"
            out_path = OUT_DIR / filename

            success = False
            for attempt in range(3):
                try:
                    pcm_bytes, sample_rate = generate_gemini_audio(client, text, style)
                    save_pcm_audio(pcm_bytes, sample_rate, out_path)
                    success = True
                    consecutive_rate_limits = 0
                    break
                except Exception as err:
                    err_str = str(err)
                    is_quota = (
                        "429" in err_str
                        or "RESOURCE_EXHAUSTED" in err_str
                        or "quota" in err_str.lower()
                    )
                    if is_quota:
                        consecutive_rate_limits += 1
                        if consecutive_rate_limits >= 3:
                            print("\n[BATAS KUOTA] Kuota harian/menit API Gemini tercapai.")
                            print(
                                f"Progres aman tersimpan! Total Gemini TTS saat ini: {already_done + generated_now}/{len(phrases)}"
                            )
                            print(
                                "Jalankan lagi 'python generate_voices.py' nanti/besok untuk melanjutkan otomatis."
                            )
                            save_manifest(manifest)
                            return
                        wait_sec = 30 * (attempt + 1)
                        print(f"\n[RATE LIMIT] Menunggu {wait_sec} detik lalu mencoba lagi...")
                        time.sleep(wait_sec)
                    else:
                        if attempt == 2:
                            print(f"\n[LEWATI] Gagal membuat '{text}': {err}")
                        else:
                            time.sleep(3)

            if success:
                old_file = manifest.get(key)
                manifest[key] = filename
                used_nums.add(next_num)
                next_num += 1
                generated_now += 1
                save_manifest(manifest)

                if old_file and old_file.startswith("v_") and old_file != filename:
                    old_path = OUT_DIR / old_file
                    if old_path.exists():
                        try:
                            old_path.unlink()
                        except OSError:
                            pass

                short_text = (text[:46] + "...") if len(text) > 49 else text
                print(
                    f"[{already_done + generated_now}/{len(phrases)}] OK ({filename}) -> {short_text}"
                )

            if idx < len(queue):
                time.sleep(DELAY_SECONDS)

    except KeyboardInterrupt:
        print("\n\n[DIHENTIKAN] Progres terakhir sudah tersimpan otomatis di manifest.json.")
        print(f"Total Gemini TTS selesai: {already_done + generated_now}/{len(phrases)}")
        print("Jalankan 'python generate_voices.py' lagi kapan saja untuk melanjutkan.")
        save_manifest(manifest)
        return

    save_manifest(manifest)
    print("\n" + "=" * 65)
    print(
        f"SELESAI! Total {already_done + generated_now}/{len(phrases)} suara Gemini TTS siap dipakai."
    )
    print("=" * 65)


if __name__ == "__main__":
    main()