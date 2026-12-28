/* أفكار كروبسا — تشيك ليست. بيانات محلية بس (localStorage)، من غير أي سيرفر. */
(function () {
  var KEY = 'cropsa-ideas-v1';
  var D = window.IDEAS;
  var state = load();
  var tab = (location.hash || '#fb').replace('#', '');
  var PLAT = ['fb', 'li', 'ig'];
  if (tab !== 'summary' && tab !== 'intros' && tab !== 'team' && !D.cards[tab]) tab = 'fb';
  var filter = 'all';
  var showDup = false;
  var catFilter = '';
  var placeFilter = '';
  var pillarFilter = '';
  var PILLARS = ['كشكول الواحد', 'الأجل والتمويل الإسلامي', 'محل زراعي على تليفونك'];
  function pillarOf(c, st) { return (st && st.pillar != null) ? st.pillar : (c.pillar || ''); }
  var monthFilter = '';
  var weekFilter = '';
  var OKEY = 'cropsa-ideas-order-v1';
  var order = loadOrder();
  function loadOrder() {
    try { return JSON.parse(localStorage.getItem(OKEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveOrder() {
    try { localStorage.setItem(OKEY, JSON.stringify(order)); } catch (e) {}
  }
  function weekKeyOf(p, c) { return p + '|' + (c.month || '') + '|' + (c.week || ''); }
  function orderedCards(p) {
    var cards = D.cards[p] || [];
    var out = [], i = 0;
    while (i < cards.length) {
      var k = weekKeyOf(p, cards[i]);
      var grp = [];
      while (i < cards.length && weekKeyOf(p, cards[i]) === k) { grp.push(cards[i]); i++; }
      var ord = order[k];
      if (ord && ord.length) {
        var idx = {};
        ord.forEach(function (id, n) { idx[id] = n; });
        grp = grp.map(function (c, n) { return { c: c, r: (idx[c.id] === undefined ? 10000 + n : idx[c.id]) }; })
                 .sort(function (a, b) { return a.r - b.r; })
                 .map(function (x) { return x.c; });
      } else if (window.CROPSA_ARRANGE) {
        // مفيش ترتيب يدوي للأسبوع ده: نجمّع الأفكار المتشابهة جنب بعض
        var g = window.CROPSA_ARRANGE(p, grp, cards);
        if (g && g.length === grp.length) grp = g;
      }
      out = out.concat(grp);
    }
    return out;
  }
  function moveCard(id, dir) {
    var cards = orderedCards(tab);
    var card = cards.filter(function (c) { return c.id === id; })[0];
    if (!card) return;
    var k = weekKeyOf(tab, card);
    var grp = cards.filter(function (c) { return weekKeyOf(tab, c) === k; });
    var i = -1;
    grp.forEach(function (c, n) { if (c.id === id) i = n; });
    var j = i + dir;
    if (i < 0 || j < 0 || j >= grp.length) return;
    var ids = grp.map(function (c) { return c.id; });
    var t = ids[i]; ids[i] = ids[j]; ids[j] = t;
    order[k] = ids;
    saveOrder();
    render();
  }
  var LKEY = 'cropsa-ideas-locks-v1';
  var locks = loadLocks();
  function loadLocks() {
    try { return JSON.parse(localStorage.getItem(LKEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveLocks() {
    try { localStorage.setItem(LKEY, JSON.stringify(locks)); } catch (e) {}
  }
  function ideaCount(n) {
    if (n === 1) return 'فكرة واحدة';
    if (n === 2) return 'فكرتين';
    if (n <= 10) return n + ' أفكار';
    return n + ' فكرة';
  }
  function lockKey(c) { return tab + '|' + (c.month || '') + '|' + (c.week || ''); }
  function passes(c, st) {
    if (c.dupOf && !showDup) return false;
    if (filter === 'picked' && !st.done) return false;
    if (filter === 'todo' && st.done) return false;
    if (catFilter && (c.category || 'غير مصنّف') !== catFilter) return false;
    if (monthFilter && (c.month || '') !== monthFilter) return false;
    if (weekFilter && (c.week || '') !== weekFilter) return false;
    if (placeFilter === 'out' && !(c.place && c.place !== 'office')) return false;
    if (placeFilter === 'office' && (c.place && c.place !== 'office')) return false;
    if (placeFilter === 'char' && !(c.chars && c.chars.length)) return false;
    if (placeFilter === 'nochar' && (c.chars && c.chars.length)) return false;
    if (pillarFilter === '__none') { if (pillarOf(c, st)) return false; }
    else if (pillarFilter && pillarOf(c, st) !== pillarFilter) return false;
    return true;
  }

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function get(id) {
    if (!state[id]) state[id] = { done: false, type: '', time: '', form: '', series: '', note: '', chars: null, laterMonth: '', laterWeek: '', pillar: null };
    if (state[id].chars === undefined) state[id].chars = null;
    return state[id];
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function linkify(t) {
    return esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener" dir="ltr">$1</a>');
  }
  function stars(n) {
    n = Math.max(0, Math.min(5, n || 0));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }
  var SKEY = 'cropsa-ideas-series-v1';
  var custom = loadSeries();
  function loadSeries() {
    try { return JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveSeries() {
    try { localStorage.setItem(SKEY, JSON.stringify(custom)); } catch (e) {}
  }
  function clean(s) { return String(s == null ? '' : s).replace(/[»«"'’‘]/g, '').trim(); }
  function seriesList() {
    var out = [];
    (D.series[tab] || []).concat(custom[tab] || []).forEach(function (x) {
      var v = clean(x);
      if (v && out.indexOf(v) < 0) out.push(v);
    });
    return out;
  }
  function placeLabel(c) {
    if (!c.place || c.place === 'office') return '';
    return c.place === 'mixed' ? 'تصوير بره + جوه المكتب' : 'تصوير بره المكتب';
  }
  function cardChars(c, st) {
    return (st.chars === null || st.chars === undefined) ? (c.chars || []).slice() : st.chars;
  }

  /* ===== الأسبوع: حد ٤ بوستات · الأيام · مراجعة الأسبوع · فريق الإبداع ===== */
  var MAXW = 4;
  var DKEY = 'cropsa-ideas-days-v1';
  var days = loadDays();
  function loadDays() {
    try { return JSON.parse(localStorage.getItem(DKEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveDays() {
    try { localStorage.setItem(DKEY, JSON.stringify(days)); } catch (e) {}
  }
  var AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function arNum(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function slug(s) { return String(s == null ? '' : s).replace(/[^0-9a-zA-Z\u0600-\u06FF]+/g, '-'); }
  function weekKey(month, week) { return tab + '|' + (month || '') + '|' + (week || ''); }
  function weekIsoOf(month, week) {
    var out = '';
    (D.cards[tab] || []).forEach(function (c) {
      if ((c.month || '') === (month || '') && (c.week || '') === (week || '') && c.iso) {
        if (!out || c.iso < out) out = c.iso;
      }
    });
    return out;
  }
  function dayOptions(iso) {
    if (!iso) return [];
    var p = String(iso).split('-');
    var base = Date.UTC(+p[0], (+p[1] || 1) - 1, +p[2] || 1), out = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(base + i * 86400000);
      out.push(AR_DAYS[d.getUTCDay()] + ' ' + arNum(d.getUTCDate()) + '/' + arNum(d.getUTCMonth() + 1));
    }
    return out;
  }
  function weekChosen(month, week) {
    var k = (month || '') + '|' + (week || '');
    var mv = moved[tab + '|' + k] || {};
    return (D.cards[tab] || []).filter(function (c) {
      return ((c.month || '') + '|' + (c.week || '')) === k && get(c.id).done && !mv[c.id];
    });
  }
  function weekSeq() {
    var out = [], seen = {};
    (D.cards[tab] || []).forEach(function (c) {
      var k = weekKey(c.month || '', c.week || '');
      if (seen[k]) return;
      seen[k] = 1;
      out.push({ key: k, month: c.month || '', week: c.week || '', iso: weekIsoOf(c.month || '', c.week || ''), n: out.length + 1 });
    });
    return out;
  }
  function currentWeekKey() {
    var seq = weekSeq();
    for (var i = 0; i < seq.length; i++) {
      if (seq[i].week === 'من غير ميعاد') continue;
      if (!locks[seq[i].key]) return seq[i].key;
    }
    return '';
  }
  function dayOf(c) {
    var plat = tab;
    if (!D.cards[plat] || !D.cards[plat].some(function (x) { return x.id === c.id; })) {
      plat = PLAT.filter(function (p) { return (D.cards[p] || []).some(function (x) { return x.id === c.id; }); })[0] || tab;
    }
    return (days[plat + '|' + (c.month || '') + '|' + (c.week || '')] || {})[c.id] || '';
  }
  function reviewFoot(n, missing, lk) {
    var out;
    if (n >= MAXW) out = 'خلاص، خلصت الأربعة بتوع الأسبوع ده.';
    else out = 'مختار ' + n + ' من ' + MAXW + ' — لسه فاضل ' + (MAXW - n) + ' في الأسبوع';
    if (n > MAXW) out += ' (+' + (n - MAXW) + ' على مسؤوليتك)';
    if (missing) out += ' · ' + missing + ' بوست من غير يوم';
    else out += ' · كل البوستات ليها يوم';
    return out;
  }
  function reviewHtml(month, week) {
    if (!week || week === 'من غير ميعاد') return '';
    var chosen = weekChosen(month, week);
    if (!chosen.length) return '';
    var wk = weekKey(month, week);
    var lk = locks[wk];
    var opts = dayOptions(weekIsoOf(month, week));
    var saved = days[wk] || {};
    var missing = chosen.filter(function (c) { return !saved[c.id]; }).length;
    var rows = chosen.map(function (c) {
      var v = saved[c.id] || '';
      return '<div class="rrow">' +
        '<span class="rn">#' + c.num + '</span>' +
        '<span class="rt">' + esc(c.title) + '</span>' +
        '<select data-day="' + esc(wk) + '" data-id="' + esc(c.id) + '"' + (lk ? ' disabled' : '') + ' aria-label="يوم البوست">' +
          '<option value="">' + (opts.length ? 'اختار اليوم' : 'مفيش أيام') + '</option>' +
          opts.map(function (d) { return '<option value="' + esc(d) + '"' + (v === d ? ' selected' : '') + '>' + esc(d) + '</option>'; }).join('') +
        '</select></div>';
    }).join('');
    var mix = mixLine(chosen);
    return '<div class="review' + (lk ? ' locked' : '') + '" id="rv-' + esc(slug(wk)) + '">' +
      '<div class="review-head"><b>مراجعة الأسبوع</b><span>' +
        (lk ? 'الأسبوع مقفول — الأيام ثابتة. افتحه لو عايز تغيّر.' : 'حدد يوم كل بوست بنفسك — مفيش أيام بتتحدد لوحدها') +
      '</span></div>' +
      (mix ? '<p class="mixline">' + esc(mix) + '</p>' : '') + rows +
      '<p class="rfoot' + ((missing || chosen.length > MAXW) ? ' warn' : '') + '">' + reviewFoot(chosen.length, missing, lk) + '</p>' +
      '<div class="r-actions">' +
        '<button type="button" class="mbtn ok rdl" data-m="' + esc(month || '') + '" data-w="' + esc(week || '') + '">حمّل الأسبوع PDF</button>' +
        '<span class="r-note">بيطلع النص الكامل + الأيام + المرجع' + (lk ? ' — الأسبوع مقفول' : '') + '</span>' +
      '</div>' +
    '</div>';
  }
  function wireReview(root) {
    (root || document).querySelectorAll('.rdl').forEach(function (b) {
      if (b.getAttribute('data-wired')) return;
      b.setAttribute('data-wired', '1');
      b.addEventListener('click', function () {
        exportWeekPdf(b.getAttribute('data-m'), b.getAttribute('data-w'));
      });
    });
    (root || document).querySelectorAll('select[data-day]').forEach(function (sel) {
      if (sel.getAttribute('data-wired')) return;
      sel.setAttribute('data-wired', '1');
      sel.addEventListener('change', function () {
        var wk = sel.getAttribute('data-day'), id = sel.getAttribute('data-id');
        var d = days[wk] || (days[wk] = {});
        if (sel.value) d[id] = sel.value; else delete d[id];
        saveDays();
        var parts = wk.split('|');
        var chosen = weekChosen(parts[1] || '', parts[2] || '');
        var saved = days[wk] || {};
        var missing = chosen.filter(function (c) { return !saved[c.id]; }).length;
        var box = sel.closest ? sel.closest('.review') : null;
        if (box) {
          var f = box.querySelector('.rfoot');
          if (f) {
            f.textContent = reviewFoot(chosen.length, missing, locks[wk]);
            f.classList.toggle('warn', missing > 0 || chosen.length > MAXW);
          }
        }
      });
    });
  }
  function refreshReview(month, week) {
    var wk = weekKey(month, week);
    var el = document.getElementById('rv-' + slug(wk));
    var html = reviewHtml(month, week);
    if (!el) {
      if (!html) return;
      var grid = document.getElementById('wg-' + slug(wk));
      if (!grid) {
        var grids = document.querySelectorAll('.wk-grid');
        grid = grids[grids.length - 1];
      }
      if (grid && grid.parentNode) {
        var tmp = document.createElement('div');
        tmp.innerHTML = html;
        grid.parentNode.insertBefore(tmp.firstChild, grid.nextSibling);
        wireReview(document);
      }
      return;
    }
    if (!html) { el.parentNode.removeChild(el); return; }
    var box = document.createElement('div');
    box.innerHTML = html;
    el.parentNode.replaceChild(box.firstChild, el);
    wireReview(document);
  }

  /* ===== أسبوع واحد في الشاشة · تجاوز الحد · تغيير الميعاد ===== */
  var VKEY = 'cropsa-ideas-view-v1';
  var views = loadViews();
  function loadViews() { try { return JSON.parse(localStorage.getItem(VKEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveViews() { try { localStorage.setItem(VKEY, JSON.stringify(views)); } catch (e) {} }
  var OVKEY = 'cropsa-ideas-over-v1';
  var overs = loadOvers();
  function loadOvers() { try { return JSON.parse(localStorage.getItem(OVKEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveOvers() { try { localStorage.setItem(OVKEY, JSON.stringify(overs)); } catch (e) {} }
  function setOver(key, id, on) {
    var o = overs[key] || (overs[key] = {});
    if (on) o[id] = new Date().toISOString();
    else { delete o[id]; if (!Object.keys(o).length) delete overs[key]; }
    saveOvers();
  }
  var MVKEY = 'cropsa-ideas-moved-v1';
  var moved = loadMoved();
  function loadMoved() { try { return JSON.parse(localStorage.getItem(MVKEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveMoved() { try { localStorage.setItem(MVKEY, JSON.stringify(moved)); } catch (e) {} }
  function setMoved(key, id, date) { var m = moved[key] || (moved[key] = {}); m[id] = date; saveMoved(); }
  function unmove(key, id) {
    if (!moved[key]) return;
    delete moved[key][id];
    if (!Object.keys(moved[key]).length) delete moved[key];
    saveMoved();
  }
  function isMovedP(plat, c) { return !!((moved[plat + '|' + (c.month || '') + '|' + (c.week || '')] || {})[c.id]); }
  function isMoved(c) { return isMovedP(tab, c); }
  function movedDate(c) { return (moved[tab + '|' + (c.month || '') + '|' + (c.week || '')] || {})[c.id] || ''; }
  function fmtIso(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    var d = new Date(Date.UTC(+p[0], (+p[1] || 1) - 1, +p[2] || 1));
    return AR_DAYS[d.getUTCDay()] + ' ' + arNum(d.getUTCDate()) + '/' + arNum(d.getUTCMonth() + 1) + '/' + p[0];
  }
  function resolveWeek(seq) {
    if (!seq.length) return null;
    var pick = null;
    if (weekFilter) {
      pick = seq.filter(function (w) { return w.week === weekFilter && (!monthFilter || w.month === monthFilter); })[0] || null;
    }
    if (!pick && views[tab]) pick = seq.filter(function (w) { return w.key === views[tab]; })[0] || null;
    if (!pick && monthFilter) pick = seq.filter(function (w) { return w.month === monthFilter; })[0] || null;
    if (!pick) pick = seq.filter(function (w) { return w.week !== 'من غير ميعاد'; })[0] || seq[0];
    return pick;
  }
  function gotoWeek(key) {
    var seq = weekSeq();
    var w = seq.filter(function (x) { return x.key === key; })[0];
    if (!w) return;
    views[tab] = key;
    saveViews();
    weekFilter = '';
    monthFilter = w.month;
    render();
    window.scrollTo(0, 0);
  }
  function weekNav(seq, cur) {
    var i = seq.indexOf(cur), prev = seq[i - 1], next = seq[i + 1];
    var here = currentWeekKey();
    return '<div class="wk-nav">' +
      '<button type="button" class="navbtn" data-nav="' + (prev ? esc(prev.key) : '') + '"' + (prev ? '' : ' disabled') + '>‹ الأسبوع السابق</button>' +
      '<div class="wk-nav-mid"><b>الأسبوع ' + cur.n + ' من ' + seq.length + '</b><span>' + esc(cur.month) + '</span>' +
        (here && cur.key !== here ? '<button type="button" class="navhere" data-nav="' + esc(here) + '">روح للأسبوع الحالي</button>' : '') +
      '</div>' +
      '<button type="button" class="navbtn" data-nav="' + (next ? esc(next.key) : '') + '"' + (next ? '' : ' disabled') + '>الأسبوع اللي بعده ›</button>' +
    '</div>';
  }
  function movedHtml(month, week) {
    if (!week || week === 'من غير ميعاد') return '';
    var mv = moved[weekKey(month, week)] || {};
    var ids = Object.keys(mv);
    if (!ids.length) return '';
    var rows = ids.map(function (id) {
      var c = (D.cards[tab] || []).filter(function (x) { return x.id === id; })[0];
      if (!c) return '';
      return '<div class="rrow"><span class="rn">#' + c.num + '</span>' +
        '<span class="rt">' + esc(c.title) + '</span>' +
        '<span class="daypill alt">' + esc(fmtIso(mv[id])) + '</span>' +
        '<button type="button" class="unmove" data-id="' + esc(id) + '">رجّعها للأسبوع</button></div>';
    }).join('');
    return '<div class="review moved"><div class="review-head"><b>مجدولة في ميعاد تاني</b><span>اتنقلت من الأسبوع ده — مش محسوبة في الـ' + MAXW + '</span></div>' + rows + '</div>';
  }
  function openModal(o) {
    var back = document.getElementById('modal');
    if (!back) return;
    document.getElementById('m-ttl').textContent = o.title || '';
    document.getElementById('m-txt').textContent = o.text || '';
    var body = document.getElementById('m-body');
    body.innerHTML = o.body || '';
    var ok = document.getElementById('m-ok'), no = document.getElementById('m-no');
    ok.textContent = o.ok || 'تمام';
    no.textContent = o.no || 'إلغاء';
    function close() { back.hidden = true; ok.onclick = null; no.onclick = null; back.onclick = null; }
    ok.onclick = function () { var r = o.onOk ? o.onOk(body) : true; if (r !== false) close(); };
    no.onclick = function () { if (o.onNo) o.onNo(); close(); };
    back.onclick = function (e) { if (e.target === back) close(); };
    back.hidden = false;
    if (o.after) o.after(body);
  }
  function applyDone(c, on, full) {
    get(c.id).done = on;
    save();
    if (full || filter !== 'all') { render(); return; }
    var el = document.getElementById('c-' + c.num);
    if (el) el.classList.toggle('done', on);
    var cb = el ? el.querySelector('.chk') : null;
    if (cb) cb.checked = on;
    updateCounts();
    refreshReview(c.month || '', c.week || '');
    var n = weekChosen(c.month || '', c.week || '').length;
    if (on && n === MAXW) { toast('خلاص، خلصت الأربعة بتوع الأسبوع ده.'); return; }
    var o = counts().w[((c.month || '') + '|' + (c.week || 'من غير ميعاد'))] || { all: 0, done: 0 };
    toast(postsLine(o.done, c.week || 'من غير ميعاد'));
  }
  function askOverride(c) {
    var k = weekKey(c.month || '', c.week || '');
    openModal({
      title: 'ده الخامس في الأسبوع — على مسؤوليتك؟',
      text: '#' + c.num + ' «' + c.title + '» هيبقى الخامس في أسبوع ' + c.week + '. الأسبوع مفروض ياخد ' + MAXW + ' بوستات بس.',
      ok: 'أيوه، على مسؤوليتي',
      no: 'لأ، أشيله',
      onOk: function () {
        setOver(k, c.id, true);
        applyDone(c, true, true);
        toast('اتسجل على مسؤوليتك — بقى عندك ' + weekChosen(c.month || '', c.week || '').length + ' في الأسبوع ده.');
      }
    });
  }
  function askReschedule(c) {
    var k = weekKey(c.month || '', c.week || '');
    var seq = weekSeq(), myIdx = -1;
    seq.forEach(function (w, i) { if (w.key === k) myIdx = i; });
    var chips = seq.slice(myIdx + 1).filter(function (w) { return w.week !== 'من غير ميعاد' && w.iso; }).slice(0, 12)
      .map(function (w) { return '<button type="button" class="wkchip" data-d="' + esc(w.iso) + '">أسبوع ' + esc(w.week) + '</button>'; }).join('');
    openModal({
      title: 'إيه رأيك نغيّر الميعاد؟',
      text: 'أسبوع ' + c.week + ' اتملى. اختار ميعاد تاني لفكرة #' + c.num + ' «' + c.title + '» — يوم من أسبوع تاني، أو تاريخ محدد.',
      body: '<div class="dpick"><label for="m-date">التاريخ الجديد</label><input type="date" id="m-date"></div>' +
            (chips ? '<div class="wkchips">' + chips + '</div>' : ''),
      ok: 'سجّلها في الميعاد ده',
      no: 'إلغاء',
      after: function (body) {
        var inp = body.querySelector('#m-date');
        body.querySelectorAll('.wkchip').forEach(function (b) {
          b.addEventListener('click', function () {
            if (inp) inp.value = b.getAttribute('data-d');
            body.querySelectorAll('.wkchip').forEach(function (x) { x.classList.toggle('on', x === b); });
          });
        });
        if (inp && inp.focus) inp.focus();
      },
      onOk: function (body) {
        var inp = body.querySelector('#m-date');
        var v = inp ? inp.value : '';
        if (!v) { toast('اختار تاريخ الأول.'); return false; }
        setMoved(k, c.id, v);
        setOver(k, c.id, false);
        get(c.id).done = true;
        save();
        render();
        toast('اتسجلت في ' + fmtIso(v) + ' — وشيلناها من عدّاد أسبوع ' + c.week + '.');
      }
    });
  }

  function render() {
    document.querySelectorAll('#tabs a').forEach(function (a) {
      a.classList.toggle('on', a.getAttribute('data-tab') === tab);
    });
    var actTab = document.querySelector('#tabs a.on');
    if (actTab && actTab.scrollIntoView) {
      try { actTab.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {}
    }
    fillFilters();
    fillMonthWeek();
    if (tab === 'summary') { renderSummary(); return; }
    if (tab === 'intros') { renderIntros(); return; }
    if (tab === 'team') { renderTeam(); return; }
    var all = orderedCards(tab);
    var tw = document.querySelector('.tools');
    if (tw) tw.style.display = '';
    var picked = all.filter(function (c) { return get(c.id).done && !isMoved(c); }).length;
    var hid = all.filter(function (c) { return c.dupOf; }).length;
    document.getElementById('prog').textContent = 'مختارة ' + picked + ' من ' + all.length +
      (hid && !showDup ? ' · ' + hid + ' مكرر مخفي' : '');

    var seq = weekSeq();
    var cur = resolveWeek(seq);
    if (!cur) {
      document.getElementById('main').innerHTML = '<p class="empty">مفيش أسابيع في الفلتر ده.</p>';
      return;
    }
    var hereKey = currentWeekKey();
    var real = !!cur.week && cur.week !== 'من غير ميعاد';
    var lk = locks[cur.key];
    var monthGoal = '', weekGoal = '';
    (D.cards[tab] || []).forEach(function (c) {
      if ((c.month || '') !== cur.month) return;
      if (!monthGoal && c.monthGoal) monthGoal = c.monthGoal;
      if (!weekGoal && (c.week || '') === cur.week && c.weekGoal) weekGoal = c.weekGoal;
    });

    var html = weekNav(seq, cur);
    html += '<h2 class="month">' + esc(cur.month) + '</h2>';
    if (monthGoal) html += '<p class="goal"><b>هدف الشهر في الخطة:</b> ' + esc(monthGoal) + '</p>';
    html += '<h3 class="week' + (lk ? ' locked' : '') + '">' + (real ? 'أسبوع ' + esc(cur.week) : 'أفكار من غير ميعاد') +
      '<span class="cnt" data-cnt="week" data-w="' + esc(cur.month + '|' + cur.week) + '"' + (real ? ' data-cap="' + MAXW + '"' : '') + '></span>' +
      (real && (cur.month + '|' + cur.week) === hereKey ? '<span class="nowpill">إنت هنا</span>' : '') +
      (order[cur.key] ? '<button type="button" class="ordreset" data-k="' + esc(cur.key) + '">رجّع ترتيب الخطة</button>' : '') +
      (real
        ? (lk
            ? '<span class="lockpill">مقفول — ' + ideaCount(lk.items.length) + '</span><button type="button" class="unlockbtn" data-lk="' + esc(cur.key) + '">فتح</button>'
            : '<button type="button" class="lockbtn" data-lk="' + esc(cur.key) + '">اقفل الأسبوع</button>')
        : '') +
      (real ? '<button type="button" class="dlweek" data-m="' + esc(cur.month) + '" data-w="' + esc(cur.week) + '">تحميل الأسبوع</button>' : '') +
      '</h3>';
    if (weekGoal) html += '<p class="goal"><b>هدف الأسبوع في الخطة:</b> ' + esc(weekGoal) + '</p>';
    if (real) html += '<p class="swipehint">٣ كروت في الصف — اسحب جوه الصف تشوف باقي أفكار الأسبوع</p>';

    var shown = all.filter(function (c) {
      return (c.month || '') === cur.month && (c.week || '') === cur.week && passes(c, get(c.id));
    });
    if (!shown.length) html += '<p class="empty">مفيش أفكار في الفلتر ده جوه الأسبوع.</p>';
    else html += '<div class="wk-grid" id="wg-' + esc(slug(cur.key)) + '">' +
      shown.map(function (c) { return cardHtml(c, get(c.id)); }).join('') + '</div>';

    html += reviewHtml(cur.month, cur.week);
    html += movedHtml(cur.month, cur.week);
    document.getElementById('main').innerHTML = html;
    wire();
    updateCounts();
  }

  function fillFilters() {
    var sel = document.getElementById('f-cat');
    if (!sel) return;
    var cats = {}, order = [];
    var src = tab === 'summary' ? [].concat(D.cards.fb, D.cards.li, D.cards.ig) : (D.cards[tab] || []);
    src.forEach(function (c) {
      var k = c.category || 'غير مصنّف';
      if (!cats[k]) { cats[k] = 0; order.push(k); }
      cats[k]++;
    });
    var sig = order.join('|');
    if (sel.getAttribute('data-sig') !== sig) {
      sel.innerHTML = '<option value="">الكل</option>' + order.map(function (k) {
        return '<option value="' + esc(k) + '">' + esc(k) + ' (' + cats[k] + ')</option>';
      }).join('');
      sel.setAttribute('data-sig', sig);
    }
    sel.value = catFilter;
  }
  function fillMonthWeek() {
    var ms = document.getElementById('f-month');
    var ws = document.getElementById('f-week');
    if (!ms || !ws) return;
    var months = [];
    if (tab === 'summary') {
      var seen = {};
      PLAT.forEach(function (p) {
        (D.months[p] || []).forEach(function (m) {
          if (!seen[m.key]) { seen[m.key] = { key: m.key, weeks: [] }; months.push(seen[m.key]); }
          (m.weeks || []).forEach(function (w) {
            if (seen[m.key].weeks.indexOf(w.label) < 0) seen[m.key].weeks.push(w.label);
          });
        });
      });
    } else {
      months = (D.months[tab] || []).map(function (m) {
        return { key: m.key, weeks: (m.weeks || []).map(function (w) { return w.label; }) };
      });
    }
    var sig = months.map(function (m) { return m.key; }).join('|');
    if (ms.getAttribute('data-sig') !== sig) {
      ms.innerHTML = '<option value="">الكل</option>' + months.map(function (m) {
        return '<option value="' + esc(m.key) + '">' + esc(m.key) + '</option>';
      }).join('');
      ms.setAttribute('data-sig', sig);
    }
    ms.value = monthFilter;
    var weeks = [];
    months.forEach(function (m) { if (!monthFilter || m.key === monthFilter) m.weeks.forEach(function (w) { if (weeks.indexOf(w) < 0) weeks.push(w); }); });
    var wsig = weeks.join('|');
    if (ws.getAttribute('data-sig') !== wsig) {
      ws.innerHTML = '<option value="">الكل</option>' + weeks.map(function (w) {
        return '<option value="' + esc(w) + '">أسبوع ' + esc(w) + '</option>';
      }).join('');
      ws.setAttribute('data-sig', wsig);
    }
    ws.value = weekFilter;
  }
  function countsFor(plat) {
    var cards = D.cards[plat] || [], w = {}, m = {}, tot = { all: cards.length, done: 0, shoot: 0 };
    cards.forEach(function (c) {
      var k = (c.month || '') + '|' + (c.week || 'من غير ميعاد'), mk = c.month || '';
      w[k] = w[k] || { all: 0, done: 0, shoot: 0 };
      m[mk] = m[mk] || { all: 0, done: 0, shoot: 0 };
      w[k].all++; m[mk].all++;
      if (c.place && c.place !== 'office') { w[k].shoot++; m[mk].shoot++; tot.shoot++; }
      if (get(c.id).done && !isMovedP(plat, c)) { w[k].done++; m[mk].done++; tot.done++; }
    });
    return { w: w, m: m, tot: tot };
  }
  function counts() {
    if (tab !== 'summary') return countsFor(tab);
    var all = { w: {}, m: {}, tot: { all: 0, done: 0, shoot: 0 } };
    PLAT.forEach(function (p) {
      var c = countsFor(p);
      all.tot.all += c.tot.all; all.tot.done += c.tot.done; all.tot.shoot += c.tot.shoot;
      Object.keys(c.m).forEach(function (k) { all.m[p + '|' + k] = c.m[k]; });
    });
    return all;
  }
  function cntText(o) { return 'مختار ' + o.done + ' من ' + o.all; }
  function updateCounts() {
    var cc = counts();
    document.getElementById('prog').textContent = 'مختارة ' + cc.tot.done + ' من ' + cc.tot.all;
    document.querySelectorAll('.cnt[data-cnt="week"]').forEach(function (el) {
      var o = cc.w[el.getAttribute('data-w')] || { all: 0, done: 0 };
      var cap = el.getAttribute('data-cap');
      el.textContent = cap ? ('مختار ' + o.done + ' من ' + cap) : cntText(o);
      el.classList.toggle('has', o.done > 0);
      el.classList.toggle('over', !!cap && o.done > +cap);
    });
  }
  var toastT = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.remove('show'); }, 3200);
  }
  function postsLine(n, week) {
    var where = (week === 'من غير ميعاد' ? 'في الأفكار اللي من غير ميعاد' : 'في أسبوع ' + week);
    if (!n) return 'مفيش بوستات مختارة ' + where;
    if (n === 1) return 'بقى عندك بوست واحد ' + where;
    if (n === 2) return 'بقى عندك بوستين ' + where;
    if (n <= 10) return 'بقى عندك ' + n + ' بوستات ' + where;
    return 'بقى عندك ' + n + ' بوست ' + where;
  }
  function renderIntros() {
    var wrap = document.querySelector('.tools');
    if (wrap) wrap.style.display = 'none';
    var list = D.intros || [];
    var chosen = list.filter(function (x) { return get(x.id).done; }).length;
    document.getElementById('prog').textContent = 'مختار ' + chosen + ' من ' + list.length;
    var html = '<h2 class="month">الإنتروهات</h2>' +
      '<p class="goal">تلات إنتروهات للفيديو، لوحدهم بره كروت الأفكار. <b>مش أساس لأي حاجة</b> — تبص عليهم وتختار اللي يعجبك. المعاينات توصل من وكيل المونتاج وتتحط في مكانها هنا.</p>' +
      '<div class="intros">' + list.map(function (x, i) {
        var st = get(x.id);
        return '<article class="card intro' + (st.done ? ' done' : '') + '" id="c-' + esc(x.id) + '">' +
          '<div class="card-head">' +
            '<input class="chk" type="checkbox" data-id="' + esc(x.id) + '"' + (st.done ? ' checked' : '') + ' aria-label="اخترته">' +
            '<p class="ttl">' + esc(x.name) + '</p>' +
            '<span class="num">' + (i + 1) + '</span>' +
          '</div>' +
          '<div class="badges"><span class="bcat">' + esc(x.tag) + '</span><span class="bpill">' + esc(x.len) + '</span></div>' +
          '<p class="desc">' + esc(x.desc) + '</p>' +
          '<p class="ref"><b>ينفع مع:</b> ' + esc(x.use) + '</p>' +
          '<div class="preview" data-id="' + esc(x.id) + '">' +
            '<div class="ph">مكان المعاينة — فاضي لحد ما توصل من وكيل المونتاج</div>' +
            '<p class="req">لسه مستني معاينة (صورة أو فيديو).</p>' +
          '</div>' +
        '</article>';
      }).join('') + '</div>';
    document.getElementById('main').innerHTML = html;
    document.querySelectorAll('#main .chk').forEach(function (el) {
      el.addEventListener('change', function () {
        get(el.getAttribute('data-id')).done = el.checked;
        save();
        renderIntros();
      });
    });
  }

  var BRIEFS = {};
  function renderTeam() {
    var tw = document.querySelector('.tools');
    if (tw) tw.style.display = 'none';
    var NAMES = { fb: 'فيسبوك', li: 'لينكدإن', ig: 'إنستجرام' };
    var blocks = [], total = 0;
    PLAT.forEach(function (p) {
      var seq = [];
      (D.cards[p] || []).forEach(function (c) {
        var k = (c.month || '') + '|' + (c.week || '');
        if (seq.indexOf(k) < 0) seq.push(k);
      });
      seq.forEach(function (k) {
        var lk = locks[p + '|' + k];
        if (!lk) return;
        var parts = k.split('|');
        var saved = days[p + '|' + k] || {};
        var items = lk.items.map(function (it) {
          return (D.cards[p] || []).filter(function (c) { return c.id === it.id; })[0] || it;
        }).filter(function (c) { return c && c.num; });
        var movedItems = (lk.moved || []).map(function (it) {
          var c = (D.cards[p] || []).filter(function (x) { return x.id === it.id; })[0];
          return c ? { c: c, movedTo: it.movedTo } : null;
        }).filter(Boolean);
        if (!items.length && !movedItems.length) return;
        blocks.push({ plat: p, week: parts[1] || '', lk: lk, items: items, saved: saved, movedItems: movedItems });
        total += items.length + movedItems.length;
      });
    });
    document.getElementById('prog').textContent = total ? (ideaCount(total) + ' جاهزة لفريق التنفيذ') : 'لسه مفيش مشروع مقفول';

    var html = '<h2 class="month">فريق الإبداع</h2>' +
      '<p class="goal">كل أسبوع بتقفله بيوصل هنا جاهز للتنفيذ: <b>وصف الصورة/الفيديو</b>، و<b>الشكل والمكان والشخصيات</b>، و<b>السكريبت — النص الجاهز للنشر</b>، واليوم اللي حددته في مراجعة الأسبوع. زرار «انسخ البريف» بياخد كل حاجة مع بعض.</p>';

    if (!blocks.length) {
      html += '<p class="empty">لسه مفيش مشروع مقفول.<br>من تاب المنصة: اختار لحد ' + MAXW +
        ' بوستات في الأسبوع، حدد الأيام في «مراجعة الأسبوع»، وبعدين دوس «اقفل الأسبوع» — وهتلاقي المشروع هنا.</p>';
    }

    blocks.forEach(function (b) {
      html += '<section class="team-week">' +
        '<div class="tw-head"><b>' + esc(NAMES[b.plat] || b.plat) + ' — أسبوع ' + esc(b.week) + '</b>' +
        '<span>' + ideaCount(b.items.length + (b.movedItems || []).length) + ' · اتقفل ' + esc(String(b.lk.at || '').slice(0, 10)) + '</span></div>';
      b.items.forEach(function (c) { html += teamCardHtml(c, b.saved[c.id] || 'من غير يوم', false); });
      (b.movedItems || []).forEach(function (m) { html += teamCardHtml(m.c, fmtIso(m.movedTo), true); });
      html += '</section>';
    });

    document.getElementById('main').innerHTML = html;
    document.querySelectorAll('.tcopy').forEach(function (b) {
      b.addEventListener('click', function () {
        var txt = BRIEFS[b.getAttribute('data-briefid')] || '';
        if (!txt) return;
        function done() { b.textContent = 'اتنسخ ✓'; setTimeout(function () { b.textContent = 'انسخ البريف كله'; }, 1800); }
        function fallback() {
          var ta = document.createElement('textarea');
          ta.value = txt; ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.focus(); ta.select();
          try { document.execCommand('copy'); done(); } catch (e) { toast('مش قادر ينسخ — اختار النص بإيدك'); }
          ta.remove();
        }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fallback);
        else fallback();
      });
    });
  }

  function teamCardHtml(c, day, alt) {
    var chars = (c.chars && c.chars.length) ? c.chars.join('، ') : 'بدون شخصية';
    var vis = [c.exec, c.idea].filter(Boolean).join('\n');
    var brief = '#' + c.num + ' ' + c.title + '\n' +
      'الشكل: ' + (c.recFmt || c.fmt || '—') + '\n' +
      'المكان: ' + (placeLabel(c) || 'المكتب/المخزن') + '\n' +
      'الشخصيات: ' + chars + '\n' +
      'اليوم: ' + day + '\n' +
      (vis ? 'وصف التنفيذ: ' + vis + '\n' : '') +
      (c.hook ? 'الهوك: ' + c.hook + '\n' : '') +
      (c.ourVersion ? '\nالسكريبت:\n' + c.ourVersion + '\n' : '') +
      (c.note ? '\nملاحظة: ' + c.note : '');
    BRIEFS[c.id] = brief;
    return '<article class="tcard' + (alt ? ' alt' : '') + '">' +
      '<div class="tc-head"><span class="rn">#' + c.num + '</span>' +
        '<h3 class="tc-ttl">' + esc(c.title) + '</h3>' +
        '<span class="daypill' + (alt ? ' alt' : '') + '">' + esc(day) + '</span></div>' +
      '<div class="tc-tags">' +
        '<span><b>الشكل:</b> ' + esc(c.recFmt || c.fmt || '—') + '</span>' +
        '<span><b>المكان:</b> ' + esc(placeLabel(c) || 'المكتب/المخزن') + '</span>' +
        '<span><b>الشخصيات:</b> ' + esc(chars) + '</span>' +
        (alt ? '<span><b>ميعاد تاني</b> — اتنقلت من أسبوعها</span>' : '') +
      '</div>' +
      (vis ? '<div class="tblock"><div class="tb-h">وصف الصورة/الفيديو</div><p class="tb-b">' + esc(vis) + '</p></div>' : '') +
      (c.ourVersion ? '<div class="tblock"><div class="tb-h">السكريبت / النص الجاهز للنشر</div><p class="tb-b">' + esc(c.ourVersion) + '</p></div>' : '') +
      (c.note ? '<p class="ref"><b>ملاحظة:</b> ' + esc(c.note) + '</p>' : '') +
      '<button type="button" class="copybtn tcopy" data-briefid="' + esc(c.id) + '">انسخ البريف كله</button>' +
    '</article>';
  }

  function renderSummary() {
    var tw = document.querySelector('.tools');
    if (tw) tw.style.display = '';
    var all = counts();
    var noPillar = 0;
    PLAT.forEach(function (p) { (D.cards[p] || []).forEach(function (c) { if (!pillarOf(c, get(c.id))) noPillar++; }); });
    document.getElementById('prog').textContent = 'مختارة ' + all.tot.done + ' من ' + all.tot.all;
    var NAMES = { fb: 'فيسبوك', li: 'لينكدإن', ig: 'إنستجرام' };
    var html = '<div class="stats">' +
      '<div class="stat"><div class="k">إجمالي الأفكار</div><div class="v">' + all.tot.all + '</div></div>' +
      '<div class="stat"><div class="k">مختارة</div><div class="v">' + all.tot.done + '</div></div>' +
      '<div class="stat red"><div class="k">محتاجة تصوير بره</div><div class="v">' + all.tot.shoot + '</div></div>' +
      '<div class="stat"><div class="k">باقي</div><div class="v">' + (all.tot.all - all.tot.done) + '</div></div>' +
      '</div>' +
      '<h2 class="month">الأهداف</h2>' +
      '<div class="pillgrid">' +
        PILLARS.map(function (x) {
          var n = 0, dn = 0;
          PLAT.forEach(function (p) { (D.cards[p] || []).forEach(function (c) { if (pillarOf(c, get(c.id)) === x) { n++; if (get(c.id).done) dn++; } }); });
          return '<div class="pillcard"><div class="pk">' + esc(x) + '</div><div class="pv">' + n + '</div><div class="pk">منهم مختار ' + dn + '</div></div>';
        }).join('') +
        '<div class="pillcard none"><div class="pk">من غير هدف من التلاتة</div><div class="pv">' + noPillar + '</div><div class="pk">دوس هنا تشوفهم</div></div>' +
      '</div>' +
      '<p class="pillnote">الجمهور المستهدف لكل فكرة: <b>مزارع وتاجر</b> الاتنين — مفيش فكرة لجانب واحد بس.</p>' +
      '<h2 class="month">الملخص</h2>' +
      '<p class="goal">العدّاد بيتحدّث لوحده مع كل تشيك. إجمالي التلات منصات: <b>' + all.tot.done + ' من ' + all.tot.all + '</b>' +
      (all.tot.shoot ? ' — منهم <b>' + all.tot.shoot + '</b> محتاجين تصوير بره (الكروت الحمرا).' : '') + '</p>';
    PLAT.forEach(function (p) {
      var cc = countsFor(p);
      html += '<h2 class="month">' + esc(NAMES[p]) + '</h2>' +
        '<p class="goal"><b>' + cc.tot.done + ' من ' + cc.tot.all + '</b> مختارة على ' + esc(NAMES[p]) + '</p>';
      var cats = {}, order = [];
      (D.cards[p] || []).forEach(function (c) {
        var k = c.category || 'غير مصنّف';
        if (!cats[k]) { cats[k] = 0; order.push(k); }
        cats[k]++;
      });
      if (order.length) {
        html += '<div class="sum"><h3>التصنيفات</h3>' + order.map(function (k) {
          return '<div class="row"><span>' + esc(k) + '</span><span>' + cats[k] + '</span></div>';
        }).join('') + '</div>';
      }
      var groups = [], gmap = {};
      (D.cards[p] || []).forEach(function (c) {
        var mk = c.month || 'من غير ميعاد';
        if (!gmap[mk]) { gmap[mk] = { label: mk, weeks: [], wmap: {} }; groups.push(gmap[mk]); }
        var wk = c.week || 'من غير ميعاد';
        if (!gmap[mk].wmap[wk]) { gmap[mk].wmap[wk] = { label: wk, o: cc.w[(c.month || '') + '|' + wk] || { all: 0, done: 0 } }; gmap[mk].weeks.push(gmap[mk].wmap[wk]); }
      });
      groups.forEach(function (g) {
        var o = cc.m[g.label] || { all: 0, done: 0 };
        var rows = g.weeks.map(function (w) {
          return '<div class="row"><span>' + (w.label === 'من غير ميعاد' ? w.label : 'أسبوع ' + esc(w.label)) + '</span>' +
            (w.o.shoot ? '<span class="sht">' + w.o.shoot + ' تصوير بره</span>' : '') +
            '<span class="' + (w.o.done ? 'tot' : '') + '">' + cntText(w.o) + '</span></div>';
        }).join('');
        html += '<div class="sum"><h3>' + esc(g.label) + '</h3>' + rows +
          '<div class="row"><span>إجمالي الشهر</span>' + (o.shoot ? '<span class="sht">' + o.shoot + ' تصوير بره</span>' : '') +
          '<span class="tot">' + cntText(o) + '</span></div></div>';
      });
    });
    document.getElementById('main').innerHTML = html;
  }
  function mokey(k) { return k == null ? '' : k; }
  /* ===== ألوان الكروت حسب النوع (وفادي يغيّرها بنفسه) ===== */
  var CKEY = 'cropsa-ideas-color-v1';
  var colors = loadColors();
  function loadColors() { try { return JSON.parse(localStorage.getItem(CKEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveColors() { try { localStorage.setItem(CKEY, JSON.stringify(colors)); } catch (e) {} }
  var COLORS = [
    { k: 'service', n: 'خدمات', one: 'خدمة', c: '#2c786c', s: '#eaf3f0', cats: ['خدمة'], types: ['خدمات', 'شراكة'] },
    { k: 'sell', n: 'بيع وعروض', one: 'بيع/عرض', c: '#b8791f', s: '#fbf4e6', cats: ['عرض', 'بضاعة/منتج'], types: ['بيع', 'عرض الجمعة', 'بضاعة/منتج'] },
    { k: 'learn', n: 'تعليمي وتشخيص', one: 'تعليمي/تشخيص', c: '#5b5178', s: '#efecf6', cats: ['تعليمي/تشخيص'], types: ['تعليمي', 'عيادة'] },
    { k: 'person', n: 'شخصيات', one: 'شخصية', c: '#a8443f', s: '#fbeeed', cats: ['تعريف بشخصية'], types: ['تعريف', 'فريق'] },
    { k: 'trust', n: 'ثقة وكواليس', one: 'ثقة/كواليس', c: '#2f6f9f', s: '#e9f1f8', cats: ['كواليس', 'شهادة عميل'], types: ['ثقة', 'impact'] },
    { k: 'season', n: 'مناسبات وتفاعل', one: 'مناسبة/تفاعل', c: '#a0547c', s: '#f9ecf2', cats: ['مناسبة/موسم', 'تفاعل مع الجمهور'], types: [] },
    { k: 'other', n: 'غير مصنّف', one: 'غير مصنّف', c: '#8a9793', s: '#f2f5f4', cats: [], types: [] }
  ];
  function colorMeta(k) {
    for (var i = 0; i < COLORS.length; i++) if (COLORS[i].k === k) return COLORS[i];
    return COLORS[COLORS.length - 1];
  }
  function colorRule(c) {
    var cat = c.category || '', ts = c.types || [];
    var i, j;
    for (i = 0; i < COLORS.length; i++) if (COLORS[i].cats && COLORS[i].cats.indexOf(cat) > -1) return COLORS[i].k;
    for (j = 0; j < COLORS.length; j++) {
      if (!COLORS[j].types || !COLORS[j].types.length) continue;
      for (i = 0; i < ts.length; i++) if (COLORS[j].types.indexOf(ts[i]) > -1) return COLORS[j].k;
    }
    return 'other';
  }
  function colorOf(c) { return colors[c.id] || colorRule(c); }
  function mixLine(chosen) {
    var counts = {};
    chosen.forEach(function (c) { var k = colorOf(c); counts[k] = (counts[k] || 0) + 1; });
    var parts = [];
    COLORS.forEach(function (x) {
      if (!counts[x.k]) return;
      parts.push(arNum(counts[x.k]) + ' ' + (counts[x.k] === 1 ? x.one : x.n));
    });
    return parts.length ? ('الأسبوع ده: ' + parts.join(' · ')) : '';
  }
  function colorDots(c) {
    var cur = colorOf(c);
    return '<div class="cc-row"><span class="cc-lbl">لون الكارت</span>' +
      COLORS.map(function (x) {
        return '<button type="button" class="ccdot' + (cur === x.k ? ' on' : '') + '" data-cc="' + esc(x.k) + '" data-id="' + esc(c.id) +
          '" style="--d:' + esc(x.c) + '" title="' + esc(x.n) + '" aria-label="لون ' + esc(x.n) + '"></button>';
      }).join('') + '</div>';
  }

  function cardParts(c, st) {
    var types = D.types[tab].map(function (t) {
      return '<option value="' + esc(t) + '"' + (st.type === t ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('');
    var forms = D.forms.map(function (f) {
      return '<option value="' + esc(f) + '"' + (st.form === f ? ' selected' : '') + '>' + esc(f) + '</option>';
    }).join('');
    var meta = [c.date, c.fmt, c.source, c.code].filter(Boolean).map(esc).join(' · ');
    var badges = '';
    if (c.category && c.category !== 'غير مصنّف') badges += '<span class="bcat">' + esc(c.category) + '</span>';
    badges += (c.chars && c.chars.length) ? '<span class="bchar">بشخصية</span>' : '<span class="bnchar">بدون شخصية</span>';
    var pl = pillarOf(c, st);
    if (pl) badges += '<span class="bpill">' + esc(pl) + '</span>';
    if (c.isNew) badges += '<span class="bnew">جديدة</span>';
    if (c.needProduct) badges += '<span class="bprod" title="المنتج محتاج تأكيد من كتالوج كروبسا">منتج افتراضي</span>';
    if (c.place && c.place !== 'office') badges += '<span class="bshoot">تصوير بره</span>';
    if (movedDate(c)) badges += '<span class="bmoved">ميعاد تاني: ' + esc(fmtIso(movedDate(c))) + '</span>';

    var plan = '';
    if (c.idea) plan += '<p class="desc"><b>الفكرة:</b> ' + esc(c.idea) + '</p>';
    if (c.exec) plan += '<p class="desc"><b>التنفيذ:</b> ' + esc(c.exec) + '</p>';
    if (c.hook) plan += '<p class="desc"><b>الهوك/النص من الخطة:</b> ' + esc(c.hook) + '</p>';
    if (c.chars && c.chars.length) plan += '<p class="desc"><b>الشخصية في الخطة:</b> ' + esc(c.chars.join('، ')) + '</p>';
    if (c.note) plan += '<p class="desc"><b>ملاحظة من الخطة:</b> ' + esc(c.note) + '</p>';
    if (!plan) plan = '<p class="desc muted">الخطة ملهاش شرح أطول للفكرة دي.</p>';
    else if (c.thin) plan += '<p class="desc muted">الخطة ملهاش شرح أطول للفكرة دي.</p>';

    var seriesBlock = '';
    if (st.form === 'سلسلة') {
      var list = seriesList();
      if (st.series && list.indexOf(st.series) < 0) list = list.concat([st.series]);
      seriesBlock = '<div class="field series"><label>اسم السلسلة — سلاسل الخطة</label><div class="chips">' +
        list.map(function (x) {
          return '<button type="button" class="cchip schip' + (st.series === x ? ' on' : '') + '" data-id="' + esc(c.id) + '" data-s="' + esc(x) + '">' + esc(x) + '</button>';
        }).join('') +
        '<button type="button" class="cchip newbtn" data-id="' + esc(c.id) + '">+ سلسلة جديدة</button>' +
        '</div><div class="newser" data-id="' + esc(c.id) + '">' +
        '<input type="text" class="serinput" placeholder="اكتب اسم السلسلة الجديدة" aria-label="اسم السلسلة الجديدة">' +
        '<button type="button" class="addser" data-id="' + esc(c.id) + '">ضيفها للقايمة</button></div></div>';
    }

    var charBlock = '';
    if (tab === 'fb') {
      var chosen = cardChars(c, st);
      var chips = (D.chars.fb || []).map(function (x) {
        return '<button type="button" class="cchip cchipchar' + (chosen.indexOf(x) > -1 ? ' on' : '') + '" data-id="' + esc(c.id) + '" data-c="' + esc(x) + '">' + esc(x) + '</button>';
      }).join('');
      charBlock = '<div class="field chars"><label>الشخصيات (اختياري)</label>' +
        (chosen.length
          ? '<div class="chips">' + chips + '</div>'
          : '<button type="button" class="addchars" data-id="' + esc(c.id) + '">+ ضيف شخصية</button><div class="chips hidden">' + chips + '</div>') +
        '</div>';
    }

    var laterBlock = '';
    if (st.time === 'later') {
      var mOpts = (D.months[tab] || []).map(function (m) {
        return '<option value="' + esc(m.key) + '"' + (st.laterMonth === m.key ? ' selected' : '') + '>' + esc(m.label) + '</option>';
      }).join('');
      var wk = [];
      (D.months[tab] || []).forEach(function (m) { if (m.key === st.laterMonth) wk = m.weeks; });
      var wOpts = wk.map(function (w) {
        return '<option value="' + esc(w.label) + '"' + (st.laterWeek === w.label ? ' selected' : '') + '>أسبوع ' + w.n + ' — ' + esc(w.label) + '</option>';
      }).join('');
      laterBlock = '<div class="field later"><label>الشهر</label><select data-id="' + esc(c.id) + '" data-k="laterMonth"><option value="">اختار الشهر</option>' + mOpts + '</select></div>' +
        (st.laterMonth ? '<div class="field later"><label>الأسبوع</label><select data-id="' + esc(c.id) + '" data-k="laterWeek"><option value="">اختار الأسبوع</option>' + wOpts + '</select></div>' : '') +
        ((st.laterMonth && st.laterWeek) ? '' : '<p class="req">لازم تختار الشهر والأسبوع مع بعض.</p>');
    }
    return { types: types, forms: forms, meta: meta, badges: badges, plan: plan,
             seriesBlock: seriesBlock, charBlock: charBlock, laterBlock: laterBlock };
  }

  // الكارت في الشبكة: خفيف — عنوان + هوك + سطر واحد + التصنيف + زرار المحتوى
  function cardHtml(c, st) {
    var p = cardParts(c, st);
    var hook = String(c.hook || '').replace(/\s+/g, ' ').trim();
    var one = String(c.idea || c.exec || '').replace(/\s+/g, ' ').trim();
    if (one.length > 115) one = one.slice(0, 115).replace(/\s+\S*$/, '') + '…';
    var mini = [c.recFmt || c.fmt, placeLabel(c) || 'المكتب/المخزن'].filter(Boolean).join(' · ');
    var cm = colorMeta(colorOf(c));
    return '' +
      '<article class="card compact cc-' + esc(cm.k) + (st.done ? ' done' : '') + (c.place && c.place !== 'office' ? ' shoot' : '') + (c.dupOf ? ' dupcard' : '') + '" id="c-' + c.num + '"' +
        ' style="--cc:' + esc(cm.c) + ';--ccsoft:' + esc(cm.s) + '">' +
      '<div class="card-head">' +
        '<input class="chk" type="checkbox" data-id="' + esc(c.id) + '"' + (st.done ? ' checked' : '') + ' aria-label="أعمله">' +
        '<p class="ttl">' + esc(c.title) + '</p>' +
        '<span class="mv"><button type="button" data-mv="up" data-id="' + esc(c.id) + '" aria-label="قدّم">▲</button><button type="button" data-mv="down" data-id="' + esc(c.id) + '" aria-label="أخّر">▼</button></span>' +
        '<span class="num">' + c.num + '</span>' +
      '</div>' +
      '<div class="badges">' + p.badges + '</div>' +
      (hook ? '<p class="hookline">' + esc(hook) + '</p>' : '') +
      (one ? '<p class="oneline">' + esc(one) + '</p>' : '') +
      (c.dupOf ? '<p class="dupnote">مكرر — شوف رقم <a href="#c-' + c.dupOf + '">' + c.dupOf + '</a></p>' : '') +
      '<div class="card-foot">' +
        '<button type="button" class="openfull" data-id="' + esc(c.id) + '">اعرض المحتوى</button>' +
        (hasRef(c) ? '<button type="button" class="openref" data-id="' + esc(c.id) + '" title="مرجع الفكرة">المرجع</button>' : '') +
        '<span class="mini">' + stars(c.stars) + (mini ? ' · ' + esc(mini) : '') + '</span>' +
      '</div>' +
      colorDots(c) +
      '</article>';
  }

  // المحتوى الكامل — بيتفتح في بانل من زرار «اعرض المحتوى»
  function cardFullHtml(c, st) {
    var p = cardParts(c, st);
    var picked = !!st.done && !isMoved(c);
    return '<div class="cfull">' +
      '<div class="cm-actions">' +
        '<button type="button" class="mbtn ' + (picked ? '' : 'ok') + ' pickbtn" data-id="' + esc(c.id) + '">' +
          (picked ? 'شيلها من الأسبوع' : 'اختارها للأسبوع ده') + '</button>' +
        '<span class="cm-state">' + (picked ? 'مختارة' : (isMoved(c) ? 'مجدولة في ' + esc(fmtIso(movedDate(c))) : 'مش مختارة')) +
          ' · ' + esc(c.date || '') + '</span>' +
      '</div>' +
      '<div class="badges">' + p.badges + '</div>' +
      '<div class="rate"><span class="lbl">تقييم ونيس والوكلاء</span><span class="st">' + stars(c.stars) + '</span></div>' +
      '<div class="meta">' + p.meta + '</div>' +
      '<p class="ref"><b>' + (c.refKind === 'post' ? 'المصدر (متحقق)' : (c.refKind === 'page' ? 'المصدر (صفحة متحققة)' : 'المصدر/المرجع')) + ':</b> ' + linkify(c.ref || 'الخطة') + '</p>' +
      (c.refImg
        ? '<a class="refimg" href="' + esc(c.refImg) + '" target="_blank" rel="noopener" title="دوس تشوف الصورة كاملة"><img src="' + esc(c.refImg) + '" loading="lazy" alt="صورة المرجع — فكرة ' + c.num + '"><span class="zoom">الصورة كاملة</span></a>'
        : ((c.ref && /https?:/.test(c.ref)) ? '<p class="refph">المرجع هيظهر هنا</p>' : '')) +
      (c.needProduct ? '<p class="prodnote">المنتج المذكور في الفكرة محتاج تأكيد من كتالوج كروبسا قبل التنفيذ.</p>' : '') +
      (c.ourVersion ? '<div class="ourver"><div class="ovh"><span>النص الجاهز للنشر — اتجاه أ</span><button type="button" class="copybtn" data-copy="' + esc(c.id) + '">انسخ النص</button></div><div class="ovb">' + esc(c.ourVersion) + '</div>' +
        ((c.recFmt || c.recChar || c.recWhy || c.recAlt) ? '<div class="ovmeta">' +
          (c.recFmt ? '<span><b>الشكل المرشّح:</b> ' + esc(c.recFmt) + '</span>' : '') +
          (c.recChar ? '<span><b>الشخصية:</b> ' + esc(c.recChar) + '</span>' : '') +
          (c.recWhy ? '<span><b>ليه:</b> ' + esc(c.recWhy) + '</span>' : '') +
          (c.recAlt ? '<span><b>بديل:</b> ' + esc(c.recAlt) + '</span>' : '') +
        '</div>' : '') + '</div>' : '') +
      (placeLabel(c) ? '<p class="place"><b>مكان التصوير:</b> ' + esc(placeLabel(c)) + (c.officeAlt ? ' — البديل: ' + esc(c.officeAlt) : '') + '</p>' : '') +
      p.plan +
      '<div class="ctrl">' +
        '<div class="field"><label>الهدف</label><select data-id="' + esc(c.id) + '" data-k="pillar">' +
          '<option value=""' + (pillarOf(c, st) === '' ? ' selected' : '') + '>بدون هدف</option>' +
          PILLARS.map(function (x) { return '<option value="' + esc(x) + '"' + (pillarOf(c, st) === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>النوع</label><select data-id="' + esc(c.id) + '" data-k="type"><option value="">—</option>' + p.types + '</select></div>' +
        '<div class="field"><label>التوقيت</label><div class="time" data-id="' + esc(c.id) + '">' +
          '<button type="button" data-t="same" class="' + (st.time === 'same' ? 'on' : '') + '">نفس الأسبوع</button>' +
          '<button type="button" data-t="later" class="' + (st.time === 'later' ? 'on' : '') + '">بعدين</button>' +
        '</div></div>' +
        '<div class="field"><label>الشكل</label><select data-id="' + esc(c.id) + '" data-k="form"><option value="">—</option>' + p.forms + '</select></div>' +
        p.seriesBlock +
        p.laterBlock +
        p.charBlock +
        '<div class="field note"><label>ملاحظتك</label><textarea data-id="' + esc(c.id) + '" data-k="note" rows="2" placeholder="اكتب ملاحظتك هنا">' + esc(st.note) + '</textarea></div>' +
      '</div>' +
      '</div>';
  }

  function togglePick(c, on) {
    var k = weekKey(c.month || '', c.week || '');
    var real = !!c.iso && c.week && c.week !== 'من غير ميعاد';
    if (on && real) {
      var n = weekChosen(c.month || '', c.week || '').length;
      if (n >= MAXW + 1) { askReschedule(c); return; }
      if (n === MAXW) { askOverride(c); return; }
    }
    if (!on) { setOver(k, c.id, false); unmove(k, c.id); }
    applyDone(c, on);
  }

  function refUrl(c) {
    var m = String(c.ref || '').match(/https?:\/\/[^\s]+/);
    return m ? m[0].replace(/[)،.]+$/, '') : '';
  }
  function hasRef(c) {
    if (c.refImg) return true;
    if (refUrl(c)) return true;
    return c.refKind === 'post' || c.refKind === 'page';
  }
  function refHtml(c) {
    var kind = c.refKind === 'post' ? 'بوست متحقق' : (c.refKind === 'page' ? 'صفحة متحققة' : 'مرجع');
    var out = '<div class="cfull refview">' +
      '<div class="ref-head"><b>مرجع الفكرة #' + c.num + '</b><span class="refkind">' + esc(kind) + '</span></div>' +
      '<p class="ref-note">ده المرجع اللي الفكرة اتبنت عليه — مش محتوى البوست.</p>';
    if (c.refImg) {
      out += '<a class="refimg big" href="' + esc(c.refImg) + '" target="_blank" rel="noopener" title="دوس تفتح الصورة كاملة">' +
        '<img src="' + esc(c.refImg) + '" loading="lazy" alt="مرجع الفكرة ' + c.num + '"><span class="zoom">افتح الصورة كاملة</span></a>';
    }
    if (c.ref) out += '<p class="ref-line"><b>المصدر:</b> ' + linkify(c.ref) + '</p>';
    var u = refUrl(c);
    if (u) {
      out += '<p class="ref-open"><a class="mbtn ok" href="' + esc(u) + '" target="_blank" rel="noopener">افتح المرجع في تاب جديد</a></p>';
    }
    if (!c.refImg && !u) {
      out += '<p class="ref-note">المرجع مكتوب في الخطة بس، مفيش لينك أو صورة ليه.</p>';
    }
    out += '</div>';
    return out;
  }
  function openRef(c) {
    var back = document.getElementById('cmodal');
    if (!back) return;
    var body = document.getElementById('cm-body');
    document.getElementById('cm-ttl').textContent = 'مرجع الفكرة #' + c.num;
    body.innerHTML = refHtml(c);
    back.hidden = false;
    body.scrollTop = 0;
    document.getElementById('cm-close').onclick = function () { back.hidden = true; };
    back.onclick = function (e) { if (e.target === back) back.hidden = true; };
  }

  function openCard(c) {
    var back = document.getElementById('cmodal');
    if (!back) return;
    var body = document.getElementById('cm-body');
    document.getElementById('cm-ttl').textContent = '#' + c.num + ' — ' + c.title;
    function build() {
      body.innerHTML = cardFullHtml(c, get(c.id));
      wireCardControls(body, build);
      var pick = body.querySelector('.pickbtn');
      if (pick) pick.addEventListener('click', function () {
        togglePick(c, !(get(c.id).done && !isMoved(c)));
        setTimeout(build, 30);
      });
    }
    build();
    back.hidden = false;
    body.scrollTop = 0;
    var close = document.getElementById('cm-close');
    close.onclick = function () { back.hidden = true; };
    back.onclick = function (e) { if (e.target === back) back.hidden = true; };
  }

  // أدوات جوه كارت المحتوى (النوع/الشكل/الشخصيات/الملاحظة...)
  function wireCardControls(root, redo) {
    redo = redo || render;
    root.querySelectorAll('.copybtn').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-copy');
        var c = (D.cards[tab] || []).filter(function (x) { return x.id === id; })[0];
        if (!c || !c.ourVersion) return;
        var txt = c.ourVersion;
        function done() { b.textContent = 'اتنسخ ✓'; setTimeout(function () { b.textContent = 'انسخ النص'; }, 1800); }
        function fallback() {
          var ta = document.createElement('textarea');
          ta.value = txt; ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.focus(); ta.select();
          try { document.execCommand('copy'); done(); } catch (e) { toast('مش قادر ينسخ — اختار النص بإيدك'); }
          ta.remove();
        }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fallback);
        else fallback();
      });
    });
    root.querySelectorAll('select[data-k]').forEach(function (el) {
      el.addEventListener('change', function () {
        var st = get(el.getAttribute('data-id'));
        var k = el.getAttribute('data-k');
        st[k] = el.value;
        if (k === 'laterMonth') st.laterWeek = '';
        save();
        if (k === 'form' || k === 'laterMonth' || k === 'pillar') redo();
      });
    });
    root.querySelectorAll('.time button').forEach(function (b) {
      b.addEventListener('click', function () {
        var wrap = b.parentNode, id = wrap.getAttribute('data-id');
        var st = get(id);
        st.time = st.time === b.getAttribute('data-t') ? '' : b.getAttribute('data-t');
        if (st.time !== 'later') { st.laterMonth = ''; st.laterWeek = ''; }
        save();
        redo();
      });
    });
    root.querySelectorAll('.addchars').forEach(function (b) {
      b.addEventListener('click', function () {
        var box = b.parentNode.querySelector('.chips');
        if (box) box.classList.remove('hidden');
        b.style.display = 'none';
      });
    });
    root.querySelectorAll('.cchipchar').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id'), name = b.getAttribute('data-c');
        var st = get(id);
        var c = D.cards[tab].filter(function (x) { return x.id === id; })[0];
        var cur = cardChars(c, st).slice();
        var i = cur.indexOf(name);
        if (i > -1) cur.splice(i, 1); else cur.push(name);
        st.chars = cur;
        save();
        b.classList.toggle('on', cur.indexOf(name) > -1);
      });
    });
    root.querySelectorAll('.schip').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id'), val = b.getAttribute('data-s');
        var st = get(id);
        st.series = (st.series === val) ? '' : val;
        save();
        b.parentNode.querySelectorAll('.schip').forEach(function (x) {
          x.classList.toggle('on', x === b && st.series === val);
        });
      });
    });
    root.querySelectorAll('.newbtn').forEach(function (b) {
      b.addEventListener('click', function () {
        var w = b.closest('.field').querySelector('.newser');
        w.classList.toggle('open');
        if (w.classList.contains('open')) { var i = w.querySelector('input'); if (i) i.focus(); }
      });
    });
    root.querySelectorAll('.addser').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id');
        var inp = b.parentNode.querySelector('input');
        var name = clean(inp.value);
        if (!name) { inp.focus(); return; }
        var mine = custom[tab] || (custom[tab] = []);
        if (mine.map(clean).indexOf(name) < 0) { mine.push(name); saveSeries(); }
        var st = get(id);
        st.series = name;
        save();
        redo();
      });
    });
    root.querySelectorAll('.serinput').forEach(function (inp) {
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          var b = inp.parentNode.querySelector('.addser');
          if (b) b.click();
        }
      });
    });
    root.querySelectorAll('textarea[data-k]').forEach(function (el) {
      el.addEventListener('input', function () {
        get(el.getAttribute('data-id')).note = el.value;
        save();
      });
    });
  }

  function wire() {
    var root = document.getElementById('main') || document;
    root.querySelectorAll('.ccdot').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id'), k = b.getAttribute('data-cc');
        var c = (D.cards[tab] || []).filter(function (x) { return x.id === id; })[0];
        if (!c) return;
        colors[id] = k;
        saveColors();
        var cm = colorMeta(k);
        var card = document.getElementById('c-' + c.num);
        if (card) {
          card.style.setProperty('--cc', cm.c);
          card.style.setProperty('--ccsoft', cm.s);
          COLORS.forEach(function (x) { card.classList.remove('cc-' + x.k); });
          card.classList.add('cc-' + k);
          card.querySelectorAll('.ccdot').forEach(function (d) {
            d.classList.toggle('on', d.getAttribute('data-cc') === k);
          });
        }
        refreshReview(c.month || '', c.week || '');
        toast('لون الكارت بقى: ' + cm.n);
      });
    });
    root.querySelectorAll('.openref').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = (D.cards[tab] || []).filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
        if (c) openRef(c);
      });
    });
    root.querySelectorAll('.openfull').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = (D.cards[tab] || []).filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
        if (c) openCard(c);
      });
    });
    root.querySelectorAll('.chk').forEach(function (el) {
      el.addEventListener('change', function () {
        var id = el.getAttribute('data-id');
        var c = (D.cards[tab] || []).filter(function (x) { return x.id === id; })[0];
        if (!c) { get(id).done = el.checked; save(); return; }
        var want = el.checked;
        el.checked = !want;
        togglePick(c, want);
      });
    });
    root.querySelectorAll('.mv button').forEach(function (b) {
      b.addEventListener('click', function () {
        moveCard(b.getAttribute('data-id'), b.getAttribute('data-mv') === 'up' ? -1 : 1);
      });
    });
    root.querySelectorAll('.ordreset').forEach(function (b) {
      b.addEventListener('click', function () {
        delete order[b.getAttribute('data-k')];
        saveOrder();
        render();
        toast('رجّعنا ترتيب الخطة للأسبوع ده.');
      });
    });
    root.querySelectorAll('.lockbtn').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-lk');
        var parts = key.split('|');
        var cards = (D.cards[tab] || []).filter(function (c) { return (c.month || '') === parts[1] && (c.week || '') === parts[2]; });
        var mvNow = moved[key] || {};
        var picked = cards.filter(function (c) { return get(c.id).done && !mvNow[c.id]; });
        if (!picked.length) { toast('مفيش أفكار مختارة في الأسبوع ده — علّم على اللي عايزه الأول.'); return; }
        var over = overs[key] || {};
        var nOver = picked.filter(function (c) { return over[c.id]; }).length;
        if (picked.length - MAXW > nOver) {
          toast('الأسبوع بياخد ' + MAXW + ' بوستات بس — عندك ' + picked.length + '. شيل ' + (picked.length - MAXW - nOver) + ' الأول.');
          return;
        }
        var movedItems = Object.keys(moved[key] || {}).map(function (id) {
          var c = (D.cards[tab] || []).filter(function (x) { return x.id === id; })[0];
          return c ? { id: c.id, num: c.num, title: c.title, movedTo: moved[key][id] } : null;
        }).filter(Boolean);
        locks[key] = {
          at: new Date().toISOString(),
          items: picked.map(function (c) { return { id: c.id, num: c.num, title: c.title }; }),
          moved: movedItems
        };
        saveLocks();
        var seq = weekSeq(), n = 0, next = null;
        seq.forEach(function (w, i) {
          if (w.key === key) { n = w.n; next = seq[i + 1] || null; }
        });
        var savedDays = days[key] || {};
        var missingDays = picked.filter(function (c) { return !savedDays[c.id]; }).length;
        render();
        var msg = 'قفلت الأسبوع ' + n + ' — ' + ideaCount(picked.length) + (nOver ? ' (فيهم ' + nOver + ' على مسؤوليتك)' : '') + '. ';
        msg += (next && next.week !== 'من غير ميعاد')
          ? ('إنت دلوقتي في الأسبوع ' + next.n + ' — ' + next.week + '.')
          : 'ده آخر أسبوع في الخطة.';
        if (missingDays) msg += ' وفيه ' + missingDays + ' بوست من غير يوم — حطهم في مراجعة الأسبوع.';
        msg += ' وتحمّل الأسبوع من زرار «حمّل الأسبوع PDF» تحت.';
        toast(msg);
      });
    });
    root.querySelectorAll('.unlockbtn').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-lk');
        delete locks[key];
        saveLocks();
        render();
        toast('اتفتح الأسبوع تاني.');
      });
    });
    root.querySelectorAll('.dlweek').forEach(function (b) {
      b.addEventListener('click', function () {
        exportWeekPdf(b.getAttribute('data-m'), b.getAttribute('data-w'));
      });
    });
    root.querySelectorAll('.navbtn').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!b.disabled && b.getAttribute('data-nav')) gotoWeek(b.getAttribute('data-nav'));
      });
    });
    root.querySelectorAll('.navhere').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.getAttribute('data-nav')) gotoWeek(b.getAttribute('data-nav'));
      });
    });
    root.querySelectorAll('.unmove').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id');
        var c = (D.cards[tab] || []).filter(function (x) { return x.id === id; })[0];
        if (!c) return;
        unmove(weekKey(c.month || '', c.week || ''), id);
        get(id).done = false;
        save();
        render();
        toast('رجعت للأسبوع تاني — اختارها من جديد لو عايزها.');
      });
    });
    wireReview(root);
  }

  function pdfItems(list) {
    return list.map(function (c) {
      var st = get(c.id);
      var when = st.time === 'same' ? 'نفس الأسبوع' : (st.time === 'later' ? ('بعدين — ' + (st.laterMonth || '؟') + ' — ' + (st.laterWeek || '؟')) : '');
      return {
        num: c.num, title: c.title, month: c.month, week: c.week, date: c.date, iso: c.iso || '', day: dayOf(c), movedTo: movedDate(c) || '',
        stars: c.stars || 0, idea: c.idea || '', exec: c.exec || '', hook: c.hook || '',
        type: st.type || c.types.join(' / '),
        category: c.category || '',
        timing: when,
        form: st.form, series: st.series,
        place: placeLabel(c) || 'المكتب/المخزن',
        ref: c.ref || '',
        refImg: c.refImg || '',
        ourVersion: c.ourVersion || '',
        recFmt: c.recFmt || '', recWhy: c.recWhy || '', recAlt: c.recAlt || '', recChar: c.recChar || '',
        chars: cardChars(c, st),
        note: st.note
      };
    });
  }

  function viewCards() {
    return tab === 'summary'
      ? [].concat(orderedCards('fb'), orderedCards('li'), orderedCards('ig'))
      : orderedCards(tab);
  }

  function selection() {
    return pdfItems(viewCards().filter(function (c) { return passes(c, get(c.id)) && get(c.id).done; }));
  }

  function exportJson() {
    var sel = selection();
    var out = { platform: tab, exportedAt: new Date().toISOString(), count: sel.length, ideas: sel };
    var blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cropsa-ideas-' + tab + '.json';
    document.body.appendChild(a); a.click(); a.remove();
  }

  // خطوط الطباعة: نفس ملفات Almarai اللي الموقع بيستخدمها، بتتحمّل جوه صفحة الـPDF نفسها
  // عشان الـPDF ما يعتمدش على الخطوط المتسطّبة على جهاز اللي بيطبع (لو الجهاز مالوش خط عربي سليم النص بيتلخبط).
  var PRINT_FONT_WEIGHTS = ['400', '700'];
  var PRINT_AR_RANGE = 'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FEFC';
  var PRINT_LAT_RANGE = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

  // إيموجي ملونة جوه الـPDF: خط Twemoji (COLR) كامل مقصوص على الإيموجي وبس (460 كيلوبايت)،
  // عشان ما تعتمدش على وجود خط إيموجي على جهاز اللي بيطبع، وما يحتاجش تحديث كل ما الكوبي يتغير.
  var PRINT_EMOJI_RANGE = 'U+200D,U+203C,U+2049,U+20E3,U+2122,U+2139,U+2194-21AA,U+231A-231B,U+2328,U+23CF,U+23E9-23F3,U+23F8-23FA,U+24C2,U+25AA-25AB,U+25B6,U+25C0,U+25FB-25FE,U+2600-27BF,U+2934-2935,U+2B05-2B07,U+2B1B-2B1C,U+2B50,U+2B55,U+3030,U+303D,U+3297,U+3299,U+FE0F,U+1F000-1FAFF';

  function printFontCss() {
    var base = new URL('fonts/', location.href.split('#')[0]).href;
    return '@font-face{font-family:"CropsaEmoji";font-style:normal;font-weight:400;font-display:block;' +
        'src:url("' + base + 'cropsa-emoji.woff2") format("woff2");unicode-range:' + PRINT_EMOJI_RANGE + '}' +
      PRINT_FONT_WEIGHTS.map(function (w) {
      return '@font-face{font-family:"Almarai";font-style:normal;font-weight:' + w + ';font-display:block;' +
        'src:url("' + base + 'almarai-' + w + '-arabic.woff2") format("woff2");unicode-range:' + PRINT_AR_RANGE + '}' +
        '@font-face{font-family:"Almarai";font-style:normal;font-weight:' + w + ';font-display:block;' +
        'src:url("' + base + 'almarai-' + w + '-latin.woff2") format("woff2");unicode-range:' + PRINT_LAT_RANGE + '}';
    }).join('');
  }

  // استنى الخطوط والصور تتحمّل قبل الطباعة، عشان الـPDF ما يطلعش بخط بديل أو صور ناقصة.
  var PRINT_BOOT = '<script>window.onload=function(){' +
    'var done=false;function go(){if(done)return;done=true;setTimeout(function(){window.print()},80)}' +
    'var jobs=[];' +
    'if(document.fonts&&document.fonts.load){["400","700"].forEach(function(w){try{jobs.push(document.fonts.load(w+" 16px Almarai","أبجدهوزحطيكلمنسعفصقرشتثخذضظغ 0123456789"))}catch(e){}})}' +
      'try{jobs.push(document.fonts.load("16px CropsaEmoji","\uD83D\uDCE6\uD83D\uDCF1\uD83D\uDC47\u2744\uFE0F\uD83E\uDDFE"))}catch(e){}' +
    'Array.prototype.forEach.call(document.images,function(im){if(!im.complete){jobs.push(new Promise(function(res){im.onload=im.onerror=res}))}});' +
    'Promise.all(jobs).then(function(){return document.fonts&&document.fonts.ready?document.fonts.ready:null}).then(go,go);' +
    'setTimeout(go,4000)}<\/script>';

  var PRINT_CSS = 'body{font-family:"Almarai","CropsaEmoji","Noto Naskh Arabic","Segoe UI",Tahoma,"Noto Sans Arabic","Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;background:#fff;color:#251f21;line-height:1.65;margin:0}' +
    '.cov{padding:16mm 14mm;page-break-after:always}' +
    '.wksec{padding:12mm 11mm;page-break-before:always}' +
    '.cd{page-break-inside:avoid;break-inside:avoid;padding:0 0 12px;margin:0 0 14px;border-bottom:1px solid #ececec}' +
    '.cd:last-child{border-bottom:none}' +
    '.cov h1{font-size:26px;margin:0 0 6px}' +
    '.cov .sub{font-size:13px;color:#555;margin:0 0 18px}' +
    '.wk{border-bottom:2px solid #2f4a3f;padding-bottom:6px;margin:0 0 12px;display:flex;justify-content:space-between;align-items:flex-end;gap:8px}' +
    '.wk b{font-size:17px}.wk span{font-size:11px;color:#666}' +
    '.no{font-size:11px;color:#2f4a3f;font-weight:700;margin:0 0 2px}' +
    'h2{font-size:16px;margin:0 0 6px;line-height:1.45}' +
    '.tags{font-size:10.5px;color:#444;margin:0 0 8px;background:#f6f4f2;border-radius:6px;padding:6px 8px}' +
    '.tags span{margin-inline-end:10px;white-space:nowrap}' +
    '.st{color:#a3202a;font-size:12px;letter-spacing:1px}' +
    '.lbl{font-size:11px;font-weight:700;color:#2f4a3f;margin:8px 0 2px}' +
    '.tx{font-size:12px;white-space:pre-wrap;margin:0}' +
    '.ov{border:1px solid #cfe3d8;background:#f5faf7;border-radius:8px;padding:8px 10px;margin-top:2px}' +
    '.ov .tx{font-size:12.5px;line-height:1.85}' +
    '.ovm{font-size:10.5px;color:#3c554d;margin:5px 0 0}' +
    '.ref{font-size:10px;color:#666;word-break:break-all;margin:0}' +
    '.refpic{display:block;width:100%;max-height:190px;object-fit:cover;border:1px solid #ddd;border-radius:8px;margin:6px 0 0}' +
    '.ix{display:flex;justify-content:space-between;font-size:12.5px;padding:6px 0;border-bottom:1px solid #eee}' +
    '@media print{.cov{padding:14mm 12mm}.wksec{padding:10mm 9mm}@page{size:A4;margin:0}}';

  function starTxt(n) {
    n = Math.max(0, Math.min(5, n || 0));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }

  function dOnly(x) { return String(x || '').split(' — ')[0]; }

  function exportPdf() {
    var sel = selection();
    var usedAll = false;
    if (!sel.length) {
      sel = pdfItems(viewCards().filter(function (c) { return passes(c, get(c.id)); }));
      usedAll = true;
    }
    if (!sel.length) { alert('مفيش أفكار في الفلتر الحالي.'); return; }
    var label = { fb: 'فيسبوك', li: 'لينكدإن', ig: 'إنستجرام', summary: 'كل المنصات' }[tab] || 'كل المنصات';
    buildPdf(sel, { label: label, usedAll: usedAll });
  }

  // تحميل أسبوع لوحده — نفس شكل الـPDF بتاع الخطة، بس للأسبوع ده بس
  function exportWeekPdf(month, week) {
    var items = weekChosen(month, week);
    if (!items.length) {
      toast('اختار بوستات الأسبوع ده الأول (لحد ' + MAXW + ') وبعدين حمّله.');
      return;
    }
    var saved = days[weekKey(month, week)] || {};
    var opts = dayOptions(weekIsoOf(month, week));
    items = items.slice().sort(function (a, b) {
      var x = opts.indexOf(saved[a.id]), y = opts.indexOf(saved[b.id]);
      if (x < 0) x = 99;
      if (y < 0) y = 99;
      return x - y || a.num - b.num;
    });
    var label = { fb: 'فيسبوك', li: 'لينكدإن', ig: 'إنستجرام' }[tab] || '';
    var list = pdfItems(items);
    var mv = moved[weekKey(month, week)] || {};
    Object.keys(mv).forEach(function (id) {
      var c = (D.cards[tab] || []).filter(function (x) { return x.id === id; })[0];
      if (!c) return;
      var it = pdfItems([c])[0];
      it.week = 'مجدولة في ميعاد تاني';
      it.iso = '9999-12-31';
      it.date = fmtIso(mv[id]);
      it.day = fmtIso(mv[id]);
      list.push(it);
    });
    buildPdf(list, { label: label, weekOnly: week });
  }

  function buildPdf(sel, opts) {
    opts = opts || {};
    var usedAll = !!opts.usedAll;
    var w = window.open('', '_blank');
    if (!w) { alert('المتصفح منع فتح نافذة الطباعة. اسمح بالنوافذ المنبثقة وحاول تاني.'); return; }
    var label = opts.label || { fb: 'فيسبوك', li: 'لينكدإن', ig: 'إنستجرام', summary: 'كل المنصات' }[tab] || 'كل المنصات';

    var groups = [], gmap = {};
    sel.forEach(function (s) {
      var k = s.week || 'من غير ميعاد';
      if (!gmap[k]) { gmap[k] = { week: k, iso: s.iso || '9999-12-31', items: [] }; groups.push(gmap[k]); }
      if (s.iso && s.iso < gmap[k].iso) gmap[k].iso = s.iso;
      gmap[k].items.push(s);
    });
    groups.sort(function (a, b) { return a.iso < b.iso ? -1 : (a.iso > b.iso ? 1 : 0); });
    groups.forEach(function (g) {
      g.items.sort(function (a, b) {
        var x = a.iso || '9999-12-31', y = b.iso || '9999-12-31';
        return x < y ? -1 : (x > y ? 1 : (a.num - b.num));
      });
    });

    var total = sel.length;
    var dated = groups.filter(function (g) { return g.week !== 'من غير ميعاد'; }).length;
    var cover = '<div class="cov"><h1>خطة المحتوى — ' + esc(label) + (opts.weekOnly ? ' — أسبوع ' + esc(opts.weekOnly) : '') + '</h1>' +
      '<p class="sub">' + ideaCount(total) + (usedAll ? ' (كل اللي في الفلتر)' : ' (المختارة بس)') + ' · ' + dated + ' أسبوع' +
      ' · الأسابيع من 29 ديسمبر 2026</p>' +
      '<h2 style="font-size:15px;margin:0 0 6px">الفهرس بالأسبوع</h2>' +
      groups.map(function (g) {
        var first = g.items[0], last = g.items[g.items.length - 1];
        var range = g.week === 'من غير ميعاد' ? 'من غير ميعاد' : (dOnly(first.date) + (last.date && last.date !== first.date ? ' → ' + dOnly(last.date) : ''));
        return '<div class="ix"><span>أسبوع ' + esc(g.week) + '</span><span>' + esc(range) + ' · ' + ideaCount(g.items.length) + '</span></div>';
      }).join('') + '</div>';

    var pages = '';
    groups.forEach(function (g) {
      var head = '<div class="wk"><b>أسبوع ' + esc(g.week || 'من غير ميعاد') + '</b><span>' + ideaCount(g.items.length) +
        (g.week === 'من غير ميعاد' ? '' : ' · ' + esc(dOnly(g.items[0].date)) + (g.items.length > 1 ? ' → ' + esc(dOnly(g.items[g.items.length - 1].date)) : '')) + '</span></div>';
      var cardsHtml = g.items.map(function (s, i) {
        return '<div class="cd">' +
          '<p class="no">' + (g.week === 'من غير ميعاد' ? '' : 'بوست ' + (i + 1) + ' في الأسبوع · ') + 'فكرة رقم ' + s.num + ' في المنصة</p>' +
          '<h2>' + esc(s.title) + '</h2>' +
          '<div class="tags">' +
            '<span><b>التاريخ:</b> ' + esc(s.date || '—') + '</span>' +
            (s.day ? '<span><b>اليوم:</b> ' + esc(s.day) + '</span>' : '') +
            '<span><b>التصنيف:</b> ' + esc(s.category || 'غير مصنّف') + '</span>' +
            '<span><b>الشكل:</b> ' + esc(s.recFmt || s.form || '—') + (s.series ? ' (' + esc(s.series) + ')' : '') + '</span>' +
            '<span><b>المكان:</b> ' + esc(s.place) + '</span>' +
            '<span><b>الشخصيات:</b> ' + ((s.chars && s.chars.length) ? esc(s.chars.join('، ')) : 'بدون شخصية') + '</span>' +
            '<span><b>التقييم:</b> <span class="st">' + starTxt(s.stars) + '</span></span>' +
          '</div>' +
          (s.ourVersion ? '<div class="lbl">النص الجاهز للنشر — اتجاه أ</div><div class="ov"><p class="tx">' + esc(s.ourVersion) + '</p></div>' : '') +
          ((s.recChar || s.recWhy || s.recAlt) ? '<p class="ovm">' +
            (s.recChar ? '<b>الشخصية:</b> ' + esc(s.recChar) + ' · ' : '') +
            (s.recWhy ? '<b>ليه:</b> ' + esc(s.recWhy) + ' · ' : '') +
            (s.recAlt ? '<b>بديل:</b> ' + esc(s.recAlt) : '') + '</p>' : '') +
          (s.idea ? '<div class="lbl">الفكرة</div><p class="tx">' + esc(s.idea) + '</p>' : '') +
          (s.exec ? '<div class="lbl">التنفيذ</div><p class="tx">' + esc(s.exec) + '</p>' : '') +
          (s.hook ? '<div class="lbl">النص الأصلي من الخطة</div><p class="tx">' + esc(s.hook) + '</p>' : '') +
          (s.note ? '<div class="lbl">ملاحظة</div><p class="tx">' + esc(s.note) + '</p>' : '') +
          (s.ref ? '<div class="lbl">المرجع</div><p class="ref">' + esc(s.ref) + '</p>' : '') +
          (s.refImg ? '<img class="refpic" src="' + esc(new URL(s.refImg, location.href.split('#')[0]).href) + '" alt="صورة المرجع">' : '') +
          '</div>';
      }).join('');
      pages += '<div class="wksec">' + head + cardsHtml + '</div>';
    });
    w.document.write('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>خطة ' + label + ' — ' + total + ' فكرة</title>' +
      '<style>' + printFontCss() + PRINT_CSS + '</style></head><body>' + cover + pages +
      PRINT_BOOT + '</body></html>');
    w.document.close();
  }

  document.getElementById('tabs').addEventListener('click', function (e) {
    var a = e.target.closest('a[data-tab]');
    if (!a) return;
    tab = a.getAttribute('data-tab');
    history.replaceState(null, '', '#' + tab);
    render();
    window.scrollTo(0, 0);
  });
  document.getElementById('filter').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-f]');
    if (!b) return;
    filter = b.getAttribute('data-f');
    document.querySelectorAll('#filter button').forEach(function (x) { x.classList.toggle('on', x === b); });
    render();
  });
  var fc = document.getElementById('f-cat');
  if (fc) fc.addEventListener('change', function () { catFilter = fc.value; render(); });
  var fp = document.getElementById('f-place');
  if (fp) fp.addEventListener('change', function () { placeFilter = fp.value; render(); });
  var fm = document.getElementById('f-month');
  if (fm) fm.addEventListener('change', function () {
    monthFilter = fm.value; weekFilter = '';
    var seq = weekSeq();
    var w = seq.filter(function (x) { return !monthFilter || x.month === monthFilter; })[0];
    if (w) { views[tab] = w.key; saveViews(); }
    render();
  });
  var fw = document.getElementById('f-week');
  if (fw) fw.addEventListener('change', function () {
    weekFilter = fw.value;
    var seq = weekSeq();
    var w = seq.filter(function (x) { return x.week === weekFilter; })[0];
    if (w) { views[tab] = w.key; saveViews(); monthFilter = w.month; }
    render();
  });
  var db = document.querySelector('#filter button[data-d]');
  if (db) db.addEventListener('click', function () {
    showDup = !showDup;
    db.classList.toggle('on', showDup);
    render();
  });
  document.getElementById('export-json').addEventListener('click', exportJson);
  document.getElementById('export-pdf').addEventListener('click', exportPdf);
  window.addEventListener('hashchange', function () {
    var h = (location.hash || '#fb').replace('#', '');
    if ((D.cards[h] || h === 'summary' || h === 'intros' || h === 'team') && h !== tab) { tab = h; render(); }
  });

  render();
  if (tab !== 'summary') updateCounts();
})();
