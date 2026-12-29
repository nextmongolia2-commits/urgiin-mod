(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var SLUG = (Q.get('f') || 'chinggis').replace(/[^a-z0-9_-]/gi, '') || 'chinggis';
  var BO = SLUG === 'byambasuren-oyunnaran';
  if (SLUG === 'sharaid-ariunbold') document.body.classList.add('um-wide-cards');
  var fam = null, byId = {}, kidsOf = {}, spouseOf = {};
  var dirGen = 'all', dirBranch = 'all', dirQuery = '';
  var zoom = 1.0;

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function shortName(s) {
    return String(s || '').split('\\')[0].trim();
  }

  // Хань хүний нэрийг бүтнээр нь харуулна. Монгол зураастай нэрийг (Ням-Осор, Бат-Эрдэнэ г.м.)
  // хэзээ ч '-' тэмдэгтээр таслахгүй; зөвхөн зайтай тусгаарлагч (' - ', ' — ') байвал ард хэсгийг авна.
  function shortSpouseName(s) {
    var x = shortName(s);
    var m = x.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (m && m[2].trim().length >= 3) return m[2].trim();
    return x;
  }

  function showToast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._umT);
    t._umT = setTimeout(function () { t.classList.remove('on'); }, 2400);
  }

  function mnGenitive(name) {
    var n = shortName(name);
    if (!n) return '';
    var lo = n.toLowerCase();
    var last = lo.slice(-1), last2 = lo.slice(-2);
    if (/[й]$/.test(last)) return n + 'н';
    if (/(аа|ээ|оо|өө|уу|үү|ий|ай|эй|ой|үй)$/.test(last2)) return n + 'гийн';
    if (SLUG === 'demo-tom' && /н$/.test(last)) return n + ((/[аоуяё]/.test(lo) && !/[эөүе]/.test(lo)) ? 'ы' : 'ий');
    if (/[иьжчшгк]$/.test(last)) return n + 'ийн';
    if (/[аоуяё]/.test(lo) && !/[эөүе]/.test(lo)) return n + 'ын';
    return n + 'ийн';
  }

  function childWord(p) {
    var b = (p.bio || '').toLowerCase();
    if (b.indexOf('эрэгтэй') >= 0) return 'хүү';
    if (b.indexOf('эмэгтэй') >= 0) return 'охин';
    return 'үр';
  }

  // Хүйс: app.js-ийн нэгдсэн танигчийг ашиглана (gender / sex / намтар), байхгүй бол саармаг.
  function gOf(p) {
    if (window.UMApp && window.UMApp.genderOf) return window.UMApp.genderOf(p);
    if (!p) return '';
    var g = String(p.gender || p.sex || '').toLowerCase();
    if (g === 'm' || g === 'f') return g;
    var b = (p.bio || '').toLowerCase();
    if (!p.gender && b.indexOf('эмэгтэй') >= 0) return 'f';
    if (!p.gender && b.indexOf('эрэгтэй') >= 0) return 'm';
    return '';
  }
  function gClass(p) { return 'g-' + (gOf(p) || 'u'); }
  function genderDot(p) {
    var g = gOf(p);
    if (!g) return '';
    var lab = g === 'm' ? 'Эрэгтэй' : 'Эмэгтэй';
    return '<span class="um-gbadge g-' + g + '" role="img" aria-label="' + lab + '" title="' + lab + '">' + (g === 'm' ? '♂' : '♀') + '</span>';
  }
  function silhouette(g) {
    if (window.UMApp && window.UMApp.silhouette) return window.UMApp.silhouette(g);
    return '';
  }
  var GLEGEND = '<div class="um-glegend" aria-label="Хүйсийн тэмдэглэгээ"><span class="um-glegend-t">Тэмдэглэгээ:</span>' +
    '<span class="um-glegend-i"><span class="um-gbadge g-m" aria-hidden="true">♂</span> Эрэгтэй</span>' +
    '<span class="um-glegend-i"><span class="um-gbadge g-f" aria-hidden="true">♀</span> Эмэгтэй</span>' +
    '<span class="um-glegend-i um-glegend-u"><span class="um-gbadge g-u" aria-hidden="true"></span> Хүйс нь оруулаагүй</span></div>';

  // Зурагтай бол зураг, зураггүй бол хүйсээр ялгаатай дүрс (avatar)
  function umAv(p, cls) {
    if (!p) return '';
    if (p.photo) return '<img class="um-av ' + (cls || '') + '" src="' + esc(p.photo) + '" alt="" loading="lazy">';
    return '<span class="um-av um-av-ph ' + gClass(p) + ' ' + (cls || '') + '" aria-hidden="true">' + silhouette(gOf(p)) + '</span>';
  }

  // Хайлтад уян хатан тааруулах: том/жижиг үсэг, зураас, зай, ё/е, й/и ялгааг үл тоомсорлоно
  function normQ(s) {
    return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/й/g, 'и').replace(/[\-–—.'’]/g, '').replace(/\s+/g, ' ').trim();
  }
  function matchQ(hay, q) {
    var h = normQ(hay), n = normQ(q);
    if (!n) return true;
    if (h.indexOf(n) >= 0) return true;
    var hc = h.replace(/ /g, ''), nc = n.replace(/ /g, '');
    if (nc && hc.indexOf(nc) >= 0) return true;
    return n.split(' ').every(function (t) { return h.indexOf(t) >= 0; });
  }

  function indexData(d) {
    fam = d;
    byId = {}; kidsOf = {}; spouseOf = {};
    (d.people || []).forEach(function (p) { byId[p.id] = p; });
    (d.people || []).forEach(function (p) {
      if (p.parent) (kidsOf[p.parent] = kidsOf[p.parent] || []).push(p);
      if (p.spouse) {
        (spouseOf[p.spouse] = spouseOf[p.spouse] || []).push(p);
        (spouseOf[p.id] = spouseOf[p.id] || []).push(byId[p.spouse]);
      }
    });
  }

  function bloodNode(id) {
    var p = byId[id];
    if (!p) return null;
    if (!p.parent && p.spouse && byId[p.spouse]) return byId[p.spouse];
    return p;
  }

  function ancestorsOf(id) {
    var b = bloodNode(id), chain = [], guard = 0;
    while (b && guard++ < 40) {
      chain.unshift(b);
      b = b.parent ? byId[b.parent] : null;
    }
    return chain;
  }


  function shownKids(id, recorded) { var p = byId[id]; return (BO && p && p.hideChildCount) ? null : recorded; }
  function kidBtnText(c, id, n) { var k = shownKids(id, n); if (k == null) return c ? '▸' : '▾'; return (c ? '▸ +' : '▾ ') + k + ' хүүхэд'; }
  function genOf(id) { return ancestorsOf(id).length || 1; }
  function topBranchId(id) { var c = ancestorsOf(id); return c.length >= 2 ? c[1].id : (c[0] ? c[0].id : ''); }

  function setPage(mode) {
    var isDir = (mode === 'dir');
    document.body.classList.toggle('um-dir-mode', isDir);
    var tTree = document.getElementById('umTabTree'), tDir = document.getElementById('umTabDir');
    if (tTree) tTree.classList.toggle('active', !isDir);
    if (tDir) tDir.classList.toggle('active', isDir);
    if (isDir) renderDirectory();
  }

  // ===== TRUE HORIZONTAL TOP-DOWN TREE RENDERER =====
  function buildTreeLi(p, depth) {
    var ks = kidsOf[p.id] || [];
    var sps = (spouseOf[p.id] || []).filter(Boolean);
    var isRoot = (depth === 1);
    var isCust = (p.id === 'p_1_1_1_8_5');
    // Default open Gen 1-2 (shows Gen 1 -> Gen 2 -> Gen 3 cleanly on initial load!)
    var defaultClosed = (depth >= (BO ? 4 : 3) && ks.length > 0);

    var coupleCls = 'um-couple' + (isRoot ? ' root-c' : '');
    var h = '<li data-bid="' + esc(p.id) + '" class="' + (defaultClosed ? 'closed' : '') + '">';
    h += '<div class="' + coupleCls + '" data-cid="' + esc(p.id) + '">';
    // Bloodline person card
    h += '<button type="button" class="um-pnode ' + gClass(p) + (isCust ? ' cust' : '') + '" data-pid="' + esc(p.id) + '">' +
      umAv(p) +
      '<span class="um-p-gen">' + (p.isHub ? (isRoot ? 'Хоёр салаа' : 'Салаа') : genOf(p.id) + '-р үе') + (isCust ? ' · ★' : '') + '</span>' +
      '<span class="um-p-nm">' + genderDot(p) + '<span class="um-p-nt">' + esc(shortName(p.name)) + '</span></span>' +
      (p.years ? '<span class="um-p-yr">' + esc(p.years) + '</span>' : '') +
    '</button>';
    // Side-by-side spouse(s) with ♥ connector
    sps.forEach(function (s) {
      h += '<span class="um-heart-bar" aria-hidden="true">♥</span>' +
        '<button type="button" class="um-pnode sp ' + gClass(s) + '" data-pid="' + esc(s.id) + '">' +
          umAv(s) +
          '<span class="um-p-gen">Хань</span>' +
          '<span class="um-p-nm">' + genderDot(s) + '<span class="um-p-nt">' + esc(shortSpouseName(s.name)) + '</span></span>' +
          (s.years ? '<span class="um-p-yr">' + esc(s.years) + '</span>' : '') +
        '</button>';
    });
    h += '</div>';

    if (ks.length) {
      h += '<button type="button" class="um-kbtn' + (defaultClosed ? ' closed' : '') + '" data-toggle="' + esc(p.id) + '" data-cnt="' + ks.length + '">' +
        kidBtnText(defaultClosed, p.id, ks.length) + '</button>';
      h += '<ul>' + ks.map(function (k) { return buildTreeLi(k, depth + 1); }).join('') + '</ul>';
    }
    h += '</li>';
    return h;
  }

  function renderHorizontalTree() {
    var stage = document.getElementById('umTreeStage');
    if (!stage || !fam) return;
    var root = byId[fam.root] || (fam.people || [])[0];
    // Walk up if root has ancestors in chinggis.json
    while (root && root.parent && byId[root.parent]) root = byId[root.parent];
    if (!root) return;
    var html = (BO ? '<div class="um-side-root um-main-label-wrap"><div class="um-side-label">ААВЫН ТАЛ · ХАН-ӨНДӨР ОВОГ</div></div>' : '') + '<ul class="um-ft">' + buildTreeLi(root, 1) + '</ul>';
    // Optional extra roots (e.g. maternal side) rendered as separate labelled trees below
    (fam.sideRoots || []).forEach(function (sr) {
      var r2 = byId[sr.id];
      if (!r2) return;
      html += '<div class="um-side-root"><div class="um-side-label">' + esc(sr.label || '') + '</div><ul class="um-ft um-ft-side">' + buildTreeLi(r2, 1) + '</ul></div>';
    });
    stage.innerHTML = html;
    if (fam.smallFamily) {
      var rk = kidsOf[root.id] || [];
      var leafy = rk.length > 2 && rk.every(function (k) { return !(kidsOf[k.id] || []).length && !(fam.people || []).some(function (q) { return q.spouse === k.id; }); });
      document.body.classList.toggle('um-small-grid', leafy);
    }
    setTimeout(initialView, 80);
  }

  function applyZoom(z) {
    zoom = Math.max(0.32, Math.min(1.6, z));
    var st = document.getElementById('umTreeStage');
    var pct = document.getElementById('umZpct');
    if (st) st.style.transform = 'scale(' + zoom.toFixed(2) + ')';
    if (pct) pct.textContent = Math.round(zoom * 100) + '%';
  }

  // Зөвхөн үндсэн модны өргөн (ээжийн талын тусдаа модыг оруулахгүй).
  function mainTreeWidth(ft) {
    return ft.scrollWidth || ft.offsetWidth || 0;
  }
  function scrollToMain(mode) {
    var vp = document.getElementById('umTreeVp');
    var ft = document.querySelector('#umTreeStage > .um-ft');
    if (!vp || !ft) return;
    var vr = vp.getBoundingClientRect();
    var target = ft;
    if (mode === 'root') {
      var rootCard = ft.querySelector('.um-couple') || ft.querySelector('.um-pnode');
      if (rootCard) target = rootCard;
    }
    var tr = target.getBoundingClientRect();
    vp.scrollLeft += (tr.left + tr.width / 2) - (vr.left + vr.width / 2);
    vp.scrollTop = 0;
  }
  function fitTree() {
    var vp = document.getElementById('umTreeVp');
    var ft = document.querySelector('#umTreeStage > .um-ft');
    if (!vp || !ft) return;
    applyZoom(1.0);
    var cw = mainTreeWidth(ft), vw = vp.clientWidth - 32;
    if (cw > vw && vw > 160) {
      var fitZ = Math.max(0.32, Math.min(1.0, vw / cw));
      applyZoom(fitZ);
    }
    setTimeout(function () { scrollToMain('tree'); }, 30);
  }
  // Эхний харагдац: үндсэн модыг багтаана; гар утсан дээр үндсэн язгуур картыг
  // голлуулж, уншихад эвтэйхэн хэмжээгээр (хамгийн багадаа 85%) эхлүүлнэ.
  function initialView() {
    var vp = document.getElementById('umTreeVp');
    var ft = document.querySelector('#umTreeStage > .um-ft');
    if (!vp || !ft) return;
    var mobile = window.matchMedia('(max-width: 520px)').matches;
    applyZoom(1.0);
    var cw = mainTreeWidth(ft), vw = vp.clientWidth - 32;
    var fitZ = (cw > vw && vw > 160) ? Math.max(0.32, Math.min(1.0, vw / cw)) : 1;
    if (fam && fam.smallFamily && mobile && document.body.classList.contains('um-small-grid')) {
      applyZoom(fitZ);
      setTimeout(function () { scrollToMain('tree'); }, 30);
    } else if (mobile || (BO && fitZ < 0.7)) {
      applyZoom(Math.max(fitZ, mobile ? 0.85 : 0.8));
      setTimeout(function () { scrollToMain('root'); }, 30);
    } else {
      applyZoom(fitZ);
      setTimeout(function () { scrollToMain('tree'); }, 30);
    }
  }

  function centerNode(id) {
    var vp = document.getElementById('umTreeVp');
    var el = document.querySelector('#umTreeStage [data-pid="' + CSS.escape(id) + '"]');
    if (!vp || !el) return;
    var vr = vp.getBoundingClientRect();
    var er = el.getBoundingClientRect();
    vp.scrollBy({
      left: (er.left + er.width / 2) - (vr.left + vr.width / 2),
      top: (er.top + er.height / 2) - (vr.top + vr.height / 2),
      behavior: 'smooth'
    });
  }

  function setAllDepth(maxOpenDepth) {
    document.querySelectorAll('#umTreeStage li[data-bid]').forEach(function (li) {
      var bid = li.getAttribute('data-bid');
      var btn = li.querySelector(':scope > .um-kbtn');
      if (!btn) return;
      var g = genOf(bid);
      var close = (maxOpenDepth > 0 && g >= maxOpenDepth);
      li.classList.toggle('closed', close);
      btn.classList.toggle('closed', close);
      btn.textContent = kidBtnText(close, bid, Number(btn.dataset.cnt));
    });
    setTimeout(BO ? initialView : fitTree, 50);
  }

  function expandPathTo(id) {
    var chain = ancestorsOf(id);
    chain.forEach(function (anc) {
      var li = document.querySelector('#umTreeStage li[data-bid="' + CSS.escape(anc.id) + '"]');
      if (li && li.classList.contains('closed')) {
        li.classList.remove('closed');
        var btn = li.querySelector(':scope > .um-kbtn');
        if (btn) {
          btn.classList.remove('closed');
          btn.textContent = kidBtnText(false, anc.id, Number(btn.dataset.cnt));
        }
      }
    });
  }

  function clearLit() {
    document.querySelectorAll('#umTreeStage .um-couple.lit, #umTreeStage .um-couple.target').forEach(function (el) {
      el.classList.remove('lit', 'target');
    });
  }

  function highlightLineage(id, scrollToTarget) {
    var p = byId[id];
    if (!p) return;
    if (document.body.classList.contains('um-dir-mode')) setPage('tree');
    expandPathTo(id);
    clearLit();
    var chain = ancestorsOf(id);
    chain.forEach(function (x) {
      var c = document.querySelector('#umTreeStage .um-couple[data-cid="' + CSS.escape(x.id) + '"]');
      if (c) c.classList.add('lit');
    });
    var b = bloodNode(id);
    if (b) {
      var tc = document.querySelector('#umTreeStage .um-couple[data-cid="' + CSS.escape(b.id) + '"]');
      if (tc) tc.classList.add('target');
    }
    document.querySelectorAll('#umTreeStage .um-pnode.found').forEach(function (el) { el.classList.remove('found'); });
    var pn = document.querySelector('#umTreeStage .um-pnode[data-pid="' + CSS.escape(id) + '"]');
    if (pn) { pn.classList.add('found'); setTimeout(function () { pn.classList.remove('found'); }, 4200); }
    if (scrollToTarget) {
      if (zoom < 0.78) applyZoom(0.92);
      setTimeout(function () { centerNode(id); }, 100);
    }
    var bar = document.getElementById('umLineageBar'), crumbs = document.getElementById('umCrumbs');
    if (bar && crumbs) {
      var h = chain.map(function (x, i) {
        var isLast = (x.id === id && p.id === x.id);
        return '<button type="button" class="um-crumb' + (isLast ? ' cur' : '') + '" data-jump="' + esc(x.id) + '">' + (i + 1) + '. ' + esc(shortName(x.name)) + '</button>';
      }).join('<span class="um-crumb-sep">›</span>');
      if (p.spouse && !p.parent) {
        h += '<span class="um-crumb-sep">♥</span><button type="button" class="um-crumb cur" data-jump="' + esc(p.id) + '">' + esc(shortName(p.name)) + '</button>';
      }
      crumbs.innerHTML = h;
      bar.dataset.pid = id;
      bar.classList.add('on');
    }
  }

  // Trigger native app.js bio modal cleanly by forwarding click to hidden original card
  function openBioFor(id) {
    var orig = document.querySelector('#secRoot .card[data-id="' + CSS.escape(id) + '"], #secKids .card[data-id="' + CSS.escape(id) + '"], #secAnc .card[data-id="' + CSS.escape(id) + '"], #secParents .card[data-id="' + CSS.escape(id) + '"], #secSib .card[data-id="' + CSS.escape(id) + '"]');
    if (orig) orig.click();
    else if (window.UMApp && byId[id]) window.UMApp.openBio(id);
  }

  // ===== PAGE 2: ГЭР БҮЛИЙН ЛАВЛАХ =====
  function renderDirectory() {
    var grid = document.getElementById('umDirGrid'), cntEl = document.getElementById('umDirCount');
    if (!grid) return;
    var households = (fam.people || []).filter(function (p) { return BO ? (!p.isHub && (!p.spouse || p.parent) && ((kidsOf[p.id] || []).length > 0 || (!p.isCrossRef && (spouseOf[p.id] || []).filter(Boolean).length > 0 && !p.spouse))) : (!p.isHub && (!p.spouse || p.parent) && (kidsOf[p.id] || []).length > 0); });
    var q = dirQuery.trim().toLowerCase();
    var filtered = households.filter(function (p) {
      var g = genOf(p.id);
      if (dirGen !== 'all' && String(g) !== String(dirGen)) return false;
      if (dirBranch !== 'all' && p.id !== fam.root && topBranchId(p.id) !== dirBranch) return false;
      if (q) {
        var ks = kidsOf[p.id] || [], sps = spouseOf[p.id] || [];
        var hay = [p.name, p.years, p.bio].concat(ks.map(function (k) { return k.name + ' ' + (k.years || ''); }), sps.map(function (s) { return s ? s.name : ''; })).join(' ');
        if (!matchQ(hay, q)) return false;
      }
      return true;
    });
    filtered.sort(function (a, b) { return genOf(a.id) - genOf(b.id); });
    if (cntEl) cntEl.textContent = filtered.length + ' өрх харагдаж байна';
    if (!filtered.length) {
      grid.innerHTML = '<div class="um-hh-card um-empty"><p>Тохирох өрх олдсонгүй. Нэрээ богиноор эсвэл өөрөөр бичиж үзнэ үү, эсвэл «Бүх үе»-г сонгоно уу.</p></div>';
      return;
    }
    grid.innerHTML = filtered.map(function (p) {
      var g = genOf(p.id), ks = kidsOf[p.id] || [], sps = (spouseOf[p.id] || []).filter(Boolean);
      var spText = sps.map(function (s) { return shortName(s.name) + (s.years ? ' (' + s.years + ')' : ''); }).join(', ');
      var chain = ancestorsOf(p.id);
      var pathStr = chain.length > 1 ? chain.slice(0, -1).map(function (x, i) {
        // baatarsukh: лавлахын «Удам:» мөрөнд 1-р үеийн өвгийг «Галт Гомбо» биш «Галт» гэж харуулна (хүний нэр, карт, био хэвээр).
        if (SLUG === 'baatarsukh' && i === 0 && x.id === fam.root && shortName(x.name) === 'Галт Гомбо') return 'Галт';
        return shortName(x.name);
      }).join(' › ') : 'Үндсэн өвөг';
      var kidsHtml = ks.map(function (k, idx) {
        var gkCnt = shownKids(k.id, (kidsOf[k.id] || []).length), has = gkCnt != null && gkCnt > 0, isCust = (k.id === 'p_1_1_1_8_5');
        return '<button type="button" class="um-kid-chip ' + gClass(k) + (has ? ' has-kids' : '') + '" data-dir-kid="' + esc(k.id) + '" data-has-hh="' + (has ? '1' : '0') + '">' +
          umAv(k, 'sm') + '<span>' + (BO ? '' : (idx + 1) + '. ') + (isCust ? '★ ' : '') + genderDot(k) + esc(shortName(k.name)) + '</span>' +
          (k.years ? '<span class="k-yr">' + esc(k.years) + '</span>' : '') +
          (has ? '<span class="k-cnt">' + gkCnt + ' хүүхэд</span>' : '') +
        '</button>';
      }).join('');
      return '<article class="um-hh-card" id="hh_' + esc(p.id) + '">' +
        '<div class="um-hh-top"><div>' +
          '<div class="um-hh-parent ' + gClass(p) + '" data-bio="' + esc(p.id) + '">' + umAv(p, 'md') + '<span>' + genderDot(p) + esc(shortName(p.name)) + (p.years ? '<span class="um-hh-yr">' + esc(p.years) + '</span>' : '') + '</span></div>' +
          sps.map(function (sp) { return '<div class="um-hh-spouse ' + gClass(sp) + '" data-bio="' + esc(sp.id) + '">♥ ' + umAv(sp, 'sm') + '<span>' + genderDot(sp) + esc(shortName(sp.name) + (sp.years ? ' (' + sp.years + ')' : '')) + '</span>'; }).map(function (x) { return x + '</div>'; }).join('') +
          '<div class="um-hh-path">Удам: ' + esc(pathStr) + '</div>' +
        '</div><span class="um-hh-gen">' + g + '-р үе</span></div>' +
        (BO && !ks.length ? '' : '<div class="um-hh-kids-lbl">Үр хүүхдүүд' + (shownKids(p.id, ks.length) == null ? '' : ' (' + ks.length + ')') + ':</div>' + '<div class="um-hh-kids">' + kidsHtml + '</div>') +
        '<div class="um-hh-foot"><button type="button" class="um-tree-jump" data-jump="' + esc(p.id) + '">🌳 Мод дээр харах →</button></div>' +
      '</article>';
    }).join('');
  }

  function computeRelationship(idA, idB) {
    var a = byId[idA], b = byId[idB];
    if (!a || !b) return null;
    if (idA === idB) return { badge: 'Нэг хүн', desc: shortName(a.name) + ' өөрөө байна.', lca: a, pathA: [a], pathB: [b] };
    if (a.spouse === idB || b.spouse === idA) return { badge: 'Гэр бүлийн хань', desc: shortName(a.name) + ' болон ' + shortName(b.name) + ' нь гэр бүлийн хань ижил юм.', lca: null, pathA: [a], pathB: [b] };
    var cA = ancestorsOf(idA), cB = ancestorsOf(idB), lca = null, idx = 0;
    if (BO) { var ownRef = function (q) { if (!q.spouse || q.parent) return null; var r = (fam.people || []).filter(function (x) { return x.isCrossRef && x.parent && x.name === q.name; })[0]; return r ? ancestorsOf(r.id) : null; }; cA = ownRef(a) || cA; cB = ownRef(b) || cB; }
    if (BO && cA[0] && cB[0] && cA[0].id !== cB[0].id) {
      // Two-sided tree: also follow the mother's side through cross-reference records.
      var alt = function (c) {
        var out = [c];
        c.forEach(function (n, i) {
          (spouseOf[n.id] || []).forEach(function (s) {
            if (!s || s.parent) return;
            (fam.people || []).forEach(function (r) { if (r.isCrossRef && r.name === s.name && r.parent) out.push(ancestorsOf(r.id).concat(c.slice(i + 1))); });
          });
        });
        return out;
      };
      var best = null;
      alt(cA).forEach(function (x) { alt(cB).forEach(function (y) {
        if (x[0].id !== y[0].id) return;
        var k = 0; while (k < x.length && k < y.length && x[k].id === y[k].id) k++;
        var dist = x.length + y.length - 2 * k;
        if (!best || dist < best.d) best = { x: x, y: y, d: dist };
      }); });
      if (best) { cA = best.x; cB = best.y; }
    }
    while (idx < cA.length && idx < cB.length && cA[idx].id === cB[idx].id) { lca = cA[idx]; idx++; }
    if (!lca) return { badge: 'Шууд холбоо олдсонгүй', desc: 'Энэ хоёр хүний дундын өвөг энэ бүртгэлд олдсонгүй.', lca: null, pathA: cA, pathB: cB };
    var dA = cA.length - idx, dB = cB.length - idx, badge = '', desc = '';
    if (dA === 0 || dB === 0) {
      var diff = Math.abs(dA - dB), elder = dA === 0 ? a : b, younger = dA === 0 ? b : a;
      var labels = { 1: 'Эцэг/эх ба хүүхэд', 2: 'Өвөө/эмээ ба ач/зээ', 3: 'Элэнц өвөг ба жич', 4: 'Хуланц өвөг ба гуч' };
      badge = labels[diff] || (diff + ' үеийн шууд удам');
      desc = shortName(elder.name) + ' нь ' + shortName(younger.name) + '-ийн ' + diff + ' үеийн дээд шууд өвөг юм.';
    } else if (dA === 1 && dB === 1) { badge = 'Төрсөн ах, эгч, дүү'; desc = shortName(a.name) + ' болон ' + shortName(b.name) + ' нь ' + shortName(lca.name) + '-ийн төрсөн хүүхдүүд юм.'; }
    else if (dA === 2 && dB === 2) { badge = 'Үеэл (2-р үеийн төрөл)'; desc = shortName(a.name) + ' болон ' + shortName(b.name) + ' нь ' + shortName(lca.name) + '-ийн ач/зээ буюу үеэлүүд юм.'; }
    else if (dA === 3 && dB === 3) { badge = 'Хаяал (3-р үеийн төрөл)'; desc = shortName(a.name) + ' болон ' + shortName(b.name) + ' нь ' + shortName(lca.name) + '-ийн жич буюу хаяалууд юм.'; }
    else { badge = 'Удмын садан (' + dA + ' ба ' + dB + ' үе)'; desc = 'Хамгийн ойрын дундын өвөг нь ' + shortName(lca.name) + ' (' + (lca.years || '1-р үе') + '). Түүнээс ' + shortName(a.name) + ' хүртэл ' + dA + ' үе, ' + shortName(b.name) + ' хүртэл ' + dB + ' үе байна.'; }
    return { badge: badge, desc: desc, lca: lca, pathA: cA.slice(idx - 1), pathB: cB.slice(idx - 1) };
  }

  function renderStats() {
    var people = fam.people || [];
    var isUniqueMode = fam.countMode === 'uniquePeople';
    var realPeople = people.filter(function (p) { return !p.isHub && !p.isCrossRef; });
    var blood = realPeople.filter(function (p) { return !p.spouse || p.parent; }), spouses = realPeople.filter(function (p) { return p.spouse && !p.parent; });
    var genCounts = {}, maxGen = 0, males = 0, females = 0, years = [];
    (isUniqueMode ? realPeople : blood).forEach(function (p) {
      var g = genOf(p.id); if (isUniqueMode && p.spouse && !p.parent) g = genOf(p.spouse);
      genCounts[g] = (genCounts[g] || 0) + 1; if (g > maxGen) maxGen = g;
      if (gOf(p) === 'm') males++;
      else if (gOf(p) === 'f') females++;
      var m = (p.years || '').match(/\d{4}/); if (m) years.push(+m[0]);
    });
    var yrRange = years.length ? (Math.min.apply(null, years) + '–' + Math.max.apply(null, years)) : '—';
    var maxGVal = Math.max.apply(null, Object.values(genCounts).concat([1]));
    var topParents = blood.map(function (p) { return { p: p, n: shownKids(p.id, (kidsOf[p.id] || []).length) }; }).filter(function (x) { return x.n != null && x.n > 0; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
    var root = byId[fam.root] || blood[0];
    function countSub(id) {
      var node = byId[id];
      var n = (node && !node.isHub && !node.isCrossRef) ? 1 : 0;
      if (isUniqueMode) {
        (spouseOf[id] || []).forEach(function (s) { if (s && !s.isHub && !s.isCrossRef) n++; });
      }
      (kidsOf[id] || []).forEach(function (k) { n += countSub(k.id); });
      return n;
    }
    var branches = (kidsOf[root.id] || []).map(function (k) { return { p: k, n: countSub(k.id) }; });
    var h = '<div class="um-kpi-grid">' +
      '<div class="um-kpi"><b>' + (isUniqueMode ? realPeople.length : blood.length) + '</b><span>' + (isUniqueMode ? 'Нийт гишүүн' : 'Удмын гишүүн') + '</span></div>' +
      '<div class="um-kpi"><b>' + spouses.length + '</b><span>Гэр бүлийн хань</span></div>' +
      '<div class="um-kpi"><b>' + ((fam.people || []).some(function (p) { return p.isHub; }) ? Object.keys(genCounts).filter(function (k) { return genCounts[k] > 0; }).length : maxGen) + ' үе</b><span>Нийт үе</span></div>' +
      '<div class="um-kpi"><b>' + esc(yrRange) + '</b><span>Оны хүрээ</span></div></div>' +
      '<div class="um-sec-h">Үеийн тархалт</div><div class="um-bars">';
    for (var g = ((fam.people || []).some(function (p) { return p.isHub; }) ? 2 : 1); g <= maxGen; g++) {
      var cnt = genCounts[g] || 0, pct = Math.max(4, Math.round((cnt / maxGVal) * 100));
      h += '<div class="um-bar-row"><span>' + g + '-р үе</span><div class="um-bar-track"><div class="um-bar-fill" style="width:' + pct + '%"></div></div><b>' + cnt + '</b></div>';
    }
    h += '</div>';
    if (males + females > 0) {
      var mp = Math.round((males / (males + females)) * 100);
      h += '<div class="um-sec-h">Хүйсийн харьцаа</div><div class="um-ratio"><div class="um-ratio-m" style="width:' + mp + '%"></div><div class="um-ratio-f" style="width:' + (100 - mp) + '%"></div></div>' +
        '<div class="um-ratio-lbl"><span><span class="um-gbadge g-m" aria-hidden="true">♂</span> Эрэгтэй: ' + males + ' (' + mp + '%)</span><span><span class="um-gbadge g-f" aria-hidden="true">♀</span> Эмэгтэй: ' + females + ' (' + (100 - mp) + '%)</span></div>';
    }
    if (branches.length > 1) {
      h += '<div class="um-sec-h">Үндсэн салбарууд (' + esc(shortName(root.name)) + ')</div><div class="um-top-list">';
      branches.forEach(function (b) { h += '<div class="um-top-item" data-jump="' + esc(b.p.id) + '"><span>' + esc(shortName(b.p.name)) + (b.p.years ? ' (' + esc(b.p.years) + ')' : '') + '</span><b>' + b.n + ' гишүүн →</b></div>'; });
      h += '</div>';
    }
    if (topParents.length) {
      h += '<div class="um-sec-h">Хамгийн олон хүүхэдтэй өрхүүд</div><div class="um-top-list">';
      topParents.forEach(function (x) { h += '<div class="um-top-item" data-jump="' + esc(x.p.id) + '"><span>' + esc(shortName(x.p.name)) + (x.p.years ? ' (' + esc(x.p.years) + ')' : '') + '</span><b>' + x.n + ' хүүхэд →</b></div>'; });
      h += '</div>';
    }
    document.getElementById('umStatsBody').innerHTML = h;
  }

  function injectUI() {
    var head = document.querySelector('#treeArea .head');
    if (!head || document.getElementById('umPageTabs')) return;
    document.body.classList.add('um-features');
    if (fam.smallFamily) document.body.classList.add('um-small-family');

    var allPeople = fam.people || [];
    var blood = allPeople.filter(function (p) { return !p.spouse || p.parent; });
    var displayCount = fam.countMode === 'uniquePeople'
      ? allPeople.filter(function (p) { return !p.isHub && !p.isCrossRef; }).length
      : blood.length;
    var maxGen = blood.reduce(function (m, p) { return Math.max(m, genOf(p.id)); }, 1);
    var hhCount = BO ? allPeople.filter(function (p) { return (!p.isHub && (!p.spouse || p.parent) && ((kidsOf[p.id] || []).length > 0 || (!p.isCrossRef && (spouseOf[p.id] || []).filter(Boolean).length > 0 && !p.spouse))); }).length : blood.filter(function (p) { return !p.isHub && (kidsOf[p.id] || []).length > 0; }).length;
    var root = byId[fam.root] || blood[0];
    var topBranches = root ? (kidsOf[root.id] || []) : [];

    var tabs = document.createElement('nav');
    tabs.id = 'umPageTabs'; tabs.className = 'um-tabs';
    tabs.innerHTML =
      '<button id="umTabTree" class="um-tab active" type="button">🌳 Ургийн мод <small>' + displayCount + ' хүн</small></button>' +
      '<button id="umTabDir" class="um-tab" type="button">📖 Гэр бүлийн лавлах <small>' + hhCount + ' өрх · Хэн хэний хүүхэд вэ?</small></button>';
    head.insertAdjacentElement('afterend', tabs);

    var tb = document.createElement('div');
    tb.id = 'umToolbar'; tb.className = 'um-toolbar';
    tb.innerHTML =
      '<div class="um-search-wrap">' +
        '<span class="um-search-ico">🔍</span>' +
        '<input id="umSearch" class="um-search" type="search" enterkeyhint="search" autocomplete="off" aria-label="Хүн хайх" placeholder="Нэрээр хайх…">' +
        '<button id="umSearchClear" class="um-search-clear" type="button" aria-label="Цэвэрлэх">×</button>' +
        '<div id="umResults" class="um-results"></div>' +
      '</div>' +
      '<button id="umExpAll" class="um-tbtn" type="button">📂 Бүгдийг дэлгэх</button>' +
      '<button id="umCol3" class="um-tbtn" type="button">📁 1–3 үе</button>' +
      '<button id="umRelBtn" class="um-tbtn" type="button">🔗 Холбоо олох</button>' +
      '<button id="umStatsBtn" class="um-tbtn" type="button">📊 Статистик</button>' +
      '<button id="umAddBtn" class="um-tbtn um-add-cta" type="button">＋ Хүн нэмэх</button>' +
      '<button id="umBackupBtn" class="um-tbtn um-bk-cta" type="button">💾 Хуулбар хадгалах / Оруулах</button>' +
      '<a id="umMapBtn" class="um-map-cta" href="map.html?f=' + encodeURIComponent(SLUG) + '">🗺️ Бүтэн дэлгэцээр харах (' + displayCount + ' хүн)</a>';
    tabs.insertAdjacentElement('afterend', tb);

    var lb = document.createElement('div');
    lb.id = 'umLineageBar'; lb.className = 'um-lineage-bar';
    lb.innerHTML = '<div class="um-crumbs" id="umCrumbs"></div><div class="um-lineage-acts"><button id="umCopyLink" class="um-tbtn" type="button">🔗 Холбоос хуулах</button><button id="umClearLit" class="um-tbtn" type="button" aria-label="Тэмдэглэгээг арилгах" title="Тэмдэглэгээг арилгах">×</button></div>';
    tb.insertAdjacentElement('afterend', lb);

    // Horizontal Top-Down Tree Viewport
    var tw = document.createElement('section');
    tw.id = 'umTreeWrap'; tw.className = 'um-tree-wrap';
    tw.innerHTML =
      '<div class="um-tree-bar">' + GLEGEND +
      '<div class="um-hud">' +
        '<button id="umZout" type="button" aria-label="Жижигрүүлэх" title="Жижигрүүлэх">−</button>' +
        '<span id="umZpct" class="um-zpct">100%</span>' +
        '<button id="umZin" type="button" aria-label="Томруулах" title="Томруулах">+</button>' +
        '<button id="umZfit" type="button" title="Модыг бүхэлд нь дэлгэцэд багтааж харуулна">⤢ Бүгдийг харах</button>' +
      '</div></div>' +
      (BO && (fam.treeNav || []).length ? '<div class="um-side-nav">' + fam.treeNav.map(function (n) { return '<button type="button" data-nav="' + esc(n.id) + '">' + esc(n.label) + '</button>'; }).join('') + '</div>' : '') +
      '<div id="umTreeVp" class="um-tree-vp"><div id="umTreeStage" class="um-tree-stage"></div></div>' +
      '<div class="um-tree-hint">Хуруугаараа чирж гүйлгэнэ · Хүүхдийн тоон дээр дарж дэлгэнэ · Хүн дээр дарж дэлгэрэнгүйг үзнэ</div>';
    lb.insertAdjacentElement('afterend', tw);
    tw.addEventListener('click', function (e) {
      var nb = e.target.closest('[data-nav]'); if (!nb) return;
      var vp2 = document.getElementById('umTreeVp'), el = document.querySelector('#umTreeStage [data-cid="' + CSS.escape(nb.getAttribute('data-nav')) + '"]');
      if (!el) return;
      var vr = vp2.getBoundingClientRect(), er = el.getBoundingClientRect();
      vp2.scrollTo({ left: vp2.scrollLeft + (er.left + er.width / 2) - (vr.left + vr.width / 2), top: vp2.scrollTop + er.top - vr.top - 110, behavior: 'smooth' });
      if (vr.top > window.innerHeight * 0.4) window.scrollTo({ top: window.scrollY + tw.getBoundingClientRect().top - 10, behavior: 'smooth' });
    });


    // Page 2: Directory
    var genPills = '<button type="button" class="um-pill on" data-dgen="all">Бүх үе</button>';
    var minGen = (fam.people || []).some(function (p) { return p.isHub; }) ? blood.filter(function (p) { return !p.isHub; }).reduce(function (m, p) { return Math.min(m, genOf(p.id)); }, maxGen) : 1;
    for (var g = minGen; g <= maxGen; g++) genPills += '<button type="button" class="um-pill" data-dgen="' + g + '">' + g + '-р үе</button>';
    var brPills = '';
    if (topBranches.length > 1 && !(fam.smallFamily && hhCount < 2)) {
      brPills = '<div class="um-pill-row"><span class="um-pill-lbl">Салбар:</span><button type="button" class="um-pill on" data-dbr="all">Бүгд</button>' +
        topBranches.map(function (b) { return '<button type="button" class="um-pill" data-dbr="' + esc(b.id) + '">' + esc(b.branchLabel || (mnGenitive(b.name) + ' салбар')) + '</button>'; }).join('') + '</div>';
    }
    var dir = document.createElement('section');
    dir.id = 'umDirPage';
    dir.innerHTML =
      '<div class="um-dir-intro"><h3>📖 Гэр бүлийн лавлах — Хэн хэний хүүхэд вэ?</h3>' +
      '<p>' + (BO ? 'Эцэг эх бүрийн дор тэдний бүртгэгдсэн үр хүүхдийг цэгцэллээ.' : 'Эцэг эх бүрийн дор тэдний бүх үр хүүхдийг дугаарлан цэгцэллээ.') + ' Хүүхдийн нэр дээр дарвал түүний өрх эсвэл ургийн мод руу шууд очно.</p>' +
      '<div class="um-dir-filters"><div class="um-pill-row"><span class="um-pill-lbl">Үе:</span>' + genPills + '</div>' + brPills +
      '<div class="um-dir-search-row"><input id="umDirSearch" class="um-search" type="search" autocomplete="off" aria-label="Лавлахаас хайх" placeholder="Эцэг эх эсвэл хүүхдийн нэр, оноор шүүх…"><span id="umDirCount" class="um-dir-count"></span></div>' + GLEGEND + '</div></div>' +
      '<div id="umDirGrid" class="um-dir-grid"></div>';
    tw.insertAdjacentElement('afterend', dir);

    // Modals
    var sm = document.createElement('div');
    sm.id = 'umStatsModal'; sm.className = 'um-modal'; sm.hidden = true;
    sm.innerHTML = '<div class="um-scrim" data-um-close></div><div class="um-panel" role="dialog" aria-modal="true"><button class="um-close" data-um-close type="button">×</button><h3>📊 Удмын статистик & Үеийн шинжилгээ</h3><p class="um-sub">Бүх үе, салбар болон хамгийн олон үр хүүхэдтэй өрхүүдийн нэгдсэн дүн</p><div id="umStatsBody"></div></div>';
    document.body.appendChild(sm);

    var rm = document.createElement('div');
    rm.id = 'umRelModal'; rm.className = 'um-modal'; rm.hidden = true;
    rm.innerHTML = '<div class="um-scrim" data-um-close></div><div class="um-panel" role="dialog" aria-modal="true"><button class="um-close" data-um-close type="button">×</button><h3>🔗 Ургийн холбоо ологч</h3><p class="um-sub">Хоёр хүнийг сонгоход хамгийн ойрын дундын өвөг болон удмын холбоог тооцно</p><div class="um-rel-inputs"><div class="um-rel-box"><label for="umRelA">1-р хүн</label><select id="umRelA"></select></div><div class="um-rel-box"><label for="umRelB">2-р хүн</label><select id="umRelB"></select></div></div><div id="umRelOut" class="um-rel-out"></div></div>';
    document.body.appendChild(rm);

    renderHorizontalTree();
    bindEvents();
  }

  function populateRelSelects() {
    var selA = document.getElementById('umRelA'), selB = document.getElementById('umRelB');
    if (!selA || !selB) return;
    var opts = (fam.people || []).filter(function (p) { return !(BO && p.isCrossRef); }).map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(shortName(p.name) + (p.years ? ' (' + p.years + ')' : '') + (p.role ? ' · ' + p.role : '')) + '</option>'; }).join('');
    selA.innerHTML = opts; selB.innerHTML = opts;
    if (byId['p_1_1_1_8_5'] && byId['p_1_1_1_2_1_1']) { selA.value = 'p_1_1_1_8_5'; selB.value = 'p_1_1_1_2_1_1'; }
    else if (fam.people.length > 2) { selA.value = fam.people[0].id; selB.value = fam.people[fam.people.length - 1].id; }
    updateRelView();
  }

  function updateRelView() {
    var selA = document.getElementById('umRelA'), selB = document.getElementById('umRelB'), out = document.getElementById('umRelOut');
    if (!selA || !selB || !out) return;
    var r = computeRelationship(selA.value, selB.value);
    if (!r) return;
    var h = '<div class="um-rel-badge">' + esc(r.badge) + '</div><p class="um-rel-desc">' + esc(r.desc) + '</p>';
    if (r.lca) {
      h += '<div class="um-rel-paths">' +
        '<div class="um-rel-col"><h5>1-р хүний зам</h5>' + r.pathA.map(function (x, i) { return '<div class="um-rel-step' + (i === 0 ? ' lca' : '') + '">' + (i === 0 ? '★ ' : '↳ ') + esc(shortName(x.name)) + (x.years ? ' (' + esc(x.years) + ')' : '') + '</div>'; }).join('') + '</div>' +
        '<div class="um-rel-col"><h5>2-р хүний зам</h5>' + r.pathB.map(function (x, i) { return '<div class="um-rel-step' + (i === 0 ? ' lca' : '') + '">' + (i === 0 ? '★ ' : '↳ ') + esc(shortName(x.name)) + (x.years ? ' (' + esc(x.years) + ')' : '') + '</div>'; }).join('') + '</div></div>';
    }
    out.innerHTML = h;
  }

  function bindEvents() {
    document.getElementById('umTabTree').addEventListener('click', function () { setPage('tree'); setTimeout(initialView, 60); });
    document.getElementById('umTabDir').addEventListener('click', function () { setPage('dir'); });
    document.getElementById('umExpAll').addEventListener('click', function () { setAllDepth(0); showToast('Бүх салбарыг дэлгэлээ ✓'); });
    document.getElementById('umCol3').addEventListener('click', function () { setAllDepth(3); showToast('1–3 үеийг харуулж байна ✓'); });
    document.getElementById('umZin').addEventListener('click', function () { applyZoom(zoom + 0.15); });
    document.getElementById('umZout').addEventListener('click', function () { applyZoom(zoom - 0.15); });
    document.getElementById('umZfit').addEventListener('click', fitTree);

    // Smooth mouse drag-to-pan on tree viewport
    var vp = document.getElementById('umTreeVp'), dragging = false, sx = 0, sy = 0, sl = 0, st = 0;
    vp.addEventListener('mousedown', function (e) {
      if (e.target.closest('button')) return;
      dragging = true; vp.classList.add('grabbing');
      sx = e.pageX; sy = e.pageY; sl = vp.scrollLeft; st = vp.scrollTop;
    });
    window.addEventListener('mousemove', function (e) {
      if (!dragging) return;
      vp.scrollLeft = sl - (e.pageX - sx);
      vp.scrollTop = st - (e.pageY - sy);
    });
    window.addEventListener('mouseup', function () { dragging = false; vp.classList.remove('grabbing'); });
    vp.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); applyZoom(zoom + (e.deltaY < 0 ? 0.1 : -0.1)); }
    }, { passive: false });

    // Tree interactions: expand/collapse child pills & clicking person cards
    document.getElementById('umTreeStage').addEventListener('click', function (e) {
      var tbtn = e.target.closest('.um-kbtn[data-toggle]');
      if (tbtn) {
        var li = tbtn.closest('li[data-bid]');
        if (li) {
          var isClosed = li.classList.toggle('closed');
          tbtn.classList.toggle('closed', isClosed);
          tbtn.textContent = kidBtnText(isClosed, tbtn.getAttribute('data-toggle'), Number(tbtn.dataset.cnt));
          if (!isClosed) setTimeout(function () { centerNode(tbtn.getAttribute('data-toggle')); }, 80);
        }
        return;
      }
      var pnode = e.target.closest('.um-pnode[data-pid]');
      if (pnode) {
        var pid = pnode.getAttribute('data-pid');
        highlightLineage(pid, false);
        openBioFor(pid);
      }
    });

    // Directory interactions
    document.getElementById('umDirPage').addEventListener('click', function (e) {
      var gp = e.target.closest('[data-dgen]');
      if (gp) { dirGen = gp.getAttribute('data-dgen'); document.querySelectorAll('[data-dgen]').forEach(function (x) { x.classList.toggle('on', x === gp); }); renderDirectory(); return; }
      var bp = e.target.closest('[data-dbr]');
      if (bp) { dirBranch = bp.getAttribute('data-dbr'); document.querySelectorAll('[data-dbr]').forEach(function (x) { x.classList.toggle('on', x === bp); }); renderDirectory(); return; }
      var kc = e.target.closest('[data-dir-kid]');
      if (kc) {
        var kidId = kc.getAttribute('data-dir-kid'), hasHh = kc.getAttribute('data-has-hh') === '1';
        if (hasHh) {
          var targetCard = document.getElementById('hh_' + kidId);
          if (!targetCard) {
            dirGen = 'all'; dirBranch = 'all'; dirQuery = '';
            document.getElementById('umDirSearch').value = '';
            document.querySelectorAll('[data-dgen]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-dgen') === 'all'); });
            document.querySelectorAll('[data-dbr]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-dbr') === 'all'); });
            renderDirectory();
            targetCard = document.getElementById('hh_' + kidId);
          }
          if (targetCard) { targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' }); targetCard.classList.add('flash'); setTimeout(function () { targetCard.classList.remove('flash'); }, 1800); }
        } else { openBioFor(kidId); }
        return;
      }
      var bioEl = e.target.closest('[data-bio]');
      if (bioEl) { openBioFor(bioEl.getAttribute('data-bio')); return; }
    });
    document.getElementById('umDirSearch').addEventListener('input', function (e) { dirQuery = e.target.value || ''; renderDirectory(); });

    // Search
    var inp = document.getElementById('umSearch'), clr = document.getElementById('umSearchClear'), res = document.getElementById('umResults');
    function doSearch() {
      var q = (inp.value || '').trim().toLowerCase();
      clr.classList.toggle('on', q.length > 0);
      if (!q) { res.classList.remove('open'); res.innerHTML = ''; return; }
      var all = (fam.people || []).filter(function (p) { return !p.isHub; });
      var matches = all.filter(function (p) { return matchQ(p.name || '', q) || matchQ(p.years || '', q); });
      if (!matches.length) matches = all.filter(function (p) { return matchQ(p.bio || '', q) || matchQ(p.role || '', q); });
      var total = matches.length;
      matches = matches.slice(0, 18);
      if (!matches.length) res.innerHTML = '<div class="um-res-item um-res-empty"><span class="um-res-sub">«' + esc(inp.value.trim()) + '» гэсэн нэр олдсонгүй.<br>Нэрийн эхний хэдэн үсгийг бичиж үзнэ үү.</span></div>';
      else res.innerHTML = '<div class="um-res-head">' + total + ' хүн олдлоо · нэр дээр дарж мод дээрээс олно</div>' + matches.map(function (p) {
        var pTag = (p.parent && byId[p.parent]) ? (mnGenitive(byId[p.parent].name) + ' ' + childWord(p)) : (p.role || '');
        return '<button type="button" class="um-res-item ' + gClass(p) + '" data-jump="' + esc(p.id) + '">' + umAv(p, 'sm') + '<div class="um-res-tx"><div class="um-res-nm">' + genderDot(p) + esc(shortName(p.name)) + '</div><div class="um-res-sub">' + esc(pTag) + '</div></div><span class="um-res-yr">' + esc(p.years || '') + '</span><span class="um-res-go" aria-hidden="true">›</span></button>';
      }).join('') + (total > matches.length ? '<div class="um-res-head">Эхний ' + matches.length + '-г харуулав. Илүү тодорхой бичвэл нарийсна.</div>' : '');
      res.classList.add('open');
    }
    inp.addEventListener('input', doSearch); inp.addEventListener('focus', doSearch);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var first = res.querySelector('.um-res-item[data-jump]');
        if (first) { e.preventDefault(); first.click(); inp.blur(); }
      } else if (e.key === 'Escape') { res.classList.remove('open'); }
    });
    clr.addEventListener('click', function () { inp.value = ''; doSearch(); inp.focus(); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.um-search-wrap')) res.classList.remove('open'); });

    document.addEventListener('click', function (e) {
      var j = e.target.closest('[data-jump]');
      if (!j) return;
      res.classList.remove('open');
      document.getElementById('umStatsModal').hidden = true;
      highlightLineage(j.getAttribute('data-jump'), true);
      var tw0 = document.getElementById('umTreeWrap');
      if (tw0 && j.closest('#umResults')) setTimeout(function () { tw0.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
    });

    document.getElementById('umClearLit').addEventListener('click', function () { clearLit(); document.getElementById('umLineageBar').classList.remove('on'); });
    document.getElementById('umCopyLink').addEventListener('click', function () {
      var pid = document.getElementById('umLineageBar').dataset.pid;
      var url = location.origin + location.pathname + '?f=' + encodeURIComponent(SLUG) + '&p=' + encodeURIComponent(pid);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { showToast('Шууд холбоос хуулагдлаа ✓'); });
      else showToast(url);
    });

    document.getElementById('umAddBtn').addEventListener('click', function () { if (window.UMApp) window.UMApp.addPerson(); });
    document.getElementById('umBackupBtn').addEventListener('click', function () { if (window.UMApp) window.UMApp.openBackup(); });
    document.getElementById('umStatsBtn').addEventListener('click', function () { renderStats(); document.getElementById('umStatsModal').hidden = false; });
    document.getElementById('umRelBtn').addEventListener('click', function () { populateRelSelects(); document.getElementById('umRelModal').hidden = false; });
    document.getElementById('umRelA').addEventListener('change', updateRelView);
    document.getElementById('umRelB').addEventListener('change', updateRelView);
    document.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-um-close')) { var m = e.target.closest('.um-modal'); if (m) m.hidden = true; }
    });
  }

  function bootFeatures(d) {
      indexData(d);
      injectUI();
      var deepP = Q.get('p'), tabQ = Q.get('tab'), openQ = Q.get('open');
      if (openQ === '1') { var sk0 = document.getElementById('skipBtn'); if (sk0 && document.body.classList.contains('intro-on')) sk0.click(); }
      if (deepP && byId[deepP]) {
        var sk = document.getElementById('skipBtn');
        if (sk && document.body.classList.contains('intro-on')) sk.click();
        setTimeout(function () { highlightLineage(deepP, true); }, 550);
      } else if (tabQ === 'dir') {
        var sk2 = document.getElementById('skipBtn');
        if (sk2 && document.body.classList.contains('intro-on')) sk2.click();
        setPage('dir');
      }
  }
  function refreshFromApp(d) {
    if (!d || !document.getElementById('umPageTabs')) return;
    indexData(d);
    var blood = (fam.people || []).filter(function (p) { return !p.spouse || p.parent; });
    var hh = BO ? fam.people.filter(function (p) { return (!p.isHub && (!p.spouse || p.parent) && ((kidsOf[p.id] || []).length > 0 || (!p.isCrossRef && (spouseOf[p.id] || []).filter(Boolean).length > 0 && !p.spouse))); }).length : blood.filter(function (p) { return (kidsOf[p.id] || []).length > 0; }).length;
    var shownN = BO ? fam.people.filter(function (p) { return !p.isHub && !p.isCrossRef; }).length : blood.length;
    var t1 = document.querySelector('#umTabTree small'), t2 = document.querySelector('#umTabDir small'), mb = document.getElementById('umMapBtn');
    if (t1) t1.textContent = shownN + ' хүн';
    if (t2) t2.textContent = hh + ' өрх · Хэн хэний хүүхэд вэ?';
    if (mb) mb.textContent = '🗺️ Бүтэн дэлгэцээр харах (' + shownN + ' хүн)';
    var openIds = [];
    document.querySelectorAll('#umTreeStage li[data-bid]').forEach(function (li) { if (!li.classList.contains('closed') && li.querySelector(':scope > .um-kbtn')) openIds.push(li.getAttribute('data-bid')); });
    var hadTree = document.querySelectorAll('#umTreeStage li[data-bid]').length > 0;
    renderHorizontalTree();
    if (hadTree) {
      document.querySelectorAll('#umTreeStage li[data-bid]').forEach(function (li) {
        var bid = li.getAttribute('data-bid'), btn = li.querySelector(':scope > .um-kbtn');
        if (!btn) return;
        var open = openIds.indexOf(bid) >= 0;
        li.classList.toggle('closed', !open); btn.classList.toggle('closed', !open);
        btn.textContent = kidBtnText(!open, bid, Number(btn.dataset.cnt));
      });
    }
    renderDirectory();
  }
  document.addEventListener('um-data-changed', function (e) { refreshFromApp(e.detail && e.detail.fam); });
  if (window.UMApp && window.UMApp.whenReady) window.UMApp.whenReady(function (d) { try { bootFeatures(d); } catch (e) { console.error('features.js boot err:', e); } });
  else fetch('families/' + SLUG + '.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(bootFeatures).catch(function (e) { console.error('features.js boot err:', e); });
})();

