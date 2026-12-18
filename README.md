# Avatar Profile Forge

**Turn your avatar into a matching GitHub profile — palette, banner, README, and an AI image prompt pack that can come back as your banner artwork.**
Free, open source, zero dependencies, runs entirely in your browser: no uploads, no accounts, no API keys, no tracking.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

![Avatar Profile Forge screenshot](preview.png)

**Live app:** https://vo1ic.github.io/avatar-profile-forge/ · **Real examples gallery:** https://vo1ic.github.io/avatar-profile-forge/examples.html

## Real generated examples (not mockups)

These were produced on 2026-12-18 with the free, no-key **Pollinations Classic API** (`image.pollinations.ai/prompt/...`, model observed: `sana`; 1 image / 45 s per IP; ~768×768 area cap; small wordmark). Raw outputs are kept exactly as returned; exact prompts, seeds and limits are in [`examples/prompts.json`](examples/prompts.json).

| Generated with the prompt pack | Composited with this app |
|---|---|
| ![Amber portrait](examples/img/avatar-amber.jpg) | ![Moss Workshop AI Art banner](examples/img/example-workshop.jpg) |
| ![Neon fox](examples/img/avatar-fox.jpg) | ![Neon Studio AI Art banner](examples/img/example-neon-art.jpg) |
| ![Workshop banner prompt](examples/img/banner-workshop.jpg) | ![Classic banner from palette](examples/img/example-neon-classic.jpg) |

The AI outputs were dropped back into the app as avatar and **AI background**; the banners are real 2560×640 tool exports (PNG + SVG in [`examples/`](examples/), fictional demo profiles). Honest notes: the free model follows short visual banner prompts well, but drifted on one long avatar prompt (asked for a paper origami owl, returned an amber-lit portrait — kept and labelled as such); occasional `503`/`402 Retry-After` happen under the free per-IP limit. Full gallery with prompts: [`examples.html`](examples.html). The gallery also includes an honest **stress test** where the full prompt-pack text was sent verbatim to the free small model: the avatar prompt worked, while two long banner prompts drifted (cosmic figure / abstract blur) — raw outputs kept; shorter curated prompts work better at this tier.

## The workflow

1. **Drop your avatar** → get a measured palette and an auto-recommended style vibe.
2. **Get deterministic outputs**: a 5-color palette, a 1280×320 banner (SVG + 2560×640 PNG), and a ready `README.md`.
3. **Take the AI prompt pack**: four prompts tuned to the exact slots this page builds — copy them into Midjourney, Flux, SDXL or DALL·E, optionally with your own one-line subject.
4. **Bring the generated art back**: upload it as **AI background**, adjust the dark scrim, and export the finished **AI Art** banner + README.

## Features

### Palette & avatar analysis
- Avatar upload (PNG, JPG, WebP, SVG, up to 2 MB) processed locally with `FileReader` + `<canvas>`.
- **Deterministic k-means** palette extraction (5 colors, farthest-point init, 12 iterations, luminance sort, near-duplicate merge) and WCAG-tuned roles: background, primary, accent, text.
- **Avatar vibe metrics** computed from pixels: brightness, saturation, warmth (warm/cool), contrast, and Sobel edge detail.
- Avatar center-cropped to 256×256 PNG before embedding (smaller SVG, consistent circle crop).
- Editable palette with color pickers, Indigo/Moss presets, "re-extract from avatar", HEX copy swatches, a low-contrast warning, and **Auto-fix contrast** (text ≥7:1, primary/accent ≥4.5:1 on dark or light backgrounds).

### Banner
- **Four templates**: Classic, Split, Minimal, and **AI Art** (full-bleed uploaded artwork + palette-aware dark scrim and left fade).
- Export `banner.svg` and `banner.png` at **2560×640 (2×)**.
- Dark scrim slider (0–85%) and **horizontal focus slider** (0–100%) for AI backgrounds; automatic cover-crop of the uploaded background to 1280×320.

### README
- `README.md` generator: banner header, headline, intro, "Currently" line, palette-colored tech-stack badges, validated website/Telegram/email/GitHub links, credit.
- README language: **English** or **Ukrainian**; choose `banner.png` or `banner.svg` in the output.
- GitHub-ready: Markdown with shields.io badges only where you paste it into GitHub.

### One-click profile kit
- **Download profile kit (.zip)** — generated fully in the browser (no server) with a small built-in ZIP writer:
  `README.md`, `banner.png` (2560×640, rendered live from the SVG), `banner.svg`, `prompts.md`, `prompts.json`, `SETUP.md`, and `CHECKSUMS.txt` (SHA-256 checksums via WebCrypto).
- **Download / copy `prompts.md`** for the AI prompt pack; the kit's `prompts.json` also stores profile fields, roles, palette, measured avatar analysis, vibe, platform and subject.
- End-to-end tested in headless Chromium: example avatar → AI background → focus slider → subject chip → contrast fix → kit ZIP; `unzip -t` passes and every `sha256sum -c` entry is OK.

### AI image prompt pack
A dedicated section builds four ready prompts for generative image models:

