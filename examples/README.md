# Real generated examples

These files were produced on **2026-12-18** with the free, no-key **Pollinations Classic API**
(`https://image.pollinations.ai/prompt/{prompt}?width=W&height=H&seed=S`), model returned: `sana`.
No signup, no API key, no account. Limits observed: 1 image per 45 s per IP, ~768×768 area cap
(preserving aspect ratio), small `pollinations.ai` wordmark, occasional `503`/`402` + `Retry-After`
before a `200`. The raw JPEGs are kept exactly as returned.

| File | Size | Seed | What it is |
|---|---|---|---|
| `img/avatar-amber.jpg` | 768×768 | 4242 | Avatar prompt (1:1). Asked for a paper origami owl; the free model returned an amber-lit portrait — kept and labelled honestly. |
| `img/avatar-fox.jpg` | 768×768 | 4242 | Avatar prompt (1:1) — red fox in a raincoat, Neon Studio vibe. |
| `img/banner-workshop.jpg` | 1280×320 | 2026 | Banner prompt (4:1) — cozy Moss Workshop interior. |
| `img/banner-neon.jpg` | 1280×320 | 2026 | Banner prompt (4:1) — neon studio room. |
| `img/texture-cosmos.jpg` | 768×768 | 4242 | Background texture prompt (1:1) — cosmic ink/nebula texture. |

Exact prompts, seeds and notes: [`prompts.json`](prompts.json). Generated prompt packs:
[`prompt-pack-workshop.txt`](prompt-pack-workshop.txt), [`prompt-pack-neon.txt`](prompt-pack-neon.txt).

## Composited with Avatar Profile Forge

Built with the app's own `core.js` (`buildSvg`) and rendered to 2560×640 PNG. Demo profiles are fictional.

| Preview | Source | Template | Setup |
|---|---|---|---|
| ![](img/example-workshop.jpg) | [`img/example-workshop.png`](img/example-workshop.png) · [`svg/example-workshop.svg`](svg/example-workshop.svg) | AI Art | avatar `avatar-amber.jpg` + background `banner-workshop.jpg`, scrim 0.56, palette extracted from the avatar (accent `#d9a441`) |
| ![](img/example-neon-art.jpg) | [`img/example-neon-art.png`](img/example-neon-art.png) · [`svg/example-neon-art.svg`](svg/example-neon-art.svg) | AI Art | avatar `avatar-fox.jpg` + background `banner-neon.jpg`, scrim 0.52, palette extracted from the avatar |
| ![](img/example-neon-classic.jpg) | [`img/example-neon-classic.png`](img/example-neon-classic.png) · [`svg/example-neon-classic.svg`](svg/example-neon-classic.svg) | Classic | avatar `avatar-fox.jpg`, palette extracted from the avatar, no background image |

A generated README sample is in [`example-README.md`](example-README.md).

## Why these prompts/images

The images are shown as real-world tests of the prompt pack, not as a claim that the free model is perfect:
- The `sana` model follows short, visual banner prompts well (workshop and neon backgrounds),
- long avatar prompts can drift (origami owl → portrait), which is noted on the gallery page,
- results are reproducible with the listed endpoint, size, and seed while the free model stays cached/available.

Live gallery: `https://vo1ic.github.io/avatar-profile-forge/examples.html`.

## Stress test: exact prompt-pack text sent verbatim

We also sent the **full prompt-pack text verbatim** (all style/lighting/texture clauses) to the same free `sana` model:

| File | Source | Result |
|---|---|---|
| `img/pack-avatar-neon.jpg` | exact `avatar` prompt from `prompt-pack-neon.txt` | Worked — clean neon fox portrait matching palette/composition. |
| `img/pack-banner-workshop.jpg` | exact `banner` prompt from `prompt-pack-workshop.txt` | Drifted — asked for cozy workshop + origami owl; returned a cosmic elf-queen figure. |
| `img/pack-banner-neon.jpg` | exact `banner` prompt from `prompt-pack-neon.txt` | Drifted — collapsed into an abstract magenta/cyan blur. |

Takeaway: short curated prompts perform much better on the free small model; full prompt-pack text is more useful for stronger paid models. All three raw outputs are kept (including the failures) in `examples/img/` and in `examples.html`.
