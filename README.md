# REDIC PULSE

Smooth scroll-scrubbed 141-frame architectural and spatial real estate showcase served locally on Node.js.

## Features
- **141-Frame Canvas Sequence (`public/frames/`)**: Prioritized keyframe pre-decoding with full background caching and zero-flicker `<canvas>` rendering.
- **Inertial Damping & Sub-Frame Blending**: Frame-rate-independent exponential smoothing converts mouse-wheel steps and scroll gestures into fluid 60/120fps motion, with toggleable `BLEND: ON/OFF`.
- **Interactive Scrubber & Auto Glide**: 4 volumetric chapter markers (`01 Blueprint`, `02 Campus`, `03 District`, `04 Spire`), drag/click timeline scrubber, `Space` play/pause, and `ArrowLeft`/`ArrowRight` frame stepping.
- **Portfolio Integration**: Featured developments linked directly to sequence frames (`015`, `090`, `141`) with jump-to-frame navigation.

## Running Locally
```bash
npm start
```
Then open `http://localhost:4173`. Set `PORT` if you need a custom port:
```bash
PORT=8080 npm start
```
