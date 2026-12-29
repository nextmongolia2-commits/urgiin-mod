/* Ургийн мод · Tuslah — нэг файлын загвар. Мэдээлэл: families/<slug>.json */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var Q = new URLSearchParams(location.search);
  var SLUG = (Q.get('f') || 'chinggis').replace(/[^a-z0-9_-]/gi, '') || 'chinggis';
  var BO = SLUG === 'byambasuren-oyunnaran';
  var KEY = 'urgiin-mod:' + SLUG;
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fam = null, base = null, editing = false;

  /* ---------- жижиг туслахууд ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, 2600); }
  function byId(id) { return fam.people.find(function (p) { return p.id === id; }); }
  function kids(id) { return fam.people.filter(function (p) { return p.parent === id && !p.spouse; }); }
  function spouses(id) { var me = byId(id); return fam.people.filter(function (p) { return p.spouse === id || (me && me.spouse === p.id); }); }
  function initials(n) { return esc((n || '?').trim().charAt(0).toUpperCase()); }
  /* ---------- Хүйс (Эр / Эм) ----------
     Өгөгдөлд 'gender' талбар ('m' / 'f') ашиглагддаг; хуучин файлуудад 'sex' байж болно.
     Талбар байхгүй эсвэл хоосон бол намтар дахь «эрэгтэй/эмэгтэй» үгээр таньж, эс бөгөөс тодорхойгүй (саармаг) гэж үзнэ. */
  function normG(v) {
    v = String(v == null ? '' : v).trim().toLowerCase();
    if (v === 'm' || v === 'male' || v === 'эр' || v === 'эрэгтэй' || v === 'эр хүн') return 'm';
    if (v === 'f' || v === 'female' || v === 'эм' || v === 'эмэгтэй' || v === 'эм хүн') return 'f';
    return '';
  }
  function genderOf(p) {
    if (!p) return '';
    var g = normG(p.gender);
    if (!g && (p.gender == null || p.gender === '')) g = normG(p.sex);
    if (!g && !p.gender && !p.sex) {
      var b = (p.bio || '').toLowerCase();
      if (b.indexOf('эмэгтэй') >= 0) g = 'f'; else if (b.indexOf('эрэгтэй') >= 0) g = 'm';
    }
    return g;
  }
  function genderLabel(g) { return g === 'm' ? 'Эрэгтэй' : g === 'f' ? 'Эмэгтэй' : 'Хүйс тодорхойгүй'; }
  function genderBadge(p, cls) {
    var g = genderOf(p);
    if (!g) return '';
    var lab = genderLabel(g);
    return '<span class="um-gbadge g-' + g + (cls ? ' ' + cls : '') + '" role="img" aria-label="' + lab + '" title="' + lab + '">' + (g === 'm' ? '♂' : '♀') + '</span>';
  }
  // Зураггүй үеийн дүрс: эрэгтэй — богино үстэй, эмэгтэй — урт үстэй, тодорхойгүй — саармаг хөрөг
  function silhouette(g) {
    var hair = g === 'f'
      ? '<path d="M12 11.2c0-4.2 2.4-6.6 6-6.6s6 2.4 6 6.6c0 2.6-.3 4.6-1.1 6.1l-1.3-3.6c-.9 1.2-2.2 1.9-3.6 1.9s-2.7-.7-3.6-1.9l-1.3 3.6c-.8-1.5-1.1-3.5-1.1-6.1z"/>'
      : '';
    return '<svg class="um-sil" viewBox="0 0 36 36" aria-hidden="true" focusable="false">' + hair +
      '<circle cx="18" cy="12.6" r="5.6"/>' +
      '<path d="M6.5 33c.6-6.6 5.4-10.2 11.5-10.2S28.9 26.4 29.5 33z"/></svg>';
  }
  function avatar(p, cls) {
    var g = genderOf(p);
    return '<span class="avatar g-' + (g || 'u') + ' ' + (cls || '') + '">' + (p.photo ? '<img src="' + esc(p.photo) + '" alt="" loading="lazy">' : silhouette(g)) + '</span>';
  }
  var saveChain = Promise.resolve();
  function save() {
    fam.umSavedAt = Date.now();
    window.UMStore.ensureBase(fam, base);
    saveChain = saveChain.then(function () { return window.UMStore.save(SLUG, fam); }).then(function (ok) {
      if (!ok) toast('Хадгалж чадсангүй. 💾 Хуулбар хадгалах дарж файлаа хадгална уу.');
    });
    return saveChain;
  }
  function changed(msg) { render(); document.dispatchEvent(new CustomEvent('um-data-changed', { detail: { fam: fam } })); if (msg) toast(msg); }
  function bloodOf(id) { var p = byId(id); if (p && !p.parent && p.spouse && byId(p.spouse)) return p.spouse; return id; }
  function isFemale(p) { return genderOf(p) === 'f'; }
  function isMale(p) { return genderOf(p) === 'm'; }
  function newId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

  /* ---------- SVG чимэглэл ---------- */
  var GOLD = '#d9b26a';
  function keyBand(id) {
    return '<svg class="kb" width="100%" height="14" aria-hidden="true"><defs><pattern id="' + id + '" width="16" height="14" patternUnits="userSpaceOnUse"><path d="M0 13H16M12 13V1.5H4V9.5H8V5.5" fill="none" stroke="' + GOLD + '" stroke-width="1.2"/></pattern></defs><rect width="100%" height="14" fill="url(#' + id + ')"/></svg>';
  }
  function knot(g, sw) {
    // Өлзий хээ: 45° эргүүлсэн 4×4 сүлжээ, ирмэг бүрт 2 гогцоо
    var d = '', o = 2.5, r = g / 2, i;
    function X(u) { return ((u - o) * g).toFixed(2); }
    for (i = 1; i <= 4; i++) {
      d += 'M' + X(i) + ' ' + X(1) + 'V' + X(4);
      d += 'M' + X(1) + ' ' + X(i) + 'H' + X(4);
    }
    [[1, 2], [3, 4]].forEach(function (pr) {
      var a = X(pr[0]), b = X(pr[1]);
      d += 'M' + a + ' ' + X(4) + 'A' + r + ' ' + r + ' 0 0 0 ' + b + ' ' + X(4); // доод
      d += 'M' + a + ' ' + X(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + b + ' ' + X(1); // дээд
      d += 'M' + X(1) + ' ' + a + 'A' + r + ' ' + r + ' 0 0 0 ' + X(1) + ' ' + b; // зүүн
      d += 'M' + X(4) + ' ' + a + 'A' + r + ' ' + r + ' 0 0 1 ' + X(4) + ' ' + b; // баруун
    });
    return '<g transform="rotate(45)" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '" stroke="url(#gG)" stroke-width="' + sw + '"/><path d="' + d + '" stroke="#2a170c" stroke-width="' + (sw * 0.42) + '"/></g>';
  }
  function medallionSVG() {
    var dots = '';
    return '<svg viewBox="-64 -64 128 128" aria-hidden="true"><defs>' +
      '<radialGradient id="mG" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#4a2d18"/><stop offset="1" stop-color="#1f1108"/></radialGradient>' +
      '<linearGradient id="gG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dc9a"/><stop offset=".5" stop-color="#d4a54f"/><stop offset="1" stop-color="#9c7230"/></linearGradient></defs>' +
      '<circle r="61" fill="#120a05" opacity=".55" transform="translate(0 3)"/>' +
      '<circle r="60" fill="url(#mG)" stroke="url(#gG)" stroke-width="2.6"/>' +
      '<circle r="53.5" fill="none" stroke="url(#gG)" stroke-width="2.4" stroke-dasharray="0 5.6" stroke-linecap="round"/>' +
      '<circle r="47.5" fill="none" stroke="url(#gG)" stroke-width=".9"/>' +
      '<circle r="45" fill="none" stroke="#d9b26a" stroke-width=".4" opacity=".6"/>' +
      knot(17.5, 4.6) + dots + '</svg>';
  }
  function doorSVG(id) {
    var W = 180, H = 460;
    var grain = '';
    for (var i = 0; i < 26; i++) { var x = 8 + i * 6.6 + (i % 3) * 1.3; grain += '<path d="M' + x + ' 0 Q' + (x + (i % 2 ? 3 : -3)) + ' ' + (H / 2) + ' ' + x + ' ' + H + '" stroke="#1d0f06" stroke-opacity="' + (0.10 + (i % 4) * 0.04) + '" stroke-width="' + (0.6 + (i % 3) * 0.4) + '" fill="none"/>'; }
    var arch = 'M28 404V158Q28 84 94 62Q160 84 160 158V404Z';
    var arch2 = 'M35 397V160Q35 92 94 71Q153 92 153 160V397Z';
    return '<svg class="door-art" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><defs>' +
      '<linearGradient id="w' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2213"/><stop offset=".55" stop-color="#5b3820"/><stop offset="1" stop-color="#46291a"/></linearGradient>' +
      '<linearGradient id="g' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d58f"/><stop offset=".5" stop-color="#cf9f4c"/><stop offset="1" stop-color="#a77a35"/></linearGradient>' +
      '<radialGradient id="k' + id + '" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff0c4"/><stop offset=".45" stop-color="#d9ad5c"/><stop offset="1" stop-color="#7a5524"/></radialGradient>' +
      '<pattern id="p' + id + '" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 14H16M12 14V2H4V10H8V6" fill="none" stroke="url(#g' + id + ')" stroke-width="1.25"/></pattern>' +
      '<linearGradient id="s' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".12" stop-color="#000" stop-opacity="0"/><stop offset=".9" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#w' + id + ')"/>' + grain +
      '<rect width="' + W + '" height="' + H + '" fill="url(#s' + id + ')"/>' +
      '<rect x="6" y="6" width="' + (W - 6) + '" height="' + (H - 12) + '" fill="none" stroke="url(#g' + id + ')" stroke-width="1.6"/>' +
      '<rect x="10.5" y="10.5" width="' + (W - 10.5) + '" height="' + (H - 21) + '" fill="none" stroke="url(#g' + id + ')" stroke-width=".6"/>' +
      '<rect x="12" y="16" width="' + (W - 12) + '" height="17" fill="url(#p' + id + ')"/>' +
      '<path d="M12 37.5H' + W + 'M12 13.5H' + W + '" stroke="url(#g' + id + ')" stroke-width=".7"/>' +
      '<rect x="12" y="' + (H - 34) + '" width="' + (W - 12) + '" height="17" fill="url(#p' + id + ')"/>' +
      '<path d="M12 ' + (H - 37.5) + 'H' + W + 'M12 ' + (H - 13.5) + 'H' + W + '" stroke="url(#g' + id + ')" stroke-width=".7"/>' +
      '<path d="' + arch + '" fill="#2b180c" fill-opacity=".35" stroke="url(#g' + id + ')" stroke-width="1.5"/>' +
      '<path d="' + arch2 + '" fill="none" stroke="url(#g' + id + ')" stroke-width=".55"/>' +
      '<path d="M94 50l5 7-5 7-5-7z" fill="url(#g' + id + ')"/>' +
      '<circle cx="28" cy="404" r="2.2" fill="url(#g' + id + ')"/><circle cx="160" cy="404" r="2.2" fill="url(#g' + id + ')"/>' +
      // дээд хэсэгт нар, сар (соёмбын оройн адил)
      '<g stroke="url(#g' + id + ')" fill="none" stroke-width=".9"><path d="M86 84q5 6 0 12q-5-6 0-12z" fill="url(#g' + id + ')"/><circle cx="86" cy="107" r="7"/><path d="M74 115a12 12 0 0 0 24 0"/>' +
      '<path d="M66 136H106M72 141H100" stroke-width=".6" stroke-linecap="round"/></g>' +
      '<image href="art/archer-gold.png" x="31" y="292" width="126" height="106" preserveAspectRatio="xMidYMid meet"/>' +
      '<circle cx="170" cy="312" r="4.6" fill="url(#k' + id + ')" stroke="#5a3d18" stroke-width=".6"/>' +
      '<circle cx="170" cy="312" r="7.5" fill="none" stroke="url(#g' + id + ')" stroke-width=".6"/>' +
      '</svg>';
  }
  function doorImperialSVG(id) {
    var W = 180, H = 460;
    var grain = '';
    for (var i = 0; i < 20; i++) {
      var x = 14 + i * 8.2;
      grain += '<line x1="' + x.toFixed(1) + '" y1="0" x2="' + x.toFixed(1) + '" y2="' + H + '" stroke="#030712" stroke-opacity="' + (0.14 + (i % 3) * 0.05).toFixed(2) + '" stroke-width="' + (0.7 + (i % 2) * 0.5).toFixed(1) + '"/>';
    }
    var studs = '';
    for (var j = 0; j < 6; j++) {
      var sx = 24 + j * 26;
      studs += '<circle cx="' + sx + '" cy="46" r="2.7" fill="url(#ik' + id + ')" stroke="#5b3b10" stroke-width=".6"/>';
      studs += '<circle cx="' + sx + '" cy="' + (H - 46) + '" r="2.7" fill="url(#ik' + id + ')" stroke="#5b3b10" stroke-width=".6"/>';
    }
    var archOuter = 'M26 402V148Q26 76 96 56Q164 76 164 148V402Z';
    var archInner = 'M34 394V151Q34 86 96 67Q156 86 156 151V394Z';
    return '<svg class="door-art" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><defs>' +
      '<linearGradient id="iw' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#070e1f"/><stop offset=".45" stop-color="#122140"/><stop offset=".85" stop-color="#182b52"/><stop offset="1" stop-color="#0b152c"/></linearGradient>' +
      '<linearGradient id="ic' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c101b"/><stop offset=".5" stop-color="#180c19"/><stop offset="1" stop-color="#0c152b"/></linearGradient>' +
      '<linearGradient id="ig' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0be"/><stop offset=".35" stop-color="#e2be6a"/><stop offset=".7" stop-color="#c39236"/><stop offset="1" stop-color="#8b5e1c"/></linearGradient>' +
      '<radialGradient id="ik' + id + '" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff7d6"/><stop offset=".45" stop-color="#e2be6a"/><stop offset="1" stop-color="#6e4814"/></radialGradient>' +
      '<pattern id="ip' + id + '" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 14H16M12 14V2H4V10H8V6" fill="none" stroke="url(#ig' + id + ')" stroke-width="1.35"/></pattern>' +
      '<linearGradient id="is' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".14" stop-color="#000" stop-opacity="0"/><stop offset=".88" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></linearGradient>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#iw' + id + ')"/>' + grain +
      '<rect width="' + W + '" height="' + H + '" fill="url(#is' + id + ')"/>' +
      // Outer gilded palace frame
      '<rect x="5" y="5" width="' + (W - 5) + '" height="' + (H - 10) + '" fill="none" stroke="url(#ig' + id + ')" stroke-width="2.2"/>' +
      '<rect x="10" y="10" width="' + (W - 10) + '" height="' + (H - 20) + '" fill="none" stroke="url(#ig' + id + ')" stroke-width=".85" opacity=".85"/>' +
      // Top & bottom алхан хээ bands
      '<rect x="12" y="15" width="' + (W - 12) + '" height="18" fill="url(#ip' + id + ')"/>' +
      '<path d="M12 36H' + W + 'M12 13H' + W + '" stroke="url(#ig' + id + ')" stroke-width="1"/>' +
      '<rect x="12" y="' + (H - 34) + '" width="' + (W - 12) + '" height="18" fill="url(#ip' + id + ')"/>' +
      '<path d="M12 ' + (H - 37) + 'H' + W + 'M12 ' + (H - 13) + 'H' + W + '" stroke="url(#ig' + id + ')" stroke-width="1"/>' +
      // Palace golden studs (алтан хадаас)
      studs +
      // Carved imperial crimson-navy arched coffer panel
      '<path d="' + archOuter + '" fill="url(#ic' + id + ')" stroke="url(#ig' + id + ')" stroke-width="1.9"/>' +
      '<path d="' + archInner + '" fill="none" stroke="url(#ig' + id + ')" stroke-width=".85" opacity=".85"/>' +
      // Subtle lower carved coffer rectangle
      '<rect x="40" y="294" width="110" height="88" rx="3" fill="#091124" fill-opacity=".55" stroke="url(#ig' + id + ')" stroke-width="1.05"/>' +
      '<rect x="46" y="300" width="98" height="76" rx="2" fill="none" stroke="url(#ig' + id + ')" stroke-width=".55" opacity=".7"/>' +
      // Corner cloud-scroll flourishes inside lower coffer
      '<path d="M52 310 Q60 306 64 314 M138 310 Q130 306 126 314 M52 366 Q60 370 64 362 M138 366 Q130 370 126 362" fill="none" stroke="url(#ig' + id + ')" stroke-width="1" stroke-linecap="round"/>' +
      // Top arch diamond jewel
      '<path d="M96 47l6 8-6 8-6-8z" fill="url(#ig' + id + ')"/>' +
      // Center seam golden trim strip
      '<line x1="' + (W - 1.5) + '" y1="6" x2="' + (W - 1.5) + '" y2="' + (H - 6) + '" stroke="url(#ig' + id + ')" stroke-width="2.4"/>' +
      // Ornate sculpted golden door-knocker (алтан цагираг / бариул)
      '<g transform="translate(158 268)">' +
        '<polygon points="0,-16 11,-11 16,0 11,11 0,16 -11,11 -16,0 -11,-11" fill="#1b0d14" stroke="url(#ig' + id + ')" stroke-width="1.6"/>' +
        '<circle cx="0" cy="0" r="9.5" fill="none" stroke="url(#ig' + id + ')" stroke-width=".9" stroke-dasharray="2 2"/>' +
        '<circle cx="0" cy="0" r="5.2" fill="url(#ik' + id + ')" stroke="#5b3b10" stroke-width=".7"/>' +
        '<circle cx="0" cy="14" r="10.5" fill="none" stroke="#180b04" stroke-width="4.2" opacity=".55"/>' +
        '<circle cx="0" cy="13" r="10.5" fill="none" stroke="url(#ig' + id + ')" stroke-width="2.8"/>' +
      '</g>' +
      '</svg>';
  }
  var CREST_NAVY = false, IMPERIAL_VIP = false;
  function buildDoors() {
    ['L', 'R'].forEach(function (s) {
      var art = IMPERIAL_VIP ? doorImperialSVG(s) : doorSVG(s);
      if (!IMPERIAL_VIP && CREST_NAVY) art = art
        .replace(/#3a2213/g, '#0b1a36').replace(/#5b3820/g, '#1d3a6b').replace(/#46291a/g, '#122750')
        .replace(/#1d0f06/g, '#050d1f').replace(/#2b180c/g, '#0a1833');
      var d = $('#door' + s + ' .door-in');
      d.innerHTML = art + (IMPERIAL_VIP ? '' : '<div class="med">' + medallionSVG().replace(/id="(mG|gG)"/g, 'id="$1' + s + '"').replace(/url\(#(mG|gG)\)/g, 'url(#$1' + s + ')') + '</div>');
    });
  }

  /* ---------- INTRO хөдөлгөөн (JS цагийн шугам; ?t=мс царцаана) ---------- */
  var intro = $('#intro'), stage = $('#stage'), doorL = $('#doorL'), doorR = $('#doorR'), glow = $('#glow'), flash = $('#flash'), itext = $('#introText');
  var tLoad = performance.now(), tOpen = null, done = false, raf = 0, autoT = 0;
  var FREEZE = Q.has('t') ? Math.max(0, parseFloat(Q.get('t')) || 0) : null;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function eo(x) { return 1 - Math.pow(1 - x, 3); }
  function eio(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function paint(idle, t) {
    var z = 1 + 0.05 * eio(clamp(idle / 3000));
    var meds = intro.querySelectorAll('.med');
    if (t == null) {
      stage.style.transform = 'scale(' + z.toFixed(4) + ')';
      return;
    }
    var crestEl = document.getElementById('introCrest');
    if (crestEl) {
      var crot = eio(seg(t, 0, 1500)) * 360;
      var cpop = Math.sin(Math.PI * seg(t, 0, 1500)) * 0.06;
      crestEl.style.transform = 'translate(-50%,-50%) rotate(' + crot.toFixed(2) + 'deg) scale(' + (1 + cpop).toFixed(3) + ')';
      crestEl.style.filter = 'drop-shadow(0 0 ' + (10 + 26 * Math.sin(Math.PI * seg(t, 0, 1700))).toFixed(1) + 'px rgba(246,206,110,' + (0.35 + 0.5 * Math.sin(Math.PI * seg(t, 0, 1700))).toFixed(2) + '))';
      crestEl.style.opacity = (1 - seg(t, 1500, 2100)).toFixed(3);
    }
    var rot = eio(seg(t, 0, 750)) * 180;
    var pop = Math.sin(Math.PI * seg(t, 0, 750)) * 0.08;
    var open = eo(seg(t, 700, 2000));
    var fl = Math.sin(Math.PI * seg(t, 450, 1050));
    stage.style.transform = 'scale(' + (z + 0.07 * eo(seg(t, 700, 2300))).toFixed(4) + ')';
    for (var i = 0; i < meds.length; i++) meds[i].style.transform = 'translate(-50%,-50%) rotate(' + rot.toFixed(2) + 'deg) scale(' + (1 + pop).toFixed(3) + ')';
    doorL.style.transform = 'translateX(' + (-104 * open).toFixed(2) + '%)';
    doorR.style.transform = 'translateX(' + (104 * open).toFixed(2) + '%)';
    flash.style.opacity = fl.toFixed(3);
    flash.style.transform = 'translate(-50%,-50%) scale(' + (0.4 + 1.6 * seg(t, 450, 1050)).toFixed(3) + ')';
    glow.style.opacity = clamp(seg(t, 500, 1300)).toFixed(3);
    itext.style.opacity = (1 - seg(t, 0, 450)).toFixed(3);
    var fade = seg(t, 1750, 2600);
    intro.style.opacity = (1 - fade).toFixed(3);
    document.body.style.setProperty('--reveal', fade.toFixed(3));
    if (t >= 2600 && FREEZE == null) finish();
  }
  function loop(now) {
    if (done) return;
    if (tOpen == null) paint(now - tLoad, null);
    else paint(now - tLoad, now - tOpen);
    raf = requestAnimationFrame(loop);
  }
  function openDoors() {
    if (tOpen != null || done) return;
    clearTimeout(autoT);
    if (REDUCED) { intro.style.transition = 'opacity .45s'; intro.style.opacity = 0; setTimeout(finish, 460); return; }
    tOpen = performance.now();
  }
  function finish() {
    if (done) return; done = true; cancelAnimationFrame(raf);
    intro.remove(); document.body.classList.remove('intro-on'); document.body.style.setProperty('--reveal', 1);
  }
  function setupIntro() {
    if (Q.get('intro') === '0') { finish(); return; }
    buildDoors();
    if (FREEZE != null) { // debug: ?t=0 хаалттай, ?t=1200 дунд нь
      if (FREEZE === 0) paint(3000, null); else paint(3000, FREEZE);
      return;
    }
    $('#openBtn').addEventListener('click', function (e) { e.stopPropagation(); openDoors(); });
    $('#skipBtn').addEventListener('click', function (e) { e.stopPropagation(); finish(); });
    intro.addEventListener('click', function () { if (tOpen == null) openDoors(); else finish(); });
    document.addEventListener('keydown', function k(e) { if (done) return document.removeEventListener('keydown', k); if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tOpen == null ? openDoors() : finish(); } if (e.key === 'Escape') finish(); });
    autoT = setTimeout(openDoors, 4200);
    if (REDUCED) paint(3000, null); else raf = requestAnimationFrame(loop);
  }

  /* ---------- МОД зурах ---------- */
  function card(p, size) {
    var sp = '';
    var g = genderOf(p);
    return '<button type="button" class="card ' + size + ' g-' + (g || 'u') + '" data-id="' + esc(p.id) + '"' + (g ? ' data-gender="' + g + '"' : '') + '>' + avatar(p) +
      '<span class="ct"><b class="nm">' + genderBadge(p) + esc(p.name) + '</b>' + (p.years ? '<span class="yrs">' + esc(p.years) + '</span>' : '') + (p.role ? '<span class="role">' + esc(p.role) + '</span>' : '') + '</span><span class="pen" aria-hidden="true">✎</span></button>' + sp;
  }
  function chainOf(rootId) {
    var out = [], cur = byId(rootId), guard = 0;
    while (cur && guard++ < 60) { out.unshift(cur); cur = cur.parent ? byId(cur.parent) : null; }
    return out;
  }
  function branch(p, depth) {
    var h = '<div class="br d' + Math.min(depth, 3) + '">';
    h += card(p, depth === 1 ? 'md' : 'sm');
    spouses(p.id).forEach(function (s) { h += '<div class="sp-wrap"><span class="heart">♥</span>' + card(s, 'sm spouse') + '</div>'; });
    var ks = kids(p.id);
    if (ks.length) { h += '<div class="sub">'; ks.forEach(function (k) { h += branch(k, depth + 1); }); h += '</div>'; }
    return h + '</div>';
  }
  function secHead(t) { return '<h4 class="sh"><span>' + esc(t) + '</span></h4>'; }
  function render() {
    var L = fam.labels || {};
    document.title = fam.title + ' · Tuslah';
    var it = $('#introTitle'), is = $('#introSub');
    if (it) it.textContent = fam.introTitle || fam.title;
    if (is) is.textContent = fam.introSubtitle || '';
    var isImperial = ((base && base.introStyle) || fam.introStyle) === 'imperial-vip';
    if (isImperial && intro && !document.body.classList.contains('um-imperial-vip')) {
      IMPERIAL_VIP = true; buildDoors();
      document.body.classList.add('um-imperial-vip');
      if (autoT && tOpen == null && FREEZE == null) { clearTimeout(autoT); autoT = setTimeout(openDoors, 15000); }
      var badgeText = (base && base.introBadge) || fam.introBadge;
      if (badgeText && !document.getElementById('introBadge')) {
        var bd = document.createElement('div');
        bd.id = 'introBadge'; bd.className = 'intro-vip-badge'; bd.textContent = badgeText;
        var itx0 = $('#introText');
        if (itx0 && it) it.insertAdjacentElement('afterend', bd);
      }
      var btnText = (base && base.introButtonText) || fam.introButtonText;
      var ob = $('#openBtn');
      if (btnText && ob) ob.innerHTML = esc(btnText) + ' <span aria-hidden="true">✦</span>';
    }
    var crestSrc = (base && base.introCrest) || fam.introCrest;
    if (crestSrc && intro && !document.getElementById('introCrest')) {
      if (!isImperial) { CREST_NAVY = true; buildDoors(); }
      document.body.classList.add('um-crest-intro');
      var ce = document.createElement('div');
      ce.id = 'introCrest'; ce.className = 'intro-crest'; ce.setAttribute('aria-hidden', 'true');
      var ci = document.createElement('img'); ci.src = crestSrc; ci.alt = ''; ce.appendChild(ci);
      ($('#frame') || intro).appendChild(ce);
    }
    if (fam.introScript && intro && !document.getElementById('introScriptL')) {
      document.body.classList.add('um-vip-script');
      ['L', 'R'].forEach(function (sd) {
        var el = document.createElement('div');
        el.id = 'introScript' + sd; el.className = 'intro-mscript ' + (sd === 'L' ? 'ms-l' : 'ms-r');
        el.setAttribute('aria-hidden', 'true'); el.textContent = fam.introScript;
        intro.appendChild(el);
      });
      if (fam.introScriptTitle && !isImperial) {
        var tt = document.createElement('div');
        tt.className = 'intro-mscript-title'; tt.setAttribute('aria-hidden', 'true'); tt.textContent = fam.introScriptTitle;
        var itx = $('#introText'); if (itx) itx.insertBefore(tt, itx.firstChild);
      }
    }
    $('#kicker').textContent = fam.kicker || '';
    $('#title').textContent = fam.title || 'Ургийн мод';
    var art = $('#art'); art.src = 'art/' + (fam.ancestorArt === 'elder' ? 'elder' : 'horseman') + '.png'; art.className = 'ancestor-art ' + (fam.ancestorArt === 'elder' ? 'elder' : 'horseman');
    document.querySelectorAll('.head .key-band').forEach(function (k, i) { k.innerHTML = keyBand('hk' + i); });

    var root = byId(fam.root) || fam.people[0];
    var chain = chainOf(root.id);
    // өвөг дээдэс
    var a = '';
    if (chain.length > 2) {
      a = secHead((L.ancestors || 'Өвөг дээдэс') + ' · ' + chain.length + ' үе') + '<ol class="chain">';
      chain.forEach(function (p, i) {
        a += '<li><button type="button" class="chip' + (p.id === root.id ? ' on' : '') + '" data-id="' + esc(p.id) + '"><span class="n">' + (i + 1) + '</span>' + (p.photo ? '<img src="' + esc(p.photo) + '" alt="">' : '') + genderBadge(p) + esc(p.name) + '</button></li>';
      });
      a += '</ol>';
    }
    $('#secAnc').innerHTML = a;
    // эцэг эх
    var f = root.parent ? byId(root.parent) : null, ph = '';
    if (f) {
      ph = secHead(L.parents || 'Эцэг эх') + '<div class="pair">' + card(f, 'md');
      spouses(f.id).forEach(function (m) { ph += '<span class="heart">♥</span>' + card(m, 'md'); });
      ph += '</div><div class="vline"></div>';
    }
    $('#secParents').innerHTML = ph;
    // гол хүн
    var rh = '<div class="pair root-pair">' + card(root, 'lg root');
    spouses(root.id).forEach(function (s) { rh += '<span class="heart">♥</span>' + card(s, 'md spouse'); });
    $('#secRoot').innerHTML = rh + '</div>';
    // ах дүү
    var sib = f ? kids(f.id).filter(function (p) { return p.id !== root.id; }) : [];
    $('#secSib').innerHTML = sib.length ? '<div class="sibs"><span class="lbl">' + esc(L.siblings || 'Ах дүү') + ':</span>' + sib.map(function (p) { return '<button type="button" class="link" data-id="' + esc(p.id) + '">' + genderBadge(p) + esc(p.name) + '</button>'; }).join('<i>·</i>') + '</div>' : '';
    // хүүхдүүд
    var ks = kids(root.id), kh = '';
    if (ks.length) {
      kh = secHead(L.children || 'Хүүхдүүд · ач зээ нар') + '<div class="kids n' + Math.min(ks.length, 6) + '">';
      ks.forEach(function (k) { kh += branch(k, 1); });
      kh += '</div>';
    }
    $('#secKids').innerHTML = kh;
    // тоо
    $('#secStats').innerHTML = (fam.stats || []).map(function (s) { return '<div class="stat"><b>' + esc(s.value) + '</b><span>' + esc(s.label) + '</span></div>'; }).join('');
    // домог
    $('#legendTitle').textContent = fam.legendTitle || 'Овгийн домог, гарал уусал';
    $('#legendText').innerHTML = String(fam.legend || '').split(/\n\s*\n/).map(function (pp) { return '<p>' + esc(pp.trim()).replace(/\n/g, '<br>') + '</p>'; }).join('');
    $('#source').textContent = fam.source || '';
  }

  /* ---------- модаль ---------- */
  function openM(id) { var m = $(id); m.hidden = false; requestAnimationFrame(function () { m.classList.add('on'); }); document.body.classList.add('modal-on'); }
  function closeM(m) { m.classList.remove('on'); setTimeout(function () { m.hidden = true; if (!document.querySelector('.sheet-modal.on')) document.body.classList.remove('modal-on'); }, 220); }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeM(e.target.closest('.sheet-modal')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var m = document.querySelector('.sheet-modal.on'); if (m) closeM(m); } });

  var curId = null;
  function showBio(id) {
    var p = byId(id); if (!p) return; curId = id;
    var bg = genderOf(p);
    $('#bioAv').innerHTML = p.photo ? '<img src="' + esc(p.photo) + '" alt="">' : silhouette(bg);
    $('#bioAv').className = 'avatar xl g-' + (bg || 'u');
    $('#bioName').innerHTML = genderBadge(p, 'lg') + esc(p.name); $('#bioYears').textContent = p.years || ''; $('#bioRole').textContent = p.role || '';
    var bgEl = $('#bioGender');
    if (bgEl) { bgEl.hidden = !bg; bgEl.innerHTML = bg ? genderBadge(p) + ' ' + genderLabel(bg) : ''; bgEl.className = 'bio-gender g-' + (bg || 'u'); }
    var head = $('#bioModal .bio-head'); if (head) head.className = 'bio-head g-' + (bg || 'u');
    $('#bioText').textContent = p.bio || 'Намтар оруулаагүй байна.';
    var r = [], par = p.parent ? byId(p.parent) : null, kidOwner = p.id, spLab = 'Эхнэр / нөхөр';
    if (BO) {
      var twin = fam.people.filter(function (q) { return q.id !== p.id && q.name === p.name && !!q.isCrossRef !== !!p.isCrossRef; })[0];
      if (twin && !par && twin.parent) par = byId(twin.parent);
      if (twin && p.isCrossRef) kidOwner = (!twin.parent && twin.spouse) ? twin.spouse : twin.id;
      if (!genderOf(p)) spLab = 'Хань';
    }
    if (par) r.push(['Эцэг / эх', [par]]);
    var sp = spouses(p.id); if (sp.length) r.push([spLab, sp]);
    var ks = fam.people.filter(function (k) { return k.parent === kidOwner && !k.spouse; }); if (ks.length) r.push(['Хүүхдүүд', ks]);
    $('#bioRels').innerHTML = r.map(function (x) { return '<p><span>' + x[0] + ':</span> ' + x[1].map(function (q) { return '<button type="button" class="link" data-go="' + esc(q.id) + '">' + genderBadge(q) + esc(q.name) + '</button>'; }).join(', ') + '</p>'; }).join('');
    $('#bioAddParent').hidden = !!p.parent || !!p.spouse;
    openM('#bioModal');
  }
  $('#bioRels').addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) showBio(b.dataset.go); });

  /* ---------- засах ---------- */
  var formId = null, formPhoto = '', formGenderTouched = false, formHadGender = false;
  $('#fGender') && $('#fGender').addEventListener('change', function () { formGenderTouched = true; });
  function fillLinks(sel) {
    var s = $('#fLink');
    s.innerHTML = fam.people.filter(function (p) { return p.id !== formId; }).map(function (p) { var g = genderOf(p); return '<option value="' + esc(p.id) + '">' + (g === 'm' ? '♂ ' : g === 'f' ? '♀ ' : '') + esc(p.name) + (p.years ? ' (' + esc(p.years) + ')' : '') + '</option>'; }).join('');
    if (sel) s.value = sel;
  }
  function setAv() {
    var g = $('#fGender') ? $('#fGender').value : '';
    $('#fAv').innerHTML = formPhoto ? '<img src="' + esc(formPhoto) + '" alt="">' : silhouette(g);
    $('#fAv').className = 'avatar xl g-' + (g || 'u');
    $('#fPhotoDel').hidden = !formPhoto;
  }
  function setGenderUI(g) {
    g = normG(g);
    if ($('#fGender')) $('#fGender').value = g;
    document.querySelectorAll('#fGenderSeg .g-opt').forEach(function (b) {
      var on = (b.getAttribute('data-g') || '') === g;
      b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }
  var gSeg = $('#fGenderSeg');
  if (gSeg) gSeg.addEventListener('click', function (e) {
    var b = e.target.closest('.g-opt'); if (!b) return;
    setGenderUI(b.getAttribute('data-g') || '');
    formGenderTouched = true;
    setAv();
  });
  function openForm(id, rel, linkId, focusPhoto) {
    formId = id || null; var p = id ? byId(id) : null;
    var titles = { child: 'Хүүхэд нэмэх', spouse: 'Эхнэр / нөхөр нэмэх', parent: 'Эцэг / эх нэмэх', sibling: 'Ах, эгч, дүү нэмэх' };
    $('#formTitle').textContent = p ? 'Засах: ' + p.name : (titles[rel] || 'Шинэ хүн нэмэх');
    $('#fName').value = p ? p.name : ''; $('#fYears').value = p ? p.years || '' : ''; $('#fRole').value = p ? p.role || '' : ''; $('#fBio').value = p ? p.bio || '' : '';
    setGenderUI(p ? genderOf(p) : '');
    formGenderTouched = false;
    formHadGender = !!(p && (p.gender != null || p.sex != null));
    formPhoto = p ? p.photo || '' : '';
    if (p) { rel = p.spouse ? 'spouse' : 'child'; linkId = p.spouse || p.parent || ''; }
    $('#fRel').value = rel || 'child';
    var relSel = $('#fRel'); relSel.querySelector('[value=parent]').disabled = !!p; relSel.querySelector('[value=sibling]').disabled = !!p;
    fillLinks(linkId || (curId || fam.root));
    var noLink = p && !p.parent && !p.spouse;
    $('#fLink').closest('label').hidden = !!noLink; $('#fRel').closest('label').hidden = !!noLink;
    $('#fDel').hidden = !p || p.id === fam.root || !p.umAdded;
    setAv(); closeM($('#bioModal')); openM('#formModal');
    setTimeout(function () {
      if (focusPhoto) { var pr = $('#formModal .photo-row'); if (pr) pr.scrollIntoView({ block: 'center' }); $('#fPhoto').click(); }
      else if (!p) $('#fName').focus();
    }, 300);
  }
  $('#fName').addEventListener('input', setAv);
  $('#fPhoto').addEventListener('change', function () {
    var file = this.files && this.files[0]; this.value = ''; if (!file) return;
    var img = new Image(), url = URL.createObjectURL(file);
    URL.revokeObjectURL(url);
    window.UMStore.compressImage(file, 320, 0.78).then(function (d) { formPhoto = d; setAv(); toast('Зураг бэлэн боллоо. ✓ Хадгалах дарна уу.'); })
      .catch(function () { toast('Зургийг уншиж чадсангүй. Өөр зураг сонгоно уу.'); });
  });
  $('#fPhotoDel').addEventListener('click', function () { formPhoto = ''; setAv(); });
  $('#pForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#fName').value.trim(); if (!name) { $('#fName').focus(); return; }
    var rel = $('#fRel').value, link = $('#fLink').value, p = formId ? byId(formId) : null, isNew = !p;
    var before = p ? window.UMStore.capture(p) : null;
    if (!p) { p = { id: newId() }; fam.people.push(p); }
    p.name = name; p.years = $('#fYears').value.trim(); p.role = $('#fRole').value.trim(); p.bio = $('#fBio').value.trim(); p.photo = formPhoto;
    // Шинэ хүн, эсвэл хүйсийг нь өөрчилсөн үед л бичнэ. Хэрэглэгч «Мэдэхгүй» сонговол хуучин утгыг хоосон болгоно.
    if (!formId || formGenderTouched) {
      var gv = $('#fGender').value;
      if (gv) p.gender = gv;
      else if (formId && formHadGender) p.gender = '';
    }
    if (isNew) p.umAdded = true;
    var linkSame = before && ((before.spouse && rel === 'spouse' && link === before.spouse) || (!before.spouse && rel === 'child' && link === before.parent));
    if (!$('#fLink').closest('label').hidden && link && !linkSame) {
      var L = byId(link);
      if (BO && isNew && L && L.isCrossRef && (rel === 'child' || rel === 'spouse')) { var realP = fam.people.filter(function (q) { return !q.isCrossRef && q.name === L.name; })[0]; if (realP) { L = realP; link = realP.id; } }
      if (L && (rel === 'child' || rel === 'spouse') && !L.parent && L.spouse && byId(L.spouse)) { link = L.spouse; L = byId(link); }
      delete p.parent; delete p.spouse;
      if (rel === 'child') p.parent = link;
      else if (rel === 'spouse') p.spouse = link;
      else if (rel === 'sibling') { if (L && L.parent) p.parent = L.parent; else { toast('Эцэг эхийг нь эхлээд нэмнэ үү.'); if (isNew) fam.people.pop(); return; } }
      else if (rel === 'parent' && L) { if (!L.parent && !L.spouse) { var lb = window.UMStore.capture(L); L.parent = p.id; window.UMStore.track(fam, L, lb); } else if (L.parent) p.spouse = L.parent; else p.parent = L.spouse; }
    }
    if (before) window.UMStore.track(fam, p, before);
    save(); closeM($('#formModal')); changed(isNew ? name + ' нэмэгдлээ ✓ (энэ төхөөрөмжид хадгалагдлаа)' : 'Хадгаллаа ✓'); if (isNew) setTimeout(function () { showBio(p.id); }, 260);
  });
  $('#fDel').addEventListener('click', function () {
    var p = byId(formId); if (!p || p.id === fam.root) return;
    if (!p.umAdded) { toast('Анхны бүртгэлтэй хүнийг устгах боломжгүй.'); return; }
    if (!confirm(p.name + '-г устгах уу?')) return;
    fam.people.forEach(function (q) {
      if (q.parent !== p.id && q.spouse !== p.id) return;
      var qb = window.UMStore.capture(q);
      if (q.parent === p.id) { if (p.parent) q.parent = p.parent; else delete q.parent; }
      if (q.spouse === p.id) delete q.spouse;
      window.UMStore.track(fam, q, qb);
    });
    // гол хүний өвөг байсан бол гинжийг тасалдуулахгүй
    fam.people = fam.people.filter(function (q) { return q !== p; });
    save(); closeM($('#formModal')); changed('Устгалаа');
  });
  $('#bioEdit').addEventListener('click', function () { openForm(curId); });
  $('#bioToEdit').addEventListener('click', function () { setEdit(true); openForm(curId); });
  $('#bioAddChild').addEventListener('click', function () { openForm(null, 'child', bloodOf(curId)); });
  $('#bioAddSpouse').addEventListener('click', function () { openForm(null, 'spouse', bloodOf(curId)); });
  $('#bioAddParent').addEventListener('click', function () { openForm(null, 'parent', curId); });
  $('#addBtn').addEventListener('click', function () { openForm(null, 'child', fam.root); });
  $('#backupBtn').addEventListener('click', function () { openBackup(); });
  $('#bioPhoto').addEventListener('click', function () { $('#bioPhotoFile').click(); });
  $('#bioPhotoFile').addEventListener('change', function () {
    var file = this.files && this.files[0]; this.value = ''; if (!file) return;
    var p = byId(curId); if (!p) return;
    window.UMStore.compressImage(file, 320, 0.78).then(function (d) {
      var pb = window.UMStore.capture(p); p.photo = d; window.UMStore.track(fam, p, pb); save(); showBio(p.id); changed('Зураг хадгалагдлаа ✓');
    }).catch(function () { toast('Зургийг уншиж чадсангүй. Өөр зураг сонгоно уу.'); });
  });
  function refreshBioPhotoBtn() { var p = byId(curId); $('#bioPhoto').textContent = p && p.photo ? '📷 Зураг солих' : '📷 Зураг нэмэх'; }
  var _showBio = showBio; showBio = function (id) {
    _showBio(id); refreshBioPhotoBtn();
    var g = $('#bioGallery'); if (!g) return;
    var p = byId(id), gal = p && Array.isArray(p.gallery) ? p.gallery.filter(function (x) { return x && x.src; }) : [];
    if (!gal.length) { g.hidden = true; g.innerHTML = ''; return; }
    g.hidden = false;
    g.innerHTML = '<h4>📷 Бусад зураг</h4><div class="bg-grid">' + gal.map(function (x) {
      return '<figure><a href="' + esc(x.src) + '" target="_blank" rel="noopener"><img src="' + esc(x.src) + '" alt="" loading="lazy"></a>' + (x.caption ? '<figcaption>' + esc(x.caption) + '</figcaption>' : '') + '</figure>';
    }).join('') + '</div>';
  };

  /* ---------- хуулбар (нөөц файл) ---------- */
  function backupName() { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return 'urgiin-mod-' + SLUG + '-huulbar-' + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '.json'; }
  function exportBackup() {
    var out = JSON.parse(JSON.stringify(fam)); out.umBackup = { slug: SLUG, exportedAt: new Date().toISOString(), people: fam.people.length };
    var name = backupName(), b = new Blob([JSON.stringify(out)], { type: 'application/json' });
    var file = null; try { file = new File([b], name, { type: 'application/json' }); } catch (e) {}
    if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: name }).then(function () { toast('Хуулбар файл илгээгдлээ ✓'); }, function (e) { if (!e || e.name !== 'AbortError') dl(b, name); });
      return;
    }
    dl(b, name);
  }
  function dl(b, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    toast('Хуулбар файл татагдлаа: ' + name);
  }
  function openBackup() {
    var added = fam.people.filter(function (p) { return p.umAdded; }).length, photos = fam.people.filter(function (p) { return p.photo; }).length;
    $('#bkStats').textContent = 'Нийт ' + (BO ? fam.people.filter(function (p) { return !p.isCrossRef; }).length : fam.people.length) + ' хүн · Таны нэмсэн ' + added + ' хүн · Зурагтай ' + photos + ' хүн';
    var pr = $('#bkPresync');
    if (pr) { pr.hidden = true; window.UMStore.loadBackup(SLUG).then(function (b) { pr.hidden = !(b && b.data); }, function () {}); }
    openM('#backupModal');
  }
  if ($('#bkPresync')) $('#bkPresync').addEventListener('click', function () {
    window.UMStore.loadBackup(SLUG).then(function (b) {
      if (!b || !b.data) return;
      var out = JSON.parse(JSON.stringify(b.data)); out.umBackup = { slug: SLUG, exportedAt: new Date(b.at).toISOString(), people: out.people.length };
      dl(new Blob([JSON.stringify(out)], { type: 'application/json' }), 'urgiin-mod-' + SLUG + '-omnoh-v' + b.fromVersion + '.json');
    });
  });
  $('#bkExport').addEventListener('click', exportBackup);
  $('#bkImport').addEventListener('change', function () {
    var file = this.files && this.files[0]; this.value = ''; if (!file) return;
    file.text().then(function (t) {
      var d = JSON.parse(t); if (!d || !Array.isArray(d.people) || !d.people.length) throw 0;
      if (!confirm('Энэ файлаар одоогийн ургийн модыг солих уу? (Файл дотор ' + d.people.length + ' хүн байна)')) return;
      if (!byIdIn(d, d.root)) d.root = d.people[0].id;
      delete d.umBackup;
      return importFam(d).then(function () { closeM($('#backupModal')); changed('Хуулбар орж ирлээ ✓ (' + fam.people.length + ' хүн)'); });
    }).catch(function () { toast('Энэ файл ургийн модны хуулбар биш байна.'); });
  });
  $('#bkReset').addEventListener('click', function () { $('#resetBtn').click(); closeM($('#backupModal')); });
  function setEdit(on, quiet) { editing = on; document.body.classList.toggle('editing', on); $('#editBtn').innerHTML = on ? '✓ Дуусгах' : '✎ Засах'; if (on && !quiet) toast('Засах горим: хүн дээр дарж засна'); }
  $('#editBtn').addEventListener('click', function () { setEdit(!editing); });
  document.addEventListener('click', function (e) {
    var c = e.target.closest('#sheet [data-id]'); if (!c) return;
    if (editing) { curId = c.dataset.id; showBio(c.dataset.id); } else showBio(c.dataset.id);
  });
  $('#editLegend').addEventListener('click', function () { $('#lTitle').value = fam.legendTitle || ''; $('#lText').value = fam.legend || ''; openM('#legendModal'); });
  $('#lForm').addEventListener('submit', function (e) { e.preventDefault(); var fb = window.UMStore.captureFam(fam); fam.legendTitle = $('#lTitle').value.trim() || 'Овгийн домог, гарал уусал'; fam.legend = $('#lText').value; window.UMStore.trackFam(fam, fb); save(); closeM($('#legendModal')); changed('Домгийг хадгаллаа'); });
  $('#exportBtn').addEventListener('click', function () {
exportBackup();
  });
  $('#importFile').addEventListener('change', function () {
    var file = this.files && this.files[0]; this.value = ''; if (!file) return;
    file.text().then(function (t) {
      var d = JSON.parse(t); if (!d || !Array.isArray(d.people) || !d.people.length) throw 0;
      if (!byIdIn(d, d.root)) d.root = d.people[0].id;
      return importFam(d).then(function () { changed('Хуулбар орж ирлээ ✓'); });
    }).catch(function () { toast('Энэ файл ургийн модны файл биш байна.'); });
  });
  function importFam(d) {
    delete d.umBackup;
    return window.UMStore.prepare(SLUG, base, d, { noBackup: true, noSave: true }).then(function (m) { fam = m; window.UMApp.fam = fam; save(); });
  }
  function byIdIn(d, id) { return d.people.some(function (p) { return p.id === id; }); }
  $('#resetBtn').addEventListener('click', function () { if (!confirm('Таны оруулсан бүх өөрчлөлт устаж, анхны байдалдаа орох уу?')) return; window.UMStore.clear(SLUG); fam = window.UMStore.ensureBase(JSON.parse(JSON.stringify(base)), base); window.UMApp.fam = fam; changed('Анхны байдалд орлоо'); });

  /* ---------- татах (PNG / PDF) ---------- */
  function loadScript(src) { return new Promise(function (ok, bad) { if (document.querySelector('script[src="' + src + '"]')) return ok(); var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s); }); }
  function snap(el) {
    return loadScript('vendor/html2canvas.min.js').then(function () {
      return window.html2canvas(el, { backgroundColor: '#22140b', scale: 2, useCORS: true, logging: false,
        onclone: function (doc) { doc.documentElement.classList.add('exporting'); doc.body.classList.remove('editing'); } });
    });
  }
  function busy(t) { $('#dlStatus').textContent = t; }
  $('#dlBtn').addEventListener('click', function () { busy(''); openM('#dlModal'); });
  $('#dlPng').addEventListener('click', function () {
    busy('Бэлдэж байна…');
    document.documentElement.classList.add('exporting');
    snap($('#sheet')).then(function (c) {
      document.documentElement.classList.remove('exporting');
      var a = document.createElement('a'); a.download = 'urgiin-mod-' + SLUG + '.png'; a.href = c.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); busy('Зураг татагдлаа ✓');
    }).catch(function () { document.documentElement.classList.remove('exporting'); busy('Алдаа гарлаа. Дахин оролдоно уу.'); });
  });
  $('#dlPdf').addEventListener('click', function () {
    busy('PDF бэлдэж байна…');
    document.documentElement.classList.add('exporting');
    Promise.all([loadScript('vendor/jspdf.umd.min.js'), snap($('#treeArea'))]).then(function (r) {
      var c1 = r[1];
      return snap($('#legendArea')).then(function (c2) {
        document.documentElement.classList.remove('exporting');
        var pdf = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), W = 297, H = 210;
        [c1, c2].forEach(function (c, i) {
          if (i) pdf.addPage('a4', 'landscape');
          pdf.setFillColor(34, 20, 11); pdf.rect(0, 0, W, H, 'F');
          var m = 8, s = Math.min((W - 2 * m) / c.width, (H - 2 * m) / c.height), w = c.width * s, h = c.height * s;
          pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', (W - w) / 2, (H - h) / 2, w, h);
        });
        pdf.save('urgiin-mod-' + SLUG + '.pdf'); busy('PDF татагдлаа ✓');
      });
    }).catch(function () { document.documentElement.classList.remove('exporting'); busy('Алдаа гарлаа. Дахин оролдоно уу.'); });
  });

  /* ---------- гар утасны гар нээгдэхэд маягтын өндрийг харагдах хэсэгт тааруулах ---------- */
  if (window.visualViewport) {
    var vv = window.visualViewport;
    var syncVV = function () {
      document.documentElement.style.setProperty('--vvh', Math.round(vv.height) + 'px');
      document.documentElement.style.setProperty('--vvtop', Math.round(vv.offsetTop) + 'px');
    };
    vv.addEventListener('resize', syncVV); vv.addEventListener('scroll', syncVV); syncVV();
  }
  document.addEventListener('focusin', function (e) {
    var t = e.target; if (!t || !t.closest || !t.closest('.sheet-modal .panel')) return;
    if (!/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    setTimeout(function () { try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) {} }, 320);
  });

  /* ---------- эхлэл ---------- */
  setupIntro();
  fetch('families/' + SLUG + '.json?_=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    base = d;
    return window.UMStore.load(SLUG).then(function (saved) {
      return window.UMStore.prepare(SLUG, d, saved).then(function (m) {
      fam = m;
      if (SLUG === 'oyun' && fam !== d) { ['clan','kicker','title','introTitle','introSubtitle'].forEach(function (k) { if (d[k] != null) fam[k] = d[k]; }); }
      render();
      if (Q.get('edit') === '1') { setEdit(true); }
      if (Q.get('form')) { setEdit(true, true); openForm(Q.get('form') === 'new' ? null : Q.get('form'), 'child', fam.root); }
      if (Q.get('bio')) showBio(Q.get('bio'));
      if (location.hash === '#legend') setTimeout(function () { $('#legendArea').scrollIntoView(); }, 50);
      window.UMApp.fam = fam;
      window.UMApp.ready = true;
      document.dispatchEvent(new CustomEvent('um-ready', { detail: { fam: fam } }));
      });
    });
  }).catch(function (e) {
    console.error(e);
    $('#title').textContent = 'Ургийн мод олдсонгүй';
    if ($('#introTitle')) { $('#introTitle').textContent = 'Ургийн мод олдсонгүй'; $('#introSub').textContent = 'Холбоосоо шалгана уу'; }
  });
  window.UMApp = {
    ready: false, fam: null, slug: SLUG,
    whenReady: function (cb) { if (window.UMApp.ready) cb(fam); else document.addEventListener('um-ready', function () { cb(fam); }, { once: true }); },
    getFam: function () { return fam; },
    openBio: function (id) { showBio(id); },
    addPerson: function () { openForm(null, 'child', curId || fam.root); },
    addChild: function (id) { openForm(null, 'child', bloodOf(id)); },
    addSpouse: function (id) { openForm(null, 'spouse', bloodOf(id)); },
    edit: function (id) { openForm(id); },
    openBackup: function () { openBackup(); },
    bloodOf: bloodOf,
    genderOf: genderOf,
    genderBadge: genderBadge,
    silhouette: silhouette
  };
})();
