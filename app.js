/* Ургийн мод · Tuslah — нэг файлын загвар. Мэдээлэл: families/<slug>.json */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var Q = new URLSearchParams(location.search);
  var SLUG = (Q.get('f') || 'chinggis').replace(/[^a-z0-9_-]/gi, '') || 'chinggis';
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
  function avatar(p, cls) { return '<span class="avatar ' + (cls || '') + '">' + (p.photo ? '<img src="' + esc(p.photo) + '" alt="" loading="lazy">' : '<i>' + initials(p.name) + '</i>') + '</span>'; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(fam)); } catch (e) { toast('Хадгалах зай дүүрсэн байна. Зарим зургийг жижиг болгоно уу.'); } }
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
  function buildDoors() {
    ['L', 'R'].forEach(function (s) {
      var d = $('#door' + s + ' .door-in');
      d.innerHTML = doorSVG(s) + '<div class="med">' + medallionSVG().replace(/id="(mG|gG)"/g, 'id="$1' + s + '"').replace(/url\(#(mG|gG)\)/g, 'url(#$1' + s + ')') + '</div>';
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
    return '<button type="button" class="card ' + size + '" data-id="' + esc(p.id) + '">' + avatar(p) +
      '<span class="ct"><b class="nm">' + esc(p.name) + '</b>' + (p.years ? '<span class="yrs">' + esc(p.years) + '</span>' : '') + (p.role ? '<span class="role">' + esc(p.role) + '</span>' : '') + '</span><span class="pen" aria-hidden="true">✎</span></button>' + sp;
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
        a += '<li><button type="button" class="chip' + (p.id === root.id ? ' on' : '') + '" data-id="' + esc(p.id) + '"><span class="n">' + (i + 1) + '</span>' + (p.photo ? '<img src="' + esc(p.photo) + '" alt="">' : '') + esc(p.name) + '</button></li>';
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
    $('#secSib').innerHTML = sib.length ? '<div class="sibs"><span class="lbl">' + esc(L.siblings || 'Ах дүү') + ':</span>' + sib.map(function (p) { return '<button type="button" class="link" data-id="' + esc(p.id) + '">' + esc(p.name) + '</button>'; }).join('<i>·</i>') + '</div>' : '';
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
    $('#bioAv').innerHTML = p.photo ? '<img src="' + esc(p.photo) + '" alt="">' : '<i>' + initials(p.name) + '</i>';
    $('#bioName').textContent = p.name; $('#bioYears').textContent = p.years || ''; $('#bioRole').textContent = p.role || '';
    $('#bioText').textContent = p.bio || 'Намтар оруулаагүй байна.';
    var r = [], par = p.parent ? byId(p.parent) : null;
    if (par) r.push(['Эцэг / эх', [par]]);
    var sp = spouses(p.id); if (sp.length) r.push(['Эхнэр / нөхөр', sp]);
    var ks = fam.people.filter(function (k) { return k.parent === p.id && !k.spouse; }); if (ks.length) r.push(['Хүүхдүүд', ks]);
    $('#bioRels').innerHTML = r.map(function (x) { return '<p><span>' + x[0] + ':</span> ' + x[1].map(function (q) { return '<button type="button" class="link" data-go="' + esc(q.id) + '">' + esc(q.name) + '</button>'; }).join(', ') + '</p>'; }).join('');
    $('#bioAddParent').hidden = !!p.parent || !!p.spouse;
    openM('#bioModal');
  }
  $('#bioRels').addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) showBio(b.dataset.go); });

  /* ---------- засах ---------- */
  var formId = null, formPhoto = '';
  function fillLinks(sel) {
    var s = $('#fLink');
    s.innerHTML = fam.people.filter(function (p) { return p.id !== formId; }).map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name) + (p.years ? ' (' + esc(p.years) + ')' : '') + '</option>'; }).join('');
    if (sel) s.value = sel;
  }
  function setAv() { $('#fAv').innerHTML = formPhoto ? '<img src="' + esc(formPhoto) + '" alt="">' : '<i>' + initials($('#fName').value || '?') + '</i>'; $('#fPhotoDel').hidden = !formPhoto; }
  function openForm(id, rel, linkId) {
    formId = id || null; var p = id ? byId(id) : null;
    $('#formTitle').textContent = p ? 'Засах: ' + p.name : 'Шинэ хүн нэмэх';
    $('#fName').value = p ? p.name : ''; $('#fYears').value = p ? p.years || '' : ''; $('#fRole').value = p ? p.role || '' : ''; $('#fBio').value = p ? p.bio || '' : '';
    formPhoto = p ? p.photo || '' : '';
    if (p) { rel = p.spouse ? 'spouse' : 'child'; linkId = p.spouse || p.parent || ''; }
    $('#fRel').value = rel || 'child';
    var relSel = $('#fRel'); relSel.querySelector('[value=parent]').disabled = !!p; relSel.querySelector('[value=sibling]').disabled = !!p;
    fillLinks(linkId || (curId || fam.root));
    var noLink = p && !p.parent && !p.spouse;
    $('#fLink').closest('label').hidden = !!noLink; $('#fRel').closest('label').hidden = !!noLink;
    $('#fDel').hidden = !p || p.id === fam.root;
    setAv(); closeM($('#bioModal')); openM('#formModal');
    setTimeout(function () { if (!p) $('#fName').focus(); }, 250);
  }
  $('#fName').addEventListener('input', setAv);
  $('#fPhoto').addEventListener('change', function () {
    var file = this.files && this.files[0]; this.value = ''; if (!file) return;
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var M = 400, s = Math.min(1, M / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      formPhoto = c.toDataURL('image/jpeg', 0.82); URL.revokeObjectURL(url); setAv();
    };
    img.onerror = function () { toast('Зургийг уншиж чадсангүй.'); };
    img.src = url;
  });
  $('#fPhotoDel').addEventListener('click', function () { formPhoto = ''; setAv(); });
  $('#pForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#fName').value.trim(); if (!name) { $('#fName').focus(); return; }
    var rel = $('#fRel').value, link = $('#fLink').value, p = formId ? byId(formId) : null, isNew = !p;
    if (!p) { p = { id: newId() }; fam.people.push(p); }
    p.name = name; p.years = $('#fYears').value.trim(); p.role = $('#fRole').value.trim(); p.bio = $('#fBio').value.trim(); p.photo = formPhoto;
    if (!$('#fLink').closest('label').hidden && link) {
      var L = byId(link);
      delete p.parent; delete p.spouse;
      if (rel === 'child') p.parent = link;
      else if (rel === 'spouse') p.spouse = link;
      else if (rel === 'sibling') { if (L && L.parent) p.parent = L.parent; else { toast('Эцэг эхийг нь эхлээд нэмнэ үү.'); if (isNew) fam.people.pop(); return; } }
      else if (rel === 'parent' && L) { if (!L.parent && !L.spouse) L.parent = p.id; else if (L.parent) p.spouse = L.parent; else p.parent = L.spouse; }
    }
    save(); render(); closeM($('#formModal')); toast(isNew ? name + ' нэмэгдлээ' : 'Хадгаллаа');
  });
  $('#fDel').addEventListener('click', function () {
    var p = byId(formId); if (!p || p.id === fam.root) return;
    if (!confirm(p.name + '-г устгах уу?')) return;
    fam.people.forEach(function (q) { if (q.parent === p.id) { if (p.parent) q.parent = p.parent; else delete q.parent; } if (q.spouse === p.id) delete q.spouse; });
    // гол хүний өвөг байсан бол гинжийг тасалдуулахгүй
    fam.people = fam.people.filter(function (q) { return q !== p; });
    save(); render(); closeM($('#formModal')); toast('Устгалаа');
  });
  $('#bioEdit').addEventListener('click', function () { openForm(curId); });
  $('#bioToEdit').addEventListener('click', function () { setEdit(true); openForm(curId); });
  $('#bioAddChild').addEventListener('click', function () { openForm(null, 'child', curId); });
  $('#bioAddSpouse').addEventListener('click', function () { openForm(null, 'spouse', curId); });
  $('#bioAddParent').addEventListener('click', function () { openForm(null, 'parent', curId); });
  $('#addBtn').addEventListener('click', function () { curId = fam.root; openForm(null, 'child', fam.root); });
  function setEdit(on, quiet) { editing = on; document.body.classList.toggle('editing', on); $('#editBtn').innerHTML = on ? '✓ Дуусгах' : '✎ Засах'; if (on && !quiet) toast('Засах горим: хүн дээр дарж засна'); }
  $('#editBtn').addEventListener('click', function () { setEdit(!editing); });
  document.addEventListener('click', function (e) {
    var c = e.target.closest('#sheet [data-id]'); if (!c) return;
    if (editing) { curId = c.dataset.id; showBio(c.dataset.id); } else showBio(c.dataset.id);
  });
  $('#editLegend').addEventListener('click', function () { $('#lTitle').value = fam.legendTitle || ''; $('#lText').value = fam.legend || ''; openM('#legendModal'); });
  $('#lForm').addEventListener('submit', function (e) { e.preventDefault(); fam.legendTitle = $('#lTitle').value.trim() || 'Овгийн домог, гарал уусал'; fam.legend = $('#lText').value; save(); render(); closeM($('#legendModal')); toast('Домгийг хадгаллаа'); });
  $('#exportBtn').addEventListener('click', function () {
    var b = new Blob([JSON.stringify(fam, null, 1)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'urgiin-mod-' + SLUG + '.json'; document.body.appendChild(a); a.click(); a.remove();
    toast('JSON файл татагдлаа');
  });
  $('#importFile').addEventListener('change', function () {
    var file = this.files && this.files[0]; this.value = ''; if (!file) return;
    file.text().then(function (t) {
      var d = JSON.parse(t); if (!d || !Array.isArray(d.people) || !d.people.length) throw 0;
      if (!byIdIn(d, d.root)) d.root = d.people[0].id;
      fam = d; save(); render(); toast('Ургийн мод нээгдлээ');
    }).catch(function () { toast('Энэ файл ургийн модны файл биш байна.'); });
  });
  function byIdIn(d, id) { return d.people.some(function (p) { return p.id === id; }); }
  $('#resetBtn').addEventListener('click', function () { if (!confirm('Таны оруулсан бүх өөрчлөлт устаж, анхны байдалдаа орох уу?')) return; localStorage.removeItem(KEY); fam = JSON.parse(JSON.stringify(base)); render(); toast('Анхны байдалд орлоо'); });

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

  /* ---------- эхлэл ---------- */
  setupIntro();
  fetch('families/' + SLUG + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    base = d;
    var saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    fam = saved && Array.isArray(saved.people) ? saved : JSON.parse(JSON.stringify(d));
    render();
    if (Q.get('edit') === '1') { setEdit(true); }
    if (Q.get('form')) { setEdit(true, true); openForm(Q.get('form') === 'new' ? null : Q.get('form'), 'child', fam.root); }
    if (Q.get('bio')) showBio(Q.get('bio'));
    if (location.hash === '#legend') setTimeout(function () { $('#legendArea').scrollIntoView(); }, 50);
  }).catch(function () {
    $('#title').textContent = 'Ургийн мод олдсонгүй';
    if ($('#introTitle')) { $('#introTitle').textContent = 'Ургийн мод олдсонгүй'; $('#introSub').textContent = 'Холбоосоо шалгана уу'; }
  });
})();
