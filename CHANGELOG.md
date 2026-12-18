# Changelog

## v0.4.0 — 2026-12-18

"Real examples" release: verified free generator, real images, gallery, one-click example avatars.

### Added
- **Tested free no-key generator:** Pollinations Classic API (`image.pollinations.ai/prompt/...`, no signup/key, 1 image/45 s per IP, ~768×768 area cap, observed model `sana`, corner wordmark). Documented with limits and retry behaviour.
- **Real generated assets in `examples/`:** 5 raw generated JPEGs (2 avatars, 2 four-to-one banners, 1 texture) + exact prompts, seeds and honest notes in `examples/prompts.json`; generated prompt packs; a generated README sample.
- **Composited example banners (2560×640 PNG + SVG):** Moss Workshop AI-art banner with amber portrait; Neon Studio AI-art banner with neon fox; Classic palette-only banner from the neon fox palette. All built with the app's own `core.js`; fictional demo profiles.
- **Gallery page `examples.html`** (live on GitHub Pages) with generated images, exact prompts, notes on model behaviour (including the origami-owl → portrait drift), composite outputs and source links.
- **One-click example avatars in the app:** "Amber portrait" and "Neon fox" load the real generated avatars through the full pipeline (palette, vibe analysis, banner, README, prompt pack).
- Test asserting example assets + metadata exist and are non-trivial in size (18 tests total).

### Changed
- Header links to the examples page; prompt section points to real generated examples.
- README documents the free generator, its limits, and the real-example workflow.

## v0.3.0 — 2026-12-17

"AI prompt pack + AI-art banners" release.

### Added
- **AI image prompt pack (section 4):** four ready prompts tuned to this page's outputs — Banner artwork (4:1 / 1280×320), Avatar restyle (1:1 / 1024×1024), Seamless background (1:1), Social preview (16:9 / 1600×900).
- **Prompt targets:** Universal (Flux / DALL·E / GPT-Image), Midjourney (`--ar`, `--style raw`, `--no`), Stable Diffusion / SDXL (positive + Negative prompt + resolution).
- **Style vibes:** Moss Workshop, Neon Studio, Archival Terminal, Minimal Editorial, Cosmic Ink, plus deterministic **Auto** recommendation.
- **On-device avatar analysis:** brightness, saturation, temperature (warm/cool), contrast and Sobel edge detail measured from pixels — displayed as readable chips and used to pick a recommended vibe. No ML/vision model, no uploads.
- **Subject line:** the user's own words for the subject are merged with measured palette/vibe/composition instructions (background prompt stays character-free).
- **AI background upload + "AI Art" banner template:** drop the generated artwork back to become a full-bleed banner background, with a dark-scrim slider (0–85%) and automatic cover-crop to 1280×320. PNG export and SVG include it.
- New tests (17 total) for pixel analysis, vibe recommendation, prompt-pack determinism/formatting (all three targets), and the art template/scrim.

### Changed
- Hero, meta description, README and screenshot document the full workflow: avatar → palette/banner/README → AI prompts → AI-art banner.
- Background uses the palette roles for scrim and text contrast so overlays stay readable.

## v0.2.0 — 2026-12-17

Major upgrade after first-day review.

### Added
- English/Ukrainian UI with auto-detection and manual EN/UA switch; README output language selector (EN/UA).
- Three banner templates: **Classic**, **Split**, **Minimal**.
- **PNG export** at 2560×640 (2×) next to SVG download.
- Editable palette: color pickers for background, primary, accent and text; "re-extract from avatar" action; low-contrast warning.
- Deterministic k-means palette extraction (farthest-point init, 12 iterations, luminance sort, near-duplicate merge).
- Smarter palette roles with WCAG-based contrast guarantees for text, primary and accent.
- Avatar center-crop to 256×256 PNG before embedding (smaller SVG, consistent circle crop).
- Language-independent README sections: "Currently", validated website/Telegram/email/GitHub links, palette-colored badges, banner file selector.
- `core.js` (UMD, DOM-free core) and a Node test suite (`node --test test/`, 11 tests).
- Settings persistence in `localStorage` (never stores the avatar).

### Changed
- Live re-render on every input; no "Generate" button needed.
- New responsive UI with sticky header, accessible labels, copy-to-clipboard HEX swatches, status feedback.
- README uses `banner.png` by default for reliable rendering on GitHub.

### Fixed
- Accent selection no longer drops bright saturated colors when they exceed an arbitrary contrast threshold.
- HTML-bearing localization strings are rendered as HTML for steps/footer instead of escaped text.

## v0.1.0 — 2026-12-17

- First public release: avatar upload → 5-color palette → 1280×320 SVG banner + README.md, Indigo/Moss presets, downloads.
