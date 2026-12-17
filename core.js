/* Avatar Profile Forge — core logic (no DOM required).
 * Works in the browser as window.ForgeCore and in Node via module.exports.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ForgeCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // ---------- color math ----------
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function hexToRgb(hex) {
    var h = String(hex || "").trim().replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return [0, 0, 0];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map(function (v) {
      var s = clamp(Math.round(v), 0, 255).toString(16);
      return s.length < 2 ? "0" + s : s;
    }).join("");
  }

  function relLuminance(hex) {
    var c = hexToRgb(hex).map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  function contrast(a, b) {
    var la = relLuminance(a), lb = relLuminance(b);
    var hi = Math.max(la, lb), lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    var h = 0, s = 0, l = (mx + mn) / 2;
    if (d !== 0) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (mx === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return [h, s, l];
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    function hue(p, q, t) {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    if (s === 0) { var v = Math.round(l * 255); return [v, v, v]; }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    return [Math.round(hue(p, q, h + 1 / 3) * 255), Math.round(hue(p, q, h) * 255), Math.round(hue(p, q, h - 1 / 3) * 255)];
  }

  function hexToHsl(hex) { var c = hexToRgb(hex); return rgbToHsl(c[0], c[1], c[2]); }
  function hslToHex(h, s, l) { var c = hslToRgb(h, s, l); return rgbToHex(c[0], c[1], c[2]); }

  function mix(hex, targetHex, amount) {
    var a = hexToRgb(hex), b = hexToRgb(targetHex);
    var t = clamp(amount, 0, 1);
    return rgbToHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  }
  function lighten(hex, amount) { return mix(hex, "#ffffff", amount); }
  function darken(hex, amount) { return mix(hex, "#000000", amount); }

  function hexDistance(a, b) {
    var ca = hexToRgb(a), cb = hexToRgb(b);
    return Math.sqrt(Math.pow(ca[0] - cb[0], 2) + Math.pow(ca[1] - cb[1], 2) + Math.pow(ca[2] - cb[2], 2));
  }

  function hueDistance(a, b) {
    var dh = Math.abs(hexToHsl(a)[0] - hexToHsl(b)[0]) % 360;
    return dh > 180 ? 360 - dh : dh;
  }

  // ---------- palette extraction ----------
  /**
   * Deterministic k-means (farthest-point init) over RGBA pixel data.
   * @param {Uint8ClampedArray|number[]} data RGBA bytes
   * @param {number} k target number of colors
   * @returns {string[]} hex colors sorted by luminance (dark -> light)
   */
  function extractPalette(data, k) {
    k = k || 5;
    var pixels = [];
    var total = Math.floor(data.length / 4);
    var step = Math.max(1, Math.floor(total / 4000));
    var i, t;
    for (t = 0; t < total; t += step) {
      i = t * 4;
      if (data[i + 3] < 128) continue;
      pixels.push([data[i], data[i + 1], data[i + 2]]);
    }
    if (!pixels.length) return [];

    // farthest-point seeding, deterministic: first pixel average
    var mean = [0, 0, 0];
    pixels.forEach(function (p) { mean[0] += p[0]; mean[1] += p[1]; mean[2] += p[2]; });
    mean = mean.map(function (v) { return v / pixels.length; });
    var centers = [mean];
    while (centers.length < Math.min(k, pixels.length)) {
      var far = pixels[0], farD = -1;
      for (t = 0; t < pixels.length; t++) {
        var p = pixels[t], minD = Infinity;
        for (i = 0; i < centers.length; i++) {
          var c = centers[i];
          var d = Math.pow(p[0] - c[0], 2) + Math.pow(p[1] - c[1], 2) + Math.pow(p[2] - c[2], 2);
          if (d < minD) minD = d;
        }
        if (minD > farD) { farD = minD; far = p; }
      }
      centers.push(far.slice());
    }

    for (var iter = 0; iter < 12; iter++) {
      var sums = centers.map(function () { return [0, 0, 0, 0]; });
      for (t = 0; t < pixels.length; t++) {
        var px = pixels[t], best = 0, bestD = Infinity;
        for (i = 0; i < centers.length; i++) {
          var c2 = centers[i];
          var d2 = Math.pow(px[0] - c2[0], 2) + Math.pow(px[1] - c2[1], 2) + Math.pow(px[2] - c2[2], 2);
          if (d2 < bestD) { bestD = d2; best = i; }
        }
        sums[best][0] += px[0]; sums[best][1] += px[1]; sums[best][2] += px[2]; sums[best][3]++;
      }
      for (i = 0; i < centers.length; i++) {
        if (sums[i][3] > 0) {
          centers[i] = [sums[i][0] / sums[i][3], sums[i][1] / sums[i][3], sums[i][2] / sums[i][3]];
        }
      }
    }

    var colors = centers.map(function (c) { return rgbToHex(c[0], c[1], c[2]); });
    colors.sort(function (a, b) { return relLuminance(a) - relLuminance(b); });
    var uniq = [];
    colors.forEach(function (c) {
      if (!uniq.some(function (u) { return hexDistance(u, c) < 14; })) uniq.push(c);
    });
    return uniq;
  }

  // ---------- palette roles ----------
  function ensureVisibleOn(hex, bg, minContrast) {
    var out = hex;
    for (var i = 0; i < 14 && contrast(out, bg) < minContrast; i++) {
      out = lighten(out, 0.12);
    }
    return out;
  }

  /**
   * Given extracted palette colors (any length >= 1) produce roles.
   * @returns {{bg:string, primary:string, accent:string, text:string, colors:string[]}}
   */
  function deriveRoles(colors) {
    var list = (colors || []).filter(function (c) { return /^#[0-9a-fA-F]{6}$/.test(c); });
    if (!list.length) list = ["#0d1117", "#3b4654", "#58a6ff", "#f2cc60", "#e6edf3"];

    var sorted = list.slice().sort(function (a, b) { return relLuminance(a) - relLuminance(b); });
    var bg = sorted[0];
    // make background comfortably dark for a readable banner
    var guard = 0;
    while (relLuminance(bg) > 0.055 && guard++ < 20) bg = darken(bg, 0.25);
    if (relLuminance(bg) > 0.055) bg = "#0d1117";

    var text = "#f2f5f9";
    for (var i = sorted.length - 1; i >= 0; i--) {
      var hslT = hexToHsl(sorted[i]);
      if (contrast(sorted[i], bg) >= 7 && hslT[1] <= 0.4) { text = sorted[i]; break; }
    }
    if (contrast(text, bg) < 7) text = "#f2f5f9";
    var middles = sorted.filter(function (c) {
      return c !== bg && c !== text && hexDistance(c, bg) > 24 && hexDistance(c, text) > 20;
    });
    if (!middles.length) {
      middles = sorted.filter(function (c) { return c !== bg && hexDistance(c, bg) > 24; });
    }
    if (!middles.length) middles = [lighten(bg, 0.45)];

    function scorePrimary(c) {
      var hsl = hexToHsl(c);
      return hsl[1] * 1.4 + (1 - Math.abs(hsl[2] - 0.56)) * 0.6;
    }
    middles.sort(function (a, b) { return scorePrimary(b) - scorePrimary(a); });
    var primary = ensureVisibleOn(middles[0], bg, 4.5);

    var rest = middles.filter(function (c) { return hexDistance(c, middles[0]) > 18; });
    if (!rest.length) rest = [lighten(primary, 0.35)];
    rest.sort(function (a, b) {
      var sa = hueDistance(a, primary) * 0.8 + hexToHsl(a)[1] * 75;
      var sb = hueDistance(b, primary) * 0.8 + hexToHsl(b)[1] * 75;
      return sb - sa;
    });
    var accent = ensureVisibleOn(rest[0], bg, 4.5);
    if (hexDistance(accent, primary) < 42) accent = hslToHex(hexToHsl(primary)[0] + 55, 0.72, 0.62);
    if (contrast(accent, bg) < 4.5) accent = ensureVisibleOn(accent, bg, 4.5);

    return {
      bg: bg,
      primary: primary,
      accent: accent,
      text: text,
      colors: sorted.slice()
    };
  }

  // ---------- text helpers ----------
  function escXml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }
  function escMdAlt(s) {
    return String(s == null ? "" : s).replace(/[\[\]\r\n]/g, " ").replace(/"/g, "'").trim();
  }
  function truncate(s, n) {
    s = String(s == null ? "" : s).trim();
    if (s.length <= n) return s;
    return s.slice(0, Math.max(0, n - 1)).trimEnd() + "…";
  }
  function cleanHandle(h) {
    return String(h == null ? "" : h).trim().replace(/^@+/, "").replace(/\s+/g, "");
  }
  function normalizeData(d) {
    d = d || {};
    var stack = Array.isArray(d.stack) ? d.stack : String(d.stack || "").split(",");
    stack = stack.map(function (s) { return String(s).trim(); }).filter(Boolean).slice(0, 12);
    return {
      name: String(d.name || "").trim(),
      handle: cleanHandle(d.handle),
      role: String(d.role || "").trim(),
      about: String(d.about || "").trim(),
      currently: String(d.currently || "").trim(),
      stack: stack,
      website: String(d.website || "").trim(),
      contact: String(d.contact || "").trim()
    };
  }

  function initials(name) {
    var parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  var FONT_SANS = "system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
  var FONT_MONO = "ui-monospace,'SFMono-Regular',Menlo,'DejaVu Sans Mono','Liberation Mono',monospace";

  // ---------- banner SVG ----------
  function avatarNode(data, roles, avatarHref, cx, cy, r, imageSize) {
    var clipId = "avclip";
    var ring = '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 8) + '" fill="none" stroke="' + roles.text + '" stroke-opacity="0.28" stroke-width="2"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 8) + '" fill="none" stroke="' + roles.accent + '" stroke-opacity="0.85" stroke-width="2" stroke-dasharray="10 14"/>';
    var body;
    if (avatarHref) {
      var size = imageSize || r * 2;
      var x = cx - size / 2, y = cy - size / 2;
      body = '<image href="' + escXml(avatarHref) + '" x="' + x + '" y="' + y + '" width="' + size + '" height="' + size + '" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + clipId + ')"/>';
    } else {
      body = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + roles.primary + '"/>' +
        '<text x="' + cx + '" y="' + (cy + r * 0.32) + '" text-anchor="middle" font-family="' + FONT_SANS + '" font-size="' + Math.round(r * 0.86) + '" font-weight="800" fill="' + roles.bg + '">' + escXml(initials(data.name)) + '</text>';
    }
    return {
      defs: '<clipPath id="' + clipId + '"><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/></clipPath>',
      body: ring + body
    };
  }

  /**
   * Build a 1280x320 SVG banner.
   * @param {object} rawData
   * @param {object} roles
   * @param {"classic"|"split"|"minimal"} template
   * @param {string|null} avatarHref data URL (PNG) or null for initials placeholder
   */
  function buildSvg(rawData, roles, template, avatarHref) {
    var data = normalizeData(rawData);
    roles = roles || deriveRoles([]);
    template = template === "split" || template === "minimal" ? template : "classic";
    var name = truncate(data.name || "Your Name", 22);
    var handle = truncate(data.handle ? "@" + data.handle : "@username", 26);
    var role = truncate(data.role || "Developer", 44);
    var stack = truncate(data.stack.slice(0, 5).join(" · "), 56);
    var av = avatarNode(data, roles, avatarHref, 158, 160, 76);

    var defs =
      '<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + roles.bg + '"/><stop offset="1" stop-color="' + mixHex(roles.bg, roles.primary, 0.62) + '"/></linearGradient>' +
      '<radialGradient id="glow" cx="0.86" cy="0.05" r="0.85"><stop offset="0" stop-color="' + roles.accent + '" stop-opacity="0.34"/><stop offset="1" stop-color="' + roles.accent + '" stop-opacity="0"/></radialGradient>' +
      '<pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="' + roles.text + '" stroke-opacity="0.055" stroke-width="1"/></pattern>' +
      (template === "split" ? '<linearGradient id="side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + roles.primary + '"/><stop offset="1" stop-color="' + mixHex(roles.primary, roles.bg, 0.7) + '"/></linearGradient>' : '') +
      '<clipPath id="avclip"><circle cx="158" cy="160" r="76"/></clipPath>';

    if (template === "split") {
      var avS = avatarNode(data, roles, avatarHref, 220, 160, 84);
      defs = defs.replace('<clipPath id="avclip"><circle cx="158" cy="160" r="76"/></clipPath>', '<clipPath id="avclip"><circle cx="220" cy="160" r="84"/></clipPath>');
      var barsS = roles.colors.slice(0, 5).map(function (c, i) {
        return '<rect x="' + (642 + i * 34) + '" y="242" width="26" height="10" rx="5" fill="' + c + '" opacity="0.95"/>';
      }).join("");
      return [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 320" width="1280" height="320" role="img" aria-label="' + escXml(name + " — " + role) + '">',
        '<defs>', defs, '</defs>',
        '<rect width="1280" height="320" fill="' + roles.bg + '"/>',
        '<rect width="1280" height="320" fill="url(#grid)" opacity="0.7"/>',
        '<path d="M0 0H430L390 320H0Z" fill="url(#side)"/>',
        '<path d="M430 0L390 320H400L440 0Z" fill="' + roles.accent + '"/>',
        '<circle cx="1110" cy="24" r="240" fill="' + roles.accent + '" opacity="0.07"/>',
        avS.body,
        '<text x="480" y="112" font-family="' + FONT_SANS + '" font-size="52" font-weight="800" fill="' + roles.text + '" letter-spacing="-1">' + escXml(name) + '</text>',
        '<text x="482" y="148" font-family="' + FONT_MONO + '" font-size="19" fill="' + roles.accent + '">' + escXml(handle) + '</text>',
        '<text x="482" y="196" font-family="' + FONT_SANS + '" font-size="22" fill="' + roles.text + '" fill-opacity="0.92">' + escXml(role) + '</text>',
        stack ? '<text x="482" y="236" font-family="' + FONT_MONO + '" font-size="15" fill="' + roles.text + '" fill-opacity="0.62">' + escXml(stack) + '</text>' : '',
        barsS,
        '</svg>'
      ].join("");
    }

    if (template === "minimal") {
      var avM = '<clipPath id="avclip"><circle cx="128" cy="160" r="58"/></clipPath>';
      defs = defs.replace('<clipPath id="avclip"><circle cx="158" cy="160" r="76"/></clipPath>', avM);
      var avNodeM;
      if (avatarHref) {
        avNodeM = '<circle cx="128" cy="160" r="62" fill="none" stroke="' + roles.accent + '" stroke-width="2" stroke-opacity="0.9"/>' +
          '<image href="' + escXml(avatarHref) + '" x="70" y="102" width="116" height="116" preserveAspectRatio="xMidYMid slice" clip-path="url(#avclip)"/>';
      } else {
        avNodeM = '<circle cx="128" cy="160" r="58" fill="' + mixHex(roles.bg, roles.primary, 0.35) + '" stroke="' + roles.accent + '" stroke-width="2"/>' +
          '<text x="128" y="179" text-anchor="middle" font-family="' + FONT_SANS + '" font-size="50" font-weight="800" fill="' + roles.text + '">' + escXml(initials(data.name)) + '</text>';
      }
      var dots = roles.colors.slice(0, 5).map(function (c, i) {
        return '<circle cx="' + (962 + i * 30) + '" cy="264" r="9" fill="' + c + '" opacity="0.95"/>';
      }).join("");
      return [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 320" width="1280" height="320" role="img" aria-label="' + escXml(name + " — " + role) + '">',
        '<defs>', defs, '</defs>',
        '<rect width="1280" height="320" fill="' + roles.bg + '"/>',
        '<rect x="1" y="1" width="1278" height="318" fill="none" stroke="' + roles.text + '" stroke-opacity="0.14" stroke-width="2"/>',
        '<rect x="0" y="0" width="1280" height="6" fill="' + roles.accent + '"/>',
        '<text x="1210" y="300" text-anchor="end" font-family="' + FONT_SANS + '" font-size="290" font-weight="800" fill="' + roles.primary + '" opacity="0.06">' + escXml(initials(data.name)) + '</text>',
        avNodeM,
        '<text x="230" y="132" font-family="' + FONT_SANS + '" font-size="50" font-weight="800" fill="' + roles.text + '" letter-spacing="-1">' + escXml(name) + '</text>',
        '<text x="232" y="166" font-family="' + FONT_MONO + '" font-size="18" fill="' + roles.accent + '">' + escXml(handle) + '</text>',
        '<rect x="232" y="184" width="64" height="3" rx="1.5" fill="' + roles.primary + '"/>',
        '<text x="232" y="222" font-family="' + FONT_SANS + '" font-size="21" fill="' + roles.text + '" fill-opacity="0.9">' + escXml(role) + '</text>',
        stack ? '<text x="232" y="258" font-family="' + FONT_MONO + '" font-size="14" fill="' + roles.text + '" fill-opacity="0.6">' + escXml(stack) + '</text>' : '',
        dots,
        '</svg>'
      ].join("");
    }

    var bars = roles.colors.slice(0, 5).map(function (c, i) {
      return '<rect x="' + (1116 + i * 28) + '" y="236" width="18" height="36" rx="5" fill="' + c + '" opacity="' + (0.55 + i * 0.1) + '"/>';
    }).join("");
    return [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 320" width="1280" height="320" role="img" aria-label="' + escXml(name + " — " + role) + '">',
      '<defs>', defs, '</defs>',
      '<rect width="1280" height="320" fill="url(#bg)"/>',
      '<rect width="1280" height="320" fill="url(#grid)"/>',
      '<rect width="1280" height="320" fill="url(#glow)"/>',
      '<rect x="0" y="0" width="10" height="320" fill="' + roles.accent + '"/>',
      av.body,
      '<text x="300" y="122" font-family="' + FONT_SANS + '" font-size="54" font-weight="800" fill="' + roles.text + '" letter-spacing="-1">' + escXml(name) + '</text>',
      '<text x="300" y="160" font-family="' + FONT_MONO + '" font-size="20" fill="' + roles.accent + '">' + escXml(handle) + '</text>',
      '<text x="300" y="204" font-family="' + FONT_SANS + '" font-size="24" fill="' + roles.text + '" fill-opacity="0.92">' + escXml(role) + '</text>',
      stack ? '<text x="300" y="246" font-family="' + FONT_MONO + '" font-size="16" fill="' + roles.text + '" fill-opacity="0.65">' + escXml(stack) + '</text>' : '',
      bars,
      '</svg>'
    ].join("");
  }

  function mixHex(a, b, t) { return mix(a, b, t); }

  // ---------- README ----------
  function badgeColor(hex) {
    var out = hex;
    var guard = 0;
    while (contrast(out, "#ffffff") < 4.5 && guard++ < 12) out = darken(out, 0.09);
    return out.replace("#", "");
  }

  function badge(text, colorHex) {
    var bg = badgeColor(colorHex);
    var label = encodeURIComponent(String(text).replace(/-/g, "--").replace(/ /g, "_"));
    return "![ " + String(text).replace(/[\[\]\r\n]/g, " ") + " ](https://img.shields.io/badge/" + label + "-" + bg + "?style=for-the-badge&labelColor=" + bg + ")";
  }

  /**
   * @param {object} rawData
   * @param {object} roles
   * @param {{lang?:"en"|"uk", banner?:boolean, bannerFile?:string}} [opts]
   */
  function buildReadme(rawData, roles, opts) {
    opts = opts || {};
    var data = normalizeData(rawData);
    roles = roles || deriveRoles([]);
    var lang = opts.lang === "uk" ? "uk" : "en";
    var bannerFile = opts.bannerFile === "banner.svg" ? "banner.svg" : "banner.png";
    var L = lang === "uk" ? {
      hi: "Привіт, я ",
      stack: "Стек",
      now: "Зараз",
      find: "Контакти",
      website: "Сайт",
      github: "GitHub",
      telegram: "Telegram",
      email: "Email",
      contact: "Зв'язок",
      credit: "Зроблено за допомогою",
      badgeLabel: "стек"
    } : {
      hi: "Hi, I'm ",
      stack: "Tech stack",
      now: "Currently",
      find: "Find me",
      website: "Website",
      github: "GitHub",
      telegram: "Telegram",
      email: "Email",
      contact: "Contact",
      credit: "Generated with",
      badgeLabel: "stack"
    };
    var lines = [];
    if (opts.banner !== false) {
      lines.push('<p align="center">');
      lines.push('  <img src="' + bannerFile + '" alt="' + escMdAlt(data.name + " — " + data.role) + '" width="100%" />');
      lines.push('</p>');
      lines.push('');
    }
    lines.push('# ' + L.hi + (data.name || (lang === "uk" ? "Друже" : "there")) + ' 👋');
    lines.push('');
    if (data.role) { lines.push('**' + data.role + '**'); lines.push(''); }
    if (data.about) { lines.push('> ' + data.about.replace(/\n+/g, " ")); lines.push(''); }
    if (data.currently) {
      lines.push('## ' + L.now);
      lines.push('');
      lines.push('- ' + data.currently.replace(/\n+/g, " "));
      lines.push('');
    }
    if (data.stack.length) {
      lines.push('## ' + L.stack);
      lines.push('');
      var palette = [roles.primary, roles.accent];
      lines.push(data.stack.map(function (s, i) {
        return badge(s, palette[i % palette.length]);
      }).join(" "));
      lines.push('');
    }
    var contacts = [];
    if (data.website && /^https?:\/\//i.test(data.website)) {
      contacts.push('- 🌐 ' + L.website + ': [' + data.website.replace(/^https?:\/\//, "") + '](' + data.website + ')');
    }
    if (data.contact) {
      var c = data.contact;
      if (c.charAt(0) === "@") contacts.push('- 💬 ' + L.telegram + ': [' + c + '](https://t.me/' + c.slice(1) + ')');
      else if (c.indexOf("@") > 0) contacts.push('- ✉️ ' + L.email + ': [' + c + '](mailto:' + c + ')');
      else contacts.push('- 📫 ' + L.contact + ': ' + c);
    }
    if (data.handle) contacts.push('- 💻 ' + L.github + ': [@' + data.handle + '](https://github.com/' + data.handle + ')');
    if (contacts.length) {
      lines.push('## ' + L.find);
      lines.push('');
      lines.push(contacts.join("\n"));
      lines.push('');
    }
    lines.push('---');
    lines.push('');
    lines.push('<sub>' + L.credit + ' <a href="https://vo1ic.github.io/avatar-profile-forge/">Avatar Profile Forge</a> · palette: <code>' + roles.colors.slice(0, 5).join('</code> <code>') + '</code></sub>');
    lines.push('');
    return lines.join("\n");
  }

  var api = {
    hexToRgb: hexToRgb,
    rgbToHex: rgbToHex,
    relLuminance: relLuminance,
    contrast: contrast,
    rgbToHsl: rgbToHsl,
    hslToRgb: hslToRgb,
    hexToHsl: hexToHsl,
    hslToHex: hslToHex,
    mix: mix,
    lighten: lighten,
    darken: darken,
    hexDistance: hexDistance,
    hueDistance: hueDistance,
    extractPalette: extractPalette,
    deriveRoles: deriveRoles,
    ensureVisibleOn: ensureVisibleOn,
    escXml: escXml,
    truncate: truncate,
    cleanHandle: cleanHandle,
    normalizeData: normalizeData,
    initials: initials,
    buildSvg: buildSvg,
    buildReadme: buildReadme,
    badgeColor: badgeColor,
    PRESETS: {
      indigo: deriveRoles(["#0d1117", "#161b22", "#58a6ff", "#f2cc60", "#e6edf3"]),
      moss: deriveRoles(["#1C2A1A", "#2e3f25", "#4F7A3A", "#D9A441", "#E8DCC0"])
    }
  };
  return api;
});
