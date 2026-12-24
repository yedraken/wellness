# The focus music

Twelve pieces, two chapters each. `studio.py` is the sampler, synths and mixing desk, `tracks.py` is the music, `render.py` renders and masters it, and `check.py` measures it. The app plays the stems in `public/music` and arranges them live (`src/core/music.ts`, `src/app/ambient.ts`), so a piece keeps moving without repeating a fixed file.

**What it's aiming for.** The best evidence is a controlled study of "work flow" music ([PLOS ONE, 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC11819607/)): strong rhythm, simple harmony, sound spread evenly up to about 6 kHz and a moderate amount going on. It improved mood and speed, where minimal "deep focus" music, pop and office noise didn't. One of the companies behind the tracks helped pay for it, so treat it as promising, not proven. The rest is common sense: no words, nothing sudden, nothing that asks to be listened to.

**What `check.py` looks for.** Loudness around -16.5 LUFS (quieter for the calm ones), a clear beat, notes in key, some width, energy below 6 kHz, and a clean join where each loop meets itself.

**To rebuild it**, clone the libraries in `docs/CREDITS.md` into one folder, set the path at the top of `studio.py`, then:

```
python3 render.py            # raw stems
python3 render.py --master   # public/music and src/core/stems.json
```
