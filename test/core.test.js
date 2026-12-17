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