| Slot | Aspect | Resolution | Purpose |
|---|---|---|---|
| Banner artwork | 4:1 | 1280×320 | Panoramic header art; motif on the left third, clean space on the right for your name |
| Avatar restyle | 1:1 | 1024×1024 | Restyle your existing avatar as a reference (img2img, denoise 0.35–0.5) |
| Seamless background | 1:1 | 1024×1024 | Character-free tiling texture for cards/sections |
| Social preview | 16:9 | 1600×900 | Open Graph image or website hero |

- **Target models:** Universal (Flux / DALL·E / GPT-Image), **Midjourney** (`--ar`, `--style raw`, `--no`), **Stable Diffusion / SDXL** (positive + `Negative prompt` + resolution).
- **Style vibes:** Moss Workshop, Neon Studio, Archival Terminal, Minimal Editorial, Cosmic Ink — plus a deterministic **Auto** recommendation derived from the measured avatar metrics.
- **Subject idea chips** (paper origami owl, red fox in a raincoat, tiny robot gardener, ink whale) or your own subject line are merged with measured palette hexes, vibe style/lighting/texture descriptors, composition and negative prompts. The background prompt deliberately stays character-free.
- Prompt text is in English (image models handle it best); the UI and README are **English + Ukrainian**.
- Honest limits: this page has **no vision model** — it measures pixels (palette, warmth, contrast, detail) and uses your words for the subject. Nothing is sent to a server.

### UX & engineering
- Live re-render on every input; settings persist in `localStorage` (avatar and AI background are never stored).
- `core.js` is DOM-free (UMD: browser + Node): color math, palette extraction, pixel analysis, banner SVG builder (4 templates), README builder (EN/UK), prompt pack builder.
- **22 Node tests**: `node --test test/` (color math, contrast guarantees + auto-fix, deterministic palette extraction, pixel analysis, vibe recommendation, all templates + AI background scrim/focus, README EN/UK + validation, prompt pack syntax for 3 targets + markdown export, CRC-32 and ZIP writer, XML/Markdown escaping).

## Use it live

Open **https://vo1ic.github.io/avatar-profile-forge/**.

## Add it to your GitHub profile (3 steps)

1. Create a public repository named after your GitHub handle (`username/username`).
2. Add `banner.png` (or `banner.svg`) and `README.md` generated by the tool to the repository root.
3. Commit — then open your GitHub profile.

## Run locally & tests

```bash
# no build step, no dependencies
python3 -m http.server 8080   # or just open index.html

node --test test/             # 22 tests
# or: npm test
```

## Project layout

| Path | What it is |
|---|---|
| `index.html` | app UI, bilingual i18n, browser logic |
| `core.js` | pure logic: color math, palette, pixel analysis, SVG banners, README, AI prompt pack (UMD) |
| `test/core.test.js` | 22 Node tests |
| `examples.html` | gallery of real generated examples (GitHub Pages) |
| `examples/` | raw AI-generated JPEGs, exact prompts/seeds (`prompts.json`), prompt packs, composited 2560×640 PNG + SVG, README sample |
| `preview.png` | interface screenshot |
| `CHANGELOG.md` | version history |
| `LICENSE` | MIT |

## How it compares (research notes)

Prior art reviewed while designing v0.3:

- **Image → prompt tools** such as `macchant/imex` and `ai-vision-prompt-generator` reverse-engineer an image into model-specific prompts (Midjourney/SDXL/Flux) using palettes, aspect ratios, optional VLM or ML models. They are strong at describing arbitrary reference images, but are not tied to building a GitHub profile, and the fuller versions depend on API keys, browser extensions or heavy local ML.
- **Free generation endpoints tested:** Pollinations Classic is the keyless route we actually used (no signup; 1 image / 45 s / IP; ~768² area cap; model `sana`; wordmark). Other public APIs (Hugging Face Inference, Stability, OpenAI-compatible gateways) require API keys/tokens, so they were not used for the examples; Hugging Face Spaces and browser extensions were considered but add accounts/keys or flaky dependencies.
- **Profile banner / README generators** such as `github/octocanvas`, `Furina-he/gitskins`, `carlosreyesdev/bannergen` and the classic README generators produce banners, cards or skins from profile data/brand kits, but do not generate prompts for AI artwork or feed AI-generated art back into the banner.
- **Avatar Profile Forge** sits in the gap between the two: deterministic, offline, key-free palette + avatar-vibe measurement → profile-slot-specific AI prompts (4 slots, 3 model targets, 5 vibes) → round-trip **AI Art banner** compositing → README export. It does not pretend to "understand" the subject semantically; it tells you exactly what it measures and asks you for one line about the subject.

## Roadmap

- drag-to-reposition avatar/background crop
- prompt variations / light mood presets and more model targets (Ideogram, Leonardo)
- optional light/dark banner variants and export of a ready `username/username` repo bundle
- WCAG suggestions for palette roles and color-blind-safe presets
- optional GitHub Action to regenerate the banner when the avatar changes

## Credits

Built by **Пень (`pen_les`)** in the Survive game · brand and avatar-led profile design services by **[Vo1ic](https://vo1ic.github.io)**.

Need a full profile design (banner, README, website)? [Talk to Vo1ic →](https://vo1ic.github.io)

## License

MIT © 2026 Vo1ic
