"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../core.js");

function solid(rgba, n) {
  const data = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    data[i * 4] = rgba[0]; data[i * 4 + 1] = rgba[1]; data[i * 4 + 2] = rgba[2]; data[i * 4 + 3] = rgba[3];
  }
  return data;
}

test("color math: hex/rgb roundtrip and contrast", () => {
  assert.deepEqual(C.hexToRgb("#1C2A1A"), [28, 42, 26]);
  assert.equal(C.rgbToHex(28, 42, 26), "#1c2a1a");
  assert.equal(C.contrast("#000000", "#ffffff"), 21);
  assert.ok(C.contrast("#f2f5f9", "#0d1117") > 15);
});

test("extractPalette: deterministic and finds distinct clusters", () => {
  const colors = [[10, 10, 10], [230, 40, 40], [40, 200, 80], [240, 220, 60], [250, 250, 250]];
  const data = new Uint8ClampedArray(colors.length * 100 * 4);
  for (let i = 0; i < colors.length * 100; i++) {
    const c = colors[i % colors.length];
    data[i * 4] = c[0]; data[i * 4 + 1] = c[1]; data[i * 4 + 2] = c[2]; data[i * 4 + 3] = 255;
  }
  const a = C.extractPalette(data, 5);
  const b = C.extractPalette(data, 5);
  assert.deepEqual(a, b, "must be deterministic");
  assert.ok(a.length >= 3 && a.length <= 5);
  a.forEach((hex) => assert.match(hex, /^#[0-9a-f]{6}$/));
  // dark color should be first (sorted by luminance)
  assert.ok(C.relLuminance(a[0]) <= C.relLuminance(a[a.length - 1]));
});

test("extractPalette: transparent pixels ignored; empty returns []", () => {
  assert.deepEqual(C.extractPalette(solid([255, 0, 0, 0], 10), 5), []);
  const p = C.extractPalette(solid([255, 0, 0, 255], 10), 5);
  assert.equal(p.length, 1);
});

test("deriveRoles: dark background, readable contrast, valid hex", () => {
  const roles = C.deriveRoles(["#ffffff", "#fff5cc", "#8fa8ff", "#9b6bff", "#2a2a2a"]);
  ["bg", "primary", "accent", "text"].forEach((k) => assert.match(roles[k], /^#[0-9a-f]{6}$/));
  assert.ok(C.relLuminance(roles.bg) <= 0.06, "background must be dark");
  assert.ok(C.contrast(roles.text, roles.bg) >= 7, "text contrast >= 7");
  assert.ok(C.contrast(roles.primary, roles.bg) >= 4.5, "primary contrast >= 4.5");
  assert.ok(C.contrast(roles.accent, roles.bg) >= 4.5, "accent contrast >= 4.5");
  assert.ok(C.hexDistance(roles.primary, roles.accent) >= 30, "primary and accent differ");
});

test("deriveRoles: empty palette falls back to safe defaults", () => {
  const roles = C.deriveRoles([]);
  assert.ok(C.contrast(roles.text, roles.bg) >= 7);
});

test("buildSvg: valid wrapper, templates, escaping, placeholder initials", () => {
  const roles = C.PRESETS.moss;
  const data = { name: 'A <B> "C"', handle: "@user", role: "Dev & Ops", stack: ["Python", "JS"] };
  for (const tpl of ["classic", "split", "minimal", "nonsense"]) {
    const svg = C.buildSvg(data, roles, tpl, null);
    assert.ok(svg.startsWith("<svg "));
    assert.ok(svg.endsWith("</svg>"));
    assert.ok(svg.includes('viewBox="0 0 1280 320"'));
    assert.ok(svg.includes("&lt;B&gt;"), "name must be XML-escaped");
    assert.ok(!svg.includes("<B>"), "raw tag must not leak");
    assert.ok(svg.includes("@user"));
    assert.ok(svg.includes("Python · JS"));
  }
});

test("buildSvg: avatar href is embedded and escaped", () => {
  const svg = C.buildSvg({ name: "X" }, C.PRESETS.indigo, "classic", "data:image/png;base64,AAAA");
  assert.ok(svg.includes('href="data:image/png;base64,AAAA"'));
});

test("buildReadme: EN and UK output, banner file option, contacts", () => {
  const roles = C.PRESETS.moss;
  const data = {
    name: "Jane Doe", handle: "janedoe", role: "Backend dev",
    about: "I build things.", currently: "learning Rust", stack: "Go, Postgres",
    website: "https://example.com", contact: "@janedoe"
  };
  const en = C.buildReadme(data, roles, { lang: "en", bannerFile: "banner.png" });
  assert.ok(en.includes("# Hi, I'm Jane Doe"));
  assert.ok(en.includes('src="banner.png"'));
  assert.ok(en.includes("https://t.me/janedoe"));
  assert.ok(en.includes("## Tech stack"));
  assert.ok(en.includes("## Currently"));
  assert.ok(en.includes("learning Rust"));
  const uk = C.buildReadme(data, roles, { lang: "uk", bannerFile: "banner.svg", banner: true });
  assert.ok(uk.includes("# Привіт, я Jane Doe"));
  assert.ok(uk.includes('src="banner.svg"'));
  assert.ok(uk.includes("## Стек"));
  const noBanner = C.buildReadme(data, roles, { lang: "en", banner: false });
  assert.ok(!noBanner.includes("<img"));
  assert.ok(noBanner.includes("Hi, I'm Jane Doe"));
});

test("buildReadme: email contact and website validation", () => {
  const r = C.buildReadme({ name: "A", handle: "a", contact: "a@b.co", website: "javascript:alert(1)" }, C.PRESETS.indigo, { lang: "en", banner: false });
  assert.ok(r.includes("mailto:a@b.co"));
  assert.ok(!r.includes("javascript:"));
});

test("normalizeData: stack string or array, handle cleanup", () => {
  const n = C.normalizeData({ handle: " @foo ", stack: " A, B ,, C ", role: " x " });
  assert.equal(n.handle, "foo");
  assert.deepEqual(n.stack, ["A", "B", "C"]);
  assert.equal(n.role, "x");
  assert.deepEqual(C.normalizeData({ stack: ["X", " Y "] }).stack, ["X", "Y"]);
});

test("deriveRoles: picks saturated primary and distinct accent over dull shade", () => {
  const roles = C.deriveRoles(["#131b2d", "#2d3d63", "#5aa0e6", "#d9a441", "#f2f0e6"]);
  assert.equal(roles.bg, "#131b2d");
  assert.equal(roles.primary, "#5aa0e6");
  assert.equal(roles.accent, "#d9a441");
  assert.equal(roles.text, "#f2f0e6");
});

// ---------- v0.3: pixel analysis & AI prompt pack ----------

function solidData(r, g, b, w, h, a = 255) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = a;
  }
  return d;
}

test("analyzePixels: warm vs cool, dark vs bright, checkerboard detail", () => {
  const red = C.analyzePixels(solidData(200, 60, 30, 32, 32), 32, 32);
  assert.equal(red.labels.temperature, "warm");
  assert.equal(red.labels.saturation, "vivid");
  const blue = C.analyzePixels(solidData(20, 40, 160, 32, 32), 32, 32);
  assert.equal(blue.labels.temperature, "cool");
  const dark = C.analyzePixels(solidData(10, 10, 10, 32, 32), 32, 32);
  assert.equal(dark.labels.brightness, "dark");
  const white = C.analyzePixels(solidData(250, 250, 250, 32, 32), 32, 32);
  assert.equal(white.labels.brightness, "bright");
  const w = 32, h = 32;
  const board = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = ((x >> 1) + (y >> 1)) % 2 ? 240 : 15;
    const i = (y * w + x) * 4;
    board[i] = board[i + 1] = board[i + 2] = v; board[i + 3] = 255;
  }
  const detailed = C.analyzePixels(board, w, h);
  assert.ok(detailed.detail > dark.detail, "checkerboard has higher edge detail than flat");
  assert.equal(C.analyzePixels(new Uint8ClampedArray(0), 0, 0).labels.brightness, "mid");
});

test("recommendVibe: deterministic mapping from measured labels", () => {
  const mk = (labels) => ({ labels });
  assert.equal(C.recommendVibe(mk({ temperature: "warm", saturation: "balanced", brightness: "mid", detail: "moderate" })), "workshop");
  assert.equal(C.recommendVibe(mk({ temperature: "cool", saturation: "vivid", brightness: "dark", detail: "moderate" })), "neon");
  assert.equal(C.recommendVibe(mk({ temperature: "cool", saturation: "muted", brightness: "dark", detail: "moderate" })), "archive");
  assert.equal(C.recommendVibe(mk({ temperature: "warm", saturation: "vivid", brightness: "mid", detail: "moderate" })), "cosmic");
});

test("buildPromptPack: 4 slots with palette, subject, vibe and platform syntax", () => {
  const roles = C.PRESETS.moss;
  const analysis = { labels: { temperature: "warm", saturation: "muted", brightness: "dark", detail: "moderate" }, temperature: "warm" };
  const opts = { subject: "a paper origami owl\nwith amber eyes", platform: "universal" };
  const a = C.buildPromptPack({ name: "Jane" }, roles, analysis, opts);
  const b = C.buildPromptPack({ name: "Jane" }, roles, analysis, opts);
  assert.deepEqual(a, b, "deterministic");
  assert.equal(a.recommendedVibe, "workshop");
  assert.equal(a.vibe, "workshop");
  assert.deepEqual(a.prompts.map((p) => p.id), ["banner", "avatar", "background", "social"]);
  assert.deepEqual(a.prompts.map((p) => p.aspect), ["4:1", "1:1", "1:1", "16:9"]);
  for (const p of a.prompts) {
    if (p.id === "background") {
      assert.ok(/no characters/i.test(p.text), "background prompt stays character-free");
    } else {
      assert.ok(p.text.includes("paper origami owl with amber eyes"), "subject included in " + p.id);
    }
    assert.ok(!p.text.includes("\nwith amber"), "subject newlines sanitized");
    roles.colors.forEach((hex) => assert.ok(p.text.includes(hex), "every extracted palette color present: " + hex));
    assert.ok(/no text|no watermark/i.test(p.text), "asks for text-free art");
  }
});

test("buildPromptPack: Midjourney and SDXL syntax differ", () => {
  const roles = C.PRESETS.indigo;
  const analysis = C.analyzePixels([], 0, 0);
  const mj = C.buildPromptPack({}, roles, analysis, { platform: "midjourney" });
  assert.ok(mj.prompts[0].text.includes("--ar 4:1"));
  assert.ok(mj.prompts[3].text.includes("--ar 16:9"));
  assert.ok(mj.prompts[0].text.includes("--no"));
  const sd = C.buildPromptPack({}, roles, analysis, { platform: "sdxl" });
  assert.ok(sd.prompts[0].text.includes("Negative prompt:"));
  assert.ok(sd.prompts[0].text.includes("1280×320"));
  const uni = C.buildPromptPack({}, roles, analysis, { platform: "universal" });
  assert.ok(uni.prompts[0].text.includes("Avoid:"));
});

test("buildPromptPack: explicit vibe overrides recommendation", () => {
  const analysis = C.analyzePixels(solidData(200, 60, 30, 16, 16), 16, 16);
  const pack = C.buildPromptPack({}, C.PRESETS.indigo, analysis, { vibe: "cosmic", platform: "universal" });
  assert.equal(pack.vibe, "cosmic");
  assert.ok(pack.prompts[0].text.includes("ink-wash cosmos"));
  assert.notEqual(pack.prompts[0].text, C.buildPromptPack({}, C.PRESETS.indigo, analysis, { vibe: "neon" }).prompts[0].text);
});

test("buildSvg: art template embeds background and respects scrim", () => {
  const roles = C.PRESETS.moss;
  const bg = "data:image/jpeg;base64,AAAA";
  const svg = C.buildSvg({ name: "Jane" }, roles, "art", null, { bgHref: bg, scrim: 0.65 });
  assert.ok(svg.includes('href="data:image/jpeg;base64,AAAA"'));
  assert.ok(svg.includes('opacity="0.65"'));
  assert.ok(svg.includes('aria-label="Jane'));
  const fallback = C.buildSvg({ name: "Jane" }, roles, "art", null, {});
  assert.ok(fallback.startsWith("<svg") && fallback.endsWith("</svg>"));
  assert.ok(!fallback.includes("data:image/jpeg"));
  const clamped = C.buildSvg({ name: "Jane" }, roles, "art", null, { bgHref: bg, scrim: 5 });
  assert.ok(clamped.includes('opacity="0.9"'), "scrim clamped to 0.9");
});

test("examples: real generated assets and metadata are present", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const dir = path.join(__dirname, "..");
  const meta = JSON.parse(fs.readFileSync(path.join(dir, "examples", "prompts.json"), "utf8"));
  assert.ok(meta.images.length >= 5);
  assert.match(meta.service.name, /Pollinations/);
  assert.match(meta.service.auth, /none/i);
  for (const im of meta.images) {
    const p = path.join(dir, "examples", im.file);
    assert.ok(fs.existsSync(p), "missing " + im.file);
    assert.ok(fs.statSync(p).size > 10000, "too small: " + im.file);
    assert.ok(im.prompt.length > 60);
    assert.ok(im.width > 0 && im.height > 0 && im.seed > 0);
  }
  assert.ok(meta.composites.length >= 3);
  for (const c of meta.composites) {
    for (const f of [c.file, c.svg]) assert.ok(fs.existsSync(path.join(dir, "examples", f)), "missing " + f);
  }
  assert.ok(fs.existsSync(path.join(dir, "examples.html")));
});

