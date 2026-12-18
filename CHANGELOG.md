# Changelog

## v0.12.0 — 2026-12-18

Avatar framing controls + finishing touches after the calm redesign.

### Added
- **Avatar framing**: three sliders (Horizontal, Vertical, Zoom 100–220%) appear once an avatar is loaded; the 256×256 crop, preview, palette extraction and embedded banner avatar all update live from the chosen focus. Persisted in `localStorage`, included in share links (`crop`), and reset with "Reset everything"; demo presets restore centered framing.
- New moss-mark favicon matching the Paper/Studio identity.

### Verified
- 24/24 tests (UX contract now also checks framing controls); headless Chromium E2E: demo loads and opens framing controls, moving X/Y/Zoom changes the avatar crop, reset hides controls and restores defaults, 0 JS errors, no horizontal overflow.

## v0.11.0 — 2026-12-18

**Calm studio redesign — major visual and usability reset.**

Feedback: the previous version still looked over-decorated ("showy") and hard to use. Rather than another coat of paint, rebuilt the interface around a quiet, editorial tool aesthetic and a much shorter path to the result.

### Design
- New **Paper (light)** and **Studio (dark)** palettes built on warm neutrals + one moss-green accent; removed neon gradients, glows, decorative bars on every heading, pill overload and tiny uppercase labels. System-preferred theme on first visit (persisted `apf_theme`), early inline theme script prevents flash.
- **Tool-first layout**: removed the marketing hero. Compact app header (brand, Examples, GitHub, language, theme) + calm title/subtitle + two thumbnail **Try a demo** cards; the product is above the fold.
- Restyled everything: number-badge accordions (`1 Avatar & profile`, `2 Look & artwork`), flat panels with hairline borders, quiet solid primary buttons, link-style secondary actions, monochrome contrast dots, clean tabs, plain text tags.
- Gallery `examples.html` restyled to the same Paper/Studio system (shared `apf_theme`, early theme script, matching brand mark and header).

### Usability
- **Progressive disclosure**: two collapsible step cards (both open by default, native `<details>`); **AI background** is now a collapsed sub-section that auto-opens when a background/demo is loaded; rare profile fields stay under "More profile details".
- **Prompt walls removed**: each of the 4 AI prompts is now a "Show prompt" disclosure with the Copy button always visible.
- Banner preview sits first in the right stage, followed by export buttons (Kit primary → PNG → SVG → share link) and the output tabs; README/AI prompts/Kit panels unchanged functionally.
- Mobile order remains Step 1 → Preview → Step 2, 0px overflow; header simplified; system theme respected.

### Verified
- 24/24 tests; headless Chromium E2E: default system light/dark, theme toggle + reload persistence, Moss Workshop demo (fields, AI background, `bgDetails` auto-open), tabs and prompt disclosure, kit ZIP 2.17 MB, mobile order & overflow 0, 0 JS errors.
- Fresh dark/light screenshots (`preview.png`, `preview-light.png`).

## v0.10.0 — 2026-12-18

**Milestone: design & usability overhaul complete.**

This release caps the 0.6.0 → 0.10.0 loop requested after the usability/design feedback. The app is now a compact tabbed workspace with two themes, one-click full demos, shareable links, resolution-selectable exports, a redesigned gallery, and verified mobile/accessibility behavior.

### Added
- Light/Paper preview screenshot (`preview-light.png`) alongside refreshed Studio preview (`preview.png`).
- Social/Open Graph metadata (`og:url`, `og:image`, Twitter card) using a real example banner.
- Static UX contract test (24 tests total): key controls exist, no blocking `alert()`, ARIA tabs, shared gallery theme key.
- Version labels v0.10.0 in app & gallery footers.

### Verified end-to-end (headless Chromium)
- Theme toggle persists across reload (`light`), active tab persists (`kit`).
- Full demo loads real avatar + AI background and updates fields/palette/vibe/subject.
- Share link (`#cfg=`) restores fields, avatar, background, template, vibe, scrim in a fresh page.
- Kit ZIP at 1× contains a real 1280×320 `banner.png`, passes `unzip -t` and `sha256sum -c CHECKSUMS.txt`.
- Mobile 390×844: no horizontal overflow (0px), order Avatar → Preview → Style.
- 0 uncaught JS errors; 24/24 Node tests pass.

