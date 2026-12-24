(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var SLUG = (Q.get('f') || 'chinggis').replace(/[^a-z0-9_-]/gi, '') || 'chinggis';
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

  function genderDot(p) {
    var b = (p.bio || '').toLowerCase();
    if (p.gender === 'f' || (!p.gender && b.indexOf('эмэгтэй') >= 0)) return '<span class="um-dot-f">●</span>';
    return '<span class="um-dot-m">■</span>';
  }

  function umAv(p, cls) {
    if (!p || !p.photo) return '';
    return '<img class="um-av ' + (cls || '') + '" src="' + esc(p.photo) + '" alt="" loading="lazy">';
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
    var defaultClosed = (depth >= 3 && ks.length > 0);

    var coupleCls = 'um-couple' + (isRoot ? ' root-c' : '');
    var h = '<li data-bid="' + esc(p.id) + '" class="' + (defaultClosed ? 'closed' : '') + '">';
    h += '<div class="' + coupleCls + '" data-cid="' + esc(p.id) + '">';
    // Bloodline person card
    h += '<button type="button" class="um-pnode' + (isCust ? ' cust' : '') + '" data-pid="' + esc(p.id) + '">' +
      umAv(p) +
      '<span class="um-p-gen">' + depth + '-р үе' + (isCust ? ' · ★' : '') + '</span>' +
      '<span class="um-p-nm">' + (isRoot ? '' : genderDot(p)) + esc(shortName(p.name)) + '</span>' +
      (p.years ? '<span class="um-p-yr">' + esc(p.years) + '</span>' : '') +
    '</button>';
    // Side-by-side spouse(s) with ♥ connector
    sps.forEach(function (s) {
      h += '<span class="um-heart-bar" aria-hidden="true">♥</span>' +
        '<button type="button" class="um-pnode sp" data-pid="' + esc(s.id) + '">' +
          umAv(s) +
          '<span class="um-p-gen">Хань</span>' +
          '<span class="um-p-nm">' + esc(shortSpouseName(s.name)) + '</span>' +
          (s.years ? '<span class="um-p-yr">' + esc(s.years) + '</span>' : '') +
        '</button>';
    });
    h += '</div>';

    if (ks.length) {
      h += '<button type="button" class="um-kbtn' + (defaultClosed ? ' closed' : '') + '" data-toggle="' + esc(p.id) + '" data-cnt="' + ks.length + '">' +
        (defaultClosed ? '▸ +' : '▾ ') + ks.length + ' хүүхэд</button>';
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
    var html = '<ul class="um-ft">' + buildTreeLi(root, 1) + '</ul>';
    // Optional extra roots (e.g. maternal side) rendered as separate labelled trees below
    (fam.sideRoots || []).forEach(function (sr) {
      var r2 = byId[sr.id];
      if (!r2) return;
      html += '<div class="um-side-root"><div class="um-side-label">' + esc(sr.label || '') + '</div><ul class="um-ft um-ft-side">' + buildTreeLi(r2, 1) + '</ul></div>';
    });
    stage.innerHTML = html;
    setTimeout(fitTree, 80);
  }

  function applyZoom(z) {
    zoom = Math.max(0.32, Math.min(1.6, z));
    var st = document.getElementById('umTreeStage');
    var pct = document.getElementById('umZpct');
    if (st) st.style.transform = 'scale(' + zoom.toFixed(2) + ')';
    if (pct) pct.textContent = Math.round(zoom * 100) + '%';
  }

  function fitTree() {
    var vp = document.getElementById('umTreeVp');
    var ft = document.querySelector('#umTreeStage > .um-ft');
    if (!vp || !ft) return;
    applyZoom(1.0);
    var cw = ft.scrollWidth, vw = vp.clientWidth - 48;
    if (cw > vw && vw > 200) {
      var fitZ = Math.max(0.45, Math.min(1.0, vw / cw));
      applyZoom(fitZ);
    }
    // Center horizontally
    setTimeout(function () {
      vp.scrollLeft = Math.max(0, (vp.scrollWidth - vp.clientWidth) / 2);
      vp.scrollTop = 0;
    }, 30);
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
      btn.textContent = (close ? '▸ +' : '▾ ') + btn.dataset.cnt + ' хүүхэд';
    });
    setTimeout(fitTree, 50);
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
          btn.textContent = '▾ ' + btn.dataset.cnt + ' хүүхэд';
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
    var households = (fam.people || []).filter(function (p) { return !p.isHub && (!p.spouse || p.parent) && (kidsOf[p.id] || []).length > 0; });
    var q = dirQuery.trim().toLowerCase();
    var filtered = households.filter(function (p) {
      var g = genOf(p.id);
      if (dirGen !== 'all' && String(g) !== String(dirGen)) return false;
      if (dirBranch !== 'all' && p.id !== fam.root && topBranchId(p.id) !== dirBranch) return false;
      if (q) {
        var ks = kidsOf[p.id] || [], sps = spouseOf[p.id] || [];
        var hay = [p.name, p.years, p.bio].concat(ks.map(function (k) { return k.name + ' ' + (k.years || ''); }), sps.map(function (s) { return s ? s.name : ''; })).join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    filtered.sort(function (a, b) { return genOf(a.id) - genOf(b.id); });
    if (cntEl) cntEl.textContent = filtered.length + ' өрх харагдаж байна';
    if (!filtered.length) {
      grid.innerHTML = '<div class="um-hh-card"><p style="color:#CBB286">Шүүлтэд тохирох өрх олдсонгүй.</p></div>';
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
        var gkCnt = (kidsOf[k.id] || []).length, has = gkCnt > 0, isCust = (k.id === 'p_1_1_1_8_5');
        return '<button type="button" class="um-kid-chip' + (has ? ' has-kids' : '') + '" data-dir-kid="' + esc(k.id) + '" data-has-hh="' + (has ? '1' : '0') + '">' +
          umAv(k, 'sm') + '<span>' + (idx + 1) + '. ' + (isCust ? '★ ' : '') + esc(shortName(k.name)) + '</span>' +
          (k.years ? '<span class="k-yr">' + esc(k.years) + '</span>' : '') +
          (has ? '<span class="k-cnt">' + gkCnt + ' хүүхэд</span>' : '') +
        '</button>';
      }).join('');
      return '<article class="um-hh-card" id="hh_' + esc(p.id) + '">' +
        '<div class="um-hh-top"><div>' +
          '<div class="um-hh-parent" data-bio="' + esc(p.id) + '">' + umAv(p, 'md') + '<span>' + esc(shortName(p.name)) + (p.years ? '<span class="um-hh-yr">' + esc(p.years) + '</span>' : '') + '</span></div>' +
          sps.map(function (sp) { return '<div class="um-hh-spouse" data-bio="' + esc(sp.id) + '">♥ ' + umAv(sp, 'sm') + esc(shortName(sp.name) + (sp.years ? ' (' + sp.years + ')' : '')); }).map(function (x) { return x + '</div>'; }).join('') +
          '<div class="um-hh-path">Удам: ' + esc(pathStr) + '</div>' +
        '</div><span class="um-hh-gen">' + g + '-р үе</span></div>' +
        '<div class="um-hh-kids-lbl">Үр хүүхдүүд (' + ks.length + '):</div>' +
        '<div class="um-hh-kids">' + kidsHtml + '</div>' +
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
      if ((p.bio || '').indexOf('Эрэгтэй') >= 0 || (isUniqueMode && p.gender === 'm')) males++;
      else if ((p.bio || '').indexOf('Эмэгтэй') >= 0 || (isUniqueMode && p.gender === 'f')) females++;
      var m = (p.years || '').match(/\d{4}/); if (m) years.push(+m[0]);
    });
    var yrRange = years.length ? (Math.min.apply(null, years) + '–' + Math.max.apply(null, years)) : '—';
    var maxGVal = Math.max.apply(null, Object.values(genCounts).concat([1]));
    var topParents = blood.map(function (p) { return { p: p, n: (kidsOf[p.id] || []).length }; }).filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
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
      '<div class="um-kpi"><b>' + maxGen + ' үе</b><span>Нийт үе</span></div>' +
      '<div class="um-kpi"><b>' + esc(yrRange) + '</b><span>Оны хүрээ</span></div></div>' +
      '<div class="um-sec-h">Үеийн тархалт</div><div class="um-bars">';
    for (var g = 1; g <= maxGen; g++) {
      var cnt = genCounts[g] || 0, pct = Math.max(4, Math.round((cnt / maxGVal) * 100));
      h += '<div class="um-bar-row"><span>' + g + '-р үе</span><div class="um-bar-track"><div class="um-bar-fill" style="width:' + pct + '%"></div></div><b>' + cnt + '</b></div>';
    }
    h += '</div>';
    if (males + females > 0) {
      var mp = Math.round((males / (males + females)) * 100);
      h += '<div class="um-sec-h">Хүйсийн харьцаа</div><div class="um-ratio"><div class="um-ratio-m" style="width:' + mp + '%"></div><div class="um-ratio-f" style="width:' + (100 - mp) + '%"></div></div>' +
        '<div class="um-ratio-lbl"><span>■ Эрэгтэй: ' + males + ' (' + mp + '%)</span><span>● Эмэгтэй: ' + females + ' (' + (100 - mp) + '%)</span></div>';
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

    var allPeople = fam.people || [];
    var blood = allPeople.filter(function (p) { return !p.spouse || p.parent; });
    var displayCount = fam.countMode === 'uniquePeople'
      ? allPeople.filter(function (p) { return !p.isHub && !p.isCrossRef; }).length
      : blood.length;
    var maxGen = blood.reduce(function (m, p) { return Math.max(m, genOf(p.id)); }, 1);
    var hhCount = blood.filter(function (p) { return !p.isHub && (kidsOf[p.id] || []).length > 0; }).length;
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
        '<input id="umSearch" class="um-search" type="search" placeholder="Нэр эсвэл төрсөн оноор хайх… (ж.нь: ' + ((SLUG === 'demo-tom' || SLUG === 'gurvan-zagal') ? 'Дамдин' : 'Батпүрэв') + ')">' +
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
    lb.innerHTML = '<div class="um-crumbs" id="umCrumbs"></div><div class="um-lineage-acts"><button id="umCopyLink" class="um-tbtn" type="button">🔗 Холбоос хуулах</button><button id="umClearLit" class="um-tbtn" type="button">×</button></div>';
    tb.insertAdjacentElement('afterend', lb);

    // Horizontal Top-Down Tree Viewport
    var tw = document.createElement('section');
    tw.id = 'umTreeWrap'; tw.className = 'um-tree-wrap';
    tw.innerHTML =
      '<div id="umTreeVp" class="um-tree-vp"><div id="umTreeStage" class="um-tree-stage"></div></div>' +
      '<div class="um-tree-hint">🖱️ Чирж гүйлгэх · Хүүхдийн тоон дээр дарж дэлгэх</div>' +
      '<div class="um-hud">' +
        '<button id="umZout" type="button" aria-label="Жижигрүүлэх">−</button>' +
        '<span id="umZpct" class="um-zpct">100%</span>' +
        '<button id="umZin" type="button" aria-label="Томруулах">+</button>' +
        '<button id="umZfit" type="button">⌖ Төвлүүлэх</button>' +
      '</div>';
    lb.insertAdjacentElement('afterend', tw);

    // Page 2: Directory
    var genPills = '<button type="button" class="um-pill on" data-dgen="all">Бүх үе</button>';
    for (var g = 1; g <= maxGen; g++) genPills += '<button type="button" class="um-pill" data-dgen="' + g + '">' + g + '-р үе</button>';
    var brPills = '';
    if (topBranches.length > 1) {
      brPills = '<div class="um-pill-row"><span class="um-pill-lbl">Салбар:</span><button type="button" class="um-pill on" data-dbr="all">Бүгд</button>' +
        topBranches.map(function (b) { return '<button type="button" class="um-pill" data-dbr="' + esc(b.id) + '">' + esc(mnGenitive(b.name)) + ' салбар</button>'; }).join('') + '</div>';
    }
    var dir = document.createElement('section');
    dir.id = 'umDirPage';
    dir.innerHTML =
      '<div class="um-dir-intro"><h3>📖 Гэр бүлийн лавлах — Хэн хэний хүүхэд вэ?</h3>' +
      '<p>Эцэг эх бүрийн дор тэдний бүх үр хүүхдийг дугаарлан цэгцэллээ. Хүүхдийн нэр дээр дарвал түүний өрх эсвэл ургийн мод руу шууд очно.</p>' +
      '<div class="um-dir-filters"><div class="um-pill-row"><span class="um-pill-lbl">Үе:</span>' + genPills + '</div>' + brPills +
      '<div class="um-dir-search-row"><input id="umDirSearch" class="um-search" type="search" placeholder="Эцэг эх эсвэл хүүхдийн нэр, оноор шүүх…"><span id="umDirCount" class="um-dir-count"></span></div></div></div>' +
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
    var opts = (fam.people || []).map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(shortName(p.name) + (p.years ? ' (' + p.years + ')' : '') + (p.role ? ' · ' + p.role : '')) + '</option>'; }).join('');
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
    document.getElementById('umTabTree').addEventListener('click', function () { setPage('tree'); setTimeout(fitTree, 60); });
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
          tbtn.textContent = (isClosed ? '▸ +' : '▾ ') + tbtn.dataset.cnt + ' хүүхэд';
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
      var matches = (fam.people || []).filter(function (p) {
        return (p.name || '').toLowerCase().indexOf(q) >= 0 || (p.years || '').toLowerCase().indexOf(q) >= 0 || (p.bio || '').toLowerCase().indexOf(q) >= 0;
      }).slice(0, 18);
      if (!matches.length) res.innerHTML = '<div class="um-res-item"><span class="um-res-sub">Илэрц олдсонгүй</span></div>';
      else res.innerHTML = matches.map(function (p) {
        var pTag = (p.parent && byId[p.parent]) ? (mnGenitive(byId[p.parent].name) + ' ' + childWord(p)) : (p.role || '');
        return '<button type="button" class="um-res-item" data-jump="' + esc(p.id) + '">' + umAv(p, 'sm') + '<div><div class="um-res-nm">' + esc(shortName(p.name)) + '</div><div class="um-res-sub">' + esc(pTag) + '</div></div><span class="um-res-yr">' + esc(p.years || '') + '</span></button>';
      }).join('');
      res.classList.add('open');
    }
    inp.addEventListener('input', doSearch); inp.addEventListener('focus', doSearch);
    clr.addEventListener('click', function () { inp.value = ''; doSearch(); inp.focus(); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.um-search-wrap')) res.classList.remove('open'); });

    document.addEventListener('click', function (e) {
      var j = e.target.closest('[data-jump]');
      if (!j) return;
      res.classList.remove('open');
      document.getElementById('umStatsModal').hidden = true;
      highlightLineage(j.getAttribute('data-jump'), true);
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
    var hh = blood.filter(function (p) { return (kidsOf[p.id] || []).length > 0; }).length;
    var t1 = document.querySelector('#umTabTree small'), t2 = document.querySelector('#umTabDir small'), mb = document.getElementById('umMapBtn');
    if (t1) t1.textContent = blood.length + ' хүн';
    if (t2) t2.textContent = hh + ' өрх · Хэн хэний хүүхэд вэ?';
    if (mb) mb.textContent = '🗺️ Бүтэн дэлгэцээр харах (' + blood.length + ' хүн)';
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
        btn.textContent = (open ? '▾ ' : '▸ +') + btn.dataset.cnt + ' хүүхэд';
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