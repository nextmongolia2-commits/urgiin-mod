/* VIP gate v2 — reusable ceremonial opening gate (introStyle: "imperial-vip-2").
   Usage in families/<slug>.json:
     "introStyle": "imperial-vip-2",
     "introTheme": "royal" | "burgundy" | "ger" | "noir" | "palace",
     "introEmblem": "soyombo" | "ulzii" | "crest"   (crest = introCrest image),
     "introCrest": "art/....svg|png",
     "introClan": "БОРЖИГОН ОВОГ",          (small eyebrow above the title)
     "introTitle": "...", "introSubtitle": "...", "introBadge": "...",
     "introButtonText": "УРГИЙН МОД НЭЭХ",
     "introScript": "ᠮᠣᠩᠭᠣᠯ ᠪᠢᠴᠢᠭ ...", "introScriptTitle": "..."
   Debug: ?t=0 closed, ?t=1500 mid-opening. */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var SLUG = (Q.get('f') || 'chinggis').replace(/[^a-z0-9_-]/gi, '') || 'chinggis';
  var SOYOMBO_VB = '212.02 22.81 161.24 306.33';
  var SOYOMBO = 'M291 25.4 C 288.2 29,287.9 31.5,289.7 35.6 C 291.3 39.3,291.2 41.2,289.1 45.7 C 288.2 47.8,288.1 48.3,287.7 51.2 C 287.4 54,286.3 56.3,285 57 C 283.9 57.6,281.9 56.7,281.6 55.7 C 281.5 55.2,281.4 54.5,281.3 54.3 C 281.1 53.8,281.7 51.9,282.6 50.2 C 284.2 47.3,283.4 43.7,281.2 43.4 C 280.1 43.2,280.2 43,279.4 46.6 C 279.2 47.5,278.1 50.5,277 53.2 C 273.8 60.5,274.2 63.2,278.7 67.3 C 281.9 70.2,282.4 70.5,282.7 70.5 C 282.8 70.5,283.7 70.9,284.7 71.4 C 289.9 74,300.3 72.9,303.9 69.4 C 304.1 69.2,305 68.3,305.9 67.5 C 310.7 63.2,311.1 59.8,307.9 53.2 C 305.5 48.3,305.3 47.7,305.8 44.8 C 306.2 42.8,306.2 42.4,305.7 41.4 C 304.4 39,303.3 39.6,303.2 42.9 C 303.2 44.5,302.9 45.5,302.4 46.4 C 301.2 48.2,301 51,301.9 52.8 C 303.5 55.8,301.5 57.4,298.6 55.3 C 295.1 52.9,294.3 49.2,296.1 44 C 297.5 40,297.6 36.9,296.5 35.5 C 294.2 32.6,292.7 29.9,292.3 28 C 291.7 25.3,291.5 24.8,291 25.4 M286.1 79.4 C 281.6 80.4,276.8 83.1,273.2 86.6 C 269.7 90.1,269 90.8,268 93 C 267.6 94,267.1 94.9,266.9 95.1 C 266.4 95.4,265.2 100.2,264.7 104.3 C 263.8 110.7,269.5 124.4,273.6 125.7 C 273.9 125.8,274.2 126,274.2 126.2 C 274.2 126.6,277.8 129.2,279.3 129.9 C 280 130.2,281 130.8,281.5 131.1 C 285.1 133.5,300.1 133.5,303.7 131.1 C 304.2 130.7,305.2 130.2,305.9 129.9 C 308.9 128.5,315.1 123.1,316.3 120.7 C 316.5 120.2,317.1 119.2,317.5 118.5 C 321.7 111.9,321.7 100.2,317.6 93.5 C 317 92.7,316.6 91.8,316.6 91.5 C 316.6 91,309.4 83.8,308.9 83.8 C 308.7 83.8,307.9 83.3,307.1 82.8 C 302 79.4,293 77.9,286.1 79.4 M331.8 123.9 C 331 124.3,330 125.1,329.6 125.7 C 326.1 129.8,323.8 131.6,319.2 134 C 318.2 134.5,317.1 135.2,316.6 135.5 C 316.1 135.9,315.3 136.2,314.7 136.4 C 314.1 136.5,312.9 137,312.1 137.4 C 311.2 137.9,309.6 138.4,308.4 138.7 C 307.3 138.9,306.1 139.2,305.7 139.4 C 302.6 141.1,286.5 141.4,281.1 139.9 C 280.1 139.6,278.1 139.1,276.8 138.7 C 275.5 138.4,273.7 137.7,273 137.3 C 272.2 136.9,271.4 136.6,271.3 136.6 C 268.9 136.6,259.8 130.4,256.1 126.2 C 253.8 123.6,253.4 123.4,252.7 124.1 C 251.4 125.4,254 133.7,256.6 136.6 C 256.9 136.9,257.2 137.3,257.2 137.5 C 257.2 138,263.7 144.7,265 145.5 C 265.6 145.8,266.3 146.3,266.6 146.5 C 268.7 148.3,270.4 149.4,271.4 149.8 C 272.1 150,272.9 150.5,273.2 150.7 C 278.7 155.4,301.2 156.9,307 152.9 C 307.2 152.8,308.2 152.4,309.1 152 C 310.1 151.7,311 151.3,311.3 151.1 C 311.5 150.9,312.6 150.3,313.7 149.8 C 314.8 149.2,316.4 148.3,317.1 147.7 C 317.9 147.1,319.1 146.2,319.8 145.8 C 325.4 142.1,331 134.1,332.5 127.6 C 333.6 123.3,333.5 122.9,331.8 123.9 M215.1 162.4 C 214 164.2,214.2 323.9,215.3 324.7 C 216.2 325.5,246.8 325.4,247.5 324.7 C 247.9 324.3,248 309.2,248 243.6 L 248.1 163 247.3 162.1 L 246.4 161.3 231.1 161.3 L 215.8 161.3 215.1 162.4 M259.4 161.5 C 259.1 161.6,259.2 161.9,259.8 162.5 C 260.3 163,260.6 163.5,260.6 163.7 C 260.6 164,263.3 165.7,266.2 167.2 C 267.1 167.6,268.1 168.3,268.5 168.5 C 268.8 168.8,269.6 169.3,270.4 169.7 C 274.1 171.8,274.8 172.2,275.8 172.9 C 276.4 173.4,277 173.8,277.1 173.8 C 277.3 173.8,278.6 174.5,280.1 175.4 C 284.9 178.3,287.2 179.6,288.8 180.4 C 289.7 180.9,290.6 181.4,290.8 181.7 C 291.8 182.6,296.2 181.2,298.5 179.2 C 298.8 179,300.4 178,302.1 177.1 C 303.8 176.2,305.2 175.3,305.3 175.1 C 305.5 174.9,306.5 174.3,307.7 173.8 C 308.9 173.2,310 172.6,310.1 172.4 C 310.3 172.2,310.8 171.9,311.3 171.6 C 313.5 170.5,316.4 168.8,316.6 168.5 C 316.7 168.3,317.7 167.7,318.9 167.2 C 322.3 165.4,324.6 163.9,324.6 163.5 C 324.6 163.2,325 162.7,325.5 162.4 L 326.3 161.7 325.5 161.5 C 324.6 161.2,260 161.2,259.4 161.5 M337.7 161.9 L 336.9 162.6 336.8 242.1 C 336.7 327.1,336.7 324.3,338 324.9 C 339.1 325.4,368.2 325.4,369.5 325 C 371.2 324.3,371.2 326.3,371.2 243 C 371.2 157.7,371.3 162.6,369.4 161.6 C 368 160.9,338.7 161.1,337.7 161.9 M257.7 188.5 C 256.9 189.9,256.9 198.8,257.8 199.6 C 258.4 200.1,261.3 200.2,292.5 200.2 L 326.6 200.2 327.2 199.4 C 328.5 198,328.4 189.9,327.1 188.4 L 326.4 187.7 292.4 187.7 L 258.3 187.7 257.7 188.5 M287.7 207.5 C 286 207.6,284.4 207.9,284.1 208.1 C 283.7 208.3,282.4 208.6,281.1 208.9 C 279.9 209.1,278 209.8,276.9 210.3 C 275.9 210.9,274.9 211.3,274.7 211.3 C 274.1 211.3,267.6 216.1,266.2 217.5 C 259 225.2,256.2 235.5,258.8 245.7 C 259.6 249.1,261.9 254.8,262.7 255.4 C 262.9 255.5,263.2 256.1,263.5 256.7 C 264.7 259,269.1 263.1,270.4 263.1 L 271.6 263.1 271.5 259.5 C 271.3 254.3,272.5 248.4,274 246.5 C 274.5 246,274.9 245.4,274.9 245.2 C 274.9 244.8,277.9 241.9,278.3 241.9 C 278.5 241.9,279.1 241.5,279.6 241 C 280.3 240.4,281.3 240.1,283 239.8 C 284.4 239.6,285.9 239.2,286.5 238.9 C 287 238.6,288.7 238.2,290.3 237.9 C 293.7 237.3,294.7 237,295.6 236.6 C 296 236.5,297.5 236,299 235.6 C 300.6 235.2,302.1 234.7,302.3 234.4 C 302.6 234.2,303.4 233.7,304.1 233.4 C 306.7 232.1,309.3 227,309.6 222.3 C 310.2 211.7,301.9 206.1,287.7 207.5 M312.1 213.5 C 311.9 214,312 215.3,312.4 217.1 C 313.1 221.3,312.6 226.7,311 229.1 C 310.5 230,309.9 231.2,309.8 231.6 C 309.7 232.1,309.5 232.5,309.3 232.5 C 309.2 232.5,308.5 233,307.9 233.7 C 307.2 234.4,306.6 234.9,306.4 234.9 C 306.3 234.9,305.3 235.5,304.3 236.2 C 303 237,301.8 237.5,300.5 237.7 C 299.4 237.8,298.2 238.2,297.9 238.5 C 297.5 238.9,296.2 239.3,294.6 239.5 C 293.2 239.7,291.3 240.2,290.4 240.6 C 289.4 241.1,287.8 241.6,286.7 241.9 C 279.7 243.6,275.2 248,274.8 253.5 C 274.1 262,277 266.8,284.2 269.2 C 288.3 270.6,298.6 270.7,302.2 269.5 C 303.3 269.1,305 268.6,305.8 268.4 C 306.7 268.2,308.5 267.4,309.8 266.6 C 311.2 265.9,313 264.8,314 264.3 C 316.3 263,322.2 256.9,323.2 254.8 C 323.6 253.9,324.2 252.8,324.6 252.3 C 324.9 251.8,325.4 250.7,325.6 249.9 C 325.9 249,326.4 247.5,326.7 246.5 C 328.7 241.3,327.6 232.1,324.1 225.2 C 320.3 217.5,313.2 210.6,312.1 213.5 M297.1 215.5 C 301.1 216.7,302.6 224.1,299.4 226.8 C 298.9 227.3,298.5 227.8,298.5 227.9 C 298.5 228.9,291.4 229.6,288.3 228.9 C 283.6 227.9,281.7 221,285.1 217.1 C 287 214.9,292.7 214.2,297.1 215.5 M297.4 249.1 C 298.3 249.6,300.1 251.4,300.6 252.2 C 300.9 252.8,301.1 255.3,301 257.4 C 300.8 263,289.7 265.2,285.3 260.5 C 281.7 256.8,283.3 250,288.2 248.8 C 289.8 248.4,296.5 248.6,297.4 249.1 M257.6 277.4 C 257.1 277.9,257 288.2,257.5 289.2 C 257.9 289.8,258.6 289.8,292.5 289.8 L 327.1 289.8 327.6 288.6 C 328.4 286.7,328.3 278.3,327.4 277.6 C 326.6 276.8,258.3 276.7,257.6 277.4 M259.5 297.8 C 258.9 298,261.6 301.3,262.4 301.3 C 262.6 301.3,263.4 301.8,264.2 302.3 C 266 303.5,267.1 304.2,271.1 306.4 C 272.7 307.3,274.5 308.3,275 308.7 C 276.2 309.5,277.8 310.5,283.1 313.4 C 285 314.5,286.8 315.5,287.1 315.8 C 289.4 317.8,293 318.9,294.3 318 C 294.8 317.7,295.9 317,296.8 316.6 C 297.6 316.2,298.4 315.7,298.5 315.5 C 298.7 315.2,300.8 314.1,303.4 312.7 C 304.5 312.2,305.5 311.5,305.8 311.3 C 306 311,306.7 310.6,307.3 310.3 C 307.9 310.1,309.3 309.3,310.3 308.6 C 311.4 307.9,313.1 306.9,314.2 306.3 C 315.2 305.8,316.3 305.2,316.7 304.9 C 317 304.6,317.9 304,318.8 303.6 C 324.2 300.7,327.2 298.1,325.5 297.7 C 324.5 297.4,260.3 297.5,259.5 297.8';

  function ulziiPath(g) {
    var d = '', o = 2.5, r = g / 2, i;
    function X(u) { return ((u - o) * g).toFixed(2); }
    for (i = 1; i <= 4; i++) { d += 'M' + X(i) + ' ' + X(1) + 'V' + X(4); d += 'M' + X(1) + ' ' + X(i) + 'H' + X(4); }
    [[1, 2], [3, 4]].forEach(function (pr) {
      var a = X(pr[0]), b = X(pr[1]);
      d += 'M' + a + ' ' + X(4) + 'A' + r + ' ' + r + ' 0 0 0 ' + b + ' ' + X(4);
      d += 'M' + a + ' ' + X(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + b + ' ' + X(1);
      d += 'M' + X(1) + ' ' + a + 'A' + r + ' ' + r + ' 0 0 0 ' + X(1) + ' ' + b;
      d += 'M' + X(4) + ' ' + a + 'A' + r + ' ' + r + ' 0 0 1 ' + X(4) + ' ' + b;
    });
    return d;
  }
  var ULZII = ulziiPath(16);

  var THEMES = {
    royal:    { emblem: 'soyombo', portal: false },
    burgundy: { emblem: 'soyombo', portal: false },
    ger:      { emblem: 'ulzii',   portal: false },
    noir:     { emblem: 'soyombo', portal: false },
    palace:   { emblem: 'soyombo', portal: true }
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function defs(s) {
    return '<defs>' +
      '<linearGradient id="v2gold' + s + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--g1)"/><stop offset=".38" stop-color="var(--g2)"/><stop offset=".72" stop-color="var(--g3)"/><stop offset="1" stop-color="var(--g4)"/></linearGradient>' +
      '<linearGradient id="v2goldD' + s + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--g1)"/><stop offset=".3" stop-color="var(--g2)"/><stop offset=".6" stop-color="var(--g4)"/><stop offset=".85" stop-color="var(--g2)"/><stop offset="1" stop-color="var(--g3)"/></linearGradient>' +
      '<linearGradient id="v2leaf' + s + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--d0)"/><stop offset=".5" stop-color="var(--d1)"/><stop offset=".88" stop-color="var(--d2)"/><stop offset="1" stop-color="var(--d3)"/></linearGradient>' +
      '<linearGradient id="v2panel' + s + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--p0)"/><stop offset="1" stop-color="var(--p1)"/></linearGradient>' +
      '<radialGradient id="v2stud' + s + '" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="var(--g1)"/><stop offset=".45" stop-color="var(--g2)"/><stop offset="1" stop-color="var(--g4)"/></radialGradient>' +
      '<pattern id="v2alkh' + s + '" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 14H16M12 14V2H4V10H8V6" fill="none" stroke="url(#v2gold' + s + ')" stroke-width="1.25"/></pattern>' +
      '<pattern id="v2wood' + s + '" width="40" height="240" patternUnits="userSpaceOnUse"><path d="M6 0C9 60 3 120 7 180S5 220 6 240M18 0C15 70 21 130 17 190S19 225 18 240M31 0C34 50 28 140 32 200S30 230 31 240" fill="none" stroke="#1a0b04" stroke-opacity=".22" stroke-width="1.1"/><path d="M12 0C13 80 11 150 12 240M25 0C24 60 27 160 25 240M37 0C36 90 38 170 37 240" fill="none" stroke="#f0c080" stroke-opacity=".07" stroke-width="1.4"/></pattern>' +
      '</defs>';
  }

  // One door leaf, drawn as the LEFT leaf; the right leaf is mirrored by CSS.
  function leafSVG(theme, s) {
    var G = 'url(#v2gold' + s + ')', W = 200, H = 520, h = '', i;
    var wood = theme === 'ger';
    h += '<svg class="v2-leaf" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' + defs(s);
    h += '<rect width="' + W + '" height="' + H + '" fill="url(#v2leaf' + s + ')"/>';
    if (wood) h += '<rect width="' + W + '" height="' + H + '" fill="url(#v2wood' + s + ')"/>';
    else {
      for (i = 0; i < 14; i++) { var x = 10 + i * 14; h += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + H + '" stroke="#000" stroke-opacity="' + (0.05 + (i % 3) * 0.025).toFixed(3) + '" stroke-width="1"/>'; }
    }
    // outer frame
    h += '<rect x="5" y="5" width="' + (W - 5) + '" height="' + (H - 10) + '" fill="none" stroke="' + G + '" stroke-width="2.4"/>';
    h += '<rect x="10.5" y="10.5" width="' + (W - 10.5) + '" height="' + (H - 21) + '" fill="none" stroke="' + G + '" stroke-width=".7" opacity=".8"/>';
    // top + bottom алхан хээ bands
    [16, H - 36].forEach(function (y) {
      h += '<rect x="13" y="' + y + '" width="' + (W - 13) + '" height="20" fill="url(#v2alkh' + s + ')" opacity=".92"/>';
      h += '<path d="M13 ' + (y - 2.5) + 'H' + W + 'M13 ' + (y + 22.5) + 'H' + W + '" stroke="' + G + '" stroke-width=".9"/>';
    });
    // gold studs (хадаас) under the top band and above the bottom band
    for (i = 0; i < 6; i++) {
      var sx = 26 + i * 28;
      h += '<circle cx="' + sx + '" cy="50" r="3" fill="url(#v2stud' + s + ')" stroke="var(--g5)" stroke-width=".6"/>';
      h += '<circle cx="' + sx + '" cy="' + (H - 50) + '" r="3" fill="url(#v2stud' + s + ')" stroke="var(--g5)" stroke-width=".6"/>';
    }
    if (wood) {
      // өргөөний хаалга: үүлэн хээ crown, carved lattice panel, lower coffer
      h += '<path d="M22 128V104Q22 84 44 80Q52 66 70 70Q84 58 100 66Q116 58 130 70Q148 66 156 80Q178 84 178 104V128Z" fill="url(#v2panel' + s + ')" stroke="' + G + '" stroke-width="1.8"/>';
      h += '<path d="M30 122V106Q30 91 48 88Q56 76 71 79Q85 68 100 75Q115 68 129 79Q144 76 152 88Q170 91 170 106V122" fill="none" stroke="' + G + '" stroke-width=".7" opacity=".8"/>';
      h += '<g fill="none" stroke="' + G + '" stroke-width="1.3" stroke-linecap="round" opacity=".9">' +
        '<path d="M100 118V96M100 104Q90 104 90 96Q90 90 96 91M100 104Q110 104 110 96Q110 90 104 91"/>' +
        '<path d="M62 116Q56 104 66 100Q74 98 74 106Q74 111 69 110M62 116Q70 118 78 114"/>' +
        '<path d="M138 116Q144 104 134 100Q126 98 126 106Q126 111 131 110M138 116Q130 118 122 114"/></g>';
      h += '<rect x="22" y="138" width="156" height="214" fill="url(#v2panel' + s + ')" stroke="' + G + '" stroke-width="1.8"/>';
      h += '<rect x="28" y="144" width="144" height="202" fill="none" stroke="' + G + '" stroke-width=".7" opacity=".8"/>';
      // lattice (хаалганы сараалж) — vertical bars with gold lozenges
      for (i = 0; i < 5; i++) { var lx = 44 + i * 28; h += '<line x1="' + lx + '" y1="150" x2="' + lx + '" y2="340" stroke="' + G + '" stroke-width="2" opacity=".75"/>'; }
      [176, 214, 252, 290, 328].forEach(function (ly) { h += '<line x1="32" y1="' + ly + '" x2="168" y2="' + ly + '" stroke="' + G + '" stroke-width=".9" opacity=".55"/>'; });
      h += '<rect x="22" y="362" width="156" height="98" fill="url(#v2panel' + s + ')" stroke="' + G + '" stroke-width="1.8"/>';
      h += '<rect x="29" y="369" width="142" height="84" fill="none" stroke="' + G + '" stroke-width=".7" opacity=".8"/>';
      h += '<g transform="translate(100 411) rotate(45) scale(.62)" fill="none" stroke="' + G + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="' + ULZII + '"/></g>';
    } else {
      // palace leaf: arched upper coffer with cloud scrolls, long middle panel, lower coffer
      var arch = 'M28 318V150Q28 84 100 64Q172 84 172 150V318Z';
      var arch2 = 'M36 310V152Q36 93 100 74Q164 93 164 152V310Z';
      h += '<path d="' + arch + '" fill="url(#v2panel' + s + ')" stroke="' + G + '" stroke-width="1.9"/>';
      h += '<path d="' + arch2 + '" fill="none" stroke="' + G + '" stroke-width=".7" opacity=".8"/>';
      h += '<path d="M100 46l6.5 9-6.5 9-6.5-9z" fill="' + G + '"/>';
      // cloud scrolls (үүлэн хээ) in the arch shoulders
      h += '<g fill="none" stroke="' + G + '" stroke-width="1.25" stroke-linecap="round" opacity=".85">' +
        '<path d="M52 128q-8-2-8-9q0-7 7-7q6 0 6 5q0 4-4 4"/>' +
        '<path d="M148 128q8-2 8-9q0-7-7-7q-6 0-6 5q0 4 4 4"/>' +
        '<path d="M50 292q-7 2-7 8q0 6 6 6q5 0 5-4"/>' +
        '<path d="M150 292q7 2 7 8q0 6-6 6q-5 0-5-4"/></g>';
      h += '<rect x="28" y="330" width="144" height="130" rx="2" fill="url(#v2panel' + s + ')" stroke="' + G + '" stroke-width="1.7"/>';
      h += '<rect x="35" y="337" width="130" height="116" rx="1" fill="none" stroke="' + G + '" stroke-width=".7" opacity=".8"/>';
      h += '<g fill="none" stroke="' + G + '" stroke-width="1.2" stroke-linecap="round" opacity=".85">' +
        '<path d="M44 346q8-5 12 4M156 346q-8-5-12 4M44 444q8 5 12-4M156 444q-8 5-12-4"/></g>';
      if (theme === 'noir') {
        h = h.replace(/stroke-width="1.9"/g, 'stroke-width="1.3"');
      }
    }
    // seam trim
    h += '<rect x="' + (W - 3) + '" y="0" width="3" height="' + H + '" fill="' + G + '"/>';
    // door handle ring (бариул) near the seam
    h += '<g transform="translate(182 372)">' +
      '<circle cx="0" cy="0" r="7.5" fill="url(#v2stud' + s + ')" stroke="var(--g5)" stroke-width=".7"/>' +
      '<circle cx="0" cy="0" r="3" fill="var(--g5)" opacity=".55"/>' +
      '<path d="M-8 6a9 9 0 1 0 16 0" fill="none" stroke="url(#v2stud' + s + ')" stroke-width="2.6"/></g>';
    h += '</svg>';
    return h;
  }

  function soyomboSVG(cls) {
    return '<svg class="' + cls + '" viewBox="' + SOYOMBO_VB + '" aria-hidden="true"><path fill="url(#v2embG)" fill-rule="evenodd" d="' + SOYOMBO + '"/></svg>';
  }

  function emblemHTML(kind, crest) {
    var ring = '<svg class="v2-ring" viewBox="0 0 200 200" aria-hidden="true"><defs>' +
      '<linearGradient id="v2embG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--g1)"/><stop offset=".35" stop-color="var(--g2)"/><stop offset=".7" stop-color="var(--g3)"/><stop offset="1" stop-color="var(--g4)"/></linearGradient>' +
      '<radialGradient id="v2disc" cx="50%" cy="40%" r="62%"><stop offset="0" stop-color="var(--e0)"/><stop offset=".6" stop-color="var(--e1)"/><stop offset="1" stop-color="var(--e2)"/></radialGradient>' +
      '<radialGradient id="v2halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="var(--g2)" stop-opacity=".34"/><stop offset=".62" stop-color="var(--g2)" stop-opacity=".08"/><stop offset="1" stop-color="var(--g2)" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<circle cx="100" cy="100" r="99" fill="url(#v2halo)"/>' +
      '<circle cx="100" cy="100" r="86" fill="url(#v2disc)" stroke="url(#v2embG)" stroke-width="3.2"/>' +
      '<circle cx="100" cy="100" r="80" fill="none" stroke="url(#v2embG)" stroke-width="1" opacity=".85"/>' +
      '<circle cx="100" cy="100" r="75.5" fill="none" stroke="url(#v2embG)" stroke-width="2.6" stroke-dasharray=".4 6.6" stroke-linecap="round" opacity=".9"/>' +
      '<circle cx="100" cy="100" r="70" fill="none" stroke="url(#v2embG)" stroke-width=".9" opacity=".7"/>' +
      '<g fill="url(#v2embG)"><path d="M100 3l3.2 6-3.2 6-3.2-6z"/><path d="M100 185l3.2 6-3.2 6-3.2-6z"/><path d="M3 100l6-3.2 6 3.2-6 3.2z"/><path d="M185 100l6-3.2 6 3.2-6 3.2z"/></g>' +
      '</svg>';
    var inner = '';
    if (kind === 'crest' && crest) inner = '<img class="v2-emb-img" src="' + esc(crest) + '" alt="">';
    else if (kind === 'ulzii') inner = '<svg class="v2-emb-ulzii" viewBox="-44 -44 88 88" aria-hidden="true"><g transform="rotate(45)" fill="none" stroke="url(#v2embG)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="' + ULZII + '"/></g></svg>';
    else inner = soyomboSVG('v2-emb-soyombo');
    return '<div class="v2-emblem" id="v2Emblem">' + ring + '<div class="v2-emb-in">' + inner + '</div></div>';
  }

  function raysSVG() {
    var p = '', i, n = 18;
    for (i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2, w = 0.055;
      var x1 = 300 + Math.cos(a - w) * 700, y1 = 300 + Math.sin(a - w) * 700;
      var x2 = 300 + Math.cos(a + w) * 700, y2 = 300 + Math.sin(a + w) * 700;
      p += '<path d="M300 300L' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + 'Z"/>';
    }
    return '<svg class="v2-rays" viewBox="0 0 600 600" aria-hidden="true"><defs><radialGradient id="v2rayG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="var(--g1)" stop-opacity=".55"/><stop offset=".45" stop-color="var(--g2)" stop-opacity=".16"/><stop offset="1" stop-color="var(--g2)" stop-opacity="0"/></radialGradient></defs><g fill="url(#v2rayG)">' + p + '</g></svg>';
  }

  function lintelSVG() {
    return '<svg class="v2-lintel" viewBox="0 0 520 70" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="v2linG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--g1)"/><stop offset=".5" stop-color="var(--g2)"/><stop offset="1" stop-color="var(--g4)"/></linearGradient></defs>' +
      '<rect x="0" y="60" width="520" height="5" fill="url(#v2linG)"/>' +
      '<rect x="0" y="67" width="520" height="1.6" fill="url(#v2linG)" opacity=".7"/>' +
      '<path d="M14 58Q60 58 80 44Q98 30 124 34Q150 38 164 26Q190 4 260 4Q330 4 356 26Q370 38 396 34Q422 30 440 44Q460 58 506 58Z" fill="var(--lintelFill)" stroke="url(#v2linG)" stroke-width="2.2"/>' +
      '<path d="M40 54Q72 52 88 42Q104 32 126 37Q148 41 160 31Q190 12 260 12Q330 12 360 31Q372 41 394 37Q416 32 432 42Q448 52 480 54" fill="none" stroke="url(#v2linG)" stroke-width=".9" opacity=".8"/>' +
      '<g fill="none" stroke="url(#v2linG)" stroke-width="1.5" stroke-linecap="round" opacity=".95">' +
        '<path d="M164 26Q150 14 162 9Q172 5 174 15Q175 21 168 20"/>' +
        '<path d="M356 26Q370 14 358 9Q348 5 346 15Q345 21 352 20"/>' +
        '<path d="M112 50Q104 40 114 36Q121 33 122 40"/><path d="M408 50Q416 40 406 36Q399 33 398 40"/></g>' +
      '<path d="M260 0l8 10-8 10-8-10z" fill="url(#v2linG)"/>' +
      '<circle cx="260" cy="30" r="9" fill="none" stroke="url(#v2linG)" stroke-width="1.6"/>' +
      '<circle cx="260" cy="30" r="3.5" fill="url(#v2linG)"/>' +
      '</svg>';
  }
  function columnSVG(side) {
    var s = side;
    return '<svg class="v2-col" viewBox="0 0 40 520" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="v2colG' + s + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--g4)"/><stop offset=".3" stop-color="var(--g2)"/><stop offset=".55" stop-color="var(--g1)"/><stop offset=".8" stop-color="var(--g3)"/><stop offset="1" stop-color="var(--g4)"/></linearGradient>' +
      '<linearGradient id="v2colB' + s + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--col0)"/><stop offset=".45" stop-color="var(--col1)"/><stop offset="1" stop-color="var(--col0)"/></linearGradient>' +
      '<pattern id="v2colP' + s + '" width="40" height="16" patternUnits="userSpaceOnUse"><path d="M0 14H40M30 14V3H10V10H20V6.5" fill="none" stroke="url(#v2colG' + s + ')" stroke-width="1.1" opacity=".85"/></pattern></defs>' +
      '<path d="M2 6H38V14L33 24H7L2 14Z" fill="url(#v2colG' + s + ')"/>' +
      '<rect x="0" y="0" width="40" height="6" fill="url(#v2colG' + s + ')"/>' +
      '<rect x="7" y="24" width="26" height="470" fill="url(#v2colB' + s + ')" stroke="url(#v2colG' + s + ')" stroke-width="1"/>' +
      '<line x1="13" y1="26" x2="13" y2="492" stroke="var(--g3)" stroke-width=".6" opacity=".45"/><line x1="27" y1="26" x2="27" y2="492" stroke="var(--g3)" stroke-width=".6" opacity=".45"/>' +
      '<rect x="5" y="150" width="30" height="14" fill="url(#v2colP' + s + ')" stroke="url(#v2colG' + s + ')" stroke-width=".8"/>' +
      '<rect x="5" y="356" width="30" height="14" fill="url(#v2colP' + s + ')" stroke="url(#v2colG' + s + ')" stroke-width=".8"/>' +
      '<path d="M7 494H33L38 504V512H2V504Z" fill="url(#v2colG' + s + ')"/>' +
      '<rect x="0" y="512" width="40" height="8" fill="url(#v2colG' + s + ')"/>' +
      '</svg>';
  }
  function stepsSVG() {
    return '<svg class="v2-steps" viewBox="0 0 600 34" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="v2stpG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--g2)"/><stop offset="1" stop-color="var(--g4)"/></linearGradient></defs>' +
      '<path d="M60 0H540V10H570V21H600V33H0V21H30V10H60Z" fill="var(--stepFill)" stroke="url(#v2stpG)" stroke-width="1.4"/>' +
      '<path d="M60 10H540M30 21H570" stroke="url(#v2stpG)" stroke-width=".8" opacity=".7"/></svg>';
  }

  function build(d) {
    var intro = document.getElementById('intro');
    if (!intro || document.getElementById('v2gate')) return;
    var theme = Q.get('theme') || d.introTheme || 'palace';
    if (!THEMES[theme]) theme = 'palace';
    var T = THEMES[theme];
    var emblem = Q.get('emblem') || d.introEmblem || T.emblem;
    var crest = d.introCrest;
    document.body.classList.add('um-v2', 'v2-' + theme);

    // hide the legacy gate pieces (kept in DOM untouched)
    var g = document.createElement('div');
    g.id = 'v2gate'; g.className = 'v2-gate';
    var html = '';
    html += '<div class="v2-rays-wrap" id="v2Rays">' + raysSVG() + '</div>';
    html += '<canvas class="v2-dust" id="v2Dust" aria-hidden="true"></canvas>';
    html += '<div class="v2-stagewrap"><div class="v2-stage" id="v2Stage">';
    if (T.portal) html += '<div class="v2-portal" id="v2Portal" aria-hidden="true">' + lintelSVG() + '<div class="v2-colw v2-colw-l">' + columnSVG('L') + '</div><div class="v2-colw v2-colw-r">' + columnSVG('R') + '</div>' + stepsSVG() + '</div>';
    html += '<div class="v2-halo" id="v2Halo" aria-hidden="true"></div>';
    html += '<div class="v2-frame" id="v2Frame">';
    html += '<div class="v2-beyond" id="v2Beyond"><div class="v2-beyond-rays"></div></div>';
    html += '<div class="v2-door v2-dl" id="v2DL"><div class="v2-door-in">' + leafSVG(theme, 'L') + '</div></div>';
    html += '<div class="v2-door v2-dr" id="v2DR"><div class="v2-door-in">' + leafSVG(theme, 'R') + '</div></div>';
    html += emblemHTML(emblem, crest);
    html += '<div class="v2-seam" id="v2Seam"></div>';
    html += '<div class="v2-flash" id="v2Flash"></div>';
    html += '</div></div></div>';

    var clan = d.introClan || '';
    var title = d.introTitle || d.title || 'Ургийн мод';
    var sub = d.introSubtitle || '';
    var badge = d.introBadge || '';
    var btn = d.introButtonText || 'УРГИЙН МОД НЭЭХ';
    html += '<div class="v2-text" id="v2Text">';
    if (d.introScriptTitle) html += '<div class="v2-stitle" aria-hidden="true">' + esc(d.introScriptTitle) + '</div>';
    if (clan) html += '<div class="v2-clan"><i></i><span>' + esc(clan) + '</span><i></i></div>';
    html += '<h1 class="v2-title">' + esc(title) + '</h1>';
    if (badge) html += '<div class="v2-badge">' + esc(badge) + '</div>';
    if (sub) html += '<p class="v2-sub">' + esc(sub) + '</p>';
    html += '<button class="v2-btn" id="v2Btn" type="button"><span>' + esc(btn) + '</span><b aria-hidden="true">✦</b></button>';
    html += '<p class="v2-hint">Утсаа хэвтээ эргүүлбэл мод илүү томоор харагдана</p>';
    html += '</div>';
    if (d.introScript) {
      html += '<div class="v2-ms ms-l" aria-hidden="true">' + esc(d.introScript) + '</div>';
      html += '<div class="v2-ms ms-r" aria-hidden="true">' + esc(d.introScript) + '</div>';
    }
    html += '<button class="v2-skip" id="v2Skip" type="button">Алгасах</button>';
    g.innerHTML = html;
    document.body.appendChild(g); // outside #intro: legacy intro may auto-finish and remove #intro
    run(g, d);
  }

  function run(g, d) {
    var $ = function (id) { return document.getElementById(id); };
    var RAYB = g.classList ? 0 : 0;
    RAYB = document.body.classList.contains('v2-palace') ? 0.85 : 0.5;
    var halo = $('v2Halo'), portal = $('v2Portal');
    var stage = $('v2Stage'), dl = $('v2DL'), dr = $('v2DR'), emb = $('v2Emblem'), seam = $('v2Seam'), flash = $('v2Flash'),
      rays = $('v2Rays'), text = $('v2Text'), beyond = $('v2Beyond'), frame = $('v2Frame');
    var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var FREEZE = Q.has('t') ? Math.max(0, parseFloat(Q.get('t')) || 0) : null;
    var tLoad = performance.now(), tOpen = null, done = false;
    function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    function eo(x) { return 1 - Math.pow(1 - x, 3); }
    function eio(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function seg(t, a, b) { return clamp((t - a) / (b - a)); }

    // gold dust
    var cv = $('v2Dust'), ctx = cv.getContext('2d'), dust = [], DPR = Math.min(2, window.devicePixelRatio || 1);
    function sizeCv() { cv.width = innerWidth * DPR; cv.height = innerHeight * DPR; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; }
    sizeCv(); addEventListener('resize', sizeCv);
    var N = innerWidth < 600 ? 26 : 46;
    for (var i = 0; i < N; i++) dust.push({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.5, s: .012 + Math.random() * .02, p: Math.random() * 6.28, a: .25 + Math.random() * .5 });
    function drawDust(ms, boost) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      var t = ms / 1000;
      for (var i = 0; i < dust.length; i++) {
        var q = dust[i];
        var y = (q.y - t * q.s * (1 + boost * 2)) % 1; if (y < 0) y += 1;
        var x = q.x + Math.sin(t * .4 + q.p) * .012;
        var al = q.a * (.55 + .45 * Math.sin(t * 1.3 + q.p)) * (1 + boost);
        ctx.beginPath(); ctx.arc(x * cv.width, y * cv.height, q.r * DPR * (1 + boost * .6), 0, 6.2832);
        ctx.fillStyle = 'rgba(240,208,130,' + Math.min(1, al).toFixed(3) + ')'; ctx.fill();
      }
    }

    function paintIdle(ms) {
      var z = 1 + 0.025 * eio(clamp(ms / 4000));
      stage.style.transform = 'scale(' + z.toFixed(4) + ')';
      if (!REDUCED) drawDust(ms, 0);
    }
    function paint(t) {
      // 0–1500: emblem turns & glows, seam light grows; 1100–2900: doors open; 2500–3400: fade to tree
      var turn = eio(seg(t, 0, 1500));
      var pulse = Math.sin(Math.PI * seg(t, 0, 1700));
      emb.style.transform = 'translate(-50%,-50%) rotate(' + (turn * 360).toFixed(2) + 'deg) scale(' + (1 + .07 * pulse).toFixed(3) + ')';
      emb.style.filter = 'drop-shadow(0 0 ' + (14 + 30 * pulse).toFixed(1) + 'px rgba(246,206,110,' + (.4 + .5 * pulse).toFixed(2) + '))';
      var seamOn = seg(t, 500, 1300) * (1 - seg(t, 1300, 1900));
      seam.style.opacity = seamOn.toFixed(3);
      var open = eio(seg(t, 1100, 2900));
      dl.style.transform = 'translateX(' + (-101 * open).toFixed(2) + '%)';
      dr.style.transform = 'translateX(' + (101 * open).toFixed(2) + '%)';
      emb.style.opacity = (1 - seg(t, 1150, 1750)).toFixed(3);
      beyond.style.opacity = seg(t, 1100, 2200).toFixed(3);
      var fl = Math.sin(Math.PI * seg(t, 1000, 1900));
      flash.style.opacity = (.85 * fl).toFixed(3);
      flash.style.transform = 'translate(-50%,-50%) scale(' + (.3 + 1.9 * seg(t, 1000, 1900)).toFixed(3) + ')';
      rays.style.opacity = (RAYB + (1 - RAYB) * seg(t, 900, 2400)).toFixed(3);
      rays.style.transform = 'translate(-50%,-50%) scale(' + (1 + .25 * seg(t, 900, 3000)).toFixed(3) + ') rotate(' + (8 * seg(t, 0, 3400)).toFixed(2) + 'deg)';
      stage.style.transform = 'scale(' + (1.025 + .06 * eo(seg(t, 1100, 3200))).toFixed(4) + ')';
      text.style.opacity = (1 - seg(t, 0, 600)).toFixed(3);
      var fade = seg(t, 2500, 3400);
      g.style.opacity = (1 - fade).toFixed(3);
      document.body.style.setProperty('--reveal', fade.toFixed(3));
      if (!REDUCED) drawDust(t + 3000, seg(t, 1000, 2600));
      if (t >= 3400 && FREEZE == null) finish();
    }
    function loop(now) {
      if (done) return;
      if (tOpen == null) paintIdle(now - tLoad); else paint(now - tOpen);
      requestAnimationFrame(loop);
    }
    function open() {
      if (tOpen != null || done) return;
      clearTimeout(autoT);
      if (REDUCED) { g.style.transition = 'opacity .45s'; g.style.opacity = 0; setTimeout(finish, 460); return; }
      tOpen = performance.now();
    }
    function finish() {
      if (done) return; done = true;
      g.remove();
      var sk = document.getElementById('skipBtn');
      if (sk && document.body.classList.contains('intro-on')) sk.click();
      else { document.body.classList.remove('intro-on'); document.body.style.setProperty('--reveal', 1); }
    }
    var autoT = 0;
    if (FREEZE != null) { if (FREEZE === 0) { paintIdle(3000); rays.style.opacity = String(RAYB); } else paint(FREEZE); return; }
    $('v2Btn').addEventListener('click', function (e) { e.stopPropagation(); open(); });
    $('v2Skip').addEventListener('click', function (e) { e.stopPropagation(); finish(); });
    g.addEventListener('click', function () { if (tOpen == null) open(); else finish(); });
    document.addEventListener('keydown', function k(e) { if (done) return document.removeEventListener('keydown', k); if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tOpen == null ? open() : finish(); } if (e.key === 'Escape') finish(); });
    autoT = setTimeout(open, 16000);
    if (REDUCED) { paintIdle(3000); rays.style.opacity = String(RAYB); } else requestAnimationFrame(loop);
  }

  function styleOf(d) { return d && d.introStyle; }
  fetch('families/' + SLUG + '.json?_=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d) return;
    var st = Q.get('introStyle') || styleOf(d);
    if (st === 'imperial-vip-2') build(d);
  }).catch(function () {});
})();