### Full 0.6 → 0.10 summary
- 0.6.0 — design system refresh: themes, header/nav, thumbnails, contrast badges, toasts.
- 0.7.0 — usability restructure: two input cards, tabbed output workspace, collapsible details.
- 0.8.0 — full demos + share links.
- 0.9.0 — mobile flow, skip link, PNG scale, gallery redesign + shared theme.
- 0.10.0 — milestone polish, social meta, light preview, UX contract test, final E2E verification.

## v0.9.0 — 2026-12-18

Accessibility, mobile flow, export control, gallery redesign.

### Added
- **Mobile flow reorder:** on screens ≤900px the layout becomes a single column with `Avatar` → `Preview & export` → `Style & artwork`, so the banner preview is visible right after the avatar instead of below a long form.
- **PNG resolution selector** in Kit tab: 1280×320 (1×), 2560×640 (2×, default), 3840×960 (3×) — used by PNG download and `banner.png` inside the kit; persisted in `localStorage`.
- **Skip-to-content link**, accessible landmarks (`id="main"`), focus-visible outlines, tab/tabpanel ARIA already in place; `prefers-reduced-motion` neutralizes animations.
- Version label in footer; **examples gallery redesigned** to match the app (same brand header, tokens, Studio/Paper theme via shared `apf_theme` key, header theme toggle, responsive cards).
- `preview.png` refreshed for the new workspace.

### Changed
- Gallery cards/sections restyled with new tokens and icon brand mark; links to new examples kept.
- Mobile header hides the hire CTA (still in desktop header) to avoid wrapping; example avatar row allowed to sit side-by-side under its label.

## v0.8.0 — 2026-12-18

One-click full demos + shareable config links.

### Added
- **Full demo presets** in the hero: *Moss Workshop* and *Neon Studio* load the real generated example avatar + AI background through the full pipeline (palette/vibe/analysis), fill demo profile fields, set template (AI Art), scrim, vibe and subject, then render — one click shows the finished product.
- **Copy share link** (`#cfg=...`): encodes profile fields, palette roles, palette colors, template, vibe, platform, subject, scrim, bgPos, README settings and (when they are bundled examples) avatar/background paths as compact base64url JSON; updates the address bar and copies the link. Opening a shared link restores everything, including fetching bundled example avatars/backgrounds; user-uploaded images are never embedded in links.
- `core.js`: `encodeShare()` / `decodeShare()` base64url UTF-8 JSON helpers with validation (arrays/invalid payloads rejected); 23 Node tests.
- Async `loadFile` / `loadBackground` now return Promises and track `avatarSrc` / `bgSrcUrl` for safe sharing and demos.

### Verified
- Headless Chromium E2E: Moss Workshop demo → fields Olena K., AI background + avatar images embedded, template AI Art, vibe Moss Workshop → Copy share link → open `#cfg=` URL in a fresh page → fields, avatar, background, template, vibe, scrim all restored. 23/23 tests pass.

## v0.7.0 — 2026-12-18

Usability restructure: compact two-card input column, tabbed output workspace, collapsible details.

### Added
- **Tabbed output workspace** in the right card: `README.md` · `AI prompts` · `Kit & export`. Only one panel is shown at a time (the previous page was a ~3000px stack); the AI prompt pack now lives inside the workspace instead of a separate far-below section.
- Full ARIA tabs: `role=tablist/tab/tabpanel`, `aria-selected`, roving `tabindex`, ArrowLeft/ArrowRight/Home/End keyboard navigation; active tab saved in `localStorage` (`apf_tab`).
- Header nav "AI prompts" switches directly to the prompts tab and scrolls to the output card.
- **Collapsible "More profile details (currently, links)"** section in the avatar card (auto-opens when restored fields are non-empty).
- Kit tab: file list chips, dedicated **Download profile kit** button (`dlKit2`), and publish steps; **Download kit** is now the primary action in the preview bar next to PNG/SVG.
- Left column split into two cards: `1 · Avatar & details` and `2 · Banner style`, with aligned example-avatar row.

