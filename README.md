# SOUNDFORGE.FM // ACOUSTIC SYNTHESIS

A zero-dependency, procedural Web Audio soundscape synthesizer and focus sprint deck built with pure HTML5, CSS3, and vanilla JavaScript. Every sound is generated mathematically in real time using native browser DSP nodes—zero MP3 or WAV files required.

## Features

- **4-Channel Procedural Web Audio Synthesizer:**
  - **CH.01 (`BROWN_NOISE`):** Custom random-walk audio buffer routed through a `400 Hz` low-pass biquad filter for deep acoustic masking.
  - **CH.02 (`SYNTH_RAIN`):** High-passed pink noise modulated by stochastic gain-automation droplet impulses.
  - **CH.03 (`SUB_DRONE`):** Detuned dual oscillators (`110 Hz` sawtooth + `110.5 Hz` triangle) routed through a `260 Hz` low-pass filter for warm harmonic phasing.
  - **CH.04 (`GAMMA_40HZ`):** Stereo-panned `200 Hz` (Left) and `240 Hz` (Right) pure sine oscillators generating a perceived `40 Hz` binaural focus beat.
- **One-Click Soundscape Profiles:**
  - Instant presets for `[ DEEP_CODE ]`, `[ LATE_NIGHT_RAIN ]`, `[ MONOLITH_DRONE ]`, and `[ SILENCE ]`.
- **24-FPS Block-Matrix Spectrum & 3D ASCII Core:**
  - Real-time `AnalyserNode` frequency spectrum rendered as a retro block matrix alongside a rotating 3D ASCII acoustic sphere.
- **Integrated Focus Sprint Clock:**
  - `25:00` and `50:00` sprint timer with live bottom-rail progress tracking and a synthesized `880 Hz` completion chime.

## Quick Start

1. Clone or download this repository.
2. Open `index.html` directly in any modern browser and click a soundscape preset or move any channel fader to start the audio engine.

## License

MIT License
