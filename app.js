/* أفكار كروبسا — تشيك ليست. بيانات محلية بس (localStorage)، من غير أي سيرفر. */
(function () {
  var KEY = 'cropsa-ideas-v1';
  var D = window.IDEAS;
  var state = load();
  var tab = (location.hash || '#fb').replace('#', '');
  var PLAT = ['fb', 'li', 'ig'];
  if (tab !== 'summary' && tab !== 'intros' && !D.cards[tab]) tab = 'fb';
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

  function render() {
    document.querySelectorAll('#tabs a').forEach(function (a) {
      a.classList.toggle('on', a.getAttribute('data-tab') === tab);
    });
    fillFilters();
    fillMonthWeek();
    if (tab === 'summary') { renderSummary(); return; }
    if (tab === 'intros') { renderIntros(); return; }
    var cards = orderedCards(tab);
    var tw = document.querySelector('.tools');
    if (tw) tw.style.display = '';
    var picked = cards.filter(function (c) { return get(c.id).done; }).length;
    var hid = cards.filter(function (c) { return c.dupOf; }).length;
    document.getElementById('prog').textContent = 'مختارة ' + picked + ' من ' + cards.length +
      (hid && !showDup ? ' · ' + hid + ' مكرر مخفي' : '');

    var html = '';
    var month = null, week = null;
    cards.forEach(function (c) {
      var st = get(c.id);
      if (!passes(c, st)) return;
      if (c.month !== month) {
        month = c.month; week = null;
        html += '<h2 class="month">' + esc(month) + '</h2>';
        if (c.monthGoal) html += '<p class="goal"><b>هدف الشهر في الخطة:</b> ' + esc(c.monthGoal) + '</p>';
      }
      if (c.week !== week) {
        week = c.week;
        var lk = locks[tab + '|' + (month || '') + '|' + (week || '')];
        html += '<h3 class="week' + (lk ? ' locked' : '') + '">أسبوع ' + esc(week) + '<span class="cnt" data-cnt="week" data-w="' + esc(month + '|' + week) + '"></span>' +
          (order[tab + '|' + (month || '') + '|' + (week || '')] ? '<button type="button" class="ordreset" data-k="' + esc(tab + '|' + (month || '') + '|' + (week || '')) + '">رجّع ترتيب الخطة</button>' : '') +
          (lk
            ? '<span class="lockpill">مقفول — ' + ideaCount(lk.items.length) + '</span><button type="button" class="unlockbtn" data-lk="' + esc(tab + '|' + (month || '') + '|' + (week || '')) + '">فتح</button>'
            : '<button type="button" class="lockbtn" data-lk="' + esc(tab + '|' + (month || '') + '|' + (week || '')) + '">اقفل الأسبوع</button>') +
          '</h3>';
        if (c.weekGoal) html += '<p class="goal"><b>هدف الأسبوع في الخطة:</b> ' + esc(c.weekGoal) + '</p>';
      }
      html += cardHtml(c, st);
    });
    document.getElementById('main').innerHTML = html || '<p class="empty">مفيش أفكار في الفلتر ده.</p>';
    wire();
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
      if (get(c.id).done) { w[k].done++; m[mk].done++; tot.done++; }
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
      el.textContent = cntText(o);
      el.classList.toggle('has', o.done > 0);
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
  function cardHtml(c, st) {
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

    return '' +
      '<article class="card' + (st.done ? ' done' : '') + (c.place && c.place !== 'office' ? ' shoot' : '') + (c.dupOf ? ' dupcard' : '') + '" id="c-' + c.num + '">' +
      '<div class="card-head">' +
        '<input class="chk" type="checkbox" data-id="' + esc(c.id) + '"' + (st.done ? ' checked' : '') + ' aria-label="أعمله">' +
        '<p class="ttl">' + esc(c.title) + '</p>' +
        '<span class="mv"><button type="button" data-mv="up" data-id="' + esc(c.id) + '" aria-label="قدّم">▲</button><button type="button" data-mv="down" data-id="' + esc(c.id) + '" aria-label="أخّر">▼</button></span>' +
        '<span class="num">' + c.num + '</span>' +
      '</div>' +
      '<div class="badges">' + badges + '</div>' +
      '<div class="rate"><span class="lbl">تقييم ونيس والوكلاء</span><span class="st">' + stars(c.stars) + '</span></div>' +
      '<div class="meta">' + meta + '</div>' +
      (c.dupOf ? '<p class="dupnote">مكرر — شوف رقم <a href="#c-' + c.dupOf + '">' + c.dupOf + '</a></p>' : '') +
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
      plan +
      '<div class="ctrl">' +
        '<div class="field"><label>الهدف</label><select data-id="' + esc(c.id) + '" data-k="pillar">' +
          '<option value=""' + (pillarOf(c, st) === '' ? ' selected' : '') + '>بدون هدف</option>' +
          PILLARS.map(function (x) { return '<option value="' + esc(x) + '"' + (pillarOf(c, st) === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>النوع</label><select data-id="' + esc(c.id) + '" data-k="type"><option value="">—</option>' + types + '</select></div>' +
        '<div class="field"><label>التوقيت</label><div class="time" data-id="' + esc(c.id) + '">' +
          '<button type="button" data-t="same" class="' + (st.time === 'same' ? 'on' : '') + '">نفس الأسبوع</button>' +
          '<button type="button" data-t="later" class="' + (st.time === 'later' ? 'on' : '') + '">بعدين</button>' +
        '</div></div>' +
        '<div class="field"><label>الشكل</label><select data-id="' + esc(c.id) + '" data-k="form"><option value="">—</option>' + forms + '</select></div>' +
        seriesBlock +
        laterBlock +
        charBlock +
        '<div class="field note"><label>ملاحظتك</label><textarea data-id="' + esc(c.id) + '" data-k="note" rows="2" placeholder="اكتب ملاحظتك هنا">' + esc(st.note) + '</textarea></div>' +
      '</div>' +
      '</article>';
  }

  function wire() {
    document.querySelectorAll('.copybtn').forEach(function (b) {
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
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(done, fallback);
        } else fallback();
      });
    });
    document.querySelectorAll('.chk').forEach(function (el) {
      el.addEventListener('change', function () {
        var id = el.getAttribute('data-id');
        get(id).done = el.checked;
        save();
        if (filter !== 'all') { render(); return; }
        var card = el.closest('.card');
        if (card) card.classList.toggle('done', el.checked);
        updateCounts();
        var c = (D.cards[tab] || []).filter(function (x) { return x.id === id; })[0];
        if (c) {
          var o = counts().w[(c.month || '') + '|' + (c.week || 'من غير ميعاد')] || { all: 0, done: 0 };
          toast(postsLine(o.done, c.week || 'من غير ميعاد'));
        }
      });
    });
    document.querySelectorAll('select[data-k]').forEach(function (el) {
      el.addEventListener('change', function () {
        var st = get(el.getAttribute('data-id'));
        var k = el.getAttribute('data-k');
        st[k] = el.value;
        if (k === 'laterMonth') st.laterWeek = '';
        save();
        if (k === 'form' || k === 'laterMonth' || k === 'pillar') render();
      });
    });
    document.querySelectorAll('.mv button').forEach(function (b) {
      b.addEventListener('click', function () {
        moveCard(b.getAttribute('data-id'), b.getAttribute('data-mv') === 'up' ? -1 : 1);
      });
    });
    document.querySelectorAll('.ordreset').forEach(function (b) {
      b.addEventListener('click', function () {
        delete order[b.getAttribute('data-k')];
        saveOrder();
        render();
        toast('رجّعنا ترتيب الخطة للأسبوع ده.');
      });
    });
    document.querySelectorAll('.lockbtn').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-lk');
        var parts = key.split('|');
        var cards = (D.cards[tab] || []).filter(function (c) { return (c.month || '') === parts[1] && (c.week || '') === parts[2]; });
        var picked = cards.filter(function (c) { return get(c.id).done; });
        if (!picked.length) { toast('مفيش أفكار مختارة في الأسبوع ده — علّم على اللي عايزه الأول.'); return; }
        locks[key] = { at: new Date().toISOString(), items: picked.map(function (c) { return { id: c.id, num: c.num, title: c.title }; }) };
        saveLocks();
        render();
        toast('اتقفل الأسبوع: ' + picked.length + ' فكرة في الكليب بورد.');
      });
    });
    document.querySelectorAll('.unlockbtn').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-lk');
        delete locks[key];
        saveLocks();
        render();
        toast('اتفتح الأسبوع تاني.');
      });
    });
    document.querySelectorAll('.addchars').forEach(function (b) {
      b.addEventListener('click', function () {
        var box = b.parentNode.querySelector('.chips');
        if (box) box.classList.remove('hidden');
        b.style.display = 'none';
      });
    });
    document.querySelectorAll('.cchipchar').forEach(function (b) {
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
    document.querySelectorAll('.schip').forEach(function (b) {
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
    document.querySelectorAll('.newbtn').forEach(function (b) {
      b.addEventListener('click', function () {
        var w = b.closest('.field').querySelector('.newser');
        w.classList.toggle('open');
        if (w.classList.contains('open')) { var i = w.querySelector('input'); if (i) i.focus(); }
      });
    });
    document.querySelectorAll('.addser').forEach(function (b) {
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
        render();
      });
    });
    document.querySelectorAll('.serinput').forEach(function (inp) {
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          var b = inp.parentNode.querySelector('.addser');
          if (b) b.click();
        }
      });
    });
    document.querySelectorAll('.time button').forEach(function (b) {
      b.addEventListener('click', function () {
        var wrap = b.parentNode, id = wrap.getAttribute('data-id');
        var st = get(id);
        st.time = st.time === b.getAttribute('data-t') ? '' : b.getAttribute('data-t');
        if (st.time !== 'later') { st.laterMonth = ''; st.laterWeek = ''; }
        save(); render();
      });
    });
    document.querySelectorAll('textarea[data-k]').forEach(function (el) {
      el.addEventListener('input', function () {
        get(el.getAttribute('data-id')).note = el.value;
        save();
      });
    });
  }

  function pdfItems(list) {
    return list.map(function (c) {
      var st = get(c.id);
      var when = st.time === 'same' ? 'نفس الأسبوع' : (st.time === 'later' ? ('بعدين — ' + (st.laterMonth || '؟') + ' — ' + (st.laterWeek || '؟')) : '');
      return {
        num: c.num, title: c.title, month: c.month, week: c.week, date: c.date, iso: c.iso || '',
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

  // إيموجي ملونة جوه الـPDF: نسخة مقصوصة من Twemoji (COLR) فيها الإيموجي اللي في الكروت بس،
  // عشان ما تعتمدش على وجود خط إيموجي على جهاز اللي بيطبع.
  var PRINT_EMOJI_RANGE = 'U+200D,U+203C,U+2049,U+20E3,U+2122,U+2139,U+2194-21AA,U+231A-231B,U+2328,U+23CF,U+23E9-23F3,U+23F8-23FA,U+24C2,U+25AA-25AB,U+25B6,U+25C0,U+25FB-25FE,U+2600-27BF,U+2934-2935,U+2B05-2B07,U+2B1B-2B1C,U+2B50,U+2B55,U+3030,U+303D,U+3297,U+3299,U+FE0F,U+1F000-1F0FF,U+1F10D-1F10F,U+1F12F,U+1F16C-1F171,U+1F17E-1F17F,U+1F18E,U+1F191-1F19A,U+1F1E6-1F1FF,U+1F201-1F202,U+1F21A,U+1F22F,U+1F232-1F23A,U+1F250-1F251,U+1F300-1F321,U+1F324-1F393,U+1F396-1F397,U+1F399-1F39B,U+1F39E-1F3F0,U+1F3F3-1F3F5,U+1F3F7-1F4FD,U+1F4FF-1F53D,U+1F549-1F54E,U+1F550-1F567,U+1F56F-1F570,U+1F573-1F57A,U+1F587,U+1F58A-1F58D,U+1F590,U+1F595-1F596,U+1F5A4-1F5A5,U+1F5A8,U+1F5B1-1F5B2,U+1F5BC,U+1F5C2-1F5C4,U+1F5D1-1F5D3,U+1F5DC-1F5DE,U+1F5E1,U+1F5E3,U+1F5E8,U+1F5EF,U+1F5F3,U+1F5FA-1F64F,U+1F680-1F6C5,U+1F6CB-1F6D2,U+1F6D5-1F6D7,U+1F6DC-1F6DF,U+1F6E0-1F6E5,U+1F6E9,U+1F6EB-1F6EC,U+1F6F0,U+1F6F3-1F6FC,U+1F7E0-1F7EB,U+1F7F0,U+1F90C-1F93A,U+1F93C-1F945,U+1F947-1F9FF,U+1FA70-1FAFF';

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
    var w = window.open('', '_blank');
    if (!w) { alert('المتصفح منع فتح نافذة الطباعة. اسمح بالنوافذ المنبثقة وحاول تاني.'); return; }
    var label = { fb: 'فيسبوك', li: 'لينكدإن', ig: 'إنستجرام', summary: 'كل المنصات' }[tab];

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
    var cover = '<div class="cov"><h1>خطة المحتوى — ' + esc(label) + '</h1>' +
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
  if (fm) fm.addEventListener('change', function () { monthFilter = fm.value; weekFilter = ''; render(); });
  var fw = document.getElementById('f-week');
  if (fw) fw.addEventListener('change', function () { weekFilter = fw.value; render(); });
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
    if ((D.cards[h] || h === 'summary') && h !== tab) { tab = h; render(); }
  });

  render();
  if (tab !== 'summary') updateCounts();
})();