/* ---------- Хөрөг тайрах (portrait cropper) · Ганболд ахын санал, 2026-12-20 ----------
   Зураг сонгоход (#fPhoto маягт, #bioPhotoFile намтар) бүтэн зургийг шууд оруулахын оронд
   дугуй хөргийн цонхонд чирж/томруулж тааруулаад «Тайраад хадгалах» дарахад 400×400 JPEG болгож хадгална.
   Бүх гэр бүлд адилхан ажиллана. Гадаад сан ашиглаагүй. */
(function () {
  'use strict';
  var OUT = 400, QUALITY = 0.85, MAX_ZOOM = 4;
  var overlay = null, st = null, bypass = false;

  // Тайрсан зургийг app.js-ийн хуучин автомат шахалт (320px, голлосон тайралт) дахин өөрчлөхгүй байхаар дамжуулна.
  if (window.UMStore && window.UMStore.compressImage && !window.UMStore.__umCropWrapped) {
    var origCompress = window.UMStore.compressImage;
    window.UMStore.compressImage = function (file, max, q) {
      if (file && file.__umCropped) return Promise.resolve(file.__umCropped);
      return origCompress.call(window.UMStore, file, max, q);
    };
    window.UMStore.__umCropWrapped = true;
  }

  function toastMsg(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t.__umCropT); t.__umCropT = setTimeout(function () { t.classList.remove('on'); }, 3200);
  }

  function build() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.className = 'um-crop'; overlay.id = 'umCropper'; overlay.hidden = true;
    overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-labelledby', 'umCropTitle');
    overlay.innerHTML =
      '<div class="um-crop-scrim"></div>' +
      '<div class="um-crop-panel">' +
        '<h3 id="umCropTitle">Хөргийг тааруулах</h3>' +
        '<p class="um-crop-hint">Зургийг хуруугаараа чирж нүүрийг нь дугуй дотор голлуулаарай. Хоёр хуруугаар эсвэл доорх гулсуураар томруулж болно.</p>' +
        '<div class="um-crop-stage" id="umCropStage"><canvas id="umCropCanvas"></canvas>' +
          '<div class="um-crop-loading" id="umCropLoading">Зургийг уншиж байна…</div></div>' +
        '<div class="um-crop-zoom">' +
          '<button type="button" class="um-crop-zbtn" id="umCropZOut" aria-label="Жижигрүүлэх">−</button>' +
          '<label class="um-crop-zlabel" for="umCropRange">Томруулах</label>' +
          '<input type="range" id="umCropRange" min="1" max="' + MAX_ZOOM + '" step="0.01" value="1" aria-label="Томруулах">' +
          '<button type="button" class="um-crop-zbtn" id="umCropZIn" aria-label="Томруулах">+</button>' +
        '</div>' +
        '<div class="um-crop-actions">' +
          '<button type="button" class="um-crop-btn um-crop-cancel" id="umCropCancel">Цуцлах</button>' +
          '<button type="button" class="um-crop-btn um-crop-save" id="umCropSave">Тайраад хадгалах</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    var stage = overlay.querySelector('#umCropStage');
    var range = overlay.querySelector('#umCropRange');
    range.addEventListener('input', function () { if (st && st.img) setZoom(parseFloat(range.value), null); });
    overlay.querySelector('#umCropZIn').addEventListener('click', function () { if (st && st.img) setZoom(st.zoom * 1.2, null); });
    overlay.querySelector('#umCropZOut').addEventListener('click', function () { if (st && st.img) setZoom(st.zoom / 1.2, null); });
    overlay.querySelector('#umCropCancel').addEventListener('click', close);
    overlay.querySelector('.um-crop-scrim').addEventListener('click', close);
    overlay.querySelector('#umCropSave').addEventListener('click', saveCrop);
    document.addEventListener('keydown', function (e) { if (overlay && !overlay.hidden && e.key === 'Escape') { e.stopPropagation(); close(); } }, true);
    window.addEventListener('resize', function () { if (st && !overlay.hidden) { layout(); } });

    var ptrs = {};
    stage.addEventListener('pointerdown', function (e) {
      if (!st || !st.img) return;
      e.preventDefault();
      try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      st.pinch = pinchInfo(ptrs);
    });
    stage.addEventListener('pointermove', function (e) {
      if (!st || !st.img || !ptrs[e.pointerId]) return;
      e.preventDefault();
      var prev = ptrs[e.pointerId];
      var ids = Object.keys(ptrs);
      if (ids.length >= 2) {
        ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
        var now = pinchInfo(ptrs);
        if (st.pinch && now) {
          var rect = stage.getBoundingClientRect();
          var anchor = { x: now.cx - rect.left, y: now.cy - rect.top };
          var oldC = { x: st.pinch.cx - rect.left, y: st.pinch.cy - rect.top };
          // хоёр хурууны дундаж цэгийн хөдөлгөөнөөр чирэх
          st.ox += anchor.x - oldC.x; st.oy += anchor.y - oldC.y;
          if (st.pinch.d > 0) setZoom(st.zoom * (now.d / st.pinch.d), anchor); else clamp();
          st.pinch = now;
        }
      } else {
        st.ox += e.clientX - prev.x; st.oy += e.clientY - prev.y;
        ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
        clamp();
      }
      draw();
    });
    function up(e) { delete ptrs[e.pointerId]; if (st) st.pinch = pinchInfo(ptrs); }
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('lostpointercapture', up);
    stage.addEventListener('wheel', function (e) {
      if (!st || !st.img) return;
      e.preventDefault();
      var rect = stage.getBoundingClientRect();
      setZoom(st.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), { x: e.clientX - rect.left, y: e.clientY - rect.top });
    }, { passive: false });
    st = st || null;
    overlay.__clearPtrs = function () { ptrs = {}; };
  }

  function pinchInfo(ptrs) {
    var ids = Object.keys(ptrs); if (ids.length < 2) return null;
    var a = ptrs[ids[0]], b = ptrs[ids[1]];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
  }

  function layout() {
    var stage = overlay.querySelector('#umCropStage'), cv = overlay.querySelector('#umCropCanvas');
    var S = stage.clientWidth; if (!S) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.round(S * dpr); cv.height = Math.round(S * dpr);
    var oldS = st.S;
    st.S = S; st.dpr = dpr;
    if (st.img) {
      if (oldS && oldS !== S) { var k = S / oldS; st.ox *= k; st.oy *= k; }
      st.base = S / Math.min(st.img.width, st.img.height);
      if (!oldS) center();
      clamp();
    }
    draw();
  }
  function center() { st.zoom = 1; var s = st.base; st.ox = (st.S - st.img.width * s) / 2; st.oy = (st.S - st.img.height * s) / 2; }
  function scale() { return st.base * st.zoom; }
  function clamp() {
    var s = scale(), w = st.img.width * s, h = st.img.height * s;
    st.ox = Math.min(0, Math.max(st.S - w, st.ox));
    st.oy = Math.min(0, Math.max(st.S - h, st.oy));
  }
  function setZoom(z, anchor) {
    z = Math.max(1, Math.min(MAX_ZOOM, z));
    var a = anchor || { x: st.S / 2, y: st.S / 2 };
    var s0 = scale(); st.zoom = z; var s1 = scale();
    st.ox = a.x - (a.x - st.ox) * (s1 / s0);
    st.oy = a.y - (a.y - st.oy) * (s1 / s0);
    clamp();
    overlay.querySelector('#umCropRange').value = String(z);
    draw();
  }
  function draw() {
    var cv = overlay.querySelector('#umCropCanvas'), ctx = cv.getContext('2d');
    var dpr = st.dpr || 1, S = st.S;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = '#0b1424'; ctx.fillRect(0, 0, S, S);
    if (!st.img) return;
    var s = scale();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(st.img, st.ox, st.oy, st.img.width * s, st.img.height * s);
    // дугуйн гадна талыг бараан болгох
    var r = S / 2 - 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, S, S); ctx.arc(S / 2, S / 2, r, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(5, 10, 20, 0.68)'; ctx.fill('evenodd');
    ctx.restore();
    ctx.beginPath(); ctx.arc(S / 2, S / 2, r, 0, Math.PI * 2);
    ctx.lineWidth = 3; ctx.strokeStyle = '#E7BE6A'; ctx.stroke();
    ctx.beginPath(); ctx.arc(S / 2, S / 2, r - 4, 0, Math.PI * 2);
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.stroke();
  }

  function loadImage(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(file); }).catch(function () { return loadViaImg(file); });
    }
    return loadViaImg(file);
  }
  function loadViaImg(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); res(img); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('decode')); };
      img.src = url;
    }).then(function (img) {
      // маш том зургийг санах ойд хөнгөн болгох
      var w = img.naturalWidth, h = img.naturalHeight, m = Math.max(w, h);
      if (m > 2400) { var k = 2400 / m, c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c; }
      return img;
    });
  }

  function open(file, input) {
    build();
    st = { img: null, input: input, zoom: 1, ox: 0, oy: 0, S: 0, base: 1, pinch: null };
    overlay.__clearPtrs();
    overlay.hidden = false;
    document.documentElement.classList.add('um-crop-open');
    overlay.querySelector('#umCropLoading').hidden = false;
    overlay.querySelector('#umCropSave').disabled = true;
    overlay.querySelector('#umCropRange').value = '1';
    requestAnimationFrame(function () { overlay.classList.add('on'); layout(); });
    var my = st;
    loadImage(file).then(function (img) {
      if (st !== my) return;
      // хэт том bitmap-ийг багасгах
      var w = img.width, h = img.height, m = Math.max(w, h);
      if (m > 2400 && img.close) { var k = 2400 / m, c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); img.close(); img = c; }
      st.img = img; st.S = 0;
      overlay.querySelector('#umCropLoading').hidden = true;
      overlay.querySelector('#umCropSave').disabled = false;
      layout(); center(); clamp(); draw();
      overlay.querySelector('#umCropRange').value = '1';
    }).catch(function () {
      close();
      toastMsg('Зургийг уншиж чадсангүй. Өөр зураг сонгоно уу.');
    });
  }
  function close() {
    if (!overlay) return;
    overlay.classList.remove('on'); overlay.hidden = true;
    document.documentElement.classList.remove('um-crop-open');
    if (st && st.img && st.img.close) { try { st.img.close(); } catch (e) {} }
    st = null;
  }

  function saveCrop() {
    if (!st || !st.img) return;
    var s = scale();
    var sx = -st.ox / s, sy = -st.oy / s, side = st.S / s;
    var c = document.createElement('canvas'); c.width = OUT; c.height = OUT;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, OUT, OUT);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(st.img, sx, sy, side, side, 0, 0, OUT, OUT);
    var d = c.toDataURL('image/jpeg', QUALITY);
    var input = st.input;
    close();
    deliver(input, d);
  }

  function deliver(input, dataUrl) {
    var ok = false;
    try {
      var bin = atob(dataUrl.split(',')[1]), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      var f = new File([arr], 'khurug.jpg', { type: 'image/jpeg' });
      f.__umCropped = dataUrl;
      var dt = new DataTransfer();
      dt.items.add(f);
      input.files = dt.files;
      bypass = true;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      bypass = false;
      ok = input.files.length === 0 || true;
    } catch (e) { bypass = false; ok = false; }
    if (!ok) toastMsg('Зургийг хадгалж чадсангүй. Дахин оролдоно уу.');
  }

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'INPUT' || t.type !== 'file') return;
    if (t.id !== 'fPhoto' && t.id !== 'bioPhotoFile') return;
    if (bypass) return;
    var file = t.files && t.files[0];
    if (!file) return;
    if (file.type && file.type.indexOf('image/') !== 0 && !/\.(jpe?g|png|webp|gif|heic|heif|bmp)$/i.test(file.name || '')) return;
    e.stopImmediatePropagation();
    e.stopPropagation();
    try { t.value = ''; } catch (x) {}
    open(file, t);
  }, true);

  window.UMCropper = { open: open, close: close, isOpen: function () { return !!overlay && !overlay.hidden; } };
})();

