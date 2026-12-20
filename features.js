(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var SLUG = (Q.get('f') || 'chinggis').replace(/[^a-z0-9_-]/gi, '') || 'chinggis';
  var fam = null, byId = {}, kidsOf = {}, spouseOf = {};

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function showToast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._umT);
    t._umT = setTimeout(function () { t.classList.remove('on'); }, 2400);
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

  function clearLit() {
    document.querySelectorAll('.card.um-lit, .card.um-target').forEach(function (el) {
      el.classList.remove('um-lit', 'um-target');
    });
  }

  function highlightLineage(id, scrollToTarget) {
    var p = byId[id];
    if (!p) return;
    clearLit();
    var chain = ancestorsOf(id);
    var litIds = new Set(chain.map(function (x) { return x.id; }));
    litIds.add(id);
    litIds.forEach(function (cid) {
      var el = document.querySelector('#sheet .card[data-id="' + CSS.escape(cid) + '"]');
      if (el) el.classList.add('um-lit');
    });
    var targetEl = document.querySelector('#sheet .card[data-id="' + CSS.escape(id) + '"]');
    if (targetEl) {
      targetEl.classList.add('um-target');
      if (scrollToTarget) targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    // Render golden breadcrumb bar
    var bar = document.getElementById('umLineageBar');
    var crumbs = document.getElementById('umCrumbs');
    if (bar && crumbs) {
      var h = chain.map(function (x, i) {
        var isLast = (x.id === id && p.id === x.id);
        return '<button type="button" class="um-crumb' + (isLast ? ' cur' : '') + '" data-jump="' + esc(x.id) + '">' + (i + 1) + '. ' + esc(x.name) + '</button>';
      }).join('<span class="um-crumb-sep">›</span>');
      if (p.spouse && !p.parent) {
        h += '<span class="um-crumb-sep">♥</span><button type="button" class="um-crumb cur" data-jump="' + esc(p.id) + '">' + esc(p.name) + '</button>';
      }
      crumbs.innerHTML = h;
      bar.dataset.pid = id;
      bar.classList.add('on');
    }
  }

  function computeRelationship(idA, idB) {
    var a = byId[idA], b = byId[idB];
    if (!a || !b) return null;
    if (idA === idB) return { badge: 'Нэг хүн', desc: a.name + ' өөрөө байна.', lca: a, pathA: [a], pathB: [b] };
    if (a.spouse === idB || b.spouse === idA) {
      return { badge: 'Гэр бүлийн хань', desc: a.name + ' болон ' + b.name + ' нь гэр бүлийн хань ижил юм.', lca: null, pathA: [a], pathB: [b] };
    }
    var cA = ancestorsOf(idA), cB = ancestorsOf(idB);
    var lca = null, idx = 0;
    while (idx < cA.length && idx < cB.length && cA[idx].id === cB[idx].id) {
      lca = cA[idx]; idx++;
    }
    if (!lca) return { badge: 'Шууд холбоо олдсонгүй', desc: 'Энэ хоёр хүний дундын өвөг энэ бүртгэлд олдсонгүй.', lca: null, pathA: cA, pathB: cB };
    var dA = cA.length - idx, dB = cB.length - idx;
    var badge = '', desc = '';
    if (dA === 0 || dB === 0) {
      var diff = Math.abs(dA - dB);
      var elder = dA === 0 ? a : b, younger = dA === 0 ? b : a;
      var labels = { 1: 'Эцэг/эх ба хүүхэд', 2: 'Өвөө/эмээ ба ач/зээ', 3: 'Элэнц өвөг ба жич', 4: 'Хуланц өвөг ба гуч' };
      badge = labels[diff] || (diff + ' үеийн шууд удам');
      desc = elder.name + ' нь ' + younger.name + '-ийн ' + diff + ' үеийн дээд шууд өвөг юм.';
    } else if (dA === 1 && dB === 1) {
      badge = 'Төрсөн ах, эгч, дүү';
      desc = a.name + ' болон ' + b.name + ' нь ' + lca.name + '-ийн төрсөн хүүхдүүд юм.';
    } else if (dA === 2 && dB === 2) {
      badge = 'Үеэл (2-р үеийн төрөл)';
      desc = a.name + ' болон ' + b.name + ' нь ' + lca.name + '-ийн ач/зээ буюу үеэлүүд юм.';
    } else if (dA === 3 && dB === 3) {
      badge = 'Хаяал (3-р үеийн төрөл)';
      desc = a.name + ' болон ' + b.name + ' нь ' + lca.name + '-ийн жич буюу хаяалууд юм.';
    } else {
      badge = 'Удмын садан (' + dA + ' ба ' + dB + ' үе)';
      desc = 'Хамгийн ойрын дундын өвөг нь ' + lca.name + ' (' + (lca.years || '1-р үе') + '). Түүнээс ' + a.name + ' хүртэл ' + dA + ' үе, ' + b.name + ' хүртэл ' + dB + ' үе байна.';
    }
    return { badge: badge, desc: desc, lca: lca, pathA: cA.slice(idx - 1), pathB: cB.slice(idx - 1) };
  }

  function renderStats() {
    var people = fam.people || [];
    var blood = people.filter(function (p) { return !p.spouse || p.parent; });
    var spouses = people.filter(function (p) { return p.spouse && !p.parent; });
    var genCounts = {}, maxGen = 0, males = 0, females = 0, years = [];
    blood.forEach(function (p) {
      var g = ancestorsOf(p.id).length || 1;
      genCounts[g] = (genCounts[g] || 0) + 1;
      if (g > maxGen) maxGen = g;
      if ((p.bio || '').indexOf('Эрэгтэй') >= 0) males++;
      else if ((p.bio || '').indexOf('Эмэгтэй') >= 0) females++;
      var m = (p.years || '').match(/\d{4}/);
      if (m) years.push(+m[0]);
    });
    var yrRange = years.length ? (Math.min.apply(null, years) + '–' + Math.max.apply(null, years)) : '—';
    var maxGVal = Math.max.apply(null, Object.values(genCounts).concat([1]));

    // Top parents by children count
    var topParents = blood.map(function (p) {
      return { p: p, n: (kidsOf[p.id] || []).length };
    }).filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 5);

    // Branch breakdown (children of root)
    var root = byId[fam.root] || blood[0];
    function countSub(id) {
      var n = 1; (kidsOf[id] || []).forEach(function (k) { n += countSub(k.id); }); return n;
    }
    var branches = (kidsOf[root.id] || []).map(function (k) { return { p: k, n: countSub(k.id) }; });

    var body = document.getElementById('umStatsBody');
    var h = '<div class="um-kpi-grid">' +
      '<div class="um-kpi"><b>' + blood.length + '</b><span>Удмын гишүүн</span></div>' +
      '<div class="um-kpi"><b>' + spouses.length + '</b><span>Гэр бүлийн хань</span></div>' +
      '<div class="um-kpi"><b>' + maxGen + ' үе</b><span>Нийт үе</span></div>' +
      '<div class="um-kpi"><b>' + esc(yrRange) + '</b><span>Оны хүрээ</span></div>' +
    '</div>';

    h += '<div class="um-sec-h">Үеийн тархалт</div><div class="um-bars">';
    for (var g = 1; g <= maxGen; g++) {
      var cnt = genCounts[g] || 0;
      var pct = Math.max(4, Math.round((cnt / maxGVal) * 100));
      h += '<div class="um-bar-row"><span>' + g + '-р үе</span><div class="um-bar-track"><div class="um-bar-fill" style="width:' + pct + '%"></div></div><b>' + cnt + '</b></div>';
    }
    h += '</div>';

    if (males + females > 0) {
      var mp = Math.round((males / (males + females)) * 100);
      h += '<div class="um-sec-h">Хүйсийн харьцаа</div>' +
        '<div class="um-ratio"><div class="um-ratio-m" style="width:' + mp + '%"></div><div class="um-ratio-f" style="width:' + (100 - mp) + '%"></div></div>' +
        '<div class="um-ratio-lbl"><span>■ Эрэгтэй: ' + males + ' (' + mp + '%)</span><span>● Эмэгтэй: ' + females + ' (' + (100 - mp) + '%)</span></div>';
    }

    if (branches.length > 1) {
      h += '<div class="um-sec-h">Үндсэн салбарууд (' + esc(root.name) + ')</div><div class="um-top-list">';
      branches.forEach(function (b) {
        h += '<div class="um-top-item" data-jump="' + esc(b.p.id) + '"><span>' + esc(b.p.name) + (b.p.years ? ' (' + esc(b.p.years) + ')' : '') + '</span><b>' + b.n + ' гишүүн →</b></div>';
      });
      h += '</div>';
    }

    if (topParents.length) {
      h += '<div class="um-sec-h">Хамгийн олон хүүхэдтэй өрхүүд</div><div class="um-top-list">';
      topParents.forEach(function (x) {
        h += '<div class="um-top-item" data-jump="' + esc(x.p.id) + '"><span>' + esc(x.p.name) + (x.p.years ? ' (' + esc(x.p.years) + ')' : '') + '</span><b>' + x.n + ' хүүхэд →</b></div>';
      });
      h += '</div>';
    }
    body.innerHTML = h;
  }

  function injectUI() {
    var head = document.querySelector('#treeArea .head');
    if (!head || document.getElementById('umToolbar')) return;

    // 1. Toolbar (Search + Relationship Finder + Stats)
    var tb = document.createElement('div');
    tb.id = 'umToolbar';
    tb.className = 'um-toolbar';
    tb.innerHTML =
      '<div class="um-search-wrap">' +
        '<span class="um-search-ico">🔍</span>' +
        '<input id="umSearch" class="um-search" type="search" placeholder="Нэр эсвэл төрсөн оноор хайх… (ж.нь: Батпүрэв, 1975)">' +
        '<button id="umSearchClear" class="um-search-clear" type="button" aria-label="Цэвэрлэх">×</button>' +
        '<div id="umResults" class="um-results"></div>' +
      '</div>' +
      '<button id="umRelBtn" class="um-tbtn" type="button">🔗 Холбоо олох</button>' +
      '<button id="umStatsBtn" class="um-tbtn" type="button">📊 Статистик</button>';
    head.insertAdjacentElement('afterend', tb);

    // 2. Golden Lineage Breadcrumb Bar
    var lb = document.createElement('div');
    lb.id = 'umLineageBar';
    lb.className = 'um-lineage-bar';
    lb.innerHTML =
      '<div class="um-crumbs" id="umCrumbs"></div>' +
      '<div class="um-lineage-acts">' +
        '<button id="umCopyLink" class="um-tbtn" type="button">🔗 Холбоос хуулах</button>' +
        '<button id="umClearLit" class="um-tbtn" type="button">×</button>' +
      '</div>';
    tb.insertAdjacentElement('afterend', lb);

    // 3. Stats Modal
    var sm = document.createElement('div');
    sm.id = 'umStatsModal';
    sm.className = 'um-modal';
    sm.hidden = true;
    sm.innerHTML =
      '<div class="um-scrim" data-um-close></div>' +
      '<div class="um-panel" role="dialog" aria-modal="true">' +
        '<button class="um-close" data-um-close type="button" aria-label="Хаах">×</button>' +
        '<h3>📊 Удмын статистик & Үеийн шинжилгээ</h3>' +
        '<p class="um-sub">Бүх үе, салбар болон хамгийн олон үр хүүхэдтэй өрхүүдийн нэгдсэн дүн</p>' +
        '<div id="umStatsBody"></div>' +
      '</div>';
    document.body.appendChild(sm);

    // 4. Relationship Finder Modal
    var rm = document.createElement('div');
    rm.id = 'umRelModal';
    rm.className = 'um-modal';
    rm.hidden = true;
    rm.innerHTML =
      '<div class="um-scrim" data-um-close></div>' +
      '<div class="um-panel" role="dialog" aria-modal="true">' +
        '<button class="um-close" data-um-close type="button" aria-label="Хаах">×</button>' +
        '<h3>🔗 Ургийн холбоо ологч</h3>' +
        '<p class="um-sub">Хоёр хүнийг сонгоход хамгийн ойрын дундын өвөг болон удмын холбоог тооцно</p>' +
        '<div class="um-rel-inputs">' +
          '<div class="um-rel-box"><label for="umRelA">1-р хүн</label><select id="umRelA"></select></div>' +
          '<div class="um-rel-box"><label for="umRelB">2-р хүн</label><select id="umRelB"></select></div>' +
        '</div>' +
        '<div id="umRelOut" class="um-rel-out"></div>' +
      '</div>';
    document.body.appendChild(rm);

    bindEvents();
  }

  function populateRelSelects() {
    var selA = document.getElementById('umRelA'), selB = document.getElementById('umRelB');
    if (!selA || !selB) return;
    var opts = (fam.people || []).map(function (p) {
      var lbl = p.name + (p.years ? ' (' + p.years + ')' : '') + (p.role ? ' · ' + p.role : '');
      return '<option value="' + esc(p.id) + '">' + esc(lbl) + '</option>';
    }).join('');
    selA.innerHTML = opts;
    selB.innerHTML = opts;
    // Smart defaults: pick Batpurev + a relative from another branch if zundui, else root + last
    if (byId['p_1_1_1_8_5'] && byId['p_1_1_1_2_1_1']) {
      selA.value = 'p_1_1_1_8_5';
      selB.value = 'p_1_1_1_2_1_1';
    } else if (fam.people.length > 2) {
      selA.value = fam.people[0].id;
      selB.value = fam.people[fam.people.length - 1].id;
    }
    updateRelView();
  }

  function updateRelView() {
    var selA = document.getElementById('umRelA'), selB = document.getElementById('umRelB'), out = document.getElementById('umRelOut');
    if (!selA || !selB || !out) return;
    var r = computeRelationship(selA.value, selB.value);
    if (!r) return;
    var h = '<div class="um-rel-badge">' + esc(r.badge) + '</div>' +
      '<p class="um-rel-desc">' + esc(r.desc) + '</p>';
    if (r.lca) {
      h += '<div class="um-rel-paths">' +
        '<div class="um-rel-col"><h5>1-р хүний зам</h5>' +
          r.pathA.map(function (x, i) { return '<div class="um-rel-step' + (i === 0 ? ' lca' : '') + '">' + (i === 0 ? '★ ' : '↳ ') + esc(x.name) + (x.years ? ' (' + esc(x.years) + ')' : '') + '</div>'; }).join('') +
        '</div>' +
        '<div class="um-rel-col"><h5>2-р хүний зам</h5>' +
          r.pathB.map(function (x, i) { return '<div class="um-rel-step' + (i === 0 ? ' lca' : '') + '">' + (i === 0 ? '★ ' : '↳ ') + esc(x.name) + (x.years ? ' (' + esc(x.years) + ')' : '') + '</div>'; }).join('') +
        '</div>' +
      '</div>';
    }
    out.innerHTML = h;
  }

  function bindEvents() {
    var inp = document.getElementById('umSearch');
    var clr = document.getElementById('umSearchClear');
    var res = document.getElementById('umResults');

    function doSearch() {
      var q = (inp.value || '').trim().toLowerCase();
      clr.classList.toggle('on', q.length > 0);
      if (!q) { res.classList.remove('open'); res.innerHTML = ''; return; }
      var matches = (fam.people || []).filter(function (p) {
        return (p.name || '').toLowerCase().indexOf(q) >= 0 ||
               (p.years || '').toLowerCase().indexOf(q) >= 0 ||
               (p.bio || '').toLowerCase().indexOf(q) >= 0;
      }).slice(0, 18);
      if (!matches.length) {
        res.innerHTML = '<div class="um-res-item"><span class="um-res-sub">Илэрц олдсонгүй</span></div>';
      } else {
        res.innerHTML = matches.map(function (p) {
          return '<button type="button" class="um-res-item" data-jump="' + esc(p.id) + '">' +
            '<div><div class="um-res-nm">' + esc(p.name) + '</div><div class="um-res-sub">' + esc(p.role || '') + (p.bio ? ' · ' + esc(p.bio.slice(0, 42)) : '') + '</div></div>' +
            '<span class="um-res-yr">' + esc(p.years || '') + '</span></button>';
        }).join('');
      }
      res.classList.add('open');
    }

    inp.addEventListener('input', doSearch);
    inp.addEventListener('focus', doSearch);
    clr.addEventListener('click', function () { inp.value = ''; doSearch(); inp.focus(); });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.um-search-wrap')) res.classList.remove('open');
    });

    // Jump handler (from search results, crumbs, stats)
    document.addEventListener('click', function (e) {
      var j = e.target.closest('[data-jump]');
      if (!j) return;
      var pid = j.getAttribute('data-jump');
      res.classList.remove('open');
      document.getElementById('umStatsModal').hidden = true;
      highlightLineage(pid, true);
    });

    // Clicking any card on the tree also updates Golden Lineage Path
    document.addEventListener('click', function (e) {
      var c = e.target.closest('#sheet .card[data-id]');
      if (!c) return;
      highlightLineage(c.getAttribute('data-id'), false);
    });

    document.getElementById('umClearLit').addEventListener('click', function () {
      clearLit();
      document.getElementById('umLineageBar').classList.remove('on');
    });

    document.getElementById('umCopyLink').addEventListener('click', function () {
      var pid = document.getElementById('umLineageBar').dataset.pid;
      var url = location.origin + location.pathname + '?f=' + encodeURIComponent(SLUG) + '&p=' + encodeURIComponent(pid) + '&intro=0';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { showToast('Шууд холбоос хуулагдлаа ✓'); });
      } else {
        showToast(url);
      }
    });

    document.getElementById('umStatsBtn').addEventListener('click', function () {
      renderStats();
      document.getElementById('umStatsModal').hidden = false;
    });

    document.getElementById('umRelBtn').addEventListener('click', function () {
      populateRelSelects();
      document.getElementById('umRelModal').hidden = false;
    });

    document.getElementById('umRelA').addEventListener('change', updateRelView);
    document.getElementById('umRelB').addEventListener('change', updateRelView);

    document.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-um-close')) {
        var m = e.target.closest('.um-modal');
        if (m) m.hidden = true;
      }
    });
  }

  // Boot: load family JSON (same source as app.js) and attach UI once DOM is ready
  fetch('families/' + SLUG + '.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      indexData(d);
      injectUI();
      // Deep-link support: ?p=<id>
      var deepP = Q.get('p');
      if (deepP && byId[deepP]) {
        var sk = document.getElementById('skipBtn');
        if (sk && document.body.classList.contains('intro-on')) sk.click();
        setTimeout(function () { highlightLineage(deepP, true); }, 600);
      }
    })
    .catch(function (e) { console.error('features.js boot err:', e); });
})();
