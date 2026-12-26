# Third-Party Notices

This project bundles and uses the following open-source libraries, runtimes, and models. All vision and speech inference runs 100% locally in the browser or on-device WebView with no cloud upload.

## 3D Rendering, Physics & Compression

- **Three.js (r180)** — MIT License
  - Website: https://threejs.org/
  - License text: [`vendor/three/LICENSE`](vendor/three/LICENSE)
- **cannon-es (0.20.0)** — MIT License
  - Website: https://github.com/pmndrs/cannon-es
- **fflate (0.8.2)** — MIT License
  - Website: https://github.com/101arrowz/fflate
- **esbuild** (build-time bundler) — MIT License
  - Website: https://esbuild.github.io/

## Offline Computer Vision (Hands & Body Pose)

- **MediaPipe Tasks Vision** (`@mediapipe/tasks-vision`), **Hand Landmarker** (`hand_landmarker.task`), and **Pose Landmarker Lite** (`pose_landmarker_lite.task`) — Apache License 2.0
  - Website: https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker
  - License text: [`vendor/vision/LICENSE`](vendor/vision/LICENSE)

## Offline Multilingual Keyword Spotting (Voice)

- **@sherpaw/kws (0.3.0)** & **sherpa-onnx** — Apache License 2.0
  - Websites: https://github.com/moeru-ai/sherpaw · https://github.com/k2-fsa/sherpa-onnx
- **ONNX Runtime** & **Emscripten** (embedded inside WebAssembly runtime) — MIT License / NCSA
- **Mandarin Zipformer KWS Model** (`arcana/assets/voice/mandarin.bin`, `sherpa-onnx-kws-zipformer-wenetspeech-3.3M-2024-01-01`) — Apache License 2.0
- **English Zipformer KWS Model** (`arcana/assets/voice/english.bin`, `sherpa-onnx-kws-zipformer-gigaspeech-3.3M-2024-01-01`) — Apache License 2.0
- **Japanese Acoustic Model** (`arcana/assets/voice/kana.bin`, Julius Grammar Kit) — MIT License
  - Website: https://github.com/julius-speech/grammar-kit
- Full upstream notices and license texts:
  - [`arcana/assets/voice/NOTICE.txt`](arcana/assets/voice/NOTICE.txt)
  - [`arcana/assets/voice/Apache-2.0.txt`](arcana/assets/voice/Apache-2.0.txt)
  - [`arcana/assets/voice/Julius-MIT.txt`](arcana/assets/voice/Julius-MIT.txt)
