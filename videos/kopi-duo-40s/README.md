Kopi Ratu x De'Marco 40s ad.
- `source/scene3d.py`: Blender (pip `bpy` 5.3) shots, about 30 min on 4 cores. `renders/` holds the results as webp (render.js expects png: convert back before running build.sh).
- `source/anim.js`: scenes, text and timing. `source/build.sh RENDERS WORK` writes the frames, then encode with ffmpeg.
- `source/audio.py OUT.wav`: music and SFX. `assets/music_sfx.mp3` is the mix without voiceover.