/* ---------- Зургийн цомог (зөвхөн families/<slug>.json дотор "photoAlbum": true үед) ----------
   Бүх зургийг (person.photo + person.gallery) «Гэр бүлийн лавлах»-ын өрхөөр бүлэглэж, үеэр нь эрэмбэлж харуулна.
   Тугийг хадгалсан хуулбараас биш, серверийн JSON-оос уншина (dataVersion өөрчлөхгүй). */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var SLUG = (Q.get('f') || 'chinggis').replace(/[^a-z0-9_-]/gi, '') || 'chinggis';
  var enabled = false, built = false;

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function shortName(s) { return String(s || '').split('\\')[0].trim(); }

  function index(fam) {
    var byId = {}, kidsOf = {}, spousesOf = {};
    (fam.people || []).forEach(function (p) { if (p && p.id != null) byId[p.id] = p; });
    (fam.people || []).forEach(function (p) {
      if (!p) return;
      if (p.parent && byId[p.parent]) (kidsOf[p.parent] = kidsOf[p.parent] || []).push(p);
      if (p.spouse && byId[p.spouse]) {
        (spousesOf[p.spouse] = spousesOf[p.spouse] || []).push(p);
        (spousesOf[p.id] = spousesOf[p.id] || []).push(byId[p.spouse]);
      }
    });
    function blood(p) { return (p && !p.parent && p.spouse && byId[p.spouse]) ? byId[p.spouse] : p; }
    function genOf(p) {
      var b = blood(p), n = 0, guard = 0;
      while (b && guard++ < 40) { n++; b = b.parent ? byId[b.parent] : null; }
      return n || 1;
    }
    return { byId: byId, kidsOf: kidsOf, spousesOf: spousesOf, blood: blood, genOf: genOf };
  }

  function isHead(ix, p) { return p && !p.isHub && (!p.spouse || p.parent) && (ix.kidsOf[p.id] || []).length > 0; }

  // Хүн аль өрхийн гишүүн бэ: өөрөө хүүхэдтэй бол өөрийн өрх, эс бөгөөс эцэг эхийнх нь өрх.
  function householdOf(ix, p) {
    var b = ix.blood(p);
    if (!b) return null;
    if (isHead(ix, b)) return b;
    if (b.parent && ix.byId[b.parent] && !ix.byId[b.parent].isHub) return ix.byId[b.parent];
    return b;
  }

  function hhTitle(ix, h) {
    var sps = (ix.spousesOf[h.id] || []).filter(Boolean).map(function (s) { return shortName(s.name); });
    var n = shortName(h.name);
    if (!sps.length) return n + '-ийн гэр бүл';
    return n + ', ' + sps.join(', ') + ' нарын гэр бүл';
  }

  function branchOf(ix, fam, p) {
    var b = ix.blood(p), guard = 0, chain = [];
    while (b && guard++ < 40) { chain.unshift(b); b = b.parent ? ix.byId[b.parent] : null; }
    var top = chain.length >= 2 && chain[0] && chain[0].isHub ? chain[1] : null;
    if (!top) return '';
    var lab = top.branchLabel || '';
    var m = lab.match(/^(.*?)(тал)/);
    return m ? (m[1] + m[2]) : lab;
  }

  function collect(fam) {
    var ix = index(fam);
    var occ = [];
    (fam.people || []).forEach(function (p, pi) {
      if (!p) return;
      if (p.photo) occ.push({ p: p, pi: pi, src: String(p.photo), caption: '', order: 0 });
      if (Array.isArray(p.gallery)) p.gallery.forEach(function (g, gi) {
        if (!g) return;
        var src = typeof g === 'string' ? g : g.src;
        if (src) occ.push({ p: p, pi: pi, src: String(src), caption: (typeof g === 'object' && g.caption) || '', order: gi + 1 });
      });
    });
    // Нэг зургийг нэг л удаа: эхлээд үндсэн бүртгэлтэй (isCrossRef биш) хүнийхийг авна.
    occ.sort(function (a, b) { return ((a.p.isCrossRef ? 1 : 0) - (b.p.isCrossRef ? 1 : 0)) || (a.pi - b.pi) || (a.order - b.order); });
    var seen = {}, photos = [];
    occ.forEach(function (o) {
      var key = o.src.trim();
      if (seen[key]) { if (!seen[key].caption && o.caption) seen[key].caption = o.caption; return; }
      seen[key] = o; photos.push(o);
    });
    var groups = {}, list = [];
    photos.forEach(function (o) {
      var h = householdOf(ix, o.p);
      var key = h ? h.id : '_other';
      if (!groups[key]) {
        groups[key] = { key: key, h: h, gen: h ? ix.genOf(h) : 99, branch: h ? branchOf(ix, fam, h) : '', items: [] };
        list.push(groups[key]);
      }
      var b = ix.blood(o.p);
      var rank = (h && b && b.id === h.id) ? 0 : ((o.p.spouse && !o.p.parent && h && o.p.spouse === h.id) ? 1 : 2);
      o.rank = rank;
      groups[key].items.push(o);
    });
    list.forEach(function (g) {
      g.items.sort(function (a, b) { return (a.rank - b.rank) || (ix.genOf(a.p) - ix.genOf(b.p)) || (a.pi - b.pi) || (a.order - b.order); });
    });
    var order = (fam.people || []).map(function (p) { return p && p.id; });
    // Салаагаар нь тусад нь (эхлээд Өргөмөл тал, дараа нь Төрсөн тал), салаан дотроо үеэр нь.
    var branchOrder = [];
    list.forEach(function (g) { if (g.branch && branchOrder.indexOf(g.branch) < 0) branchOrder.push(g.branch); });
    var rootKids = (fam.people || []).filter(function (p) { return p && p.parent === fam.root; });
    var rootBranchNames = rootKids.map(function (k) { var lab = k.branchLabel || ''; var m = lab.match(/^(.*?)(тал)/); return m ? m[1] + m[2] : lab; }).filter(Boolean);
    if (rootBranchNames.length > 1) branchOrder = rootBranchNames.filter(function (b) { return branchOrder.indexOf(b) >= 0; }).concat(branchOrder.filter(function (b) { return rootBranchNames.indexOf(b) < 0; }));
    function bIdx(g) { var i = branchOrder.indexOf(g.branch); return i < 0 ? 99 : i; }
    list.sort(function (a, b) { return (bIdx(a) - bIdx(b)) || (a.gen - b.gen) || (order.indexOf(a.key) - order.indexOf(b.key)); });
    return { groups: list, total: photos.length, ix: ix };
  }

  function renderAlbum() {
    var body = document.getElementById('umAlbumBody'), cnt = document.getElementById('umAlbumCount');
    var fam = window.UMApp && window.UMApp.getFam && window.UMApp.getFam();
    if (!body || !fam) return;
    var res = collect(fam);
    if (cnt) cnt.textContent = res.total + ' зураг · ' + res.groups.length + ' гэр бүл';
    var badge = document.querySelector('#umAlbumBtn small');
    if (badge) badge.textContent = res.total + ' зураг · Гэр бүлээрээ нэг дор';
    if (!res.total) { body.innerHTML = '<p class="um-album-empty">Одоогоор зураг алга. Хүн дээр дарж «📷 Зураг нэмэх» товчоор зураг оруулбал энд харагдана.</p>'; return; }
    var lastBranch = null;
    body.innerHTML = res.groups.map(function (g) {
      var h = '';
      if (g.branch && g.branch !== lastBranch) { h += '<div class="um-album-branch">' + esc(g.branch) + '</div>'; }
      lastBranch = g.branch || lastBranch;
      var title = g.h ? hhTitle(res.ix, g.h) : 'Бусад зураг';
      h += '<section class="um-album-group">' +
        '<div class="um-album-gh"><h4>' + esc(title) + '</h4><span class="um-album-gmeta">' + (g.h && g.gen < 90 ? g.gen + '-р үе · ' : '') + g.items.length + ' зураг</span></div>' +
        '<div class="um-album-grid">' + g.items.map(function (o) {
          return '<figure class="um-album-item"><button type="button" class="um-album-thumb" data-album-src="' + esc(o.src) + '" data-album-name="' + esc(shortName(o.p.name)) + '" data-album-cap="' + esc(o.caption) + '" aria-label="' + esc(shortName(o.p.name)) + ' — томруулж харах">' +
            '<img src="' + esc(o.src) + '" alt="' + esc(shortName(o.p.name)) + '" loading="lazy"></button>' +
            '<figcaption><b>' + esc(shortName(o.p.name)) + '</b>' + (o.caption ? '<span>' + esc(o.caption) + '</span>' : '') + '</figcaption></figure>';
        }).join('') + '</div></section>';
      return h;
    }).join('');
  }

  function setMode(mode) {
    var album = mode === 'album';
    document.body.classList.toggle('um-album-mode', album);
    var btn = document.getElementById('umAlbumBtn');
    if (btn) btn.classList.toggle('active', album);
    if (album) {
      document.body.classList.remove('um-dir-mode');
      var tTree = document.getElementById('umTabTree'), tDir = document.getElementById('umTabDir');
      if (tTree) tTree.classList.remove('active');
      if (tDir) tDir.classList.remove('active');
      renderAlbum();
      var pg = document.getElementById('umAlbumPage');
      if (pg) setTimeout(function () { try { pg.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {} }, 30);
    }
  }

  function openLightbox(src, name, cap) {
    var lb = document.getElementById('umAlbumLightbox');
    if (!lb) return;
    lb.querySelector('img').src = src;
    lb.querySelector('img').alt = name || '';
    lb.querySelector('.um-album-lb-name').textContent = name || '';
    lb.querySelector('.um-album-lb-cap').textContent = cap || '';
    lb.hidden = false;
    document.body.classList.add('um-album-lb-open');
  }
  function closeLightbox() {
    var lb = document.getElementById('umAlbumLightbox');
    if (lb) lb.hidden = true;
    document.body.classList.remove('um-album-lb-open');
  }

  function build() {
    if (built) return;
    var tabs = document.getElementById('umPageTabs');
    if (!tabs) return;
    built = true;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'umAlbumBtn'; btn.className = 'um-album-entry';
    btn.innerHTML = '<span class="um-album-entry-ico" aria-hidden="true">📷</span><span class="um-album-entry-t">Зургийн цомог</span><small></small><span class="um-album-entry-go" aria-hidden="true">›</span>';
    tabs.insertAdjacentElement('afterend', btn);

    var pg = document.createElement('section');
    pg.id = 'umAlbumPage';
    pg.innerHTML = '<div class="um-album-intro"><h3>📷 Зургийн цомог</h3><p>Гэр бүлийн бүх зургийг өрх бүрээр нь нэг дор цуглууллаа. Зураг дээр дарвал томорч харагдана.</p><div class="um-album-bar"><span id="umAlbumCount" class="um-album-count"></span><button type="button" class="um-album-back" id="umAlbumBack">🌳 Ургийн мод руу буцах</button></div></div><div id="umAlbumBody"></div>';
    var dir = document.getElementById('umDirPage');
    (dir || tabs).insertAdjacentElement('afterend', pg);

    var lb = document.createElement('div');
    lb.id = 'umAlbumLightbox'; lb.className = 'um-album-lb'; lb.hidden = true;
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Томруулсан зураг');
    lb.innerHTML = '<button type="button" class="um-album-lb-close" aria-label="Хаах">× Хаах</button><img alt=""><div class="um-album-lb-txt"><b class="um-album-lb-name"></b><span class="um-album-lb-cap"></span></div>';
    document.body.appendChild(lb);

    btn.addEventListener('click', function () { setMode('album'); });
    document.getElementById('umAlbumBack').addEventListener('click', function () {
      setMode('tree');
      var t = document.getElementById('umTabTree'); if (t) t.click();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    ['umTabTree', 'umTabDir'].forEach(function (id) {
      var t = document.getElementById(id);
      if (t) t.addEventListener('click', function () { setMode('tree'); }, true);
    });
    pg.addEventListener('click', function (e) {
      var t = e.target.closest('[data-album-src]');
      if (t) openLightbox(t.getAttribute('data-album-src'), t.getAttribute('data-album-name'), t.getAttribute('data-album-cap'));
    });
    lb.addEventListener('click', function () { closeLightbox(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLightbox(); });
    document.addEventListener('um-data-changed', function () {
      if (document.body.classList.contains('um-album-mode')) renderAlbum(); else renderAlbum();
    });
    renderAlbum();
    if (Q.get('tab') === 'album') {
      var sk = document.getElementById('skipBtn');
      if (sk && document.body.classList.contains('intro-on')) sk.click();
      setMode('album');
    }
  }

  function start() {
    fetch('families/' + SLUG + '.json?_=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || d.photoAlbum !== true) return;
      enabled = true;
      document.body.classList.add('um-has-album');
      if (document.getElementById('umPageTabs')) build();
      else {
        var tries = 0, iv = setInterval(function () {
          if (document.getElementById('umPageTabs')) { clearInterval(iv); build(); }
          else if (++tries > 100) clearInterval(iv);
        }, 100);
      }
    }).catch(function () {});
  }
  if (window.UMApp && window.UMApp.whenReady) window.UMApp.whenReady(start); else start();
  window.UMAlbum = { collect: function () { var f = window.UMApp && window.UMApp.getFam(); return f ? collect(f) : null; }, enabled: function () { return enabled; } };
})();
