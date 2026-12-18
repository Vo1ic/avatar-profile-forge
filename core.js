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
  function buildSvg(rawData, roles, template, avatarHref, opts) {
    var data = normalizeData(rawData);
    roles = roles || deriveRoles([]);
    opts = opts || {};
    var bgHref = typeof opts.bgHref === "string" && opts.bgHref ? opts.bgHref : null;
    var scrim = typeof opts.scrim === "number" ? clamp(opts.scrim, 0, 0.9) : 0.55;
    template = template === "split" || template === "minimal" || template === "art" ? template : "classic";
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

    if (template === "art" && bgHref) {
      var artDefs = defs + '<linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="' + roles.bg + '" stop-opacity="0.92"/>' +
        '<stop offset="0.55" stop-color="' + roles.bg + '" stop-opacity="0.35"/>' +
        '<stop offset="1" stop-color="' + roles.bg + '" stop-opacity="0"/></linearGradient>';
      var artDots = roles.colors.slice(0, 5).map(function (c, i) {
        return '<circle cx="' + (1150 + i * 24) + '" cy="286" r="7" fill="' + c + '" stroke="' + roles.text + '" stroke-opacity="0.35" stroke-width="1"/>';
      }).join("");
      return [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 320" width="1280" height="320" role="img" aria-label="' + escXml(name + " — " + role) + '">',
        '<defs>', artDefs, '</defs>',
        '<rect width="1280" height="320" fill="' + roles.bg + '"/>',
        '<image href="' + escXml(bgHref) + '" x="0" y="0" width="1280" height="320" preserveAspectRatio="xMidYMid slice"/>',
        '<rect width="1280" height="320" fill="' + roles.bg + '" opacity="' + scrim + '"/>',
        '<rect width="1280" height="320" fill="url(#fade)"/>',
        '<rect x="0" y="0" width="10" height="320" fill="' + roles.accent + '"/>',
        av.body,
        '<text x="300" y="122" font-family="' + FONT_SANS + '" font-size="54" font-weight="800" fill="' + roles.text + '" letter-spacing="-1">' + escXml(name) + '</text>',
        '<text x="300" y="160" font-family="' + FONT_MONO + '" font-size="20" fill="' + roles.accent + '">' + escXml(handle) + '</text>',
        '<text x="300" y="204" font-family="' + FONT_SANS + '" font-size="24" fill="' + roles.text + '" fill-opacity="0.94">' + escXml(role) + '</text>',
        stack ? '<text x="300" y="246" font-family="' + FONT_MONO + '" font-size="16" fill="' + roles.text + '" fill-opacity="0.78">' + escXml(stack) + '</text>' : '',
        artDots,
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

  // ---------- pixel analysis (deterministic, no ML) ----------
  function analyzePixels(data, width, height) {
    var neutral = {
      brightness: 0.5, saturation: 0.3, warmth: 0, contrast: 0.3, detail: 0.12,
      labels: { temperature: "balanced", saturation: "balanced", brightness: "mid", detail: "moderate" }
    };
    if (!data || !data.length) return neutral;
    var total = Math.floor(data.length / 4);
    var w = width || Math.floor(Math.sqrt(total)) || 1;
    var h = height || Math.max(1, Math.floor(total / w));
    if (w * h > total) { h = Math.max(1, Math.floor(total / w)); }
    var step = Math.max(1, Math.floor(total / 6000));
    var sumL = 0, sumS = 0, sumWarm = 0, sumL2 = 0, cnt = 0;
    for (var i = 0; i < Math.min(total, w * h); i += step) {
      var o = i * 4;
      if (data[o + 3] < 128) continue;
      var r = data[o] / 255, g = data[o + 1] / 255, b = data[o + 2] / 255;
      var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      var l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      var s = mx === 0 ? 0 : d / mx;
      sumL += l; sumS += s; sumWarm += (r - b); sumL2 += l * l; cnt++;
    }
    if (!cnt) return neutral;
    var meanL = sumL / cnt;
    var variance = Math.max(0, sumL2 / cnt - meanL * meanL);
    var gray = new Float32Array(w * h);
    for (var p = 0; p < w * h; p++) {
      var oo = p * 4;
      if (data[oo + 3] < 128) { gray[p] = NaN; continue; }
      gray[p] = (0.2126 * data[oo] + 0.7152 * data[oo + 1] + 0.0722 * data[oo + 2]) / 255;
    }
    var edgeSum = 0, edgeCnt = 0;
    for (var y = 1; y < h - 1; y++) {
      for (var x = 1; x < w - 1; x++) {
        var p0 = y * w + x;
        var a = gray[p0 - w - 1], b0 = gray[p0 - w], c = gray[p0 - w + 1];
        var dd = gray[p0 - 1], ff = gray[p0 + 1];
        var g0 = gray[p0 + w - 1], h0 = gray[p0 + w], i0 = gray[p0 + w + 1];
        if ([a, b0, c, dd, ff, g0, h0, i0].some(function (v) { return v !== v; })) continue;
        var gx = (c + 2 * ff + i0) - (a + 2 * dd + g0);
        var gy = (g0 + 2 * h0 + i0) - (a + 2 * b0 + c);
        edgeSum += Math.sqrt(gx * gx + gy * gy);
        edgeCnt++;
      }
    }
    var brightness = meanL;
    var saturation = sumS / cnt;
    var warmth = Math.max(-1, Math.min(1, (sumWarm / cnt) * 2.2));
    var contrast = Math.min(1, Math.sqrt(variance) * 2.6);
    var detail = edgeCnt ? Math.min(1, edgeSum / edgeCnt / 1.6) : 0.1;
    var labels = {
      temperature: warmth > 0.08 ? "warm" : warmth < -0.08 ? "cool" : "balanced",
      saturation: saturation >= 0.45 ? "vivid" : saturation <= 0.2 ? "muted" : "balanced",
      brightness: brightness <= 0.34 ? "dark" : brightness >= 0.67 ? "bright" : "mid",
      detail: detail >= 0.22 ? "intricate" : detail <= 0.08 ? "clean" : "moderate"
    };
    return {
      brightness: Math.round(brightness * 1000) / 1000,
      saturation: Math.round(saturation * 1000) / 1000,
      warmth: Math.round(warmth * 1000) / 1000,
      contrast: Math.round(contrast * 1000) / 1000,
      detail: Math.round(detail * 1000) / 1000,
      labels: labels
    };
  }

  var VIBES = {
    workshop: {
      style: "cozy herbarium workshop illustration, hand-inked maps and wooden shelves, warm amber oil lamps, storybook gouache, soft paper grain",
      lighting: "warm amber rim light, soft window glow, gentle pools of light",
      textures: "brushed wood, moss, parchment grain, hand-drawn linework",
      avoid: "cold neon, chrome, harsh fluorescent light, photorealistic 3D render, cluttered text"
    },
    neon: {
      style: "neon-lit basement studio, chrome and glass surfaces, magenta and cyan rim light, retro-futurist editorial illustration, crisp highlights, subtle bloom",
      lighting: "dramatic dual magenta/cyan rim light, deep shadows, glowing accent edges",
      textures: "polished chrome, glass reflections, fine scanline shimmer, clean vector shapes",
      avoid: "flat pastel, rustic wood, dull lighting, muddy colors, cluttered text"
    },
    archive: {
      style: "dust-covered analog archive, green phosphor CRT glow, indexed paper cards, 1970s technical manual illustration, scanned and slightly aged",
      lighting: "dim phosphor-green monitor glow, single desk lamp, long soft shadows",
      textures: "yellowed paper, film grain, microfiche stripes, ink stamps, halftone dots",
      avoid: "vibrant neon, glossy 3D, clean corporate white, cluttered text"
    },
    minimal: {
      style: "minimal editorial paper-cut illustration, bold geometric shapes, flat vector composition, generous negative space, Swiss grid discipline",
      lighting: "even soft studio light, crisp flat color planes, subtle paper shadow",
      textures: "matte paper, clean edges, fine grain, precise geometric cutouts",
      avoid: "busy detail, heavy texture, photorealistic, glow effects, cluttered text"
    },
    cosmic: {
      style: "ink-wash cosmos illustration, deep indigo nebula, gold leaf constellations, ethereal flowing forms, luminous celestial accents",
      lighting: "soft bioluminescent glow, starlight rims, velvet darkness",
      textures: "sumi ink bleed, gold foil flecks, watercolor grain, layered translucent washes",
      avoid: "flat vector, corporate stock photo, harsh daylight, cluttered text"
    }
  };

  function recommendVibe(analysis) {
    var l = (analysis && analysis.labels) || {};
    if (l.temperature === "warm" && l.saturation !== "vivid") return "workshop";
    if (l.saturation === "vivid" && (l.temperature === "cool" || l.brightness === "dark")) return "neon";
    if (l.saturation === "muted" && l.brightness === "dark") return "archive";
    if (l.brightness === "bright" && l.detail === "clean") return "minimal";
    if (l.temperature === "warm" && l.saturation === "vivid") return "cosmic";
    return l.saturation === "muted" ? "archive" : "neon";
  }

  function sanitizeSubject(s) {
    return String(s == null ? "" : s).replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
  }

  function joinColors(roles, n) {
    var cols = (roles.colors && roles.colors.length ? roles.colors : [roles.bg, roles.primary, roles.accent, roles.text]);
    return cols.slice(0, n || 5).join(", ");
  }

  /**
   * Build an "AI image prompt pack" tailored to profile slots, palette and measured avatar vibe.
   * Deterministic, English prompt text (image models handle English best).
   */
  function buildPromptPack(rawData, roles, analysis, opts) {
    opts = opts || {};
    roles = roles || deriveRoles([]);
    analysis = analysis || analyzePixels([], 0, 0);
    var data = normalizeData(rawData);
    var vibeKey = VIBES[opts.vibe] ? opts.vibe : (VIBES[recommendVibe(analysis)] ? recommendVibe(analysis) : "workshop");
    var vibe = VIBES[vibeKey];
    var platform = opts.platform === "midjourney" || opts.platform === "sdxl" ? opts.platform : "universal";
    var subject = sanitizeSubject(opts.subject);
    var who = subject || "an original character based on my avatar's silhouette and color blocking";
    var pal = joinColors(roles, 5);
    var negBase = "text, letters, typography, watermark, logo, signature, blurry, low resolution, jpeg artifacts, extra limbs, deformed hands";
    var style = vibe.style;
    var light = vibe.lighting;
    var tex = vibe.textures;
    var avoid = vibe.avoid;

    function format(spec) {
      var positive = spec.positive;
      var negative = spec.negative;
      if (platform === "midjourney") {
        return positive + " --ar " + spec.aspect + " --style raw --stylize 150 --no " + negative;
      }
      if (platform === "sdxl") {
        return positive + "\n\nNegative prompt: " + negative + "\nResolution: " + spec.width + "×" + spec.height + " (" + spec.aspect + ")";
      }
      return positive + "\n\nAvoid: " + negative;
    }

    var specs = [
      {
        id: "banner", titleKey: "promptBanner", tipKey: "tipBanner", aspect: "4:1", width: 1280, height: 320,
        positive: who + ", wide panoramic GitHub profile header artwork, " + style + ". Main motif on the left third, clean darker negative space on the right for overlaid name text. Strict color palette: " + pal + ". " + light + ". " + tex + ". Crisp edges, high detail, no text, no letters, no watermark.",
        negative: negBase + ", " + avoid + ", text overlay, busy right side"
      },
      {
        id: "avatar", titleKey: "promptAvatar", tipKey: "tipAvatar", aspect: "1:1", width: 1024, height: 1024,
        positive: "Square profile avatar art of " + who + ", centered head-and-shoulders composition inside a circular crop, clean readable silhouette, simplified two-tone background. " + style + ". Strict color palette: " + pal + ". " + light + ". " + tex + ". Restyle of the uploaded avatar as a style reference (low denoise 0.35–0.5), keep pose and likeness recognizable. No text, no watermark.",
        negative: negBase + ", " + avoid + ", busy background, cropped head, text"
      },
      {
        id: "background", titleKey: "promptBackground", tipKey: "tipBackground", aspect: "1:1", width: 1024, height: 1024,
        positive: "Seamless abstract background texture, no characters, no text, calm low-contrast field with subtle repeating motifs. " + style + ". Strict limited color palette: " + pal + ". " + light + ". " + tex + ". Even composition that tiles cleanly and leaves room for overlaid text.",
        negative: negBase + ", " + avoid + ", character, face, portrait, text, hard diagonal seams"
      },
      {
        id: "social", titleKey: "promptSocial", tipKey: "tipSocial", aspect: "16:9", width: 1600, height: 900,
        positive: "Social preview card artwork of " + who + ", " + style + ". Subject placed on the left, uncluttered darker negative space on the right for a title. Strict color palette: " + pal + ". " + light + ". " + tex + ". Wide cinematic framing, crisp detail, no text, no watermark.",
        negative: negBase + ", " + avoid + ", text overlay, cluttered right side"
      }
    ];

    return {
      vibe: vibeKey,
      recommendedVibe: recommendVibe(analysis),
      platform: platform,
      subject: subject,
      analysis: analysis,
      palette: (roles.colors && roles.colors.length ? roles.colors : [roles.bg, roles.primary, roles.accent, roles.text]).slice(0, 5),
      roles: { bg: roles.bg, primary: roles.primary, accent: roles.accent, text: roles.text },
      prompts: specs.map(function (spec) {
        return {
          id: spec.id,
          titleKey: spec.titleKey,
          tipKey: spec.tipKey,
          aspect: spec.aspect,
          width: spec.width,
          height: spec.height,
          negative: spec.negative,
          text: format(spec)
        };
      })
    };
  }

  // ---------- contrast auto-fix ----------
  function ensureOn(c, bg, minC) {
    var lightBg = relLuminance(bg) > 0.42;
    var out = c, guard = 0;
    while (contrast(out, bg) < minC && guard++ < 20) out = lightBg ? darken(out, 0.1) : lighten(out, 0.1);
    if (contrast(out, bg) >= minC) return out;
    return lightBg ? "#0d1117" : "#f2f5f9";
  }

  function fixContrast(roles) {
    roles = roles || deriveRoles([]);
    var bg = roles.bg || "#0d1117";
    var text = roles.text || "#f2f5f9";
    var primary = roles.primary || "#58a6ff";
    var accent = roles.accent || "#f2cc60";
    var newText = contrast(text, bg) >= 7 ? text : ensureOn(text, bg, 7);
    var newPrimary = contrast(primary, bg) >= 4.5 ? primary : ensureOn(primary, bg, 4.5);
    var newAccent = contrast(accent, bg) >= 4.5 ? accent : ensureOn(accent, bg, 4.5);
    if (hexDistance(newAccent, newPrimary) < 28) {
      var lightBg = relLuminance(bg) > 0.42;
      newAccent = ensureOn(hslToHex(hexToHsl(newPrimary)[0] + 60, 0.7, lightBg ? 0.34 : 0.64), bg, 4.5);
    }
    var changed = newText !== text || newPrimary !== primary || newAccent !== accent;
    return {
      bg: bg, primary: newPrimary, accent: newAccent, text: newText,
      colors: (roles.colors || []).slice(), changed: changed
    };
  }

  // ---------- prompt pack markdown ----------
  var PROMPT_TITLES_EN = {
    banner: "Banner artwork — 4:1 (1280×320)",
    avatar: "Avatar restyle — 1:1 (1024×1024)",
    background: "Seamless background — 1:1 (1024×1024)",
    social: "Social preview — 16:9 (1600×900)"
  };
  var PLATFORM_LABELS_EN = {
    universal: "Universal (Flux / DALL·E / GPT-Image)",
    midjourney: "Midjourney",
    sdxl: "Stable Diffusion / SDXL"
  };

  function buildPromptsMarkdown(pack) {
    pack = pack || {};
    var lines = [];
    lines.push("# AI image prompt pack — Avatar Profile Forge");
    lines.push("");
    lines.push("- **Generated by:** Avatar Profile Forge (https://vo1ic.github.io/avatar-profile-forge/)");
    lines.push("- **Vibe:** " + (pack.vibe || "auto"));
    lines.push("- **Target model:** " + (PLATFORM_LABELS_EN[pack.platform] || pack.platform || "universal"));
    lines.push("- **Subject:** " + (pack.subject ? pack.subject : "(not provided — prompts use a generic subject description)"));
    if (pack.analysis && pack.analysis.labels) {
      var l = pack.analysis.labels;
      lines.push("- **Measured avatar vibe:** temperature " + l.temperature + ", saturation " + l.saturation +
        ", brightness " + l.brightness + ", detail " + l.detail);
    }
    if (pack.palette && pack.palette.length) lines.push("- **Palette:** " + pack.palette.join(", "));
    lines.push("");
    lines.push("> Prompts are written in English because image models handle it best. The avatar metrics are measured locally from pixels; no vision model is involved, so the subject comes from your own words.");
    lines.push("");
    (pack.prompts || []).forEach(function (p) {
      lines.push("## " + (PROMPT_TITLES_EN[p.id] || p.id));
      lines.push("");
      lines.push("```text");
      lines.push(p.text || "");
      lines.push("```");
      lines.push("");
      if (p.negative && (pack.platform || "universal") === "universal") {
        lines.push("**Negative prompt:** " + p.negative);
        lines.push("");
      }
    });
    return lines.join("\n");
  }

  // ---------- ZIP writer (store method, no dependencies) ----------
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(String(str));
    var s = unescape(encodeURIComponent(String(str)));
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  function dosTimeDate(date) {
    var d = date || new Date();
    var year = Math.max(1980, d.getFullYear());
    return {
      time: ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((Math.floor(d.getSeconds() / 2)) & 31),
      date: (((year - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31)
    };
  }

  function u16(n) { return [n & 0xff, (n >>> 8) & 0xff]; }
  function u32(n) { return [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff]; }

  /**
   * Build a ZIP archive (store, no compression) from [{name, data}] where data is string or Uint8Array.
   * @param {{name:string, data:(string|Uint8Array)}[]} files
   * @param {Date} [date]
   * @returns {Uint8Array}
   */
  function buildZip(files, date) {
    var stamp = dosTimeDate(date);
    var parts = [];
    var central = [];
    var offset = 0;
    (files || []).forEach(function (f) {
      var nameBytes = utf8Bytes(f.name);
      var data = typeof f.data === "string" ? utf8Bytes(f.data) : new Uint8Array(f.data || []);
      var crc = crc32(data);
      var local = [].concat(
        u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(stamp.time), u16(stamp.date),
        u32(crc), u32(data.length), u32(data.length), u16(nameBytes.length), u16(0)
      );
      var localBytes = new Uint8Array(local.length + nameBytes.length + data.length);
      localBytes.set(local, 0);
      localBytes.set(nameBytes, local.length);
      localBytes.set(data, local.length + nameBytes.length);
      parts.push(localBytes);

      var cd = [].concat(
        u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(stamp.time), u16(stamp.date),
        u32(crc), u32(data.length), u32(data.length), u16(nameBytes.length), u16(0), u16(0),
        u16(0), u16(0), u32(0), u32(offset)
      );
      var cdBytes = new Uint8Array(cd.length + nameBytes.length);
      cdBytes.set(cd, 0);
      cdBytes.set(nameBytes, cd.length);
      central.push(cdBytes);
      offset += localBytes.length;
    });
    var cdSize = central.reduce(function (n, a) { return n + a.length; }, 0);
    var eocd = new Uint8Array([].concat(
      u32(0x06054b50), u16(0), u16(0), u16(files ? files.length : 0), u16(files ? files.length : 0),
      u32(cdSize), u32(offset), u16(0)
    ));
    var total = offset + cdSize + eocd.length;
    var out = new Uint8Array(total);
    var pos = 0;
    parts.forEach(function (p) { out.set(p, pos); pos += p.length; });
    central.forEach(function (p) { out.set(p, pos); pos += p.length; });
    out.set(eocd, pos);
    return out;
  }

  // ---------- compact share-link encoding ----------
  function encodeShare(obj) {
    var json = JSON.stringify(obj == null ? {} : obj);
    var bytes = utf8Bytes(json);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    var b64 = (typeof btoa === "function" ? btoa(bin) : Buffer.from(bytes).toString("base64"));
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function decodeShare(str) {
    try {
      if (typeof str !== "string" || !/^[A-Za-z0-9_-]+$/.test(str)) return null;
      var b64 = str.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      var bin = typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("binary");
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var json = typeof TextDecoder !== "undefined" ? new TextDecoder().decode(bytes) : decodeURIComponent(escape(bin));
      var obj = JSON.parse(json);
      return obj && typeof obj === "object" && !Array.isArray(obj) ? obj : null;
    } catch (e) { return null; }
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
    analyzePixels: analyzePixels,
    VIBES: VIBES,
    recommendVibe: recommendVibe,
    buildPromptPack: buildPromptPack,
    fixContrast: fixContrast,
    ensureOn: ensureOn,
    buildPromptsMarkdown: buildPromptsMarkdown,
    crc32: crc32,
    buildZip: buildZip,
    encodeShare: encodeShare,
    decodeShare: decodeShare,
    PRESETS: {
      indigo: deriveRoles(["#0d1117", "#161b22", "#58a6ff", "#f2cc60", "#e6edf3"]),
      moss: deriveRoles(["#1C2A1A", "#2e3f25", "#4F7A3A", "#D9A441", "#E8DCC0"])
    }
  };
  return api;
});