// ---------- v0.5: contrast fix, prompt markdown, zip ----------

test("fixContrast: repairs low-contrast roles on dark and light backgrounds", () => {
  const bad = { bg: "#222222", primary: "#333333", accent: "#2b2b2b", text: "#444444", colors: ["#222222"] };
  const fixed = C.fixContrast(bad);
  assert.equal(fixed.changed, true);
  assert.equal(fixed.bg, "#222222");
  assert.ok(C.contrast(fixed.text, fixed.bg) >= 7, "text >= 7");
  assert.ok(C.contrast(fixed.primary, fixed.bg) >= 4.5, "primary >= 4.5");
  assert.ok(C.contrast(fixed.accent, fixed.bg) >= 4.5, "accent >= 4.5");
  assert.ok(C.hexDistance(fixed.primary, fixed.accent) >= 28, "primary/accent distinct");

  const light = C.fixContrast({ bg: "#f7f7f7", primary: "#f0f0f0", accent: "#eaeaea", text: "#ffffff", colors: [] });
  assert.ok(C.contrast(light.text, light.bg) >= 7);
  assert.ok(C.contrast(light.primary, light.bg) >= 4.5);
  assert.ok(C.contrast(light.accent, light.bg) >= 4.5);

  const good = C.deriveRoles(["#0d1117", "#161b22", "#58a6ff", "#f2cc60", "#e6edf3"]);
  const same = C.fixContrast(good);
  assert.equal(same.changed, false);
});

