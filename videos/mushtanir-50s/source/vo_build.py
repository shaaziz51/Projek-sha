# Cuts the ElevenLabs voiceover into phrases (times from faster-whisper word timestamps + silence detection)
# and places each phrase on the video timeline. Writes vo/vo_track.wav (50 s, mono 44.1 kHz).
import numpy as np, subprocess
SR = 44100
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', 'vo/vo_original.mp3', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
v = np.frombuffer(raw, '<i2').astype(np.float32) / 32768
# (src_start, src_end, place_at)   text
CUTS = [
    (0.00, 1.12, 0.20),   # Selalu penat?
    (1.70, 2.98, 1.30),   # Perut kembung?
    (3.30, 4.24, 2.55),   # Sendi sakit?
    (4.66, 5.70, 3.75),   # Risau kolesterol?
    (6.18, 6.76, 5.00),   # Okey...
    (7.12, 7.92, 5.70),   # tapi pertama,
    (8.25, 9.24, 6.60),   # cuba Mushtanir!
    (9.44, 14.10, 7.75),  # Minuman herba ... lebih bertenaga.
    (14.30, 15.50, 13.05),  # Campuran terbaik...
    (15.70, 18.58, 14.35),  # delima, manggis, mengkudu, dan madu.
    (18.60, 21.70, 17.35),  # Bersama herba eksklusif ...
    (21.90, 24.62, 21.98),  # Bantu sokong tenaga harian ...
    (24.94, 27.89, 26.12),  # Bantu lancarkan peredaran darah ...
    (28.05, 30.88, 30.32),  # Legakan gastrik, angin ...
    (31.04, 35.10, 34.42),  # Kelegaan sakit sendi ...
    (35.30, 39.23, 38.78),  # Sesuai untuk lelaki ...
    (39.38, 40.64, 42.80),  # Amalkan setiap hari.
    (40.80, 44.20, 44.40),  # Mushtanir. Formulasi terbaik ...
    (44.30, 45.56, 47.95),  # Dapatkan sekarang!
]
out = np.zeros(int(50 * SR), np.float32)
for a, b, at in CUTS:
    seg = v[int(a * SR):int(b * SR)].copy(); n = len(seg)
    fi, fo = int(0.012 * SR), int(0.04 * SR)
    seg[:fi] *= np.linspace(0, 1, fi); seg[-fo:] *= np.linspace(1, 0, fo)
    i = int(at * SR); out[i:i + n] += seg
    print(f'{at:6.2f} - {at + b - a:6.2f}')
import wave
with wave.open('vo/vo_track.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
