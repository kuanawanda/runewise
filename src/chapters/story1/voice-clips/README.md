# Local character voice test

110 AI-generated clips, produced December 1, 2026 with hexgrad/Kokoro-82M and kokoro 0.9.4 on PyTorch CPU. Presets: Echo = af_heart or af_bella; enemies = am_puck or bm_george. No real person's reference audio was provided. The source model release has Apache-2.0 licensing; LICENSE-KOKORO.txt is retained here. Model: https://huggingface.co/hexgrad/Kokoro-82M.

`manifest.json` maps exact authored text and voice preset to each clip. Source waveform: 24 kHz; packaged MP3: 96 kbps. All files were decoded and checked for non-silence and plausible duration; selecting the final performances still needs a listening review. The game bundles these clips as data URLs so local HTML playback works without a server. Unrecorded lines fall back to browser speech.

To regenerate, use `scripts/generate-story-voices.py` in an isolated Python environment. Tested key dependencies: Python 3.11, kokoro 0.9.4, torch 2.10.0, transformers 4.57.3, soundfile 0.14.0 and ffmpeg. Downloads happen only during asset generation. The model, environments and raw WAV intermediates are not game dependencies or part of this repository.

Qwen3-TTS-12Hz-1.7B-VoiceDesign was separately tested with two fictional-character descriptions on PyTorch CPU (float32, eager attention). Its two audition files live in the review output, not in this full Kokoro pack. The optional MLX runtime could not access Metal in this session; CPU generation succeeded. Chatterbox was researched but not integrated in this pass.
