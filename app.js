/* أفكار كروبسا — تشيك ليست. بيانات محلية بس (localStorage)، من غير أي سيرفر. */
(function () {
  var KEY = 'cropsa-ideas-v1';
  var D = window.IDEAS;
  var state = load();
  var tab = (location.hash || '#fb').replace('#', '');
  var PLAT = ['fb', 'li', 'ig'];
  if (tab !== 'summary' && !D.cards[tab]) tab = 'fb';
  var filter = 'all';
  var showDup = false;

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function get(id) {
    if (!state[id]) state[id] = { done: false, type: '', time: '', form: '', series: '', note: '', chars: null, laterMonth: '', laterWeek: '' };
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
    if (tab === 'summary') { renderSummary(); return; }
    var cards = D.cards[tab];
    var picked = cards.filter(function (c) { return get(c.id).done; }).length;
    var hid = cards.filter(function (c) { return c.dupOf; }).length;
    document.getElementById('prog').textContent = 'مختارة ' + picked + ' من ' + cards.length +
      (hid && !showDup ? ' · ' + hid + ' مكرر مخفي' : '');

    var html = '';
    var month = null, week = null;
    cards.forEach(function (c) {
      var st = get(c.id);
      if (c.dupOf && !showDup) return;
      if (filter === 'picked' && !st.done) return;
      if (filter === 'todo' && st.done) return;
      if (c.month !== month) {
        month = c.month; week = null;
        html += '<h2 class="month">' + esc(month) + '</h2>';
        if (c.monthGoal) html += '<p class="goal"><b>هدف الشهر في الخطة:</b> ' + esc(c.monthGoal) + '</p>';
      }
      if (c.week !== week) {
        week = c.week;
        html += '<h3 class="week">أسبوع ' + esc(week) + '<span class="cnt" data-cnt="week" data-w="' + esc(month + '|' + week) + '"></span></h3>';
        if (c.weekGoal) html += '<p class="goal"><b>هدف الأسبوع في الخطة:</b> ' + esc(c.weekGoal) + '</p>';
      }
      html += cardHtml(c, st);
    });
    document.getElementById('main').innerHTML = html || '<p class="empty">مفيش أفكار في الفلتر ده.</p>';
    wire();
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
  function renderSummary() {
    var all = counts();
    document.getElementById('prog').textContent = 'مختارة ' + all.tot.done + ' من ' + all.tot.all;
    var NAMES = { fb: 'فيسبوك', li: 'لينكدإن', ig: 'إنستجرام' };
    var html = '<h2 class="month">الملخص</h2>' +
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
        (c.category && c.category !== 'غير مصنّف' ? '<span class="bcat">' + esc(c.category) + '</span>' : '') +
        ((c.chars && c.chars.length) ? '<span class="bchar">بشخصية</span>' : '<span class="bnchar">بدون شخصية</span>') +
        (c.isNew ? '<span class="bnew">جديدة</span>' : '') +
        (c.needProduct ? '<span class="bprod" title="المنتج محتاج تأكيد من كتالوج كروبسا">منتج افتراضي</span>' : '') +
        (c.place && c.place !== 'office' ? '<span class="bshoot">تصوير بره</span>' : '') +
        '<span class="num">' + c.num + '</span>' +
      '</div>' +
      '<div class="rate"><span class="lbl">تقييم ونيس والوكلاء</span><span class="st">' + stars(c.stars) + '</span></div>' +
      '<div class="meta">' + meta + '</div>' +
      (c.dupOf ? '<p class="dupnote">مكرر — شوف رقم <a href="#c-' + c.dupOf + '">' + c.dupOf + '</a></p>' : '') +
      '<p class="ref"><b>' + (c.refKind === 'post' ? 'المصدر (متحقق)' : (c.refKind === 'page' ? 'المصدر (صفحة متحققة)' : 'المصدر/المرجع')) + ':</b> ' + linkify(c.ref || 'الخطة') + '</p>' +
      (c.needProduct ? '<p class="prodnote">المنتج المذكور في الفكرة محتاج تأكيد من كتالوج كروبسا قبل التنفيذ.</p>' : '') +
      (c.ourVersion ? '<div class="ourver"><div class="ovh">نسخة كروبسا — جاهزة للتنفيذ</div><div class="ovb">' + esc(c.ourVersion) + '</div></div>' : '') +
      (placeLabel(c) ? '<p class="place"><b>مكان التصوير:</b> ' + esc(placeLabel(c)) + (c.officeAlt ? ' — البديل: ' + esc(c.officeAlt) : '') + '</p>' : '') +
      plan +
      '<div class="ctrl">' +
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
        if (k === 'form' || k === 'laterMonth') render();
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

  function selection() {
    var cards = tab === 'summary' ? [].concat(D.cards.fb, D.cards.li, D.cards.ig) : D.cards[tab];
    return cards.filter(function (c) { return get(c.id).done; }).map(function (c) {
      var st = get(c.id);
      var when = st.time === 'same' ? 'نفس الأسبوع' : (st.time === 'later' ? ('بعدين — ' + (st.laterMonth || '؟') + ' — ' + (st.laterWeek || '؟')) : '');
      return {
        num: c.num, title: c.title, month: c.month, week: c.week, date: c.date,
        type: st.type || c.types.join(' / '),
        category: c.category || '',
        timing: when,
        form: st.form, series: st.series,
        place: placeLabel(c) || 'المكتب/المخزن',
        ref: c.ref || '',
        ourVersion: c.ourVersion || '',
        chars: cardChars(c, st),
        note: st.note
      };
    });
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

  var PRINT_CSS = 'body{font-family:"Noto Naskh Arabic","Segoe UI",Tahoma,Arial,sans-serif;background:#fff;padding:16px;color:#251f21;line-height:1.7}' +
    'h1{font-size:18px;margin:0 0 4px}.card{border:1px solid #e0dbd7;border-radius:10px;padding:10px;margin:0 0 8px;break-inside:avoid}' +
    '.ttl{margin:0;font-size:14px;font-weight:600}.meta{font-size:11px;color:#777;margin:4px 0 6px}' +
    '.desc{margin:0;font-size:13px;white-space:pre-wrap}@media print{.card{page-break-inside:avoid}}';

  function exportPdf() {
    var sel = selection();
    if (!sel.length) { alert('اختار فكرة واحدة على الأقل الأول (علّم على «أعمله»).'); return; }
    var w = window.open('', '_blank');
    if (!w) { alert('المتصفح منع فتح نافذة الطباعة. اسمح بالنوافذ المنبثقة وحاول تاني.'); return; }
    var rows = sel.map(function (s) {
      return '<article class="card"><div class="card-head"><p class="ttl">' + s.num + '. ' + esc(s.title) + '</p></div>' +
        '<div class="meta">' + esc([s.month, s.week, s.type, s.form, s.series, s.timing, (s.chars || []).join('، '), s.place].filter(Boolean).join(' · ')) + '</div>' +
        (s.note ? '<p class="desc"><b>ملاحظة:</b> ' + esc(s.note) + '</p>' : '') + '</article>';
    }).join('');
    var label = { fb: 'فيسبوك', li: 'لينكدإن', ig: 'إنستجرام', summary: 'كل المنصات' }[tab];
    w.document.write('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>أفكار ' + label + ' المختارة</title>' +
      '<style>' + PRINT_CSS + '</style></head><body>' +
      '<h1>أفكار ' + label + ' المختارة — ' + sel.length + ' فكرة</h1>' +
      '<p style="color:#666;font-size:12px">تاريخ التصدير: ' + new Date().toLocaleDateString('ar-EG') + '</p>' + rows +
      '<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>');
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
