/* Ургийн мод · хадгалалт (IndexedDB + localStorage нөөц)
   index.html (app.js, features.js) болон map.html хамтдаа ашиглана.
   Түлхүүр: 'urgiin-mod:<slug>'  — хуучин localStorage өгөгдлийг автоматаар IndexedDB руу шилжүүлнэ. */
(function () {
  'use strict';
  var DB = 'urgiin-mod-db', STORE = 'families', dbp = null;
  function key(slug) { return 'urgiin-mod:' + slug; }
  function openDb() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('no idb'));
      var rq;
      try { rq = indexedDB.open(DB, 1); } catch (e) { return rej(e); }
      rq.onupgradeneeded = function () { var db = rq.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE); };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
      rq.onblocked = function () { rej(new Error('blocked')); };
    });
    dbp.catch(function () { dbp = null; });
    return dbp;
  }
  function idbGet(k) {
    return openDb().then(function (db) { return new Promise(function (res, rej) {
      var tx = db.transaction(STORE, 'readonly'), rq = tx.objectStore(STORE).get(k);
      rq.onsuccess = function () { res(rq.result == null ? null : rq.result); };
      rq.onerror = function () { rej(rq.error); };
    }); });
  }
  function idbPut(k, v) {
    return openDb().then(function (db) { return new Promise(function (res, rej) {
      var tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(v, k);
      tx.oncomplete = function () { res(true); };
      tx.onerror = function () { rej(tx.error); }; tx.onabort = function () { rej(tx.error); };
    }); });
  }
  function idbDel(k) {
    return openDb().then(function (db) { return new Promise(function (res, rej) {
      var tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE)['delete'](k);
      tx.oncomplete = function () { res(true); };
      tx.onerror = function () { rej(tx.error); };
    }); });
  }
  function lsGet(k) { try { var s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function valid(d) { return d && Array.isArray(d.people) && d.people.length > 0; }
  // Хадгалсан хувилбарыг буцаана (байхгүй бол null). Эхлээд IndexedDB, дараа нь хуучин localStorage.
  function load(slug) {
    var k = key(slug);
    return idbGet(k).then(function (v) {
      if (valid(v)) return v;
      var old = lsGet(k);
      if (valid(old)) { return idbPut(k, old).then(function () { try { localStorage.removeItem(k); } catch (e) {} return old; }, function () { return old; }); }
      return null;
    }, function () { var old = lsGet(k); return valid(old) ? old : null; });
  }
  // Хадгална. IndexedDB амжилтгүй бол localStorage руу бичнэ. Promise<boolean>.
  function save(slug, fam) {
    var k = key(slug);
    var copy;
    try { copy = JSON.parse(JSON.stringify(fam)); } catch (e) { return Promise.resolve(false); }
    return idbPut(k, copy).then(function () { return true; }, function () {
      try { localStorage.setItem(k, JSON.stringify(copy)); return true; } catch (e) { return false; }
    });
  }
  function clear(slug) {
    var k = key(slug);
    try { localStorage.removeItem(k); localStorage.removeItem(backupKey(slug)); } catch (e) {}
    return idbDel(backupKey(slug)).catch(function () {}).then(function () { return idbDel(k); }).then(function () { return true; }, function () { return true; });
  }
  // Зургийг 320×320 хүртэл жижигрүүлж, төв хэсгийг нь дөрвөлжин тайрч JPEG (0.78) болгоно (~10–25KB).
  function compressImage(file, max, q) {
    max = max || 320; q = q || 0.78;
    return new Promise(function (res, rej) {
      if (!file) return rej(new Error('nofile'));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          if (!w || !h) throw new Error('empty');
          var side = Math.min(w, h), sx = (w - side) / 2, sy = Math.max(0, (h - side) * 0.35); // нүүр ихэвчлэн дээд талдаа
          var out = Math.min(max, side);
          var c = document.createElement('canvas'); c.width = out; c.height = out;
          var ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, out, out);
          ctx.drawImage(img, sx, sy, side, side, 0, 0, out, out);
          var d = c.toDataURL('image/jpeg', q);
          URL.revokeObjectURL(url);
          res(d);
        } catch (e) { URL.revokeObjectURL(url); rej(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('decode')); };
      img.src = url;
    });
  }
  function dataUrlBytes(d) { if (!d) return 0; var i = d.indexOf(','); return Math.round((d.length - i - 1) * 0.75); }

  /* ---------- Нийтэлсэн өгөгдлийн шинэ хувилбарыг хадгалсан хуулбартай нэгтгэх (dataVersion) ----------
     fam.umBase  — тухайн хуулбарын үндэслэсэн нийтэлсэн утгуудын агшин (hash).
     p.umEdited / fam.umEdited — хэрэглэгчийн өөрөө зассан талбарууд.
     Шинэ нийтэлсэн утгыг зөвхөн хадгалсан утга нь хуучин нийтэлсэн утгатайгаа тэнцүү үед л хэрэглэнэ. */
  var P_FIELDS = ['name', 'years', 'role', 'bio', 'gender', 'photo', 'parent', 'spouse'];
  var F_FIELDS = ['legend', 'legendTitle'];
  var F_PUB = ['clan', 'kicker', 'title', 'introTitle', 'introSubtitle', 'source', 'stats', 'labels', 'countMode'];
  var P_PUB = ['clan', 'ovog', 'note', 'birth', 'death', 'zodiac', 'born', 'died', 'isHub', 'isCrossRef', 'branchLabel', 'gallery'];
  var DEF_LT = 'Овгийн домог, гарал уусал';
  var HISTORY = ['baatarsukh', 'burentsetseg', 'chinggis', 'demo-tom', 'enkhtur-gunjid', 'gurvan-zagal', 'khangarid-demo', 'oyun', 'sharaid-ariunbold', 'template', 'vip-demo', 'vip-gate-demo', 'zundui'];
  // Хуучин map.html dataVersion-ийг өсгөөд устгалыг хийгээгүй байж болзошгүй тул тусад нь шалгана.
  var REMOVED = { 'enkhtur-gunjid': { bio_am_c4_g1: 9 } };

  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function ver(o) { return Number(o && o.dataVersion) || 1; }
  function norm(k, v) {
    if (v == null) v = '';
    if (typeof v !== 'string') return typeof v === 'object' ? JSON.stringify(v) : String(v);
    v = v.replace(/\r\n?/g, '\n').trim();
    if (k === 'legendTitle' && !v) return DEF_LT;
    if (k === 'gender') {
      var g = v.toLowerCase();
      if (g === 'm' || g === 'male' || g === 'эр' || g === 'эрэгтэй' || g === 'эр хүн') return 'm';
      if (g === 'f' || g === 'female' || g === 'эм' || g === 'эмэгтэй' || g === 'эм хүн') return 'f';
    }
    return v;
  }
  function hash(k, v) {
    var s = norm(k, v);
    if (s === '') return 0;
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  function snapshot(pub) {
    var b = { v: ver(pub), f: {}, p: {} };
    F_FIELDS.forEach(function (k) { b.f[k] = hash(k, pub[k]); });
    (pub.people || []).forEach(function (p) {
      if (!p || p.id == null) return;
      b.p[p.id] = P_FIELDS.map(function (k) { return hash(k, p[k]); });
    });
    return b;
  }
  function same(h, k, v) { var x = hash(k, v); return Array.isArray(h) ? h.indexOf(x) >= 0 : h === x; }
  function isData(v) { return typeof v === 'string' && v.indexOf('data:') === 0; }
  function put(o, k, v) { if (v == null) delete o[k]; else o[k] = clone(v); }
  function stripMeta(o) {
    delete o.umBase; delete o.umEdited; delete o.umBackup; delete o.umSavedAt;
    (o.people || []).forEach(function (p) { if (p) delete p.umEdited; });
    return o;
  }
  function baseOf(fam) { var b = fam && fam.umBase; return b && b.p && b.f && b.v === ver(fam) ? b : null; }
  function ensureBase(fam, pub) {
    if (fam && pub && !baseOf(fam) && ver(fam) === ver(pub)) fam.umBase = snapshot(pub);
    return fam;
  }

  /* --- хэрэглэгчийн засварыг тэмдэглэх --- */
  function capture(o, fields) { var c = {}; (fields || P_FIELDS).forEach(function (k) { c[k] = o[k]; }); return c; }
  function flag(o, k, on) {
    if (on) { (o.umEdited = o.umEdited || {})[k] = true; }
    else if (o.umEdited) { delete o.umEdited[k]; if (!Object.keys(o.umEdited).length) delete o.umEdited; }
  }
  function track(fam, p, before) {
    if (!p || p.umAdded) return;
    var b = baseOf(fam), row = b && b.p[p.id];
    P_FIELDS.forEach(function (k, i) {
      if (norm(k, before[k]) === norm(k, p[k])) return;
      flag(p, k, !(row && same(row[i], k, p[k])));
    });
  }
  function captureFam(fam) { return capture(fam, F_FIELDS); }
  function trackFam(fam, before) {
    var b = baseOf(fam);
    F_FIELDS.forEach(function (k) {
      if (norm(k, before[k]) === norm(k, fam[k])) return;
      flag(fam, k, !(b && same(b.f[k], k, fam[k])));
    });
  }
  function edited(o, k) { return !!(o.umEdited && o.umEdited[k]); }

  /* --- нэгтгэх --- */
  // true бол хадгалсан утгыг үлдээнэ
  function keepLocal(o, k, pubVal, baseH, hasBase) {
    if (edited(o, k)) return true;
    if (k === 'photo' && isData(o.photo) && !(hasBase && same(baseH, k, o.photo))) return true;
    if (hasBase) return !same(baseH, k, o[k]);
    // Хуучин агшин олдоогүй: хоосон биш, өөр утгыг хэрэглэгчийн засвар гэж үзэж хамгаална
    if (k === 'photo') return !!o.photo && isData(o.photo);
    return norm(k, o[k]) !== '' && norm(k, o[k]) !== norm(k, pubVal) && !(k === 'legendTitle' && !o[k]);
  }
  function index(list) { var m = {}; (list || []).forEach(function (p) { if (p && p.id != null) m[p.id] = p; }); return m; }

  function reattach(fam, removed, pubById, oldRoot) {
    var live = index(fam.people);
    function anchor(id) {
      var seen = {}, cur = id;
      while (cur != null && !seen[cur]) {
        seen[cur] = 1;
        if (live[cur]) {
          var L = live[cur];
          if (!L.parent && L.spouse && live[L.spouse]) return L.spouse;
          return cur;
        }
        var R = removed[cur];
        if (!R) break;
        cur = R.parent || R.spouse;
      }
      return live[fam.root] ? fam.root : (fam.people[0] && fam.people[0].id);
    }
    fam.people.forEach(function (q) {
      if (!q) return;
      var bp = pubById[q.id];
      if (q.parent && removed[q.parent]) {
        if (bp && !q.umAdded) { put(q, 'parent', bp.parent); put(q, 'spouse', bp.spouse); flag(q, 'parent', false); flag(q, 'spouse', false); }
        else { var a = anchor(q.parent); if (a === q.id) delete q.parent; else q.parent = a; }
      }
      if (q.spouse && removed[q.spouse]) {
        if (bp && !q.umAdded) { put(q, 'parent', bp.parent); put(q, 'spouse', bp.spouse); flag(q, 'parent', false); flag(q, 'spouse', false); }
        else { var s = anchor(q.spouse); delete q.spouse; if (!q.parent && s !== q.id) q.parent = s; }
      }
    });
    // Устгагдсан хүний өвөг болж нэмэгдсэн хүн ганцаараа үлдэхээс сэргийлнэ
    Object.keys(removed).forEach(function (id) {
      var up = removed[id].parent && live[removed[id].parent];
      if (!up || !up.umAdded || up.parent || up.spouse) return;
      var used = fam.people.some(function (q) { return q.parent === up.id || q.spouse === up.id; });
      if (used) return;
      var root = live[fam.root];
      if (root && root !== up && !root.parent && id === oldRoot) { root.parent = up.id; flag(root, 'parent', true); }
      else if (root && root !== up) up.parent = root.id;
    });
  }

  function merge(slug, pub, saved, base) {
    var pubById = index(pub.people), removed = {}, oldRoot = saved.root;
    F_PUB.forEach(function (k) { if (pub[k] != null) saved[k] = clone(pub[k]); });
    F_FIELDS.forEach(function (k) {
      var hasBase = !!base;
      if (keepLocal(saved, k, pub[k], hasBase ? base.f[k] : null, hasBase)) return;
      if (pub[k] != null || hasBase) put(saved, k, pub[k]);
    });
    saved.people = saved.people.filter(function (p) {
      if (!p) return false;
      if (p.umAdded || pubById[p.id]) return true;
      removed[p.id] = p; return false;
    });
    var byId = index(saved.people);
    function added(id) { return !!(id && byId[id] && byId[id].umAdded); }
    (pub.people || []).forEach(function (bp) {
      if (!bp || bp.id == null) return;
      var sp = byId[bp.id];
      if (!sp) { var np = clone(bp); saved.people.push(np); byId[np.id] = np; return; }
      if (sp.umAdded) return;
      P_PUB.forEach(function (k) { if (bp[k] != null) sp[k] = clone(bp[k]); });
      var row = base && base.p[bp.id], hasBase = !!row;
      P_FIELDS.forEach(function (k, i) {
        if (k === 'parent' || k === 'spouse') return;
        if (keepLocal(sp, k, bp[k], hasBase ? row[i] : null, hasBase)) return;
        if (k === 'photo' && !hasBase) {
          if (bp.photo && (!sp.photo || (slug === 'enkhtur-gunjid' && sp.photo !== bp.photo && !isData(sp.photo)))) sp.photo = bp.photo;
          return;
        }
        if (bp[k] != null || hasBase) put(sp, k, bp[k]);
      });
      var pi = P_FIELDS.indexOf('parent'), si = P_FIELDS.indexOf('spouse');
      var keepLink = edited(sp, 'parent') || edited(sp, 'spouse') || added(sp.parent) || added(sp.spouse);
      if (!keepLink && hasBase) keepLink = !same(row[pi], 'parent', sp.parent) || !same(row[si], 'spouse', sp.spouse);
      if (!keepLink && !hasBase) {
        // Агшингүй үед: холбоос нь өөр, байгаа хүнийг зааж байвал хэрэглэгчийн өөрчлөлт байж болно
        var cur = sp.parent || sp.spouse, nxt = bp.parent || bp.spouse;
        keepLink = !!cur && !!byId[cur] && (norm('parent', sp.parent) !== norm('parent', bp.parent) || norm('spouse', sp.spouse) !== norm('spouse', bp.spouse)) && cur !== nxt;
      }
      if (!keepLink) { put(sp, 'parent', bp.parent); put(sp, 'spouse', bp.spouse); }
    });
    if (!byId[saved.root] && pub.root) saved.root = pub.root;
    reattach(saved, removed, pubById, oldRoot);
    saved.dataVersion = ver(pub);
    saved.umBase = snapshot(pub);
    return saved;
  }

  function loadHistory(slug, v) {
    if (HISTORY.indexOf(slug) < 0 || typeof fetch !== 'function') return Promise.resolve(null);
    return fetch('families/history/' + slug + '.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (h) { var b = h && h.versions && h.versions[String(v)]; return b && b.p && b.f ? b : null; }, function () { return null; });
  }

  function backupKey(slug) { return 'urgiin-mod-presync:' + slug; }
  function backup(slug, saved, toV) {
    var rec = { at: Date.now(), fromVersion: ver(saved), toVersion: toV, data: clone(saved) };
    return idbPut(backupKey(slug), rec).then(function () { return true; }, function () {
      try { localStorage.setItem(backupKey(slug), JSON.stringify(rec)); return true; } catch (e) { console.warn('um backup failed', e); return false; }
    });
  }
  function loadBackup(slug) {
    return idbGet(backupKey(slug)).then(function (v) { return v || lsGet(backupKey(slug)); }, function () { return lsGet(backupKey(slug)); });
  }

  function staleRemovals(slug, pub, saved) {
    var list = REMOVED[slug], out = {};
    if (!list) return out;
    var pubById = index(pub.people);
    saved.people.forEach(function (p) { if (p && !p.umAdded && list[p.id] && ver(pub) >= list[p.id] && !pubById[p.id]) out[p.id] = p; });
    return out;
  }

  // Хуудсыг ачаалах үед: нийтэлсэн болон хадгалсан өгөгдлөөс ашиглах хувилбарыг буцаана.
  function prepare(slug, pub, saved, opts) {
    opts = opts || {};
    stripMeta(pub);
    if (!valid(saved)) return Promise.resolve(ensureBase(clone(pub), pub));
    var dv = ver(pub), sv = ver(saved);
    if (dv > sv) {
      var base = baseOf(saved);
      var pre = opts.noBackup ? Promise.resolve(true) : backup(slug, saved, dv);
      return pre.then(function () { return base || loadHistory(slug, sv); }).then(function (b) {
        var out = merge(slug, pub, clone(saved), b);
        return opts.noSave ? out : save(slug, out).then(function () { return out; });
      });
    }
    if (dv === sv) {
      var stale = staleRemovals(slug, pub, saved);
      if (Object.keys(stale).length) {
        return (opts.noBackup ? Promise.resolve(true) : backup(slug, saved, dv)).then(function () {
          var out = clone(saved);
          out.people = out.people.filter(function (p) { return p && !stale[p.id]; });
          reattach(out, stale, index(pub.people));
          ensureBase(out, pub);
          return opts.noSave ? out : save(slug, out).then(function () { return out; });
        });
      }
      ensureBase(saved, pub);
    }
    return Promise.resolve(saved);
  }
  window.UMStore = { load: load, save: save, clear: clear, compressImage: compressImage, dataUrlBytes: dataUrlBytes,
    prepare: prepare, ensureBase: ensureBase, capture: capture, track: track, captureFam: captureFam, trackFam: trackFam,
    loadBackup: loadBackup, snapshot: snapshot };
})();
