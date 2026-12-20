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
    try { localStorage.removeItem(k); } catch (e) {}
    return idbDel(k).then(function () { return true; }, function () { return true; });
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
  window.UMStore = { load: load, save: save, clear: clear, compressImage: compressImage, dataUrlBytes: dataUrlBytes };
})();
