# Avatar Profile Forge

**Turn your avatar into a matching GitHub profile — palette, banner, README, AI image prompt pack, and a publish-ready profile kit in one click.**
Free, open source, zero dependencies, runs entirely in your browser: no uploads, no accounts, no API keys, no tracking.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/Vo1ic/avatar-profile-forge?color=58a6ff)](https://github.com/Vo1ic/avatar-profile-forge/releases)

**Live app:** https://vo1ic.github.io/avatar-profile-forge/ · **Real examples gallery:** https://vo1ic.github.io/avatar-profile-forge/examples.html

| Studio (dark) | Paper (light) |
|---|---|
| ![Avatar Profile Forge — Studio theme](preview.png) | ![Avatar Profile Forge — Paper theme](preview-light.png) |

## The workflow

1. **Drop your avatar** (or click one of the full demos) → measured palette + auto-recommended style vibe + contrast badges.
2. **Pick a style**: Classic, Split, Minimal, or AI Art; tune palette roles, scrim and background focus.
3. **Preview & export**: live 1280×320 banner (SVG + PNG at 1×/2×/3×), ready `README.md` (EN/UA), tabbed **AI prompts** studio, and **Kit & export** — one ZIP with everything needed to publish.
4. **Optional AI-art round trip**: copy a prompt into Midjourney / Flux / SDXL / DALL·E, upload the generated artwork back as **AI background** (or use the built-in full demos), export again.

## What's new in 0.10.0 (UX & design milestone)

- **Complete design refresh**: studio/paper themes (persisted, shared with the examples gallery), brand mark, sticky header with section nav, compact hero with trust eyebrow, feature pills and full-demo buttons, SVG template thumbnails, card hierarchy, focus-visible and reduced-motion support.
- **Usability restructure**: two compact input cards (1 Avatar & details, 2 Banner style), collapsible "More profile details", tabbed output workspace (`README.md` · `AI prompts` · `Kit & export`) with full ARIA tabs and keyboard navigation (←/→/Home/End), active tab remembered. Mobile order: Avatar → Preview & export → Style.
- **Full demos**: one click loads a real example avatar + AI background through the whole pipeline, fills demo fields, palette, template, scrim and prompt subject.
- **Shareable links**: `#cfg=` base64url JSON of fields, colors, template, vibe, platform, subject, scrim, focus and README settings; bundled example avatar/background are restored on open (user uploads are never embedded).
- **One-click profile kit (.zip)**: `README.md`, real `banner.png` (resolution selectable), `banner.svg`, `prompts.md`, `prompts.json`, `SETUP.md`, `CHECKSUMS.txt` (SHA-256) — built in-browser with a tiny built-in ZIP writer.
- **Toasts instead of alerts**, live WCAG contrast badges, auto-fix contrast, background focus slider, example-idea chips, skip-to-content link, 1×/2×/3× PNG export, redesigned theme-aware examples gallery.
- **24 Node tests** + repeated headless-Chromium E2E runs (tabs, themes, demos, share-link restore, kit ZIP validity + checksums, mobile overflow = 0, 0 JS errors).

## Real generated examples (not mockups)

Generated on 2026-12-18 with the free, no-key **Pollinations Classic API** (`image.pollinations.ai/prompt/...`, model observed: `sana`; 1 image / 45 s / IP; ~768×768 area cap; small wordmark). Raw outputs are kept exactly as returned; exact prompts, seeds and limits are in [`examples/prompts.json`](examples/prompts.json).

| Generated with the prompt pack | Composited with this app |
|---|---|
| ![Amber portrait](examples/img/avatar-amber.jpg) | ![Moss Workshop AI Art banner](examples/img/example-workshop.jpg) |
| ![Neon fox](examples/img/avatar-fox.jpg) | ![Neon Studio AI Art banner](examples/img/example-neon-art.jpg) |
| ![Workshop banner prompt](examples/img/banner-workshop.jpg) | ![Classic banner from palette](examples/img/example-neon-classic.jpg) |

The AI outputs were dropped back into the app as avatar and **AI background**; the banners are real 2560×640 tool exports (PNG + SVG in [`examples/`](examples/), fictional demo profiles). Honest notes: the free model drifted on one long avatar prompt (asked for a paper origami owl, returned an amber-lit portrait — kept and labelled), and a verbatim stress test of the full prompt-pack text had 1 pass and 2 drifts (raw outputs kept in the gallery). Full gallery: [`examples.html`](examples.html).

## Features

### Palette & avatar analysis
- Avatar upload (PNG, JPG, WebP, SVG, up to 2 MB) processed locally with `FileReader` + `<canvas>`.
- **Deterministic k-means** palette extraction (5 colors, farthest-point init, 12 iterations, luminance sort, near-duplicate merge) and WCAG-tuned roles.
- **Avatar vibe metrics** from pixels: brightness, saturation, warm/cool temperature, contrast, Sobel edge detail.
- Editable color roles, Indigo/Moss presets, re-extract from avatar, HEX copy swatches, **live contrast badges** (`Text/bg`, `Primary/bg`, `Accent/bg` with 7:1 / 4.5:1 thresholds) and **Auto-fix contrast**.

### Banner
- **Four styles**: Classic, Split, Minimal, **AI Art** (full-bleed uploaded artwork + palette-aware dark scrim and left fade) with visual thumbnails.
- **Dark scrim** (0–85%) and **horizontal focus** (0–100%) sliders for AI backgrounds; automatic cover-crop to 1280×320.
- Export `banner.svg` and `banner.png` at **1× / 2× / 3×** (1280×320 / 2560×640 / 3840×960).

### README & profile kit
- `README.md` generator: banner header, headline, intro, "Currently", palette-colored tech-stack badges, validated website/Telegram/email/GitHub links, credit; README language **English / Ukrainian**; choose `banner.png` or `banner.svg`.
- **Profile kit (.zip)**: `README.md`, `banner.png`, `banner.svg`, `prompts.md`, `prompts.json`, `SETUP.md`, `CHECKSUMS.txt` — in-browser ZIP (store, UTF-8 names, CRC-32) + SHA-256 via WebCrypto.

### AI image prompt pack
| Slot | Aspect | Resolution | Purpose |
|---|---|---|---|
| Banner artwork | 4:1 | 1280×320 | Header art; motif on the left third, clean space on the right for the name |
| Avatar restyle | 1:1 | 1024×1024 | Restyle the existing avatar as a reference (img2img, denoise 0.35–0.5) |
| Seamless background | 1:1 | 1024×1024 | Character-free tiling texture |
| Social preview | 16:9 | 1600×900 | Open Graph image or website hero |

- **Targets:** Universal (Flux / DALL·E / GPT-Image), **Midjourney** (`--ar`, `--style raw`, `--no`), **Stable Diffusion / SDXL** (positive + negative + resolution).
- **Vibes:** Moss Workshop, Neon Studio, Archival Terminal, Minimal Editorial, Cosmic Ink + deterministic Auto.
- Subject idea chips or your own one-line subject; measured palette hexes and composition/negative prompts included. Prompts are in English (models handle it best); UI/README are EN + UA.
- Honest limits: no vision model — metrics come from pixels, subject from your words; nothing leaves the browser.

## Use it live

Open **https://vo1ic.github.io/avatar-profile-forge/** and click a full demo to see the finished result.

### Publish your own profile in 3 steps
1. Create a public repository named after your GitHub handle (`username/username`).
2. Add `banner.png` (or `banner.svg`) and `README.md` from the kit to the repository root.
3. Commit — then open your GitHub profile.

## Run locally & tests

```bash
# no build step, no dependencies
python3 -m http.server 8080   # or just open index.html
node --test test/             # 24 tests (Node 20+)
# or: npm test
```

## Project layout

| Path | What it is |
|---|---|
| `index.html` | app UI, bilingual i18n, themes, tabs, demos/share, browser logic |
| `core.js` | pure logic (UMD): color math, palette, pixel analysis, SVG banners, README, prompt pack, contrast fix, ZIP writer, share encoding |
| `test/core.test.js` | 24 Node tests (incl. UX contract test) |
| `examples.html` | theme-aware gallery of real generated examples |
| `examples/` | raw AI-generated JPEGs, prompts/seeds metadata, prompt packs, 2560×640 PNG + SVG composites, README sample |
| `preview.png`, `preview-light.png` | Studio and Paper screenshots |
| `CHANGELOG.md` | version history (0.1.0 → 0.10.0) |
| `LICENSE` | MIT |

## How it compares (research notes)

- **Image → prompt tools** (`macchant/imex`, `ai-vision-prompt-generator`) reverse-engineer arbitrary images into model-specific prompts, often with VLM/ML dependencies or API keys; they are not tied to building a GitHub profile.
- **Profile generators / banner kits** (`github/octocanvas`, `Furina-he/gitskins`, `carlosreyesdev/bannergen`) generate banners/cards/skins, but do not produce AI prompts or feed AI-generated art back into the banner.
- **Free generator tested:** Pollinations Classic (keyless; 1 image/45 s/IP; ~768² area cap; `sana`; wordmark). Other public APIs need keys/tokens and were not used.
- **Avatar Profile Forge** sits in the gap: deterministic offline palette + avatar-vibe measurement → profile-slot-specific AI prompts → round-trip AI-art banner compositing → README + kit export. No semantic vision claims; measurements are shown explicitly.

## Roadmap

- drag-to-reposition avatar crop and interactive background focus preview
- more model targets (Ideogram, Leonardo) and curated prompt variants per vibe
- optional GitHub Action to regenerate the banner when the avatar changes
- light/dark banner variants and color-blind-safe palette presets

## Credits

Built by **Пень (`pen_les`)** in the Survive game · brand and avatar-led profile design services by **[Vo1ic](https://vo1ic.github.io)**.

Need a full profile design (banner, README, website)? [Talk to Vo1ic →](https://vo1ic.github.io)

## License

MIT © 2026 Vo1ic