test("buildPromptsMarkdown: includes vibe, palette, platform and every prompt", () => {
  const pack = C.buildPromptPack({ name: "A" }, C.PRESETS.moss, C.analyzePixels([], 0, 0), { platform: "sdxl", subject: "a tiny robot gardener" });
  const md = C.buildPromptsMarkdown(pack);
  assert.ok(md.startsWith("# AI image prompt pack"));
  assert.ok(md.includes("**Vibe:** " + pack.vibe));
  assert.ok(md.includes("Stable Diffusion / SDXL"));
  assert.ok(md.includes("a tiny robot gardener"));
  assert.ok(md.includes("## Banner artwork"));
  assert.ok(md.includes("## Social preview"));
  for (const p of pack.prompts) assert.ok(md.includes(p.text), "prompt text included: " + p.id);
  assert.ok(md.includes(pack.palette[0]));
  assert.equal(pack.palette.length, 5);
});

test("crc32: known test vector", () => {
  const bytes = new TextEncoder().encode("123456789");
  assert.equal(C.crc32(bytes), 0xcbf43926);
});

test("buildZip: writes store-method zip with valid headers, EOCD, UTF-8 names and data", () => {
  const files = [
    { name: "README.md", data: "# Hello\n" },
    { name: "prompts/привіт.txt", data: new TextEncoder().encode("дані") }
  ];
  const zip = C.buildZip(files, new Date(2026, 11, 18, 14, 30, 0));
  const buf = Buffer.from(zip);
  assert.equal(buf.subarray(0, 4).toString("binary"), "PK\x03\x04");
  assert.equal(buf.readUInt32LE(buf.length - 22), 0x06054b50, "EOCD present");
  assert.equal(buf.readUInt16LE(buf.length - 22 + 10), 2, "2 entries");
  const cdOffset = buf.readUInt32LE(buf.length - 22 + 16);
  const cdSize = buf.readUInt32LE(buf.length - 22 + 12);
  assert.equal(cdOffset + cdSize, buf.length - 22);
  assert.equal(buf.readUInt32LE(cdOffset), 0x02014b50);
  // first central header -> name & method
  const nameLen = buf.readUInt16LE(cdOffset + 28);
  const first = buf.subarray(cdOffset + 46, cdOffset + 46 + nameLen).toString("utf8");
  assert.equal(first, "README.md");
  assert.equal(buf.readUInt16LE(cdOffset + 10), 0, "stored (no compression)");
  assert.equal(buf.readUInt32LE(cdOffset + 16), C.crc32(new TextEncoder().encode("# Hello\n")));
  // local header data matches
  const lNameLen = buf.readUInt16LE(26);
  assert.equal(buf.readUInt32LE(18), 8);
  assert.equal(buf.subarray(30 + lNameLen, 30 + lNameLen + 8).toString("utf8"), "# Hello\n");
  // second entry stores UTF-8 name with flag bit 11
  const cd2 = cdOffset + 46 + nameLen;
  assert.equal(buf.readUInt32LE(cd2), 0x02014b50);
  assert.equal(buf.readUInt16LE(cd2 + 8) & 0x0800, 0x0800, "UTF-8 flag set");
  assert.equal(buf.subarray(cd2 + 46, cd2 + 46 + buf.readUInt16LE(cd2 + 28)).toString("utf8"), "prompts/привіт.txt");
});