### Changed
- Section headings renumbered: `1` Avatar, `2` Style, `3` Preview & export; compact hero/pills; preview bar export order (Kit → PNG → SVG).
- Preview card and tabs reduce desktop page height by ~2×; tests still 22/22; headless Chromium E2E verified tabs, keyboard switching, theme toggle, demo avatar/background, and kit ZIP generation.

## v0.6.0 — 2026-12-18

Design refresh (first pass of the 0.10.0 loop): new visual system, themes, toasts, contrast badges.

### Added
- **Dual themes**: Studio (dark, default) and Paper (light), toggled from the header and persisted in `localStorage` (`apf_theme`); icons for sun/moon, `color-scheme` aware.
- **New header**: brand mark, section nav (Avatar / Style / Output / AI prompts / Examples), theme toggle, language switch, examples and "Hire Vo1ic" CTA; compact hero with trust eyebrow and feature pills.
- **Template preview thumbnails**: each banner style (Classic / Split / Minimal / AI Art) now shows a mini SVG preview instead of bare text; proper `aria-pressed` state.
- **Contrast badges** under the palette: live `Text/bg`, `Primary/bg`, `Accent/bg` ratios with pass/low markers (thresholds 7:1 / 4.5:1 / 4.5:1).
- **Toast notifications** (`role=status`, aria-live) replace all blocking `alert()` calls for errors and copy confirmations.
- Full CSS token system for both themes, `:focus-visible` outlines, reduced-motion handling, reworked typography/inputs/buttons/cards and responsive tweaks.

### Changed
- Left/right cards and template buttons restyled; palette items are larger with clear color inputs; README/prompt blocks use theme-aware code surfaces.
- Dark screenshot refreshed (`preview.png`).

## v0.5.1 — 2026-12-18

- Added an honest **stress test** to the examples gallery: the exact full prompt-pack text was sent verbatim to the free Pollinations `sana` model — 1 worked (`pack-avatar-neon.jpg`), 2 drifted (`pack-banner-workshop.jpg` → cosmic figure, `pack-banner-neon.jpg` → abstract blur). Raw outputs kept, including failures; noted that shorter curated prompts work better on the small free model.
- `examples/prompts.json` now includes `exact_prompt_pack_tests`; gallery `examples.html` and `examples/README.md` updated; examples integrity test covers them.

## v0.5.0 — 2026-12-18

"One-click profile kit" release: downloadable ZIP kit, prompt-pack export, contrast auto-fix, background focus, example chips.

### Added
- **Download profile kit (.zip)** — built entirely in the browser with a dependency-free ZIP writer (store method, UTF-8 names, CRC-32). The kit contains `README.md`, real `banner.png` (2560×640 rendered from the current SVG), `banner.svg`, `prompts.md`, `prompts.json`, `SETUP.md` and `CHECKSUMS.txt` (SHA-256 via WebCrypto; skipped gracefully when unavailable).
- **Download prompts.md** next to "Copy all prompts" + `prompts.json` metadata in the kit (profile fields, roles, palette, measured avatar analysis, vibe, platform, subject, prompts). New `buildPromptsMarkdown()` in `core.js`.
- **Auto-fix contrast** button: repairs low-contrast text (≥7:1), primary/accent (≥4.5:1) on dark *and* light backgrounds, keeps primary/accent distinct; reports "fixed" vs "already OK". New `fixContrast()` / `ensureOn()`.
- **Background horizontal focus slider (0–100%)**: re-crops the uploaded AI background from the stored source image around the chosen focal point; saved with settings.
- **Subject idea chips** in the prompt pack (origami owl, neon fox, tiny robot gardener, ink whale) for one-click subject examples.
- **22 Node tests** (4 new): contrast fixing on dark/light, prompt markdown export, CRC-32 test vector, ZIP structure/UTF-8/headers/data.
- End-to-end verified in headless Chromium: example avatar → background upload → focus 65% → subject chip → contrast fix → kit download; `unzip -t` OK, 7 files, `sha256sum -c CHECKSUMS.txt` all OK.

### Changed
- Kit button highlighted as primary action in the README/output card; kit contents listed under it.
- Reset/load/save extended with `bgPos`; prompt/background controls persist in `localStorage` as before.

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
