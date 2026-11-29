/* 가온자리한의원 전채널 주간 마케팅 성과 — 주차 탭 · 주별 렌더링
   weeks/weeks.json 목록을 읽어 상단 탭을 만들고, 고른 주의 본문 조각(weeks/<날짜>.html)을 불러옵니다.
   주소에 ?w=YYYY-MM-DD 가 있으면 그 주를, 없으면 가장 최근 주를 보여 줍니다. */
(function () {
  'use strict';

  /* 하위 경로(/weekly/ 등)에서도 같은 스크립트를 쓸 수 있도록 페이지가 window.GJ_ROOT 로 상위 경로를 알려 줍니다.
     루트 페이지에서는 값이 없어 '' 로 두면 지금까지와 똑같이 동작합니다. */
  var ROOT = (typeof window.GJ_ROOT === 'string') ? window.GJ_ROOT : '';
  var MANIFEST = ROOT + 'weeks/weeks.json';
  var SITE = '가온자리한의원 전채널 주간 마케팅 성과';

  var weekRoot = document.getElementById('week');
  var tabRoot = document.getElementById('wktabs');
  var state = { weeks: [], cur: null, cache: {} };

  function qs(name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : null;
  }

  function byId(id) {
    for (var i = 0; i < state.weeks.length; i++) {
      if (state.weeks[i].id === id) return state.weeks[i];
    }
    return null;
  }

  function urlFor(id) { return '?w=' + encodeURIComponent(id); }

  /* weeks.json 의 file 값은 루트 기준 상대경로입니다. 절대 주소가 들어와도 그대로 쓰도록 합니다. */
  function fileFor(w) {
    var f = String((w && w.file) || '');
    if (!f || /^([a-z][a-z0-9+.-]*:)?\/\//i.test(f) || f.charAt(0) === '/') return f;
    return ROOT + f;
  }

  function scrollTop(smooth) {
    try { window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' }); }
    catch (e) { window.scrollTo(0, 0); }
  }

  function fetchText(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status + ' ' + r.statusText);
      return r.text();
    });
  }

  /* ---------- 탭 ---------- */

  function renderTabs() {
    tabRoot.innerHTML = '';
    state.weeks.forEach(function (w, i) {
      var a = document.createElement('a');
      a.className = 'wk';
      a.href = urlFor(w.id);
      a.setAttribute('data-week', w.id);
      a.innerHTML =
        '<span class="d">' + w.label + (i === 0 ? '<span class="new">최근</span>' : '') + '</span>' +
        '<span class="r">' + (w.range || '') + '</span>';
      tabRoot.appendChild(a);
    });
  }

  function setActive(id) {
    var links = tabRoot.querySelectorAll('a.wk');
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute('data-week') === id) links[i].setAttribute('aria-current', 'page');
      else links[i].removeAttribute('aria-current');
    }
    var act = tabRoot.querySelector('a.wk[aria-current="page"]');
    if (act && act.scrollIntoView) {
      try { act.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {}
    }
  }

  /* ---------- 주 이동 링크 (본문 아래) ---------- */

  function addWeekNav(w) {
    var i = state.weeks.indexOf(w);
    var older = state.weeks[i + 1];
    var newer = state.weeks[i - 1];
    if (!older && !newer) return;

    var nav = document.createElement('nav');
    nav.className = 'wknav';
    nav.setAttribute('aria-label', '주 이동');
    var html = '';
    html += older
      ? '<a href="' + urlFor(older.id) + '" data-week="' + older.id + '">← ' + (older.range || older.label) + '</a>'
      : '<span class="sp"></span>';
    html += newer
      ? '<a href="' + urlFor(newer.id) + '" data-week="' + newer.id + '">' + (newer.range || newer.label) + ' →</a>'
      : '<span class="sp"></span>';
    nav.innerHTML = html;
    weekRoot.appendChild(nav);
  }

  /* ---------- 본문 ---------- */

  function paint(w, html, opts) {
    weekRoot.innerHTML = html;
    weekRoot.setAttribute('data-week', w.id);
    state.cur = w.id;
    setActive(w.id);
    document.title = SITE + ' ' + w.label + ' · 박종익 원장';
    addWeekNav(w);
    if (opts && opts.push) {
      try { history.pushState({ w: w.id }, '', urlFor(w.id)); } catch (e) { location.search = urlFor(w.id); }
    }
    if (opts && opts.toTop) scrollTop(true);
  }

  function showLoading(w) {
    weekRoot.innerHTML = '<p class="wkload">' + (w.title || w.id) + ' 성과를 불러오는 중입니다…</p>';
  }

  function loadWeek(w, opts) {
    if (state.cache[w.id]) { paint(w, state.cache[w.id], opts); return; }
    if (state.cur !== w.id) showLoading(w);
    fetchText(fileFor(w)).then(function (html) {
      state.cache[w.id] = html;
      paint(w, html, opts);
    }).catch(function (err) {
      weekRoot.innerHTML =
        '<p class="wkload">이 주의 성과를 불러오지 못했습니다.<br>' +
        '잠시 뒤 다시 열어 보시거나 <a href="' + fileFor(w) + '">이 주 페이지</a>를 직접 열어 보세요.<br>' +
        '<span style="font-size:12px;color:#8a9a95">(' + w.id + ' · ' + err.message + ')</span></p>';
    });
  }

  /* ---------- 연결 ---------- */

  document.addEventListener('click', function (e) {
    var el = e.target;
    while (el && el !== document.body && !(el.tagName === 'A' && el.hasAttribute('data-week'))) {
      el = el.parentNode;
    }
    if (!el || el === document.body) return;
    e.preventDefault();
    var id = el.getAttribute('data-week');
    if (id === state.cur) { scrollTop(true); return; }
    var w = byId(id);
    if (w) loadWeek(w, { push: true, toTop: true });
  });

  window.addEventListener('popstate', function () {
    var id = qs('w');
    var w = (id && byId(id)) || state.weeks[0];
    if (w) loadWeek(w, { toTop: false });
  });

  function boot() {
    fetchText(MANIFEST).then(function (txt) {
      var data = JSON.parse(txt);
      var list = Array.isArray(data) ? data : (data.weeks || []);
      list = list.filter(function (w) { return w && w.id && w.file; });
      list.sort(function (a, b) { return a.id < b.id ? 1 : (a.id > b.id ? -1 : 0); });
      if (!list.length) throw new Error('주차 데이터가 없습니다');
      state.weeks = list;
      renderTabs();

      var want = qs('w');
      var w = want ? byId(want) : null;
      if (want && !w) {
        /* 없는 주차를 가리키는 링크는 최근 주를 보여 주고 주소를 정리합니다. */
        try { history.replaceState(null, '', location.pathname); } catch (e) {}
      }
      loadWeek(w || list[0], { toTop: false });
    }).catch(function (err) {
      weekRoot.innerHTML =
        '<p class="wkload">주차 목록을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.<br>' +
        '<span style="font-size:12px;color:#8a9a95">(' + err.message + ')</span></p>';
    });
  }

  boot();
})();
