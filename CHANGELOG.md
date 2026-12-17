# Changelog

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
