/* 雷奥奈达图鉴页：合进地图小工具的第二个页签。经典脚本，ES5。
   对外只挂 window.TJ（show/hide/home/has/open/canBack/back/snap/restore/searchItems）；跟地图打交道只走地图挂出的内部地图接口（show/showMany/showSpots/tab/storage/isDone），
   读 window.SAFE_DATA.overview 画小地图。 */
(function () {
  'use strict';
  var D = window.TJ_DATA, T = D.ui;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  function noMotion() { return !!(reduce && reduce.matches); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  function map() { return window.GTA_MAP || null; }

  var CATS = ['car', 'gun', 'ani', 'cloth', 'hair', 'tat', 'mk'];
  var TYPES = {
    car: ['unique', 'car', 'bike', 'boat', 'air', 'other'],
    gun: ['pistol', 'smg', 'shotgun', 'rifle', 'sniper', 'heavy', 'melee', 'other'],
    ani: ['land', 'bird', 'water'],
    cloth: ['top', 'bottom', 'shoe', 'acc', 'set'],
    hair: ['std', 'sig', 'cre', 'mag', 'spe', 'other'],
    mk: ['shop', 'ult', 'mag', 'pre']
  };
  var PARTS = {
    upper: ['head', 'torso', 'back'],
    arms: ['arm_r', 'arm_l'],
    legs: ['leg_r', 'leg_l', 'leg_bl', 'leg_br', 'leg_f', 'leg_b']
  };
  var PART_LABELS = { upper: '上身', arms: '手臂', legs: '腿部' };
  var SHOP_OPTIONS = { cloth: [], hair: [],
    tat: ['任意纹身店', '绝统纹墨', '电光獠牙纹身', '血甜心纹身', '墨水人鱼', '黑点纹身', '残墨纹身公司', '自由纹身', '超有墨', '穿心纹身', '淌墨', '宝剑三纹身'],
    mk: ['任意美妆沙龙', '萨拉中性沙龙', '法碧奥拉中性沙龙', '哇哦！', '丽人沙龙', '剪出风采', '黑玛瑙沙龙', '克莱尔造型', '好好造型', '加百利·威克斯勒']
  };
  var FILTERS = {
    car: ['type'],
    gun: ['type', 'unique', 'gold', 'quiet'],
    ani: ['type', 'unique'],
    cloth: ['type', 'role', 'shop'],
    hair: ['type', 'role', 'shop'],
    tat: ['type', 'role', 'gt', 'shop'],
    mk: ['type', 'shop']
  };
  var SORTS = { car: ['def', 'speed', 'accel', 'handle'], gun: ['def', 'damage', 'range'], ani: [], cloth: [], hair: [], tat: [], mk: [] };
  // 服装、发型、纹身、妆容：卡片三列，详情按购买/店铺展示；其中服装、发型、纹身分双主角筛选
  var STYLE_CATS = { cloth: 1, hair: 1, tat: 1, mk: 1 };
  var ROLES = { cloth: 1, hair: 1, tat: 1 };
  var BY = { car: [], gun: [], ani: [], cloth: [], hair: [], tat: [], mk: [] }, REF = {};
  D.items.forEach(function (it, i) {
    it.i = i;
    BY[it.c].push(it);
    if (SHOP_OPTIONS[it.c]) {
      var stores = it.sh;
      if (it.c === 'cloth' || it.c === 'hair') {
        var row = (it.a || []).filter(function (r) { return r[0] === T.k_store; })[0];
        stores = row && row[1];
      }
      it.shops = stores ? stores.split('、') : [];
      if (it.c === 'cloth' || it.c === 'hair') it.shops.forEach(function (name) {
        if (SHOP_OPTIONS[it.c].indexOf(name) < 0) SHOP_OPTIONS[it.c].push(name);
      });
    }
    (it.m || []).forEach(function (r) { REF[r[0] + ':' + r[1]] = it; });
    if (it.st) { it.sv = {}; it.st.forEach(function (s) { it.sv[s[0]] = s[1]; }); }
    // 12-04 补的位置（不在地图数据里）：q 是刷车点、拾取点 [横×100, 纵×100, 区域号, …]；ra 是只知道常见区域的区域号，查 D.ar [名, 圈心横, 圈心纵, 半径]
    if (it.m) return;
    if (it.q) {
      it.p = [];
      for (var j = 0; j < it.q.length; j += 3) it.p.push([it.q[j] / 100, it.q[j + 1] / 100, D.ar[it.q[j + 2]][0]]);
    } else if (it.ra) {
      it.z = it.ra.map(function (a) { return D.ar[a]; }).filter(function (z) { return z[3] > 0; });
      it.p = it.z.map(function (z) { return [z[1], z[2], z[0]]; });
      if (!it.p.length) { delete it.p; delete it.z; }
    }
  });
  // 能不能点小地图去大地图：连着地图点的走 show/showMany，补的位置走 showSpots
  function canGo(it) {
    var m = map();
    return !!(m && (it.m || ((it.q || it.z) && typeof m.showSpots === 'function')));   // 只有小地图的 31 条鱼还是只看不点
  }
  function goSpots(it) {
    var m = map(), unv = (it.a || []).some(function (r) { return r[0] === T.k_check; });
    var howRow = (it.a || []).filter(function (r) { return r[0] === T.a_how; })[0];
    m.showSpots({
      kind: it.c, n: it.n, v: !unv, sr: it.sr || '', tip: howRow ? howRow[1] : '',
      lbl: it.z ? T.spot_zone : T['spot_' + it.c], hint: it.z ? T.spot_zone_hint : '',
      pts: it.z ? null : it.p, zones: it.z ? it.z : null,
      back: function () { m.tab('tj'); build(); openDetail(it); }
    });
  }
  // 图鉴描述涵盖攻略 83 的全部款式。金雀花、金银雕刻和玫瑰金不推断为金色。
  var traits = {
    unique: function (it) { return !!it.u; },
    gold: function (it) { return /金色|黄金|镀金/.test(it.d); },
    quiet: function (it) { return /消音/.test(it.d); }
  };
  function chipLabel(c, k) {
    if (!k) return '';
    if (k === 'gold') return '金色';
    if (k === 'quiet') return '消音';
    return T['chip_' + (k === 'all' ? 'all' : c + '_' + k)] || '';
  }
  function itemType(it) {
    var label = chipLabel(it.c, it.s);
    if (it.c === 'gun') {
      if (traits.gold(it)) label += ' · 金色';
      if (traits.quiet(it)) label += ' · 消音';
    }
    return label;
  }
  function badge(it) { return T['badge_' + it.c]; }

  // 每类各记筛选、排序和滚动位置，切回来原样还原；搜索词各类共用
  var st = { c: 'car', q: '', filters: {}, sort: {}, top: {} };
  CATS.forEach(function (c) { st.filters[c] = {}; st.sort[c] = c === 'car' ? 'speed' : 'def'; st.top[c] = 0; });

  // ---------- 搜索（跟旧图鉴同一套打分：简中、英文、拼音首字母、黑话、错一两个字）；第一次进图鉴页才建索引，不拖地图首开 ----------
  var PUNCT = /[\s·・'’‘"“”.,，。:：;；!！?？\-—_/\\()（）《》【】#&+|~]+/g, PY = null, ALIAS = null;
  function norm(t) {
    return String(t || '').replace(/[！-～]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0xfee0); })
      .toLowerCase().replace(PUNCT, '');
  }
  function initials(t) {
    var out = '';
    for (var i = 0; i < t.length; i++) out += PY[t[i]] || (/[a-z0-9]/.test(t[i]) ? t[i] : '');
    return out;
  }
  function prepSearch() {
    if (PY) return;
    PY = {};
    var h = D.py[0], l = D.py[1];
    for (var i = 0; i < h.length; i++) PY[h[i]] = l[i];
    ALIAS = [];
    Object.keys(D.alias || {}).forEach(function (k) {   // 右边可以是几个词，各换一遍
      [].concat(D.alias[k]).forEach(function (v) { ALIAS.push([norm(k), norm(v)]); });
    });
    ALIAS.sort(function (a, b) { return b[0].length - a[0].length; });
    D.items.forEach(function (it) { it.zh = norm(it.n); it.en = norm(it.e); it.py = initials(it.zh); it.kw = (it.k || []).map(norm); });
  }
  function nearDist(s, q) {
    var prev = new Array(s.length + 1), cur = new Array(s.length + 1), i, j;
    for (j = 0; j <= s.length; j++) prev[j] = 0;
    for (i = 1; i <= q.length; i++) {
      cur[0] = i;
      for (j = 1; j <= s.length; j++) {
        var sub = prev[j - 1] + (q[i - 1] === s[j - 1] ? 0 : 1);
        cur[j] = Math.min(sub, prev[j] + 1, cur[j - 1] + 1);
      }
      var t = prev; prev = cur; cur = t;
    }
    return Math.min.apply(null, prev);
  }
  function scoreText(s, q) {
    if (!s) return 0;
    var at = s.indexOf(q);
    if (at === 0) return s.length === q.length ? 100 : 90;
    if (at > 0) return 80;
    if (q.length < 2) return 0;
    var han = /[一-鿿]/.test(q);
    if (han && /[a-z]/.test(q)) return 0;   // 汉字夹字母（多半拼音没上屏，比如「保sh」）只认整段命中，不猜，免得配出一堆不相干的
    if (han) {
      var j = 0;
      for (var k = 0; k < s.length && j < q.length; k++) if (s[k] === q[j]) j++;
      if (j === q.length && s.length <= q.length * 2 + 2) return 60;
    }
    var lim = han ? (q.length >= 6 ? 2 : q.length >= 3 ? 1 : 0) : (q.length >= 8 ? 2 : q.length >= 5 ? 1 : 0);
    if (lim && nearDist(s, q) <= lim) return 45;
    return 0;
  }
  // 隐藏别名（现实原型、俗称）只认整段包含，分数压在名字命中之下
  function scoreKw(kw, q) {
    var best = 0;
    for (var i = 0; i < kw.length; i++) {
      var at = kw[i].indexOf(q);
      if (at === 0) best = Math.max(best, kw[i].length === q.length ? 78 : 72);
      else if (at > 0 && q.length >= 2) best = Math.max(best, 65);
    }
    return best;
  }
  function scoreItem(it, q) {
    var best = Math.max(scoreText(it.zh, q), scoreText(it.en, q), it.kw ? scoreKw(it.kw, q) : 0);
    if (/^[a-z]+$/.test(q) && it.py) {
      var at = it.py.indexOf(q);
      if (at === 0) best = Math.max(best, it.py.length === q.length ? 85 : 70);
      else if (at > 0 && q.length >= 2) best = Math.max(best, 55);
    }
    return best;
  }
  function search(list, raw) {
    var q = norm(raw);
    if (!q) return list;
    var qs = [[q, 0]];
    ALIAS.forEach(function (a) { if (a[0] && q.indexOf(a[0]) >= 0) qs.push([q.replace(a[0], a[1]), 1]); });
    var hit = [];
    list.forEach(function (it) {
      var sc = 0;
      qs.forEach(function (p) { var v = scoreItem(it, p[0]); if (v) sc = Math.max(sc, v - p[1]); });
      if (sc) hit.push([sc - it.zh.length * 0.01, it]);
    });
    hit.sort(function (a, b) { return b[0] - a[0]; });
    return hit.map(function (h) { return h[1]; });
  }

  // ---------- 图：图集里每类一个固定格子；百分比定位按像素换算，跟格子严丝合缝 ----------
  function p5(v) { return +v.toFixed(5); }
  function picStyle(it) {
    var a = D.atlas[it.g[0]], cw = D.cell[it.c][0], ch = D.cell[it.c][1], W = a[1], H = a[2];
    return 'padding-top:' + p5(ch / cw * 100) + '%;background-image:url(' + a[0] + ');' +
      'background-size:' + p5(W / cw * 100) + '% ' + p5(H / ch * 100) + '%;' +
      'background-position:' + (W > cw ? p5(it.g[1] / (W - cw) * 100) : 0) + '% ' + (H > ch ? p5(it.g[2] / (H - ch) * 100) : 0) + '%';
  }

  // ---------- 已入库：图鉴自己记一份，存储走地图那套检测；存不了就不出按钮 ----------
  var OWN_KEY = 'tj_owned_v1', owned = {}, ownStore = null, ownFailed = false;
  function ownKey(it) { return it.c + ':' + it.n + (it.r ? '@' + it.r : ''); }   // 服装同名分杰森、露西娅两件
  function loadOwned() {
    var m = map();
    if (!m || typeof m.storage !== 'function') return Promise.resolve();
    return Promise.resolve(m.storage()).then(function (mt) {
      if (!mt) return;
      return Promise.resolve(mt.getStorage({ key: OWN_KEY })).then(function (r) {
        var data = r && r.data;
        if (data) JSON.parse(data).forEach(function (k) { owned[k] = 1; });
        ownStore = mt;
      });
    }).catch(function () { ownFailed = true; ownStore = null; });
  }
  function saveOwned() {
    if (!ownStore || ownFailed) return;
    try { Promise.resolve(ownStore.setStorage({ key: OWN_KEY, data: JSON.stringify(Object.keys(owned)) })).catch(function () {}); } catch (e) { /* 存不上不影响查看 */ }
  }

  // ---------- 骨架：第一次进页面才建 ----------
  var root, scroller, bar, segEl, qIn, qx, fbtn, summary, sortEl, fmask, fpanel, fpTitle, fpcEl, fpbEl, fpClr, fpOk, resEl, grid, emptyEl, footEl, det, fback, built = false;
  var partRegion, shopsOpen;
  var ICON_Q = '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="8.5" cy="8.5" r="5.5"/><path d="M12.6 12.6L17 17"/></svg>';
  var ICON_FLT = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h18l-7 8v6l-4-2v-4z"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  var ICON_BACK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>';
  var ICON_DOWN = '<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 1.5v7M2 5.5l3 3 3-3"/></svg>';
  var ICON_OK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  var ICON_EXPAND = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';
  var ICON_PIN = '<svg viewBox="0 0 22 28"><path d="M11 27s9-9.2 9-15.6A9 9 0 0 0 2 11.4C2 17.8 11 27 11 27z" fill="currentColor" stroke="#fff" stroke-width="1.6"/><circle cx="11" cy="11.4" r="3.2" fill="#fff"/></svg>';

  var AVA_J = './assets/home/ava_jason.webp', AVA_L = './assets/home/ava_lucia.webp';
  var CAT_ICO = {
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14M6 12l2-5h8l2 5v5H6z"/><circle cx="8.5" cy="14.5" r="1"/><circle cx="15.5" cy="14.5" r="1"/></svg>',
    gun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
    ani: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="9" r="1.7"/><circle cx="11" cy="6.5" r="1.7"/><circle cx="15.5" cy="7.5" r="1.7"/><circle cx="18.5" cy="11" r="1.5"/><path d="M12 12.5c-3 0-5.2 2.4-5 4.8.2 1.6 1.5 2.7 3.2 2.7h3.6c1.7 0 3-1.1 3.2-2.7.2-2.4-2-4.8-5-4.8z"/></svg>',
    cloth: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3l-5 3 2 4 3-1.5V21h8V8.5L19 10l2-4-5-3a4 4 0 0 1-8 0z"/></svg>',
    hair: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.8"/><circle cx="6" cy="18" r="2.8"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/></svg>',
    tat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5C6 15.6 3.5 12.2 3.5 8.5A4.7 4.7 0 0 1 12 5.8a4.7 4.7 0 0 1 8.5 2.7c0 3.7-2.5 7.1-8.5 12z"/><path d="M12 9.5v4.5M9.8 11.7h4.4"/></svg>',
    mk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M18.5 16l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z"/></svg>'
  };
  var CHIP_ICO = {
    all: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    unique: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.6 6.2L21 9l-4.8 4.4L17.6 20 12 16.5 6.4 20l1.4-6.6L3 9l6.4-.8z"/></svg>',
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 15l2-6h12l2 6v4H4z"/></svg>',
    bike: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17l4-7h5l3 7"/></svg>',
    boat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 16l2 4h14l2-4-9-3-9 3zM12 4v9"/></svg>',
    air: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2l3 7 7 3v2l-7-1.5V19l3 2v1l-6-1.5L6 22v-1l3-2v-6.5L2 14v-2l7-3z"/></svg>',
    land: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="7" cy="9" r="2"/><circle cx="12" cy="7" r="2"/><circle cx="17" cy="9" r="2"/><path d="M12 12c-3.5 0-6 2.5-5.5 5.5.4 1.8 2 2.5 5.5 2.5s5.1-.7 5.5-2.5c.5-3-2-5.5-5.5-5.5z"/></svg>',
    bird: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 15c5-7 11-9 20-8-4 4-6 8-12 10-3 1-6 0-8-2z"/></svg>',
    water: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 12c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5 0M2 17c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5 0"/></svg>'
  };
  CHIP_ICO.shop = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l2-5h14l2 5v3H3zm2 3v8h14v-8m-9 8v-5h4v5"/></svg>';
  CHIP_ICO.mag = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 3h16v18H4zm4 5h8m-8 4h8m-8 4h5"/></svg>';
  CHIP_ICO.pre = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 8h18v5H3zm2 5v8h14v-8M12 8v13m0-13c0-9-10-4 0 0 10-4 0-9 0 0z"/></svg>';
  CHIP_ICO.arm_r = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m4 17 2 3 4-1 5-5 2-4 4-2-2-4-4 1-3 5-5 2z"/></svg>';
  CHIP_ICO.arm_l = CHIP_ICO.arm_r;
  var SEC_ICO = {
    stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
    spec: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
    where: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
    desc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>'
  };
  function roleAvaHtml(r, cls) {
    var c = cls || 'tj-rava';
    if (r === 'j') return '<img class="' + c + '" src="' + AVA_J + '" alt="杰森"/>';
    if (r === 'l') return '<img class="' + c + '" src="' + AVA_L + '" alt="露西娅"/>';
    if (r === 'jl') return '<img class="' + c + '" src="' + AVA_J + '" alt=""/><img class="' + c + '" style="margin-left:-6px" src="' + AVA_L + '" alt=""/>';
    return '';
  }
  var HERO_META = {
    car: { img: './assets/home/bg_sunset_car.webp', tag: '载具档案', title: '雷奥奈达车库', sub: '超跑 · 稀有定制 · 刷车点一键直达', unit: '辆' },
    gun: { img: './assets/home/bg_night_city.webp', tag: '武器库', title: '罪恶城武器库', sub: '伤害面板 · 门店标价 · 离线直查', unit: '把' },
    ani: { img: './assets/home/bg_gator.webp', tag: '野生生态', title: '野生与传说生态', sub: '湿地巨鳄 · 传说猛兽 · 出没区域', unit: '种' },
    cloth: { img: './assets/home/bg_neon_rose.webp', tag: '潮流衣橱', title: '罪恶城潮流衣橱', sub: '杰森 & 露西娅穿搭 · 门店标价', unit: '件' },
    hair: { img: './assets/home/bg_beach_sun.webp', tag: '发型造型', title: '理发店全造型', sub: '招牌造型 · 杂志同款 · 双主角切换', unit: '款' },
    tat: { img: './assets/home/bg_twins.webp', tag: '纹身图鉴', title: '全岛纹身大全', sub: '11家纹身店 · 杂志解锁 · 双主角全收录', unit: '款' },
    mk: { img: './assets/home/bg_neon_rose.webp', tag: '妆容图鉴', title: '露西娅全妆容', sub: '13家美妆沙龙 · 杂志解锁 · 露西娅专属', unit: '款' }
  };
  function heroHtml(c) {
    var m = HERO_META[c] || HERO_META.car;
    return '<img src="' + m.img + '" alt="' + esc(m.title) + '"/><div class="tj-hero-scrim"></div>' +
      '<span class="tj-hero-tag">' + m.tag + '</span>' +
      '<span class="tj-hero-cnt num">' + BY[c].length + ' ' + m.unit + '</span>' +
      '<div class="tj-hero-bot"><h2>' + esc(m.title) + '</h2><p>' + esc(m.sub) + '</p></div>';
  }
  var heroEl;
  function build() {
    if (built) return;
    built = true;
    prepSearch();
    root = document.getElementById('tjView');
    var n = {};
    CATS.forEach(function (c) { n[c] = BY[c].length; });
    root.innerHTML =
      '<div class="tj-scroll">' +
        '<header class="tj-hero">' + heroHtml(st.c) + '</header>' +
        '<div class="tj-bar">' +
          '<div class="tj-seg">' + CATS.map(function (c) {
            return '<button type="button" data-c="' + c + '"' + (c === st.c ? ' class="on"' : '') + '>' + (CAT_ICO[c] || '') + '<span>' + esc(T['tab_' + c]) + '</span><small class="num">' + n[c] + '</small></button>';
          }).join('') + '</div>' +
          '<div class="tj-qrow">' +
            '<label class="tj-q">' + ICON_Q + '<input type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(T.search_ph) + '"><button type="button" class="tj-qx" hidden>' + esc(T.q_clear) + '</button></label>' +
            '<button type="button" class="tj-fbtn" aria-expanded="false">' + ICON_FLT + '筛选</button>' +
          '</div>' +
          '<div class="tj-sort" hidden></div>' +
        '</div>' +
        '<button type="button" class="tj-fsummary" aria-expanded="false" hidden><i>' + ICON_FLT + '</i><span></span><small class="num"></small><b class="tj-chevron"></b></button>' +
        '<p class="tj-res num"></p>' +
        '<div class="tj-grid"></div>' +
        '<p class="tj-empty" hidden></p>' +
        '<p class="tj-foot" hidden>' + esc(T.foot_src) + '</p>' +
      '</div>' +
      '<div class="tj-fmask" hidden></div>' +
      '<div class="tj-fpanel" role="dialog" aria-label="筛选条件" hidden>' +
        '<div class="tj-fph"><b></b><small class="tj-fpc num"></small><button type="button" class="tj-fpx">' + ICON_X + '关闭</button></div>' +
        '<div class="tj-fpb"></div>' +
        '<div class="tj-fpf"><button type="button" class="tj-fp-clr">清空</button><button type="button" class="tj-fp-ok">查看结果</button></div>' +
      '</div>' +
      '<div class="tj-det" aria-hidden="true"></div>' +
      '<div class="return-dock tj-actions" hidden><button type="button" class="tj-fback g-back" data-act="back">' + ICON_BACK +
        '<span></span></button><button type="button" class="sk p" data-act="go">去地图 ↗</button></div>';
    scroller = root.querySelector('.tj-scroll');
    heroEl = root.querySelector('.tj-hero');
    bar = root.querySelector('.tj-bar');
    segEl = root.querySelector('.tj-seg');
    qIn = root.querySelector('.tj-q input');
    qx = root.querySelector('.tj-qx');
    fbtn = root.querySelector('.tj-fbtn');
    summary = root.querySelector('.tj-fsummary');
    sortEl = root.querySelector('.tj-sort');
    fmask = root.querySelector('.tj-fmask');
    fpanel = root.querySelector('.tj-fpanel');
    fpTitle = root.querySelector('.tj-fph b');
    fpcEl = root.querySelector('.tj-fpc');
    fpbEl = root.querySelector('.tj-fpb');
    fpClr = root.querySelector('.tj-fp-clr');
    fpOk = root.querySelector('.tj-fp-ok');
    resEl = root.querySelector('.tj-res');
    grid = root.querySelector('.tj-grid');
    emptyEl = root.querySelector('.tj-empty');
    footEl = root.querySelector('.tj-foot');
    det = root.querySelector('.tj-det');
    fback = root.querySelector('.tj-fback');
    bind();
    render(true);
    loadOwned().then(function () { if (ownStore) render(false); });
  }

  // ---------- 列表 ----------
  function matches(it) {
    var picked = st.filters[it.c];
    return FILTERS[it.c].every(function (group) {
      var key = picked[group];
      if (!key) return true;
      if (group === 'type') return it.s === key;
      if (group === 'role') return !!it.r && it.r.indexOf(key) >= 0;
      if (group === 'gt') return !!it.gt && it.gt.split(',').indexOf(key) >= 0;
      if (group === 'shop') return it.shops.indexOf(key) >= 0;
      return traits[group](it);
    });
  }
  function money(v) { return '$' + String(v).replace(/\B(?=(\d{3})+$)/g, ','); }
  function sorted(list) {
    var k = st.sort[st.c];
    if (k === 'def' || st.q) return list;   // 搜索时按匹配度排
    return list.slice().sort(function (a, b) {
      var va = a.sv ? a.sv[k] : undefined, vb = b.sv ? b.sv[k] : undefined;
      if (va == null && vb == null) return a.i - b.i;
      if (va == null) return 1;   // 没数的排最后
      if (vb == null) return -1;
      return vb - va || a.i - b.i;
    });
  }
  function filterLabel(c, group, key) {
    if (group === 'shop') return key === 'all' ? '全部店铺' : key;
    if (group === 'role') return T['role_f_' + key];
    if (group === 'gt' && key !== 'all') return T['tat_gt_' + key];
    return chipLabel(c, key);
  }
  function activeGroups(c) {
    return FILTERS[c].filter(function (group) { return !!st.filters[c][group]; });
  }
  function resultCount(c) { return shown.length + ' ' + HERO_META[c].unit; }
  function renderControls() {
    var c = st.c, picked = st.filters[c], active = activeGroups(c);
    fbtn.classList.toggle('on', active.length > 0);
    summary.hidden = !active.length;
    resEl.hidden = active.length > 0;
    summary.querySelector('span').textContent = active.map(function (group) {
      return filterLabel(c, group, picked[group]);
    }).join(' · ');
    summary.querySelector('small').textContent = resultCount(c);
    resEl.textContent = fmt(active.length || norm(st.q) ? T.res_hit : T.res_total, { n: shown.length });

    var keys = SORTS[c];
    sortEl.hidden = !keys.length;
    if (!keys.length) return;
    sortEl.innerHTML = '<span>排序</span>' + keys.map(function (key) {
      var on = st.sort[c] === key;
      return '<button type="button" class="tj-so" aria-pressed="' + on + '" data-k="' + key + '">' +
        esc(key === 'def' ? T.sort_def : T['st_' + key]) + (key === 'def' ? '' : ICON_DOWN) + '</button>';
    }).join('');
  }
  function filterButton(c, group, key) {
    var on = (st.filters[c][group] || 'all') === key, icon = '';
    if (group === 'role' && key !== 'all') icon = roleAvaHtml(key, 'tj-fava');
    else if (group !== 'shop') icon = CHIP_ICO[key] || '';
    return '<button type="button" class="tj-fchip" aria-pressed="' + on + '" data-filter="' + group +
      '" data-key="' + esc(key) + '">' + icon + esc(filterLabel(c, group, key)) + '</button>';
  }
  function filterChoices(c, group, keys) {
    return keys.filter(function (key) {
      return group !== 'type' || key === 'all' || BY[c].some(function (it) { return it.s === key; });
    }).map(function (key) { return filterButton(c, group, key); }).join('');
  }
  function tattooParts() {
    var key = st.filters.tat.type;
    var nav = '<button type="button" class="tj-part-all" data-filter="type" data-key="all">全部</button>';
    nav += Object.keys(PARTS).map(function (region) {
      return '<button type="button" aria-pressed="' + (region === partRegion) + '" data-region="' + region + '">' +
        PART_LABELS[region] + '<i class="tj-chevron"></i></button>';
    }).join('');
    return '<section class="tj-fsec"><h4>部位<small>' + esc(chipLabel('tat', key || 'all')) + '</small></h4>' +
      '<div class="tj-parts"><div class="tj-part-nav">' + nav + '</div><div class="tj-fgrid">' +
      filterChoices('tat', 'type', PARTS[partRegion]) + '</div></div></section>';
  }
  var FILTER_TITLES = { role: '角色', gt: '获取方式', shop: '店铺', unique: '稀有度', gold: '外观', quiet: '配件' };
  function filterSection(c, group) {
    if (c === 'tat' && group === 'type') return tattooParts();
    var title = FILTER_TITLES[group], keys;
    if (group === 'type') {
      title = { car: '车型', gun: '类型', ani: '栖息地', cloth: '类别', hair: '造型', mk: '获取方式' }[c];
      keys = TYPES[c];
    } else if (group === 'role') keys = ['j', 'l'];
    else if (group === 'gt') keys = ['shop', 'mag', 'other'];
    else if (group === 'shop') keys = SHOP_OPTIONS[c];
    else keys = [group];
    var html = '<section class="tj-fsec">';
    if (c === 'tat' && group === 'shop') {
      var name = st.filters[c].shop || '全部店铺';
      html += '<button type="button" class="tj-shop-toggle" aria-expanded="' + shopsOpen + '">' +
        SEC_ICO.where + '<b>店铺</b><span>' + esc(name) + '</span><i class="tj-chevron"></i></button>';
      if (!shopsOpen) return html + '</section>';
    } else html += '<h4>' + title + '</h4>';
    return html + '<div class="tj-fgrid tj-fgrid-' + group + '">' +
      filterChoices(c, group, ['all'].concat(keys)) + '</div></section>';
  }
  function renderFilterBody() {
    var c = st.c, count = activeGroups(c).length;
    fpbEl.innerHTML = FILTERS[c].map(function (group) { return filterSection(c, group); }).join('');
    fpTitle.textContent = T['tab_' + c] + '筛选';
    fpcEl.textContent = '已选 ' + count + ' 项';
    fpClr.disabled = count === 0;
    fpOk.innerHTML = '查看结果<small class="num">' + resultCount(c) + '</small>';
  }
  function openFilter() {
    var part = st.filters[st.c].type;
    partRegion = Object.keys(PARTS).filter(function (region) { return PARTS[region].indexOf(part) >= 0; })[0] || 'upper';
    shopsOpen = !!st.filters.tat.shop;
    qIn.blur();
    renderFilterBody();
    fmask.hidden = false;
    fpanel.hidden = false;
    fpbEl.scrollTop = 0;
    fbtn.setAttribute('aria-expanded', 'true');
    summary.setAttribute('aria-expanded', 'true');
  }
  function closeFilter() {
    if (!fpanel || fpanel.hidden) return;
    fmask.hidden = true;
    fpanel.hidden = true;
    fbtn.setAttribute('aria-expanded', 'false');
    summary.setAttribute('aria-expanded', 'false');
  }
  var shown = [], seenCat = {}, io = null, renderGen = 0;
  function cardLine(it) {
    var k = st.sort[st.c];
    if (k !== 'def' && !st.q) {
      var v = it.sv ? it.sv[k] : null;
      return v == null ? '' : esc(T['st_' + k]) + ' <em class="num">' + v + '</em>';
    }
    if (it.c === 'tat') {
      var prTxt = it.pr != null ? money(it.pr) + (it.vt ? '起' : '') : '';
      var partTxt = chipLabel('tat', it.s);
      if (it.r) return roleAvaHtml(it.r) + '<span>' + (prTxt ? '<em class="num">' + prTxt + '</em>' + (partTxt ? ' · ' + esc(partTxt) : '') : esc(partTxt || T['rs_' + it.r])) + '</span>';
      return '<span>' + (prTxt ? '<em class="num">' + prTxt + '</em>' + (partTxt ? ' · ' + esc(partTxt) : '') : esc(partTxt || it.sh || '')) + '</span>';
    }
    if (it.c === 'mk') {
      var mkPr = it.pr === 0 ? '免费' : (it.pr != null ? money(it.pr) : '');
      var mkTag = it.s === 'mag' ? '杂志' : it.s === 'pre' ? '预购' : it.s === 'ult' ? '终极版' : '';
      return roleAvaHtml('l') + '<span>' + (mkPr ? '<em class="num">' + mkPr + '</em>' : '') + (mkTag ? (mkPr ? ' · ' : '') + esc(mkTag) : '') + '</span>';
    }
    if (ROLES[it.c]) return roleAvaHtml(it.r) + '<span>' + esc(T['rs_' + it.r]) + (it.pr ? ' · <em class="num">' + money(it.pr) + '</em>' : '') + '</span>';
    var lbl = itemType(it);
    if (it.c === 'car' && it.u && it.a && it.a[0]) lbl = it.a[0][1];   // 特殊款：写原型车，比「特殊款」三个字有用
    return esc(lbl || '');
  }
  function cardBar(it) {
    var k = st.sort[st.c];
    if (k === 'def' || st.q || !it.sv || it.sv[k] == null) return '';
    var pct = Math.max(8, Math.min(100, Math.round(it.sv[k] * 10)));
    return '<span class="tj-mini-bar"><i style="width:' + pct + '%"></i></span>';
  }
  function renderGrid(first, full) {
    var c = st.c;
    grid.classList.toggle('tj-g3', !!STYLE_CATS[c]);
    footEl.hidden = !STYLE_CATS[c];
    shown = sorted(search(BY[c], st.q).filter(matches));
    renderControls();
    if (!fpanel.hidden) renderFilterBody();
    // 每类第一次铺开时卡片进视野淡入；之后筛选、排序、返回都不重播
    var anim = first && !seenCat[c] && !noMotion() && 'IntersectionObserver' in window;
    seenCat[c] = 1;
    // 首屏只铺前 30 张，剩下的分批补：一类五百多张一次铺完，低端机首开会卡一下
    // 要回到这类之前滚到的深处时一次铺完，不然位置落不到
    var gen = ++renderGen, head = full ? shown.length : Math.min(30, shown.length);
    grid.innerHTML = cardsHtml(0, head, anim);
    (function more(from) {   // 余下每帧补 60 张
      if (from >= shown.length) { if (anim && from > head) watchCards(); return; }
      requestAnimationFrame(function () {
        if (gen !== renderGen) return;
        var to = Math.min(from + 60, shown.length);
        grid.insertAdjacentHTML('beforeend', cardsHtml(from, to, anim));
        more(to);
      });
    })(head);
    emptyEl.hidden = shown.length > 0;
    if (!shown.length) emptyEl.textContent = norm(st.q) ? fmt(T.empty, { q: st.q }) : '图鉴里暂时没有同时符合的条目';
    if (anim) watchCards();
  }
  var SR_TJ = {
    fixed: ['固定刷新', '固定'],
    rng:   ['概率刷新 · 需读档', '概率刷新'],
    lock:  ['条件/门锁解锁', '条件解锁'],
    time:  ['时段限定', '时段限定'],
    miss:  ['会错过', '会错过'],
    event: ['随机事件', '随机事件'],
    dlc:   ['版本限定', '版本限定']
  };
  function cardsHtml(from, to, anim) {
    var html = '';
    for (var i = from; i < to; i++) {
      var it = shown[i];
      var srTag = it.c === 'car' && it.sr && it.sr !== 'fixed' && SR_TJ[it.sr]
        ? '<i class="tj-sr tag-status sr-' + it.sr + '">' + esc(SR_TJ[it.sr][1]) + '</i>' : '';
      html += '<button type="button" class="tj-card' + (anim ? ' tj-pre' : '') + (srTag ? ' has-sr' : '') + '" data-i="' + i + '"><span class="tj-cin">' +
        '<span class="tj-pic" style="' + picStyle(it) + '"></span>' +
        '<span class="tj-tx"><b>' + esc(it.n) + '</b><small>' + cardLine(it) + '</small>' + cardBar(it) + '</span></span>' +
        (it.u ? '<i class="tj-badge">' + esc(badge(it)) + '</i>' : '') + srTag +
        (owned[ownKey(it)] ? '<i class="tj-own">' + ICON_OK + '</i>' : '') + '</button>';
    }
    return html;
  }
  function watchCards() {
    if (io) io.disconnect();
    io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        io.unobserve(el);
        el.classList.add('tj-in');
        el.classList.remove('tj-pre');
      });
    }, { root: scroller, rootMargin: '0px 0px -24px 0px' });
    Array.prototype.forEach.call(grid.querySelectorAll('.tj-pre'), function (el) { io.observe(el); });
  }
  function stopAnim() {
    if (io) { io.disconnect(); io = null; }
    Array.prototype.forEach.call(grid.querySelectorAll('.tj-pre'), function (el) { el.classList.remove('tj-pre'); });
  }
  function render(first, full) { renderGrid(first, full); }
  function barTop() { return bar.offsetTop; }
  function toBar() { if (scroller.scrollTop > barTop()) scroller.scrollTop = barTop(); }

  function setCat(c) {
    if (c === st.c) return;
    closeFilter();
    st.top[st.c] = scroller.scrollTop;
    st.c = c;
    if (heroEl) heroEl.innerHTML = heroHtml(c);
    Array.prototype.forEach.call(segEl.children, function (b) { b.classList.toggle('on', b.getAttribute('data-c') === c); });
    stopAnim();
    var y = st.top[c];
    render(true, y > barTop());
    scroller.scrollTop = y && y > barTop() ? y : Math.min(scroller.scrollTop, barTop());
  }

  // 搜索框防闪：安卓中文键盘拼音没上屏时字母已经进了框，又不发组字事件。跟地图页搜索同一套规则：
  // 搜得到马上换；搜不到且末尾是字母（多半拼音没上屏）就留着上一次的结果；别的搜不到、框里暂时空，都等手停稳约 0.4 秒再切
  var qTimer = 0, qWait = 0, PINYIN_TAIL = /[a-z]\s*$/i;
  function clearQ() { clearTimeout(qTimer); clearTimeout(qWait); qIn.value = ''; st.q = ''; qx.hidden = true; }
  function applyQ(v) { st.q = v; stopAnim(); render(false); toBar(); }
  function hasHit(v) {
    var c = st.c;
    return search(BY[c], v).some(matches);
  }
  function onQInput() {
    clearTimeout(qTimer); clearTimeout(qWait);
    qx.hidden = !qIn.value;
    qTimer = setTimeout(function () {
      var v = qIn.value;
      if (norm(v) && hasHit(v)) { applyQ(v); return; }
      if (norm(v) && PINYIN_TAIL.test(v) && shown.length) return;
      qWait = setTimeout(function () { applyQ(qIn.value); }, 280);
    }, 120);
  }
  function bind() {
    segEl.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) setCat(b.getAttribute('data-c'));
    });
    fpbEl.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var region = b.getAttribute('data-region');
      var group = b.getAttribute('data-filter');
      if (region) {
        partRegion = region;
        renderFilterBody();
      } else if (b.classList.contains('tj-shop-toggle')) {
        shopsOpen = !shopsOpen;
        renderFilterBody();
      } else if (group) {
        var key = b.getAttribute('data-key'), picked = st.filters[st.c];
        if (key === 'all' || key === picked[group]) delete picked[group];
        else picked[group] = key;
        stopAnim(); render(false); toBar();
      }
    });
    fbtn.addEventListener('click', openFilter);
    summary.addEventListener('click', openFilter);
    fmask.addEventListener('click', closeFilter);
    fpanel.querySelector('.tj-fpx').addEventListener('click', closeFilter);
    fpOk.addEventListener('click', closeFilter);
    fpClr.addEventListener('click', function () {
      st.filters[st.c] = {};
      stopAnim(); render(false); toBar();
    });
    sortEl.addEventListener('click', function (e) {
      var b = e.target.closest('.tj-so');
      if (!b) return;
      st.sort[st.c] = b.getAttribute('data-k');
      stopAnim(); render(false); toBar();
    });
    qIn.addEventListener('input', onQInput);
    qIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') qIn.blur(); });
    qx.addEventListener('click', function () { clearQ(); stopAnim(); render(false); });
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.tj-card');
      if (!b) return;
      var it = shown[+b.getAttribute('data-i')];
      openDetail(it);
    });
    fback.parentNode.addEventListener('click', onDetClick);
    det.addEventListener('click', onDetClick);
  }

  // ---------- 详情：先数据，再小地图，再图，最后介绍；点小地图去地图页找这一条 ----------
  // 地图、攻略跳过来又跳走的来路由地图那边统一管（snap/restore）；来路空时详情的返回回图鉴列表
  var cur = null, closeTimer = 0;
  function segBar(v) {
    var h = '';
    for (var i = 0; i < 10; i++) {
      var f = Math.max(0, Math.min(1, v - i));
      h += f >= 1 ? '<i class="f"><b></b></i>' : f > 0 ? '<i><b style="width:' + Math.round(f * 100) + '%"></b></i>' : '<i></i>';
    }
    return h;
  }
  function kv(label, val, note) {
    var lng = String(val || '').length > 22 ? ' is-long' : '';
    return '<div class="tj-kv' + lng + '"><span>' + esc(label) + '</span><b>' + esc(val) + (note ? '<small>' + esc(note) + '</small>' : '') + '</b></div>';
  }
  function kvProto(val) {
    var lng = String(val || '').length > 22 ? ' is-long' : '';
    return '<div class="tj-kv' + lng + '"><span>现实原型</span><b>' + esc(val) + '<small class="tj-rp-note">社区考据，仅供参考</small></b></div>';
  }
  // 店铺一栏：地图上有的店做成小图钉按钮，点了去地图（连锁店亮全部分店）；地图上没有的照旧是字
  function kvShop(label, val) {
    var m = map();
    return '<div class="tj-kv"><span>' + esc(label) + '</span><b>' + val.split('、').map(function (n) {
      return m && D.sh[n] ? '<button type="button" class="tj-shop" data-act="shop" data-n="' + esc(n) + '">' + ICON_PIN + esc(n) + '</button>' : '<i class="tj-shopt">' + esc(n) + '</i>';
    }).join('') + '</b></div>';
  }
  function foundText(it) {
    var m = map();
    if (it.c !== 'car' || !it.m || !m || typeof m.isDone !== 'function') return '';
    var cars = it.m.filter(function (r) { return r[0] === 'car'; });
    if (!cars.length) return '';
    var a = cars.filter(function (r) { return m.isDone(r[0], r[1]); }).length;
    return fmt(T.map_found, { a: a, b: cars.length });
  }
  // 详情大图最多放到图集原图的 2 倍物理像素、不撑满屏，再大只是放糊（用户 12-04 定）；宽度含左右各 6 的内边距
  var BIG_CAP = { car: 1, gun: 1, cloth: 1, hair: 1, tat: 1, mk: 1 };
  function kvVariants(vt) {
    return '<div class="tj-kv is-vt"><span>价格</span><b>' + vt.map(function (v) {
      return '<span class="tj-vt"><i>' + esc(v[0]) + '</i><em class="num">' + esc(v[1]) + '</em></span>';
    }).join('') + '</b></div>';
  }
  function detBackText() {
    var m = map();
    var r = m && m.backLabel ? m.backLabel() : '';
    return r || fmt(T.back_list, { tab: T['tab_' + st.c] });
  }
  function syncDetBack() {
    if (cur) fback.lastChild.textContent = detBackText();
  }
  function detailHtml(it) {
    var catLbl = it.u ? badge(it) : '', sub = itemType(it);
    var capStyle = BIG_CAP[it.c] ? ' style="width:' + (D.cell[it.c][0] * 2 / (window.devicePixelRatio || 1) + 12).toFixed(1) + 'px"' : '';
    var dTag = T['tab_' + it.c] + (catLbl ? ' · ' + catLbl : '');
    var h = '<div class="tj-dbar"><span class="tj-dcat">' + esc(dTag) + '</span></div>' +
      '<section class="tj-stage"><div class="tj-stage-in">' +
      '<div class="tj-stage-frame' + (BIG_CAP[it.c] ? ' tj-big-cap' : '') + (it.c === 'mk' ? ' tj-mk-cap' : '') + '"' + capStyle + '><span class="tj-pic" style="' + picStyle(it) + '"></span></div>' +
      '<div class="tj-dh"><h2>' + esc(it.n + (it.x ? T.preset_suffix : '')) + '</h2>' +
      '<p>' + (STYLE_CATS[it.c] && it.r ? roleAvaHtml(it.r, 'tj-dh-rava') : '') + (catLbl ? '<b>' + esc(catLbl) + '</b>' : '') + esc(it.u && it.s === 'unique' ? '' : sub) + (it.e ? ((!(it.u && it.s === 'unique') && sub) ? '　' : '') + '<span class="tj-den">' + esc(it.e) + '</span>' : '') + '</p>' +
      (it.sr && SR_TJ[it.sr] ? '<span class="tj-dh-sr tag-status sr-' + it.sr + '">' + esc(SR_TJ[it.sr][0]) + '</span>' : '') +
      (ownStore ? '<button type="button" class="tj-ownb' + (owned[ownKey(it)] ? ' on' : '') + '" data-act="own">' + esc(owned[ownKey(it)] ? T.owned_on : T.owned_add) + '</button>' : '') +
      '</div></div></section>';
    if (it.st) {
      h += '<section class="tj-sec"><h3>' + SEC_ICO.stats + esc(T.d_stats) + (it.b ? '<small>' + esc(T.by_base_gun) + '</small>' : '') + '</h3>' + it.st.map(function (s) {
        return '<div class="tj-st"><span>' + esc(T['st_' + s[0]]) + '</span><span class="tj-seg10">' + segBar(s[1]) + '</span><em class="num">' + s[1] + '<small>/10</small></em></div>';
      }).join('') + '</section>';
    }
    if (it.a || it.sp || it.rp || it.vt) {
      var rowsHtml = '';
      var vtDone = false;
      (it.a || []).forEach(function (r) {
        rowsHtml += r[0] === T.k_store && D.sh ? kvShop(r[0], r[1]) : kv(r[0], r[1]);
        if (it.vt && !vtDone && r[0] === T.k_store) { rowsHtml += kvVariants(it.vt); vtDone = true; }
      });
      if (it.vt && !vtDone) rowsHtml += kvVariants(it.vt);
      h += '<section class="tj-sec"><h3>' + SEC_ICO.spec + esc(STYLE_CATS[it.c] ? T.d_buy : T.d_spec) + (it.b && !it.st ? '<small>' + esc(T.by_base_gun) + '</small>' : '') + '</h3>' +
        rowsHtml +
        (it.rp ? kvProto(it.rp) : '') +
        (it.sp || []).map(function (r) { return kv(r[0], r[1], r[2] ? T.by_base : ''); }).join('') + '</section>';
    }
    if (it.p) {
      var fd = foundText(it);
      h += '<section class="tj-sec"><h3>' + SEC_ICO.where + esc(T.d_where) + '</h3><div class="tj-mm"' + (canGo(it) ? ' data-act="go" role="button"' : '') + '></div>' +
        '<p class="tj-mmw">' + esc(it.w || '') + (fd ? '<small class="num">' + esc(fd) + '</small>' : '') + '</p></section>';
    } else if (!STYLE_CATS[it.c]) {
      h += '<section class="tj-sec"><h3>' + SEC_ICO.where + esc(T.d_where) + '</h3><p class="tj-none">' + esc(it.w || noWhere(it)) + '</p></section>';
    }
    if (it.d) h += '<section class="tj-sec"><h3>' + SEC_ICO.desc + esc(T.d_desc) + '</h3><p>' + esc(it.d) + '</p></section>';
    h += '<div class="tj-pad"></div>';
    return h;
  }
  function noWhere(it) {
    var habitat = (it.a || []).some(function (r) { return r[0] === T.a_habitat; });
    return T['v_nowhere_' + it.c + (habitat ? '_hab' : '')] || T['v_nowhere_' + it.c];
  }
  function openDetail(it) {
    closeFilter();
    if (it.c !== st.c) setCat(it.c);   // 从地图、搜索跳进别类的一条：底下的列表换成那一类，返回钮也写那一类
    // 从这条点小地图去了地图、又在卡片上点「看图鉴」回来：还是这一条，停在原来的滚动位置
    var y = it === cur && det.classList.contains('show') ? det.scrollTop : 0;
    cur = it;
    clearTimeout(closeTimer);
    det.innerHTML = detailHtml(it);
    det.scrollTop = y;
    det.setAttribute('aria-hidden', 'false');
    det.classList.add('show');
    syncDetBack();
    fback.parentNode.hidden = false;
    fback.nextElementSibling.hidden = !canGo(it);
    var mm = det.querySelector('.tj-mm');
    if (mm) drawMini(mm, it);
  }
  function closeDetail() {
    det.classList.remove('show');
    det.setAttribute('aria-hidden', 'true');
    fback.parentNode.hidden = true;
    cur = null;
  }
  function onDetClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b || !cur) return;
    var act = b.getAttribute('data-act'), m = map();
    if (act === 'back') {
      if (m && m.hasRoute && m.hasRoute()) m.back();
      else closeDetail();
      return;
    }
    if (act === 'own') {
      var k = ownKey(cur);
      if (owned[k]) delete owned[k]; else owned[k] = 1;
      b.classList.toggle('on', !!owned[k]);
      b.textContent = owned[k] ? T.owned_on : T.owned_add;
      saveOwned();
      renderGrid(false);
    } else if (act === 'shop' && m) {
      var refs = D.sh[b.getAttribute('data-n')];
      if (refs) m.showMany(refs, b.getAttribute('data-n'));
    } else if (act === 'go' && m && cur.m) {
      if (cur.m.length > 1 && typeof m.showMany === 'function') m.showMany(cur.m, cur.n);
      else m.show(cur.m[0][0], cur.m[0][1], cur.n);
    } else if (act === 'go' && canGo(cur)) {
      goSpots(cur);
    }
  }

  // ---------- 小地图：截全岛总览图（地图包里的那 12 块），图钉落下轻跳一下 ----------
  function drawMini(box, it) {
    var ov = window.SAFE_DATA && window.SAFE_DATA.overview;
    if (!ov) { box.parentNode.removeChild(box); return; }
    var W = box.clientWidth, H = box.clientHeight;
    var xs = [], ys = [];
    it.p.forEach(function (p, i) {   // 区域圈连半径一起框
      var r = it.z ? it.z[i][3] / 100 * ov.w : 0, x = p[0] / 100 * ov.w, y = p[1] / 100 * ov.h;
      xs.push(x - r, x + r); ys.push(y - r, y + r);
    });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    // 一个点时看周围约 560 像素宽的一片；多个点框住全部再留边；最大不超过原图 1:1，最小能看全岛
    var s = Math.min(W / Math.max(x1 - x0 + 160, 560), H / Math.max(y1 - y0 + 120, 1));
    s = Math.max(Math.min(s, 1), Math.min(W / ov.w, H / ov.h));
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - (it.z ? 0 : 14 / s);   // 图钉尖在点上、身子往上长，中心上提半个图钉，顶上的钉不被切
    var ox = Math.min(Math.max(W / 2 - cx * s, W - ov.w * s), 0), oy = Math.min(Math.max(H / 2 - cy * s, H - ov.h * s), 0);
    if (ov.w * s < W) ox = (W - ov.w * s) / 2;
    if (ov.h * s < H) oy = (H - ov.h * s) / 2;
    var h = '';
    ov.parts.forEach(function (p) {
      var l = ox + p.x * s, t = oy + p.y * s, w = p.w * s, hh = p.h * s;
      if (l > W || t > H || l + w < 0 || t + hh < 0) return;   // 不在框里的块不加载
      h += '<i style="left:' + l.toFixed(1) + 'px;top:' + t.toFixed(1) + 'px;width:' + w.toFixed(1) + 'px;height:' + hh.toFixed(1) +
        'px;background-image:url(./assets/map/' + p.f + ')"></i>';
    });
    if (it.z) {   // 只知道常见区域的：画半透明圈，不插图钉
      it.z.forEach(function (z) {
        var r = Math.max(z[3] / 100 * ov.w * s, 6);
        h += '<span class="tj-zone" style="left:' + (ox + z[1] / 100 * ov.w * s - r).toFixed(1) + 'px;top:' + (oy + z[2] / 100 * ov.h * s - r).toFixed(1) +
          'px;width:' + (2 * r).toFixed(1) + 'px;height:' + (2 * r).toFixed(1) + 'px"></span>';
      });
    } else if (it.p.length > 24) {   // 点多（一辆车最多 500 多个刷车点）就画小圆点，不一个个落图钉
      it.p.forEach(function (p) {
        h += '<span class="tj-dot" style="left:' + (ox + p[0] / 100 * ov.w * s).toFixed(1) + 'px;top:' + (oy + p[1] / 100 * ov.h * s).toFixed(1) + 'px"></span>';
      });
    } else {
      it.p.forEach(function (p) {
        var l = ox + p[0] / 100 * ov.w * s, t = oy + p[1] / 100 * ov.h * s;
        h += '<span class="tj-pin" style="left:' + l.toFixed(1) + 'px;top:' + t.toFixed(1) + 'px">' + ICON_PIN + '</span>';
      });
    }
    if (box.hasAttribute('data-act')) h += '<b class="tj-mm-hint">' + ICON_EXPAND + esc(T.mm_open) + '</b>';
    box.innerHTML = h;
    if (!noMotion()) box.classList.add('drop');
  }

  // ---------- 对外 ----------
  var searchList = null;
  var SHOP_CATS = { shop_cloth: 'cloth', shop_hair: 'hair', shop_tattoo: 'tat' };
  var SHOP_NAMES = {};
  Object.keys(D.sh).forEach(function (name) {
    D.sh[name].forEach(function (r) {
      var c = SHOP_CATS[r[0]];
      if (!c || SHOP_OPTIONS[c].indexOf(name) < 0) return;
      var ref = r[0] + ':' + r[1];
      (SHOP_NAMES[ref] || (SHOP_NAMES[ref] = [])).push(name);
    });
  });
  function shopName(ref, name) {
    var names = SHOP_NAMES[ref];
    if (!names) return '';
    // 理发店点位也挂在「各家理发店都有」下，点位店名优先。
    if (names.indexOf(name) >= 0) return name;
    return names.length === 1 ? names[0] : '';
  }
  window.TJ = {
    show: function () { build(); },
    hide: function () { closeFilter(); },
    home: function () {
      if (!built) return build();
      closeFilter();
      closeDetail();
      scroller.scrollTop = 0;
    },
    has: function (k, s) {
      if (!s) return false;
      var ref = k + ':' + s.id;
      return !!(REF[ref] || shopName(ref, s.n));
    },
    // 系统返回：图鉴页里还有详情可退
    canBack: function () { return !!(det && det.classList.contains('show')); },
    back: function () { closeDetail(); },
    // 来路：跳走前记下停在哪类、哪条详情、两处滚动位置，返回时原样还原
    snap: function () {
      if (!built) return null;
      var on = det.classList.contains('show');
      return { c: st.c, it: on ? cur : null, dy: on ? det.scrollTop : 0, top: scroller.scrollTop };
    },
    restore: function (s) {
      build();
      if (!s) return;
      if (st.c !== s.c) setCat(s.c);
      stopAnim();
      render(false, true);   // 一次铺完，深处的滚动位置才落得到
      scroller.scrollTop = s.top;
      if (s.it) { openDetail(s.it); det.scrollTop = s.dy; } else closeDetail();
    },
    open: function (k, s) {
      if (!s) return;
      var ref = k + ':' + s.id, name = shopName(ref, s.n);
      if (name) return window.TJ.openCat(SHOP_CATS[k], null, name);
      var it = REF[ref];
      if (!it) return;
      // 同一个刷车点挂着同名车的几个版本：刚看的那条也在这个点上，就回那条
      if (cur && cur.m && cur.m.some(function (r) { return r[0] + ':' + r[1] === ref; })) it = cur;
      var m = map();
      if (m) m.tab('tj');
      build();
      openDetail(it);
    },
    openCat: function (c, role, shop) {
      if (!BY[c]) c = 'car';
      var m = map();
      if (m) m.tab('tj');
      build();
      closeFilter();
      closeDetail();
      clearQ();
      var picked = {};
      if (ROLES[c] && (role === 'j' || role === 'l')) picked.role = role;
      if (shop) picked.shop = shop;
      st.filters[c] = picked;
      if (st.c === c) render(false);
      else setCat(c);
      scroller.scrollTop = 0;
    },
    openItem: function (it) {
      if (!it) return;
      var m = map();
      if (m) m.tab('tj');
      build();
      openDetail(it);
    },
    goMap: function (it) {
      var m = map();
      if (!it || !m) return;
      if (it.m && it.m.length) {
        if (it.m.length > 1 && typeof m.showMany === 'function') m.showMany(it.m, it.n);
        else m.show(it.m[0][0], it.m[0][1], it.n);
      } else if (canGo(it)) {
        goSpots(it);
      } else {
        window.TJ.openItem(it);
      }
    },
    spotlightPool: function () {
      return BY.car.filter(function (it) { return it.u && it.g && it.sv && it.sv.speed; }).sort(function (a, b) {
        var am = (a.m || a.p) ? 1 : 0, bm = (b.m || b.p) ? 1 : 0;
        return (b.sv.speed - a.sv.speed) || (bm - am) || (a.i - b.i);
      });
    },
    pickThumb: function (cat, kw) {
      var list = (BY[cat] || []).filter(function (it) { return !!it.g; });
      if (kw) {
        var hit = list.filter(function (it) { return (it.n + ' ' + (it.e || '')).toLowerCase().indexOf(kw.toLowerCase()) >= 0; });
        if (hit.length) list = hit;
      }
      return list[0] || null;
    },
    picStyle: picStyle,
    counts: function () {
      return { total: D.items.length, car: BY.car.length, gun: BY.gun.length, ani: BY.ani.length, cloth: BY.cloth.length, hair: BY.hair.length, tat: BY.tat.length, mk: BY.mk.length };
    },
    syncBack: syncDetBack,
    searchItems: function () {
      if (searchList) return searchList;
      // 每个大类各一条，cat 标记给地图用：搜的词正好是类别名时只出这条
      searchList = CATS.map(function (c) {
        return {
          t: 'tj', cat: 1, label: T['tab_' + c], sub: fmt(T.res_total, { n: BY[c].length }), zh: T['tab_' + c], en: '',
          open: function () {
            window.TJ.openCat(c);
          }
        };
      }).concat(D.items.map(function (it) {
        return {
          t: 'tj', label: it.n, sub: fmt(T.s_sub, { tab: T['tab_' + it.c] }), zh: it.n, en: it.e || '', kw: it.k || [],
          open: function () {
            var m = map();
            if (m) m.tab('tj');
            build();
            openDetail(it);
          }
        };
      }));
      return searchList;
    }
  };
})();
