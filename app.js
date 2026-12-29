/* التقييمات الأسبوعية — app logic */
(function () {
  'use strict';

  var MANIFEST_URL = './content.json';
  var EMOJI = {
    arabic: '📖', english: '🔤', maths: '➗', science: '🔬',
    social: '🌍', religion: '🕌', ict: '💻'
  };
  var AR_NUM = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  function ar(n) {
    return String(n).replace(/\d/g, function (d) { return AR_NUM[+d]; });
  }

  var data = null;
  var currentChild = null;

  var el = {
    home: document.getElementById('view-home'),
    subjects: document.getElementById('view-subjects'),
    kids: document.getElementById('kids'),
    childTitle: document.getElementById('child-title'),
    subjectsList: document.getElementById('subjects'),
    subjFoot: document.getElementById('subj-foot'),
    back: document.getElementById('back'),
    resume: document.getElementById('resume'),
    install: document.getElementById('install'),
    toast: document.getElementById('toast'),
    offline: document.getElementById('offline')
  };

  /* ---------- helpers ---------- */
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.hidden = true; }, 2600);
  }

  function readLast() {
    try { return JSON.parse(localStorage.getItem('last') || 'null'); } catch (e) { return null; }
  }
  function saveLast(v) {
    try { localStorage.setItem('last', JSON.stringify(v)); } catch (e) {}
  }

  function childById(id) {
    if (!data) return null;
    for (var i = 0; i < data.children.length; i++) {
      if (data.children[i].id === id) return data.children[i];
    }
    return null;
  }

  function countFiles(child) {
    var n = 0;
    child.subjects.forEach(function (s) { if (s.q) n++; if (s.a) n++; if (s.b) n++; });
    return n;
  }

  function whichLabel(w) {
    return w === 'a' ? 'الإجابات' : (w === 'b' ? 'الكتاب كامل' : 'الأسئلة');
  }

  /* ---------- home ---------- */
  function renderHome() {
    el.kids.innerHTML = '';
    data.children.forEach(function (child, i) {
      var b = document.createElement('button');
      b.className = 'kid' + (i % 2 ? ' k2' : '');
      b.type = 'button';
      b.innerHTML =
        '<span class="ico">' + (i % 2 ? '🎒' : '📘') + '</span>' +
        '<span class="txt">' +
          '<span class="name"></span>' +
          '<span class="meta"></span>' +
        '</span>' +
        '<span class="arrow">‹</span>';
      b.querySelector('.name').textContent = child.label;
      b.querySelector('.meta').textContent =
        ar(child.subjects.length) + ' مواد · ' + ar(countFiles(child)) + ' ملف';
      b.addEventListener('click', function () { go(child.id); });
      el.kids.appendChild(b);
    });

    var last = readLast();
    if (last && childById(last.child)) {
      var c = childById(last.child);
      var s = null;
      c.subjects.forEach(function (x) { if (x.id === last.subj) s = x; });
      if (s) {
        el.resume.hidden = false;
        el.resume.querySelector('.resume-txt').textContent =
          'كمّل من هنا: ' + s.label + ' — ' + whichLabel(last.which);
        el.resume.onclick = function () {
          openFile(c, s, last.which);
        };
      }
    }
  }

  /* ---------- subjects ---------- */
  function renderSubjects(childId) {
    var child = childById(childId);
    if (!child) { go(null); return; }
    currentChild = childId;
    el.childTitle.textContent = child.label;
    el.subjectsList.innerHTML = '';

    child.subjects.forEach(function (s) {
      var card = document.createElement('article');
      card.className = 'subject';

      var head = document.createElement('div');
      head.className = 'head';
      head.innerHTML =
        '<span class="emoji">' + (EMOJI[s.id] || '📄') + '</span>' +
        '<h3></h3>' +
        '<span class="pages"></span>';
      head.querySelector('h3').textContent = s.label;
      var pg = s.q && s.q.pages ? s.q.pages : (s.a && s.a.pages ? s.a.pages : 0);
      head.querySelector('.pages').textContent = pg ? ar(pg) + ' صفحة' : '';
      card.appendChild(head);

      var btns = document.createElement('div');
      btns.className = 'files';
      if (s.b) {
        btns.appendChild(fileRow(child, s, 'b'));
      } else {
        btns.appendChild(fileRow(child, s, 'q'));
        btns.appendChild(fileRow(child, s, 'a'));
      }
      card.appendChild(btns);

      el.subjectsList.appendChild(card);
    });

    var pending = 0;
    child.subjects.forEach(function (s) { if (s.q && !s.a && !s.b) pending++; });
    el.subjFoot.textContent = pending
      ? 'الإجابات اللي لسه بتتكتب هتنزل لوحدها هنا أول ما تخلص.'
      : '';
  }

  function dlName(child, s, which) {
    var kind = which === 'b' ? 'أسئلة-وإجابات' : (which === 'a' ? 'إجابات' : 'أسئلة');
    return (kind + '-' + s.label + '-' + child.label).replace(/\s+/g, '-') + '.pdf';
  }

  function fileRow(child, s, which) {
    var f = s[which];
    var row = document.createElement('div');
    row.className = 'frow';

    if (!f) {
      var d = document.createElement('span');
      d.className = 'btn pending';
      d.textContent = which === 'a' ? 'الإجابات لسه' : 'الأسئلة لسه';
      row.appendChild(d);
      return row;
    }

    var a = document.createElement('a');
    a.className = 'btn ' + which;
    a.href = f.file;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = which === 'b' ? 'الكتاب كامل — أسئلة وإجابات' : whichLabel(which);
    a.addEventListener('click', function () {
      saveLast({ child: child.id, subj: s.id, which: which, ts: Date.now() });
    });
    row.appendChild(a);

    var dl = document.createElement('a');
    dl.className = 'dl';
    dl.href = f.file;
    dl.setAttribute('download', dlName(child, s, which));
    dl.setAttribute('aria-label', 'تنزيل ' + whichLabel(which));
    dl.title = 'تنزيل';
    dl.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">' +
      '<path d="M12 3v11m0 0l-4-4m4 4l4-4M5 19h14" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<span class="dl-t">تنزيل</span>';
    dl.addEventListener('click', function () {
      saveLast({ child: child.id, subj: s.id, which: which, ts: Date.now() });
    });
    row.appendChild(dl);

    return row;
  }

  function openFile(child, s, which) {
    var f = s[which];
    if (!f) return;
    saveLast({ child: child.id, subj: s.id, which: which, ts: Date.now() });
    window.open(f.file, '_blank', 'noopener');
  }

  /* ---------- routing ---------- */
  function go(childId) {
    if (childId) {
      if (location.hash !== '#' + childId) location.hash = childId;
      else show(childId);
    } else {
      if (location.hash) location.hash = '';
      else show(null);
    }
  }

  function show(childId) {
    if (childId) {
      renderSubjects(childId);
      el.home.hidden = true;
      el.subjects.hidden = false;
      window.scrollTo(0, 0);
    } else {
      currentChild = null;
      el.subjects.hidden = true;
      el.home.hidden = false;
      window.scrollTo(0, 0);
    }
  }

  window.addEventListener('hashchange', function () {
    show(location.hash.replace('#', '') || null);
  });

  el.back.addEventListener('click', function () { go(null); });

  /* ---------- data ---------- */
  function paint() {
    renderHome();
    show(location.hash.replace('#', '') || null);
  }

  function apply(j) {
    var prev = localStorage.getItem('cv');
    if (prev && prev !== j.version) toast('المحتوى اتحدّث ✅');
    try { localStorage.setItem('cv', j.version); } catch (e) {}
    data = j;
    paint();
  }

  function fetchManifest() {
    return new Promise(function (resolve, reject) {
      var ctrl = window.AbortController ? new AbortController() : null;
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        if (ctrl) { try { ctrl.abort(); } catch (e) {} }
        reject(new Error('timeout'));
      }, 8000);
      fetch(MANIFEST_URL + '?t=' + Date.now(), {
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (j) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(j);
      }, function (e) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(e);
      });
    });
  }

  function loadData(attempt) {
    attempt = attempt || 1;
    return fetchManifest()
      .then(apply)
      .catch(function () {
        return caches.match(MANIFEST_URL).then(function (c) {
          if (!c) throw new Error('no cache');
          return c.json().then(apply);
        });
      })
      .catch(function () {
        if (attempt < 3) {
          return new Promise(function (r) { setTimeout(r, 1500); })
            .then(function () { return loadData(attempt + 1); });
        }
        el.kids.innerHTML = '<p class="foot">مش عارف يجيب المحتوى دلوقتي. اتأكد من النت واقفل التطبيق وافتحه تاني.</p>';
      });
  }

  /* ---------- online/offline ---------- */
  function netState() {
    el.offline.hidden = navigator.onLine;
  }
  window.addEventListener('online', function () { netState(); loadData(); });
  window.addEventListener('offline', netState);

  /* ---------- install ---------- */
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (el.install) el.install.hidden = false;
  });
  if (el.install) {
    el.install.addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        el.install.hidden = true;
      });
    });
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
      el.install.hidden = true;
    }
  }
  window.addEventListener('appinstalled', function () {
    if (el.install) el.install.hidden = true;
  });

  /* ---------- service worker ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

  netState();
  el.kids.innerHTML = '<p class="foot">بيحمّل…</p>';
  loadData();
})();
