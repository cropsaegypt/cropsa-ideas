/* ترتيب الكروت جوه الأسبوع: الأفكار المتشابهة تتحط جنب بعض.
   بيشتغل على بيانات الكروت زي ما هي — مفيش أي تعديل في النصوص.
   الاستخدام: CROPSA_ARRANGE(platform, weekCards, allPlatformCards) -> مصفوفة بنفس العناصر */
(function () {
  // كلمات وظيفية + كلمات تسويقية عامة موجودة في أغلب الكروت (مش بتفرّق موضوع عن موضوع)
  var STOP = {
    'في': 1, 'من': 1, 'علي': 1, 'على': 1, 'عن': 1, 'مع': 1, 'الي': 1, 'او': 1, 'لا': 1, 'ما': 1,
    'هو': 1, 'هي': 1, 'ده': 1, 'دي': 1, 'دا': 1, 'اللي': 1, 'احنا': 1, 'انا': 1, 'انت': 1, 'ان': 1,
    'كل': 1, 'بعد': 1, 'قبل': 1, 'بين': 1, 'زي': 1, 'عشان': 1, 'مش': 1, 'ايه': 1, 'ليه': 1,
    'كده': 1, 'برضه': 1, 'بقي': 1, 'فيه': 1, 'كمان': 1, 'اكتر': 1, 'حاجه': 1, 'حاجات': 1,
    'عند': 1, 'عندك': 1, 'لينا': 1, 'عندنا': 1, 'بس': 1, 'ولا': 1, 'ثم': 1,
    'كان': 1, 'كانت': 1, 'يكون': 1, 'هيكون': 1, 'هما': 1, 'لان': 1, 'لكن': 1, 'علشان': 1,
    'كروبسا': 1, 'بوست': 1, 'بوستات': 1, 'فيديو': 1, 'ريل': 1, 'ريلز': 1, 'كاروسيل': 1, 'ستوري': 1,
    'صوره': 1, 'صور': 1, 'كارت': 1, 'فكره': 1, 'افكار': 1, 'سلسله': 1, 'حلقه': 1, 'محتوي': 1,
    'نشر': 1, 'منشور': 1, 'حمل': 1, 'تطبيق': 1, 'تعليقات': 1, 'كومنتات': 1, 'صفحه': 1,
    'فلاح': 1, 'فلاحين': 1, 'مزارع': 1, 'مزارعين': 1, 'عملاء': 1, 'تجار': 1, 'موسم': 1,
    'دقيقه': 1, 'ثانيه': 1, 'ثواني': 1, 'خطوه': 1, 'خطوات': 1, 'طريقه': 1, 'مره': 1,
    'يوم': 1, 'اسبوع': 1, 'شهر': 1, 'سنه': 1, 'النهارده': 1, 'دلوقتي': 1, 'جديد': 1, 'جديده': 1,
    'الاول': 1, 'اول': 1, 'تاني': 1, 'تانيه': 1, 'تالت': 1, 'تلاته': 1, 'اتنين': 1, 'واحد': 1,
    'ممكن': 1, 'لازم': 1, 'عايز': 1, 'عايزين': 1, 'و': 1, 'يا': 1, 'المحطه': 1, 'محطه': 1,
    'the': 1, 'and': 1, 'for': 1, 'with': 1, 'from': 1, 'that': 1, 'this': 1, 'you': 1, 'your': 1,
    'our': 1, 'are': 1, 'was': 1, 'not': 1, 'but': 1, 'all': 1, 'one': 1, 'how': 1, 'what': 1,
    'cropsa': 1, 'post': 1, 'video': 1, 'reel': 1, 'carousel': 1, 'story': 1, 'series': 1,
    'episode': 1, 'farmers': 1, 'farmer': 1, 'customers': 1, 'season': 1
  };
  var DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
  var AR_MAP = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ئ': 'ي', 'گ': 'ك', 'پ': 'ب', 'ڤ': 'ف' };

  function norm(s) {
    s = String(s == null ? '' : s).toLowerCase();
    s = s.replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); });
    s = s.replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
    s = s.replace(DIAC, '');
    s = s.replace(/[أإآٱىةؤئگپڤ]/g, function (ch) { return AR_MAP[ch] || ch; });
    return s;
  }
  // تجريد بسيط: نشيل "ال" من الأول، ولواحق شائعة، عشان "التقسيط/تقسيط" و"الاسعار/سعر" يتقابلوا
  function stem(w) {
    if (w.length > 4 && w.indexOf('ال') === 0) w = w.slice(2);
    if (w.length > 5 && /(ها|هم|كم|نا)$/.test(w)) w = w.replace(/(ها|هم|كم|نا)$/, '');
    if (w.length > 4 && /(ات|ين|ون)$/.test(w)) w = w.replace(/(ات|ين|ون)$/, '');
    return w;
  }
  // كلمات الكارت + وزن كل حقل (العنوان والهوك هما اللي بيقولوا الموضوع)
  function tokenWeights(c) {
    var out = {};
    function add(text, boost) {
      norm(text).split(/[^0-9a-z\u0600-\u06FF]+/).forEach(function (w) {
        if (!w || w.length < 3) return;
        if (STOP[w]) return;
        w = stem(w);
        if (w.length < 3 || STOP[w]) return;
        if (!out[w] || out[w] < boost) out[w] = boost;
      });
    }
    add(c.title || '', 2);
    add(c.hook || '', 1.5);
    add(c.category || '', 1);
    add((c.types || []).join(' '), 0.6);
    return out;
  }

  // إحصاء الكوربس: كل كلمة ظهرت في كام كارت على مستوى المنصة (عشان الكلمات العامة تاخد وزن أقل)
  var statsCache = {};
  function statsFor(plat, all) {
    if (statsCache[plat]) return statsCache[plat];
    var df = {}, n = 0, tw = {};
    (all || []).forEach(function (c) {
      var t = tokenWeights(c);
      tw[c.id] = t;
      n++;
      for (var w in t) df[w] = (df[w] || 0) + 1;
    });
    var st = { df: df, n: n, tw: tw, genericAt: Math.max(10, Math.round(n * 0.12)) };
    statsCache[plat] = st;
    return st;
  }
  function vecOf(c, st) {
    var t = st.tw[c.id] || tokenWeights(c);
    var v = {}, len = 0;
    for (var w in t) {
      var df = st.df[w] || 1;
      if (df >= st.genericAt) continue;           // كلمة موجودة في أغلب الكروت: مش مميزة
      var idf = Math.log(1 + st.n / df);
      var wt = idf * t[w];
      v[w] = wt; len += wt;
    }
    return { v: v, len: len };
  }
  // التشابه = وزن الكلمات المشتركة مقسوم على وزن الكارت الأصغر (كفاية إن كارت يبقى جوه موضوع كارت تاني)
  function sim(a, b) {
    var s = 0, k;
    for (k in a.v) if (b.v[k]) s += Math.min(a.v[k], b.v[k]);
    var m = Math.min(a.len, b.len);
    return m ? s / m : 0;
  }

  function sharedChar(a, b) {
    var x = a.chars || [], y = b.chars || [];
    for (var i = 0; i < x.length; i++) if (y.indexOf(x[i]) > -1) return true;
    return false;
  }

  function clusterList(plat, weekCards, allCards) {
    var list = (weekCards || []).slice();
    if (list.length < 3) return list.map(function (c) { return [c]; });
    var st = statsFor(plat, allCards || list);
    var vecs = {};
    list.forEach(function (c) { vecs[c.id] = vecOf(c, st); });

    var T = 0.3;            // حد التشابه
    var MAXSIZE = 5;        // أقصى عدد في مجموعة واحدة
    var clusters = [];

    list.forEach(function (c) {
      var v = vecs[c.id], best = null, bestScore = 0;
      clusters.forEach(function (cl) {
        if (cl.length >= MAXSIZE) return;
        var sc = 0;
        cl.forEach(function (m) {
          var s = sim(v, vecs[m.id]);
          if (sharedChar(c, m)) s += 0.22;
          if (c.category && c.category === m.category) s += 0.06;
          if (s > sc) sc = s;
        });
        if (sc > bestScore) { bestScore = sc; best = cl; }
      });
      if (best && bestScore >= T) best.push(c);
      else clusters.push([c]);
    });
    return clusters;
  }

  function arrange(plat, weekCards, allCards) {
    var list = (weekCards || []).slice();
    var out = [];
    clusterList(plat, list, allCards).forEach(function (cl) {
      cl.forEach(function (c) { out.push(c); });
    });
    return out.length === list.length ? out : list;
  }

  window.CROPSA_ARRANGE = arrange;
  window.CROPSA_CLUSTERS = clusterList;   // للتشخيص
})();