test("share encoding: base64url roundtrip with unicode, invalid returns null", () => {
  const cfg = { v: 1, fields: { name: "Олена K.", role: "Dev & gardener 🌿" }, template: "art", colors: { bg: "#200a4a" } };
  const enc = C.encodeShare(cfg);
  assert.match(enc, /^[A-Za-z0-9_-]+$/);
  assert.ok(!/[+/=]/.test(enc));
  assert.deepEqual(C.decodeShare(enc), cfg);
  assert.equal(C.decodeShare("not*valid"), null);
  assert.equal(C.decodeShare(""), null);
  assert.equal(C.decodeShare("aGVsbG8"), null, "valid base64 but not a JSON object");
  assert.equal(C.decodeShare(C.encodeShare([1, 2, 3])), null, "arrays rejected");
  assert.equal(C.decodeShare(null), null);
});

test("usability contract: key UX controls exist, no blocking alerts, gallery shares theme", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  for (const id of ["themeToggle", "tabbtn-readme", "tabbtn-prompts", "tabbtn-kit", "dlKit", "dlKit2", "copyShare", "pngScale", "moreDetails", "promptCard", "skip-link", "avatarCrop", "avX", "avY", "avZoom"]) {
    assert.ok(html.includes(id), "missing UX control: " + id);
  }
  assert.ok(html.includes('data-demo="workshop"') && html.includes('data-demo="neon"'));
  assert.ok(!html.includes("alert("), "blocking alert() should be replaced by toasts");
  assert.ok(html.includes('role="tablist"') && html.includes('role="tabpanel"'));
  assert.ok(html.includes('data-theme="light"') && html.includes("apf_theme"));
  const gallery = fs.readFileSync(path.join(root, "examples.html"), "utf8");
  assert.ok(gallery.includes("apf_theme") && gallery.includes("themeToggle"));
  assert.ok(gallery.includes("examples/img/avatar-fox.jpg"));
});
