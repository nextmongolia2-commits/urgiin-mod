/* Sharaid-style royal emblem gate — reusable (introStyle: "sharaid-vip").
   Recreates the ?f=sharaid-ariunbold opening gate (royal navy alkhan-pattern wall, tall golden-framed
   double doors with archer line art, large golden emblem medallion that turns 360° and glows, then the
   doors open) with a swappable emblem, without touching the legacy intro code used by sharaid itself.
   Usage in families/<slug>.json:
     "introStyle": "sharaid-vip",
     "introEmblemImage": "art/emblems/khangarid.png",   (transparent PNG; falls back to introCrest)
     "introTitle": "...", "introSubtitle": "...", "introButtonText": "Нээх",
     "introScript": "ᠮᠣᠩᠭᠣᠯ ...", "introScriptTitle": "ᠤᠷᠤᠭ ᠤᠨ ᠮᠣᠳᠣ",
     "introEmblemWidth": 64   (optional, % of door width)
   Debug: ?t=0 closed, ?t=1100 mid-opening. */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var SLUG = (Q.get('f') || 'chinggis').replace(/[^a-z0-9_-]/gi, '') || 'chinggis';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FREEZE = Q.has('t') ? Math.max(0, parseFloat(Q.get('t')) || 0) : null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function eo(x) { return 1 - Math.pow(1 - x, 3); }
  function eio(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }

  // Same door art as the legacy gate, recoloured to the Sharaid royal navy.
  function doorSVG(id) {
    var W = 180, H = 460;
    var grain = '';
    for (var i = 0; i < 26; i++) { var x = 8 + i * 6.6 + (i % 3) * 1.3; grain += '<path d="M' + x + ' 0 Q' + (x + (i % 2 ? 3 : -3)) + ' ' + (H / 2) + ' ' + x + ' ' + H + '" stroke="#050d1f" stroke-opacity="' + (0.10 + (i % 4) * 0.04) + '" stroke-width="' + (0.6 + (i % 3) * 0.4) + '" fill="none"/>'; }
    var arch = 'M28 404V158Q28 84 94 62Q160 84 160 158V404Z';
    var arch2 = 'M35 397V160Q35 92 94 71Q153 92 153 160V397Z';
    return '<svg class="sg-door-art" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><defs>' +
      '<linearGradient id="sgw' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0b1a36"/><stop offset=".55" stop-color="#1d3a6b"/><stop offset="1" stop-color="#122750"/></linearGradient>' +
      '<linearGradient id="sgg' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d58f"/><stop offset=".5" stop-color="#cf9f4c"/><stop offset="1" stop-color="#a77a35"/></linearGradient>' +
      '<radialGradient id="sgk' + id + '" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff0c4"/><stop offset=".45" stop-color="#d9ad5c"/><stop offset="1" stop-color="#7a5524"/></radialGradient>' +
      '<pattern id="sgp' + id + '" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 14H16M12 14V2H4V10H8V6" fill="none" stroke="url(#sgg' + id + ')" stroke-width="1.25"/></pattern>' +
      '<linearGradient id="sgs' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".12" stop-color="#000" stop-opacity="0"/><stop offset=".9" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>' +
      '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#sgw' + id + ')"/>' + grain +
      '<rect width="' + W + '" height="' + H + '" fill="url(#sgs' + id + ')"/>' +
      '<rect x="6" y="6" width="' + (W - 6) + '" height="' + (H - 12) + '" fill="none" stroke="url(#sgg' + id + ')" stroke-width="1.6"/>' +
      '<rect x="10.5" y="10.5" width="' + (W - 10.5) + '" height="' + (H - 21) + '" fill="none" stroke="url(#sgg' + id + ')" stroke-width=".6"/>' +
      '<rect x="12" y="16" width="' + (W - 12) + '" height="17" fill="url(#sgp' + id + ')"/>' +
      '<path d="M12 37.5H' + W + 'M12 13.5H' + W + '" stroke="url(#sgg' + id + ')" stroke-width=".7"/>' +
      '<rect x="12" y="' + (H - 34) + '" width="' + (W - 12) + '" height="17" fill="url(#sgp' + id + ')"/>' +
      '<path d="M12 ' + (H - 37.5) + 'H' + W + 'M12 ' + (H - 13.5) + 'H' + W + '" stroke="url(#sgg' + id + ')" stroke-width=".7"/>' +
      '<path d="' + arch + '" fill="#0a1833" fill-opacity=".35" stroke="url(#sgg' + id + ')" stroke-width="1.5"/>' +
      '<path d="' + arch2 + '" fill="none" stroke="url(#sgg' + id + ')" stroke-width=".55"/>' +
      '<path d="M94 50l5 7-5 7-5-7z" fill="url(#sgg' + id + ')"/>' +
      '<circle cx="28" cy="404" r="2.2" fill="url(#sgg' + id + ')"/><circle cx="160" cy="404" r="2.2" fill="url(#sgg' + id + ')"/>' +
      '<g stroke="url(#sgg' + id + ')" fill="none" stroke-width=".9"><path d="M86 84q5 6 0 12q-5-6 0-12z" fill="url(#sgg' + id + ')"/><circle cx="86" cy="107" r="7"/><path d="M74 115a12 12 0 0 0 24 0"/>' +
      '<path d="M66 136H106M72 141H100" stroke-width=".6" stroke-linecap="round"/></g>' +
      '<image href="art/archer-gold.png" x="31" y="292" width="126" height="106" preserveAspectRatio="xMidYMid meet"/>' +
      '<circle cx="170" cy="312" r="4.6" fill="url(#sgk' + id + ')" stroke="#5a3d18" stroke-width=".6"/>' +
      '<circle cx="170" cy="312" r="7.5" fill="none" stroke="url(#sgg' + id + ')" stroke-width=".6"/>' +
      '</svg>';
  }

  function build(d) {
    if (document.getElementById('sgGate')) return;
    if (Q.get('intro') === '0') return;
    document.body.classList.add('um-sg');
    var emblem = d.introEmblemImage || d.introCrest || '';
    var g = document.createElement('div');
    g.id = 'sgGate'; g.className = 'sg-gate'; g.setAttribute('aria-label', 'Нүүр хаалга');
    var html = '<div class="sg-bg"></div>';
    html += '<div class="sg-stage" id="sgStage"><div class="sg-frame" id="sgFrame">';
    html += '<div class="sg-glow" id="sgGlow"></div>';
    html += '<div class="sg-door sg-left" id="sgDL">' + doorSVG('L') + '</div>';
    html += '<div class="sg-door sg-right" id="sgDR">' + doorSVG('R') + '</div>';
    html += '<div class="sg-flash" id="sgFlash"></div>';
    if (emblem) html += '<div class="sg-crest" id="sgCrest" aria-hidden="true"><img src="' + esc(emblem) + '" alt=""></div>';
    html += '</div></div>';
    if (d.introScript) {
      html += '<div class="sg-ms sg-ms-l" aria-hidden="true">' + esc(d.introScript) + '</div>';
      html += '<div class="sg-ms sg-ms-r" aria-hidden="true">' + esc(d.introScript) + '</div>';
    }
    html += '<div class="sg-text" id="sgText">';
    if (d.introScriptTitle) html += '<div class="sg-mstitle" aria-hidden="true">' + esc(d.introScriptTitle) + '</div>';
    if (d.introClan) html += '<div class="sg-clan">' + esc(d.introClan) + '</div>';
    html += '<h1>' + esc(d.introTitle || d.title || 'Ургийн мод') + '</h1>';
    if (d.introSubtitle) html += '<p class="sg-sub">' + esc(d.introSubtitle) + '</p>';
    if (d.introBadge) html += '<div class="sg-badge">' + esc(d.introBadge) + '</div>';
    html += '<button class="sg-btn" id="sgBtn" type="button">' + esc(d.introButtonText || 'Нээх') + ' <span aria-hidden="true">▶</span></button>';
    html += '</div>';
    html += '<button class="sg-skip" id="sgSkip" type="button">Алгасах</button>';
    g.innerHTML = html;
    document.body.appendChild(g);
    if (d.introEmblemWidth) g.querySelector('#sgCrest') && (g.querySelector('#sgCrest').style.width = Number(d.introEmblemWidth) + '%');

    var stage = g.querySelector('#sgStage'), dl = g.querySelector('#sgDL'), dr = g.querySelector('#sgDR'),
      glow = g.querySelector('#sgGlow'), flash = g.querySelector('#sgFlash'), crest = g.querySelector('#sgCrest'), text = g.querySelector('#sgText');
    var tLoad = performance.now(), tOpen = null, done = false, autoT = 0;
    // Fit: if the door + text block is taller than the viewport (short laptop/phone screens), scale it down
    // so the top of the door and the "open" button always stay fully visible.
    var fit = 1;
    function fitGate() {
      var st = g.querySelector('.sg-stage');
      st.style.transform = ''; text.style.transform = '';
      g.style.justifyContent = 'center';
      var fr = g.querySelector('.sg-frame').getBoundingClientRect();
      var tr = text.getBoundingClientRect();
      var cs = getComputedStyle(g);
      var padT = parseFloat(cs.paddingTop) || 0, padB = parseFloat(cs.paddingBottom) || 0;
      var gap = parseFloat(cs.rowGap) || 0;
      var mt = parseFloat(getComputedStyle(text).marginTop) || 0;
      var avail = g.clientHeight - padT - padB - 6;
      var need = fr.height + gap + mt + tr.height;
      fit = need > avail ? Math.max(0.5, avail / need) : 1;
      st.style.transformOrigin = '50% 0%';
      text.style.transformOrigin = '50% 0%';
      if (fit < 1) {
        g.style.justifyContent = 'flex-start';
        st.style.marginTop = Math.max(0, (avail - need * fit) / 2) + 'px';
        st.style.transform = 'scale(' + fit.toFixed(4) + ')';
        st.style.marginBottom = (-(1 - fit) * fr.height) + 'px';
        text.style.transform = 'scale(' + fit.toFixed(4) + ')';
      } else { st.style.marginTop = ''; st.style.marginBottom = ''; st.style.transformOrigin = '50% 50%'; }
    }
    fitGate();
    window.addEventListener('resize', fitGate);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitGate);
    var crestImg = g.querySelector('.sg-crest img');
    if (crestImg && !crestImg.complete) crestImg.addEventListener('load', fitGate);

    function paintIdle(idle) {
      var z = 1 + 0.05 * eio(clamp(idle / 3000));
      stage.style.transform = 'scale(' + (z * fit).toFixed(4) + ')';
    }
    function paint(t) {
      // Same timeline as the Sharaid gate: emblem turns 360° & glows 0–1500, doors open 700–2000, fade 1750–2600.
      var z = 1.05;
      if (crest) {
        var crot = SLUG === 'byambasuren-oyunnaran' ? 0 : eio(seg(t, 0, 1500)) * 360;
        var cpop = Math.sin(Math.PI * seg(t, 0, 1500)) * 0.06;
        crest.style.transform = 'translate(-50%,-50%) rotate(' + crot.toFixed(2) + 'deg) scale(' + (1 + cpop).toFixed(3) + ')';
        crest.style.filter = 'drop-shadow(0 0 ' + (10 + 26 * Math.sin(Math.PI * seg(t, 0, 1700))).toFixed(1) + 'px rgba(246,206,110,' + (0.35 + 0.5 * Math.sin(Math.PI * seg(t, 0, 1700))).toFixed(2) + '))';
        crest.style.opacity = (1 - seg(t, 1500, 2100)).toFixed(3);
      }
      var open = eo(seg(t, 700, 2000));
      var fl = Math.sin(Math.PI * seg(t, 450, 1050));
      stage.style.transform = 'scale(' + ((z + 0.07 * eo(seg(t, 700, 2300))) * fit).toFixed(4) + ')';
      dl.style.transform = 'translateX(' + (-104 * open).toFixed(2) + '%)';
      dr.style.transform = 'translateX(' + (104 * open).toFixed(2) + '%)';
      flash.style.opacity = fl.toFixed(3);
      flash.style.transform = 'translate(-50%,-50%) scale(' + (0.4 + 1.6 * seg(t, 450, 1050)).toFixed(3) + ')';
      glow.style.opacity = clamp(seg(t, 500, 1300)).toFixed(3);
      text.style.opacity = (1 - seg(t, 0, 450)).toFixed(3);
      var fade = seg(t, 1750, 2600);
      g.style.opacity = (1 - fade).toFixed(3);
      document.body.style.setProperty('--reveal', fade.toFixed(3));
      if (t >= 2600 && FREEZE == null) finish();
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
      document.body.classList.remove('um-sg');
      var sk = document.getElementById('skipBtn');
      if (sk && document.body.classList.contains('intro-on')) sk.click();
      else { document.body.classList.remove('intro-on'); document.body.style.setProperty('--reveal', 1); }
    }
    if (FREEZE != null) { if (FREEZE === 0) paintIdle(3000); else paint(FREEZE); return; }
    g.querySelector('#sgBtn').addEventListener('click', function (e) { e.stopPropagation(); open(); });
    g.querySelector('#sgSkip').addEventListener('click', function (e) { e.stopPropagation(); finish(); });
    g.addEventListener('click', function () { if (tOpen == null) open(); else finish(); });
    document.addEventListener('keydown', function k(e) { if (done) return document.removeEventListener('keydown', k); if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tOpen == null ? open() : finish(); } if (e.key === 'Escape') finish(); });
    autoT = setTimeout(open, 12000);
    if (REDUCED) paintIdle(3000); else requestAnimationFrame(loop);
  }

  fetch('families/' + SLUG + '.json?_=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d) return;
    var st = Q.get('introStyle') || d.introStyle;
    if (st === 'sharaid-vip') build(d);
  }).catch(function () {});
})();
