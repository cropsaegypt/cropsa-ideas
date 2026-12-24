/* أفكار كروبسا — تشيك ليست. بيانات محلية بس (localStorage)، من غير أي سيرفر. */
(function () {
  var KEY = 'cropsa-ideas-v1';
  var D = window.IDEAS;
  var state = load();
  var tab = (location.hash || '#fb').replace('#', '');
  if (!D.cards[tab]) tab = 'fb';
  var filter = 'all';

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { /* الوضع الخاص في المتصفح ممكن يمنع التخزين */ }
  }
  function get(id) {
    if (!state[id]) state[id] = { done: false, type: '', time: '', form: '', series: '', note: '' };
    return state[id];
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function render() {
    document.querySelectorAll('#tabs a').forEach(function (a) {
      a.classList.toggle('on', a.getAttribute('data-tab') === tab);
    });
    var cards = D.cards[tab];
    var picked = cards.filter(function (c) { return get(c.id).done; }).length;
    document.getElementById('prog').textContent = 'مختارة ' + picked + ' من ' + cards.length;

    var html = '';
    var month = null, week = null;
    cards.forEach(function (c) {
      var st = get(c.id);
      if (filter === 'picked' && !st.done) return;
      if (filter === 'todo' && st.done) return;
      if (c.month !== month) {
        month = c.month; week = null;
        html += '<h2 class="month">' + esc(month) + '</h2>';
        if (c.monthGoal) html += '<p class="goal"><b>هدف الشهر في الخطة:</b> ' + esc(c.monthGoal) + '</p>';
      }
      if (c.week !== week) {
        week = c.week;
        html += '<h3 class="week">أسبوع ' + esc(week) + '</h3>';
        if (c.weekGoal) html += '<p class="goal"><b>هدف الأسبوع في الخطة:</b> ' + esc(c.weekGoal) + '</p>';
      }
      html += cardHtml(c, st);
    });
    document.getElementById('main').innerHTML = html || '<p class="empty">مفيش أفكار في الفلتر ده.</p>';
    wire();
  }

  function stars(n) {
    n = Math.max(0, Math.min(5, n || 0));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }

  function cardHtml(c, st) {
    var types = D.types[tab].map(function (t) {
      return '<option value="' + esc(t) + '"' + (st.type === t ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('');
    var forms = D.forms.map(function (f) {
      return '<option value="' + esc(f) + '"' + (st.form === f ? ' selected' : '') + '>' + esc(f) + '</option>';
    }).join('');
    var ser = D.series[tab].map(function (s) {
      return '<option value="' + esc(s) + '"' + (st.series === s ? ' selected' : '') + '>' + esc(s) + '</option>';
    }).join('');
    var meta = [c.date, c.fmt, c.source, c.code].filter(Boolean).map(esc).join(' · ');

    var plan = '';
    if (c.idea) plan += '<p class="desc"><b>الفكرة:</b> ' + esc(c.idea) + '</p>';
    if (c.exec) plan += '<p class="desc"><b>التنفيذ:</b> ' + esc(c.exec) + '</p>';
    if (c.hook) plan += '<p class="desc"><b>الهوك/النص من الخطة:</b> ' + esc(c.hook) + '</p>';
    if (c.chars && c.chars.length) plan += '<p class="desc"><b>الشخصية:</b> ' + esc(c.chars.join('، ')) + '</p>';
    if (c.note) plan += '<p class="desc"><b>ملاحظة من الخطة:</b> ' + esc(c.note) + '</p>';
    if (!plan) plan = '<p class="desc muted">الخطة ملهاش شرح أطول للفكرة دي.</p>';
    else if (c.thin) plan += '<p class="desc muted">الخطة ملهاش شرح أطول للفكرة دي.</p>';

    return '' +
      '<article class="card' + (st.done ? ' done' : '') + '" id="c-' + c.num + '">' +
      '<div class="card-head">' +
        '<input class="chk" type="checkbox" data-id="' + esc(c.id) + '"' + (st.done ? ' checked' : '') + ' aria-label="أعمله">' +
        '<p class="ttl">' + esc(c.title) + '</p>' +
        '<span class="num">' + c.num + '</span>' +
      '</div>' +
      '<div class="rate"><span class="lbl">تقييم ونيس والوكلاء</span><span class="st">' + stars(c.stars) + '</span></div>' +
      '<div class="meta">' + meta + '</div>' +
      plan +
      '<div class="ctrl">' +
        '<div class="field"><label>النوع</label><select data-id="' + esc(c.id) + '" data-k="type"><option value="">—</option>' + types + '</select></div>' +
        '<div class="field"><label>التوقيت</label><div class="time" data-id="' + esc(c.id) + '">' +
          '<button type="button" data-t="same" class="' + (st.time === 'same' ? 'on' : '') + '">نفس الأسبوع</button>' +
          '<button type="button" data-t="later" class="' + (st.time === 'later' ? 'on' : '') + '">بعدين</button>' +
        '</div></div>' +
        '<div class="field"><label>الشكل</label><select data-id="' + esc(c.id) + '" data-k="form"><option value="">—</option>' + forms + '</select></div>' +
        (st.form === 'سلسلة' ? '<div class="field series"><label>اسم السلسلة</label><select data-id="' + esc(c.id) + '" data-k="series"><option value="">—</option>' + ser + '</select></div>' : '') +
        '<div class="field note"><label>ملاحظتك</label><textarea data-id="' + esc(c.id) + '" data-k="note" rows="2" placeholder="اكتب ملاحظتك هنا">' + esc(st.note) + '</textarea></div>' +
      '</div>' +
      '</article>';
  }

  function wire() {
    document.querySelectorAll('.chk').forEach(function (el) {
      el.addEventListener('change', function () {
        var st = get(el.getAttribute('data-id'));
        st.done = el.checked;
        save(); render();
      });
    });
    document.querySelectorAll('select[data-k]').forEach(function (el) {
      el.addEventListener('change', function () {
        var st = get(el.getAttribute('data-id'));
        st[el.getAttribute('data-k')] = el.value;
        save();
        if (el.getAttribute('data-k') === 'form') render();
      });
    });
    document.querySelectorAll('.time button').forEach(function (b) {
      b.addEventListener('click', function () {
        var wrap = b.parentNode, id = wrap.getAttribute('data-id');
        var st = get(id);
        st.time = st.time === b.getAttribute('data-t') ? '' : b.getAttribute('data-t');
        save();
        wrap.querySelectorAll('button').forEach(function (x) {
          x.classList.toggle('on', x.getAttribute('data-t') === st.time);
        });
        updateProgress();
      });
    });
    document.querySelectorAll('textarea[data-k]').forEach(function (el) {
      el.addEventListener('input', function () {
        get(el.getAttribute('data-id')).note = el.value;
        save();
      });
    });
  }

  function updateProgress() {
    var cards = D.cards[tab];
    var picked = cards.filter(function (c) { return get(c.id).done; }).length;
    document.getElementById('prog').textContent = 'مختارة ' + picked + ' من ' + cards.length;
  }

  function selection() {
    var cards = D.cards[tab];
    return cards.filter(function (c) { return get(c.id).done; }).map(function (c) {
      var st = get(c.id);
      return {
        num: c.num, title: c.title, month: c.month, week: c.week, date: c.date,
        type: st.type || c.types.join(' / '),
        timing: st.time === 'same' ? 'نفس الأسبوع' : (st.time === 'later' ? 'بعدين' : ''),
        form: st.form, series: st.series, note: st.note
      };
    });
  }

  function exportJson() {
    var sel = selection();
    var out = {
      platform: tab, exportedAt: new Date().toISOString(),
      count: sel.length, ideas: sel
    };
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
        '<div class="meta">' + esc([s.month, s.week, s.type, s.form, s.series, s.timing].filter(Boolean).join(' · ')) + '</div>' +
        (s.note ? '<p class="desc"><b>ملاحظة:</b> ' + esc(s.note) + '</p>' : '') + '</article>';
    }).join('');
    var label = { fb: 'فيسبوك', li: 'لينكدإن', ig: 'إنستجرام' }[tab];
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
  document.getElementById('export-json').addEventListener('click', exportJson);
  document.getElementById('export-pdf').addEventListener('click', exportPdf);
  window.addEventListener('hashchange', function () {
    var h = (location.hash || '#fb').replace('#', '');
    if (D.cards[h] && h !== tab) { tab = h; render(); }
  });

  render();
})();
