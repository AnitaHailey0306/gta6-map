(function () {
  'use strict';

  var D = window.SAFE_DATA;
  var $ = function (id) { return document.getElementById(id); };
  var SAVE_PREFIX = '地图存档:';
  var LEGACY_SAVE_RE = /^(?:地图存档|GTA6存档)[:：]\s*/i;
  var FIX_PREFIX = '点位纠错｜';
  var MAP_DIR = './assets/map/';
  var KIND = {
    code: { n: '有密码', order: 0 },
    free: { n: '不用密码', order: 1 },
    find: { n: '待找密码', order: 2 },
    special: { n: '特殊' }
  };
  var SR_META = {
    fixed: { n: '固定刷新', s: '固定刷新' },
    rng:   { n: '概率刷新 · 需读档', s: '概率刷新' },
    lock:  { n: '条件/门锁解锁', s: '条件解锁' },
    time:  { n: '时段限定', s: '时段限定' },
    miss:  { n: '会错过', s: '会错过' },
    event: { n: '随机事件', s: '随机事件' },
    dlc:   { n: '版本限定', s: '版本限定' }
  };

  if (!D || !D.safes) {
    $('mapState').textContent = '数据没加载出来，退出重进一下。';
    return;
  }

  // ---------- 图钉图形 ----------
  // 外形照游戏暂停地图：28×32 圆角方块，底部正中小尖角；赚钱组照游戏犯罪类用八角。里面是 24 格里的实心剪影
  var PIN_BODY = 'M6 1.2h16a4.8 4.8 0 0 1 4.8 4.8v14a4.8 4.8 0 0 1-4.8 4.8h-4.6L14 30.4l-3.4-5.6H6A4.8 4.8 0 0 1 1.2 20V6A4.8 4.8 0 0 1 6 1.2z';
  var PIN_OCT = 'M8.4 1.2h11.2l7.2 7.2v9.2l-7.2 7.2h-2.2L14 30.4l-3.4-5.6H8.4l-7.2-7.2V8.4z';
  var SIL = {
    safe: 'M4 3h16a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM12 7.5a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM12 10a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3zM5 20h3v2H5zM16 20h3v2h-3z',
    gun: 'M3 6h18v5h-8l-1.5 2.5H10L9 20H4.5L6 11H3z',
    evt: 'M3 3h18v13h-9l-6 5v-5H3zM11 5.5h2v6h-2zM11 12.6h2v2h-2z',
    watch: 'M8.5 2h7l1 4.5h-9zM7.5 17.5h9l-1 4.5h-7zM12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12zM11.2 8.5h1.6v3.2l2.2 1.6-.9 1.2-2.9-2.1z',
    art: 'M7.5 9h8v13h-8zM9 6h5v3H9zM10.5 3.5h2v2.5h-2zM17 4h2v2h-2zM19.6 1.5h1.6v1.6h-1.6zM19.6 7h1.6v1.6h-1.6zM7.5 13.2h8v1.6h-8z',
    bridge: 'M2 4.5h20v3h-1.5V21H17v-3a5 5 0 0 0-10 0v3H3.5V7.5H2z',
    rare: 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z',
    // 其余各类（含销赃点新版）
    // 篮球框、水下发现、飞车特技、纹身店、藏身处、船坞照录屏里游戏地图的原图标描；理发店的剪刀本来就跟游戏一样；刷车点借游戏载具栏的正面车
    hoop: 'M4 2h16v8.5h-4.6V6.2H8.6v4.3H4zM6.5 11.5h11v2h-11zM8 14.3h8l-1.6 3.4H9.6zM11 17.7h2v2.6h-2zM8 20.3h8v1.9H8z',
    stunt: 'M2.5 21.5H21.5V3H19.2C18.2 13 12.4 18.6 2.5 19.4Z',
    book: 'M2 5.5C5.5 4 9 4.5 11 6.5L11 20C9 18.5 5.5 18.3 2 19.5ZM22 5.5C18.5 4 15 4.5 13 6.5L13 20C15 18.5 18.5 18.3 22 19.5Z',
    med: 'M8.9 5A3.1 3.1 0 1 0 15.1 5A3.1 3.1 0 1 0 8.9 5ZM8.4 9.2L15.6 9.2L18.2 14.5L22 18.6L22 21.5L2 21.5L2 18.6L5.8 14.5ZM12 12.6L14.2 16.6L9.8 16.6Z',
    mural: 'M2 3L22 3L22 21L2 21ZM5 6L19 6L19 18L5 18ZM6.6 16.2L10.8 10.6L13.4 14L15.4 11.6L17.4 16.2ZM6.8 9.4A1.4 1.4 0 1 0 9.6 9.4A1.4 1.4 0 1 0 6.8 9.4Z',
    car: 'M3 11L5.6 5.2C5.9 4.6 6.4 4.3 7 4.3H17C17.6 4.3 18.1 4.6 18.4 5.2L21 11V18.2H18.8V20.4H15.6V18.2H8.4V20.4H5.2V18.2H3ZM6.9 6.6L5.4 10.4H18.6L17.1 6.6ZM5.2 14.2a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0zM16 14.2a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0zM9.6 14.6H14.4V16H9.6Z',
    shop_gun: 'M2 8L4.5 2.5L19.5 2.5L22 8ZM3 10L21 10L21 21.5L3 21.5ZM6.42 11.16L17.58 11.16L17.58 14.26L12.62 14.26L11.69 15.81L10.76 15.81L10.14 19.84L7.35 19.84L8.28 14.26L6.42 14.26Z',
    shop_spray: 'M10 2.5L14 2.5L14 5.7L10 5.7ZM8 9L9.5 7.2L14.5 7.2L16 9L16 21.5L8 21.5ZM10 12L14 12L14 18L10 18ZM3.8 3.8A1.4 1.4 0 1 0 6.6 3.8A1.4 1.4 0 1 0 3.8 3.8ZM2.5 7.5A1.3 1.3 0 1 0 5.1 7.5A1.3 1.3 0 1 0 2.5 7.5ZM17.5 4.2A1.3 1.3 0 1 0 20.1 4.2A1.3 1.3 0 1 0 17.5 4.2Z',
    shop_mod: 'M18.34 2.3L14.14 6.49L17.31 9.66L21.5 5.46A5.82 5.82 0 0 1 13.79 13.02L7.01 19.8A2.13 2.13 0 0 1 4 16.79L10.78 10.01A5.82 5.82 0 0 1 18.34 2.3Z',
    shop_garage: 'M2 21.5L2 8.5L12 2.5L22 8.5L22 21.5ZM5 10.8L19 10.8L19 12.6L5 12.6ZM5 14.2L19 14.2L19 16L5 16ZM5 17.6L19 17.6L19 19.4L5 19.4Z',
    shop_safehouse: 'M12 2.5L21.2 10V21.5H14.4V15.2H9.6V21.5H2.8V10Z',
    shop_marina: 'M12 1.8a2.7 2.7 0 1 0 0 5.4a2.7 2.7 0 1 0 0-5.4zM12 3.3a1.2 1.2 0 1 1 0 2.4a1.2 1.2 0 1 1 0-2.4zM11 7.2h2v1.6h-2zM7.4 8.8h9.2v2H7.4zM11 10.8h2v8.4h-2zM3 13.4L5.5 12.3C6.4 16.4 8.8 19 12 19.3C15.2 19 17.6 16.4 18.5 12.3L21 13.4C19.9 18.6 16.4 21.8 12 22C7.6 21.8 4.1 18.6 3 13.4Z',
    shop_hangar: 'M12 2C13.4 2 14 3.6 14 5.2L14 9.2L22 14.2L22 17L14 14L14 18.4L16.8 20.4L16.8 22L12 20.8L7.2 22L7.2 20.4L10 18.4L10 14L2 17L2 14.2L10 9.2L10 5.2C10 3.6 10.6 2 12 2Z',
    shop_warehouse: 'M8 2.5L16 2.5L16 10.5L8 10.5ZM10 4.5L14 4.5L14 8.5L10 8.5ZM2 12.5L11 12.5L11 21.5L2 21.5ZM4.2 14.7L8.8 14.7L8.8 19.3L4.2 19.3ZM13 12.5L22 12.5L22 21.5L13 21.5ZM15.2 14.7L19.8 14.7L19.8 19.3L15.2 19.3Z',
    shop_hair: 'M5.73 20.86L14.13 8.66L16.27 10.14L7.87 22.34ZM16.13 22.34L7.73 10.14L9.87 8.66L18.27 20.86ZM13.6 5A3.4 3.4 0 1 1 20.4 5A3.4 3.4 0 1 1 13.6 5ZM15.4 5A1.6 1.6 0 1 1 18.6 5A1.6 1.6 0 1 1 15.4 5ZM3.6 5A3.4 3.4 0 1 1 10.4 5A3.4 3.4 0 1 1 3.6 5ZM5.4 5A1.6 1.6 0 1 1 8.6 5A1.6 1.6 0 1 1 5.4 5Z',
    shop_cloth: 'M8 2.5L3.6 4.6L1.4 9.2L5 11.2L6.2 9.8V21.5H17.8V9.8L19 11.2L22.6 9.2L20.4 4.6L16 2.5C15.3 4.1 13.8 5.1 12 5.1C10.2 5.1 8.7 4.1 8 2.5Z',
    shop_tattoo: 'M12 21.2C5 15.6 2.4 12 2.4 8.2C2.4 5 4.8 3 7.4 3C9.4 3 11.2 4 12 5.6C12.8 4 14.6 3 16.6 3C19.2 3 21.6 5 21.6 8.2C21.6 12 19 15.6 12 21.2ZM2.5 9.4L21.5 7.6V9L2.5 10.8ZM4.4 13.6L19.6 12V13.4L4.4 15Z',
    shop_wash: 'M3.8 20.68L3.8 17.81L6.67 16.58L9.13 12.89L15.28 12.89L18.15 16.58L20.2 17.81L20.2 20.68L19.3 20.68A2.79 2.79 0 0 0 13.72 20.68L10.28 20.68A2.79 2.79 0 0 0 4.7 20.68ZM14.87 20.68A1.64 1.64 0 1 0 18.15 20.68A1.64 1.64 0 1 0 14.87 20.68ZM5.85 20.68A1.64 1.64 0 1 0 9.13 20.68A1.64 1.64 0 1 0 5.85 20.68ZM5.5 3.64C6.46 5.8 7.9 6.88 7.9 8.2A2.4 2.4 0 0 1 3.1 8.2C3.1 6.88 4.54 5.8 5.5 3.64ZM12 1.46C13.04 3.8 14.6 4.97 14.6 6.4A2.6 2.6 0 0 1 9.4 6.4C9.4 4.97 10.96 3.8 12 1.46ZM18.5 3.64C19.46 5.8 20.9 6.88 20.9 8.2A2.4 2.4 0 0 1 16.1 8.2C16.1 6.88 17.54 5.8 18.5 3.64Z',
    uw: 'M9.5 4.5a6 6 0 1 0 0 12a6 6 0 1 0 0-12zM9.5 7a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1 0-7zM13.4 15.6l1.8-1.8l6.3 6.3l-1.8 1.8zM18.6 3.2a2.4 2.4 0 1 0 0 4.8a2.4 2.4 0 1 0 0-4.8zM14.2 1.4a1.2 1.2 0 1 0 0 2.4a1.2 1.2 0 1 0 0-2.4z',
    meteor: 'M11.5 7L16 5.5L20.5 8.5L22 13.5L20 19L15 21.5L9.5 20L7.5 14.5L8.5 10ZM12.9 12.5A1.6 1.6 0 1 0 16.1 12.5A1.6 1.6 0 1 0 12.9 12.5ZM16.2 17A1.3 1.3 0 1 0 18.8 17A1.3 1.3 0 1 0 16.2 17ZM1.72 3.28L4.72 6.28L6.28 4.72L3.28 1.72ZM1.72 8.58L5.22 12.08L6.78 10.52L3.28 7.02ZM7.02 3.28L10.52 6.78L12.08 5.22L8.58 1.72Z',
    landmark: 'M4 2L21 2L17.6 7.2L21 12.4L6.2 12.4L6.2 22L4 22Z',
    sculpt: 'M8.4 5A2.6 2.6 0 1 0 13.6 5A2.6 2.6 0 1 0 8.4 5ZM8.8 9L13.2 9L15 6.6L16.4 3.4L19 4.6L17.2 9.2L16.6 16L7.4 16ZM5 17.6L19 17.6L19 22L5 22Z',
    curio: 'M5 8.8A7 7 0 0 1 19 8.8C19 12.6 15.2 13.2 14.6 15.6C14.4 16.3 14.4 16.6 14.4 17L9.6 17C9.6 15.8 9.6 14.6 10.4 13.4C11.6 11.6 14.4 10.8 14.4 9A2.4 2.4 0 0 0 9.6 8.8L5 8.8ZM9.8 20.8A2.2 2.2 0 1 0 14.2 20.8A2.2 2.2 0 1 0 9.8 20.8Z',
    mag: 'M4.5 2L19.5 2L19.5 22L4.5 22ZM7 4.5L17 4.5L17 7.7L7 7.7ZM7 9.6L17 9.6L17 14.8L7 14.8ZM7 16.8L13 16.8L13 18.6L7 18.6Z',
    scoop: 'M2 5L22 5L22 19L2 19ZM5 8L6.8 8L6.8 16L5 16ZM8.6 8L10.4 8L10.4 16L8.6 16ZM12.2 8L14 8L14 16L12.2 16ZM15.8 8L17.6 8L17.6 16L15.8 16Z',
    bottle: 'M14.51 5.67L17.53 8.04L15.58 10.53C14.58 11.82 16.99 14.19 14.98 16.76L11.73 20.92A2.4 2.4 0 0 1 8.36 21.34L3.82 17.79A2.4 2.4 0 0 1 3.41 14.42L6.66 10.26C8.67 7.69 11.55 9.46 12.56 8.17ZM9.44 11.22L13.38 14.29L9.71 18.98L5.78 15.91ZM16.95 2.71L19.82 4.95L18.28 6.92L15.41 4.67Z',
    board: 'M2 3L22 3L22 14.5L18 14.5L18 22L15.6 22L15.6 14.5L8.4 14.5L8.4 22L6 22L6 14.5L2 14.5ZM5 6L19 6L19 8L5 8ZM5 10L14 10L14 12L5 12Z',
    part: 'M19.23 10.44L21.93 10.82L21.93 13.18L19.23 13.56L18.22 16.01L19.85 18.19L18.19 19.85L16.01 18.22L13.56 19.23L13.18 21.93L10.82 21.93L10.44 19.23L7.99 18.22L5.81 19.85L4.15 18.19L5.78 16.01L4.77 13.56L2.07 13.18L2.07 10.82L4.77 10.44L5.78 7.99L4.15 5.81L5.81 4.15L7.99 5.78L10.44 4.77L10.82 2.07L13.18 2.07L13.56 4.77L16.01 5.78L18.19 4.15L19.85 5.81L18.22 7.99ZM8.8 12A3.2 3.2 0 1 0 15.2 12A3.2 3.2 0 1 0 8.8 12Z',
    song: 'M7.6 4.6L7.6 15.56A2.9 2.9 0 1 0 9.3 18.2L9.3 7.4L17.4 5.6L17.4 13.56A2.9 2.9 0 1 0 19.1 16.2L19.1 2.6Z',
    bank: 'M2 8.6L12 2.2L22 8.6ZM3.2 10.4L5.8 10.4L5.8 18.4L3.2 18.4ZM8.2 10.4L10.8 10.4L10.8 18.4L8.2 18.4ZM13.6 10.4L16.2 10.4L16.2 18.4L13.6 18.4ZM18.4 10.4L21 10.4L21 18.4L18.4 18.4ZM2 20L22 20L22 22.2L2 22.2Z',
    smash: 'M-1.76 7.32L6.98 -1.41L11.01 2.62L8.25 5.37L16.99 14.11L15.11 15.99L6.37 7.25L2.27 11.35ZM14 17L18.5 13.5L19.5 19.5ZM8.6 21.8L12.6 18.4L13 22Z',
    loan: 'M2 6L22 6L22 18L2 18ZM8.2 12A3.8 3.8 0 1 0 15.8 12A3.8 3.8 0 1 0 8.2 12ZM10.2 12A1.8 1.8 0 1 0 13.8 12A1.8 1.8 0 1 0 10.2 12ZM4.3 12A1.1 1.1 0 1 0 6.5 12A1.1 1.1 0 1 0 4.3 12ZM17.5 12A1.1 1.1 0 1 0 19.7 12A1.1 1.1 0 1 0 17.5 12Z',
    stash: 'M4 9.5L7.5 9.5C7.5 3 16.5 3 16.5 9.5L20 9.5A2 2 0 0 1 22 11.5L22 18.5A2 2 0 0 1 20 20.5L4 20.5A2 2 0 0 1 2 18.5L2 11.5A2 2 0 0 1 4 9.5ZM9.7 9.5C9.7 6 14.3 6 14.3 9.5ZM5 13.4L19 13.4L19 15.2L5 15.2Z',
    knife: 'M2 2L5.6 2L5.6 22L2 22ZM18.4 2L22 2L22 22L18.4 22ZM18.2 12C18.2 12.87 17.21 13.24 16.22 13.24L13.74 13.24L10.64 18.2L8.9 18.2L10.76 13.24L8.03 13.24L6.79 14.98L5.8 14.98L6.54 12L5.8 9.02L6.79 9.02L8.03 10.76L10.76 10.76L8.9 5.8L10.64 5.8L13.74 10.76L16.22 10.76C17.21 10.76 18.2 11.13 18.2 12Z',
    chute: 'M2.5 11.2A9.5 9.5 0 0 1 21.5 11.2A3.17 3.17 0 0 1 15.17 11.2A3.17 3.17 0 0 1 8.83 11.2A3.17 3.17 0 0 1 2.5 11.2ZM3.88 14.25L9.98 20.05L11.22 18.75L5.12 12.95ZM18.88 12.95L12.78 18.75L14.02 20.05L20.12 14.25ZM11.2 13.6L11.2 18L12.8 18L12.8 13.6ZM9.8 20.2A2.2 2.2 0 1 0 14.2 20.2A2.2 2.2 0 1 0 9.8 20.2Z',
    pick: 'M4.2 11L4.2 6.2C4.2 3.8 6 2 6 2C6 2 7.8 3.8 7.8 6.2L7.8 11ZM10.2 11L10.2 6.2C10.2 3.8 12 2 12 2C12 2 13.8 3.8 13.8 6.2L13.8 11ZM16.2 11L16.2 6.2C16.2 3.8 18 2 18 2C18 2 19.8 3.8 19.8 6.2L19.8 11ZM2 13.2L22 13.2L22 22L2 22ZM10 16L14 16L14 19.2L10 19.2Z',
    egg: 'M12 2C16.8 2 19.8 9 19.8 14A7.8 7.8 0 0 1 4.2 14C4.2 9 7.2 2 12 2ZM6.2 12.2L9 10L12 12.2L15 10L17.8 12.2L17.8 15.2L15 13L12 15.2L9 13L6.2 15.2Z',
    randy: 'M8 2L16 2L16 5L8 5ZM5 4L7 4L7 6.5L17 6.5L17 4L19 4A1 1 0 0 1 20 5L20 21A1 1 0 0 1 19 22L5 22A1 1 0 0 1 4 21L4 5A1 1 0 0 1 5 4ZM7 10L17 10L17 12L7 12ZM7 14L17 14L17 16L7 16ZM7 18L13 18L13 20L7 20Z',
    order: 'M7 7A5 5 0 1 0 11.58 14L14 14L14 17L16.5 17L16.5 14L18 14L18 18L20.5 18L20.5 14L22 14L22 10L11.58 10A5 5 0 0 0 7 7ZM5 12A2 2 0 1 0 9 12A2 2 0 1 0 5 12Z',
    fish: 'M1.6 12C4.2 7.7 8 5.6 11.8 5.6C15 5.6 17.4 7.3 18.9 9.5L22.4 6.4V17.6L18.9 14.5C17.4 16.7 15 18.4 11.8 18.4C8 18.4 4.2 16.3 1.6 12ZM5.2 11A1.3 1.3 0 1 0 7.8 11A1.3 1.3 0 1 0 5.2 11ZM10.6 8.4C11.8 10.6 11.8 13.4 10.6 15.6L12 15.6C13.1 13.4 13.1 10.6 12 8.4Z',
    legend: 'M2.4 10A2.1 2.1 0 1 0 6.6 10A2.1 2.1 0 1 0 2.4 10ZM6.6 5.6A2.2 2.2 0 1 0 11 5.6A2.2 2.2 0 1 0 6.6 5.6ZM13 5.6A2.2 2.2 0 1 0 17.4 5.6A2.2 2.2 0 1 0 13 5.6ZM17.4 10A2.1 2.1 0 1 0 21.6 10A2.1 2.1 0 1 0 17.4 10ZM12 11.2C15 11.2 18.2 15.6 18.2 18.4C18.2 20.4 16.6 21.4 15 21.4C13.6 21.4 13 20.6 12 20.6C11 20.6 10.4 21.4 9 21.4C7.4 21.4 5.8 20.4 5.8 18.4C5.8 15.6 9 11.2 12 11.2Z',
    fence: 'M9 2L15 2L13.4 5.2L10.6 5.2ZM8 6.8L16 6.8C19.8 9.6 21.6 14 20.6 17.8A3.6 3.6 0 0 1 17.4 21.6L6.6 21.6A3.6 3.6 0 0 1 3.4 17.8C2.4 14 4.2 9.6 8 6.8ZM8.94 11.53L11.19 11.53L11.19 10.07L12.81 10.07L12.81 11.53L15.06 11.53L15.06 13.08L10.56 13.08L10.56 14.63L15.06 14.63L15.06 19.27L12.81 19.27L12.81 20.73L11.19 20.73L11.19 19.27L8.94 19.27L8.94 17.72L13.44 17.72L13.44 16.17L8.94 16.17Z',
    // 1.5.0 新增 10 类图层剪影
    door: 'M5 2h14a1 1 0 0 1 1 1v19H4V3a1 1 0 0 1 1-1zM7 5v14h10V5H7zm2 2h2v2H9V7zm4 0h2v2h-2V7zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2zm2 4.5a1.2 1.2 0 1 0 0 2.4a1.2 1.2 0 1 0 0-2.4z',
    card: 'M5 2.5h14a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 20V4A1.5 1.5 0 0 1 5 2.5zM12 7.2L8.2 12l3.8 4.8L15.8 12 12 7.2z',
    gang: 'M12 2.5C7.6 2.5 4.5 5.6 4.5 9.8c0 2.6 1.3 4.8 3 6.1V19a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5v-3.1c1.7-1.3 3-3.5 3-6.1 0-4.2-3.1-7.3-7.5-7.3zM9.2 11a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2zm5.6 0a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2zm-4.3 5h3v2.5h-3V16z',
    kenton: 'M3 9h18v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9zm0-2c0-2.5 2.5-4.5 9-4.5s9 2 9 4.5H3zm7.5 4v3.5h3V11h-3z',
    flamingo: 'M14.5 3c-2 0-3.5 1.4-3.5 3.3 0 1.4.8 2.4 1.8 3-.5.8-1.8 1.2-3.6 1.2-2.6 0-4.7 1.7-4.7 4 0 2 1.6 3.5 4 3.8v3.7h2v-3.6h1.5v3.6h2v-3.9c2-.6 3.5-2.1 3.5-4.1 0-2.1-1.3-3.5-3.2-4.2.5-.6 1-1.4 1-2.4 0-.7.5-1.1 1.1-1.1.7 0 1.1.5 1.1 1.2h2C19.5 4.8 17.5 3 14.5 3z',
    noflush: 'M3 3h7v7H3V3zm2 2v3h3V5H5zm9-2h7v7h-7V3zm2 2v3h3V5h-3zM3 14h7v7H3v-7zm2 2v3h3v-3H5zm9 0h3v3h-3v-3zm4-2h3v3h-3v-3zm0 5h3v2h-3v-2zm-4 1h3v1h-3v-1z',
    drone: 'M5.5 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm13 0a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm-13 13a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm13 0a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM7 6.8L10.2 10h3.6L17 6.8l1.2 1.2-3 3v2l3 3-1.2 1.2L13.8 14h-3.6L7 17.2 5.8 16l3-3v-2l-3-3L7 6.8z',
    race: 'M4 2.5h2.2V21.5H4V2.5zm3.4 1h13.6v11H7.4v-11zm2.2 2.2v2.4h2.8V5.7H9.6zm5.6 0v2.4H18V5.7h-2.8zm-2.8 2.4v2.4h2.8V8.1h-2.8zm-2.8 2.4v2.2h2.8v-2.2H9.6zm5.6 0v2.2H18v-2.2h-2.8z',
    minigame: 'M6.5 6h11C20 6 22 8.2 22 11.2v4.3c0 1.8-1.2 3-2.7 3-1.1 0-2-.7-2.8-2l-.9-1.5H8.4l-.9 1.5c-.8 1.3-1.7 2-2.8 2C3.2 18.5 2 17.3 2 15.5v-4.3C2 8.2 4 6 6.5 6zm.5 3v1.8H5.2v1.6H7v1.8h1.6v-1.8h1.8v-1.6H8.6V9H7zm9.5.6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm-2.4 2.2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z',
    doubloon: 'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 1 0 0-19zm0 2.6a6.9 6.9 0 1 1 0 13.8 6.9 6.9 0 1 1 0-13.8zm-1.2 2.9h2.4v8h-2.4V8z'
  };
  var SIL_MISSING = 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z';
  function silOf(k) { return SIL[k] || SIL_MISSING; }

  // ---------- 类别 ----------
  // 照游戏地图的规矩：底板颜色和形状管分组，剪影管具体是什么。远景只画小圆点时一种颜色就是一组
  // 赚钱组照游戏犯罪类用黄八角、深色剪影；店铺组用游戏商店的粉色。ico 是左栏用的分组图标
  var GROUPS = [
    { g: 'col', n: '收集品', en: 'COLLECTIBLES', c: '#e8802c', ico: 'safe' },
    { g: 'side', n: '支线任务', en: 'SIDE JOBS', c: '#3d84e0', ico: 'randy' },
    { g: 'money', n: '赚钱', en: 'MONEY', c: '#f2c21b', body: PIN_OCT, ink: '#1d1828', ico: 'fence' },
    { g: 'stunt', n: '特技', en: 'STUNTS', c: '#8a5ad8', ico: 'stunt' },
    { g: 'veh', n: '载具', en: 'VEHICLES', c: '#12a394', ico: 'car' },
    { g: 'wpn', n: '武器', en: 'WEAPONS', c: '#e0405a', ico: 'gun' },
    { g: 'story', n: '支线与彩蛋', en: 'STORIES', c: '#62ad2c', ico: 'egg' },
    { g: 'shop', n: '店铺房产', en: 'SHOPS & PROPERTY', c: '#ea62a4', ico: 'shop_safehouse' }
  ];
  var GROUP_ZH = { '收集品': 'col', '支线任务': 'side', '赚钱': 'money', '特技': 'stunt', '载具': 'veh', '武器': 'wpn', '支线与彩蛋': 'story' };
  var GROUP_BY = {};
  GROUPS.forEach(function (G) { GROUP_BY[G.g] = G; });
  // 第一次打开默认开的几类：主打的保险箱，加上玩家最想找、点数不多的几类，一进来就有图钉又不挤
  // 首开只开玩家最想找的：保险箱（工具本名）、兰迪心愿单和偷车订单（他主推的偷车线）、稀有车；合计 175 个点，不过 180 能直接画图钉
  var DEFAULT_ON = ['safe', 'randy', 'order', 'rare'];

  // 1.0、1.1 就有的图层：沿用原来的存储键和说明
  var OLD = {
    safe: {
      g: 'col', list: D.safes, store: 'opened_v1', n: '保险箱', doneWord: '已开',
      btn: ['标记已开', '✓ 已开过']
    },
    hoop: {
      g: 'col', list: D.hoops || [], store: 'hoops_v1', n: '篮球框', doneWord: '已投',
      btn: ['标记已投', '✓ 已投进'],
      lbl: '投法', how: '附近找个篮球，投进一球就算', tip: '找不到球就进专注状态，球会高亮。'
    },
    stunt: {
      g: 'stunt', list: D.stunts || [], store: 'stunts_v1', n: '飞车特技', doneWord: '已完成',
      btn: ['标记完成', '✓ 已完成'],
      lbl: '玩法', how: '从坡道、桥梁、工地直接飞出去', tip: '每个都有单独的挑战，发现后在地图「探索」里看要求。'
    },
    book: {
      g: 'col', list: D.books || [], store: 'books_v1', n: '书籍交换', doneWord: '已找到',
      btn: ['标记找到', '✓ 已找到'],
      lbl: '能找到的书', tip: '在图书交换里找冒险书籍，作者是 H·C·格里格斯。'
    },
    med: {
      g: 'col', list: D.meds || [], store: 'meds_v1', n: '冥想', doneWord: '已冥想',
      btn: ['标记已冥想', '✓ 已冥想'], lbl: '冥想点', tip: '冥想能涨专注值。'
    },
    mural: {
      g: 'col', list: D.murals || [], store: 'murals_v1', n: '1010壁画', doneWord: '已找到',
      btn: ['标记找到', '✓ 已找到'],
      lbl: '壁画名', tip: '找到 1010 艺术家标记后，拍一张附近壁画发给他就行。'
    },
    car: {
      g: 'veh', list: D.cars || [], store: 'cars_v1', n: '刷车点', doneWord: '已找到',
      btn: ['标记找到', '✓ 已找到'], lbl: '车', tip: ''
    }
  };
  // 店铺房产按小类拆开，共用 1.1 的 shops_v1 存储
  var SHOP_K = {
    gun: '武装国度', spray: '喷漆室', mod: '改装店', garage: '车库', safehouse: '藏身处', marina: '船坞',
    hangar: '机库', warehouse: '仓库', hair: '理发店', cloth: '服装店', tattoo: '纹身店', wash: '洗车行'
  };

  var STORES = {};
  function storeOf(key, obj) {
    return STORES[key] || (STORES[key] = { key: key, obj: !!obj, cats: [] });
  }
  var CATS = [], CAT = {};
  function addCat(c) {
    if (!c.list.length) return;
    var G = GROUP_BY[c.g];
    c.c = G.c;
    c.body = G.body || PIN_BODY;
    c.ink = G.ink || '#fff';
    c.done = {};
    // 没名字的点（没有 n，或 n 就是类别名）叫「区域 · 第几个」，按数据里的原顺序编号；同一区域只有一个就只写区域名
    var bare = {}, seq = {};
    c.list.forEach(function (s) { if (!s.n || s.n === c.n) bare[s.a] = (bare[s.a] || 0) + 1; });
    c.byId = {};
    c.list.forEach(function (s) {
      c.byId[s.id] = s;
      if (s.n && s.n !== c.n) return;
      seq[s.a] = (seq[s.a] || 0) + 1;
      s.nm = bare[s.a] > 1 ? s.a + ' · 第 ' + seq[s.a] + ' 个' : s.a;
    });
    c.word = c.word || c.n;
    c.doneWord = c.doneWord || '已找到';
    c.btn = c.btn || ['标记找到', '✓ 已找到'];
    c.unv = c.list.filter(function (s) { return !s.v; }).length;
    c.st = storeOf(c.store, c.obj);
    c.st.cats.push(c);
    CATS.push(c);
    CAT[c.k] = c;
  }
  Object.keys(OLD).forEach(function (k) {
    var c = OLD[k];
    c.k = k;
    c.type = k === 'safe' ? 'safe' : 'old';
    addCat(c);
  });
  (D.moreCats || []).forEach(function (r) {
    var o = r[4] || {};
    addCat({ k: r[0], n: r[1], g: GROUP_ZH[r[2]] || 'col', list: (D.more || {})[r[0]] || [],
      store: 'more_v1', obj: true, type: 'more',
      doneWord: o.doneWord, btn: o.btn });
  });
  Object.keys(SHOP_K).forEach(function (kk) {
    var list = (D.shops || []).filter(function (s) { return s.k === kk; });
    addCat({ k: 'shop_' + kk, sk: kk, n: SHOP_K[kk], g: 'shop', list: list, store: 'shops_v1', type: 'shop',
      doneWord: '已去过', btn: ['标记去过', '✓ 已去过'] });
  });
  // 按分组排好
  CATS.sort(function (a, b) {
    return GROUPS.indexOf(GROUP_BY[a.g]) - GROUPS.indexOf(GROUP_BY[b.g]);
  });

  var countyName = {}, countyOrder = {};
  D.counties.forEach(function (c, i) { countyName[c.id] = c.n; countyOrder[c.id] = i; });

  var st = {
    county: {}, kind: {}, facets: {}, hideDone: false, onlyV: false, onlyFixed: false, tab: 'home', on: {},
    cur: null, nav: [], navI: -1
  };
  DEFAULT_ON.forEach(function (k) { if (CAT[k]) st.on[k] = 1; });
  var onCats = [];
  function syncOn() { onCats = CATS.filter(function (c) { return st.on[c.k]; }); }
  syncOn();

  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // 动态列表会整行重绘。按下只给最近的控件加类，不接管点击、滑动或地图的指针捕获。
  var pressed;
  function releasePress() {
    if (pressed) pressed.classList.remove('is-down');
    pressed = null;
  }
  function press(e) {
    if (e.button > 0 || motion.matches) return;
    var control = e.target.closest('button,.tj-mm[data-act],.s-field,.tj-q,.pl-ta');
    if (control === pressed) return;
    releasePress();
    if (control && !control.disabled) {
      pressed = control;
      pressed.classList.add('is-down');
    }
  }
  document.addEventListener('pointerdown', press, true);
  document.addEventListener('touchstart', press, { capture: true, passive: true });
  ['pointerup', 'pointercancel', 'touchend', 'touchcancel'].forEach(function (type) {
    document.addEventListener(type, releasePress, true);
  });
  window.addEventListener('blur', releasePress);

  document.addEventListener('animationend', function (e) {
    if (e.animationName === 'copied') e.target.classList.remove('copied');
  });

  var toastTimer = 0;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2000);
  }
  function copyText(button, str, okMsg) {
    function done() {
      toast(okMsg || '已复制');
      if (!motion.matches) button.classList.add('copied');
    }
    var fallback = function () {
      try {
        var ta = document.createElement('textarea');
        ta.value = str;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      } catch (e) { toast('复制失败，请长按手动复制'); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(done, fallback);
    } else fallback();
  }

  // 图钉 SVG（左栏面板、顶栏、搜索、选中标记用）；地图上的图钉在画布上按同样的外形画
  var SPECIAL_PIN = 'M24 0l4 4-4 4-4-4z';
  function pinSvg(c, size, done, special) {
    var fill = done ? '#6e6c80' : c.c;
    return '<svg width="' + size + '" height="' + (size * 32 / 28).toFixed(1) + '" viewBox="0 0 28 32"><path d="' + c.body + '" fill="' + fill +
      '" stroke="rgba(12,10,30,.6)" stroke-width="1.3"/><g transform="translate(4.6 3.6) scale(.78)"><path d="' + silOf(c.k) +
      '" fill="' + (done ? '#fff' : c.ink) + '" fill-rule="evenodd"' + (done ? ' opacity=".6"' : '') + '/></g>' +
      (special ? '<path d="' + SPECIAL_PIN + '" fill="#ffd26a" stroke="#241d2e"/>' : '') + '</svg>';
  }
  function glyphSvg(c, size) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24"><path d="' + silOf(c.k) + '" fill="#fff" fill-rule="evenodd"/></svg>';
  }
  function railSvg(k) {
    return '<svg width="22" height="22" viewBox="0 0 24 24"><path d="' + silOf(k) + '" fill="currentColor" fill-rule="evenodd"/></svg>';
  }

  // ---------- 容器存储（客户端 9.46+）与云存档（9.51+） ----------
  // 1.0、1.1 的键原样读写：保险箱 opened_v1，旧图层各一个键，店铺房产 shops_v1；新类别合在 more_v1 里按类存
  var STORAGE_MIN = 9460, CLOUD_MIN = 9510, SHARE_MIN = 9530;
  var CLOUD_COL = 'gta6_save', CLOUD_KEY = 'cloud_v1', CLOUD_THROTTLE = 60000;
  var PREF_KEY = 'show_v3';   // 12-03 合包改了默认开的类，换新键，预览期存的旧偏好不带过来
  var SHARE_PROMPT_KEY = 'share_prompt_v1';
  // 玩家自己纠正的点位：「类别:点 id」-> [原 ox, 原 oy, 新 ox, 新 oy]，存档码和云端共用
  var FIX_KEY = 'fix_v1', fixes = {};
  var PLAT_KEY = 'plat_v1', platDone = {};
  var FIX_T = {
    // 纠错文案原样使用
    btn: '位置不对', tip: '拖地图，把图钉对准实际位置', ok: '放这里', cancel: '取消',
    saved: '改好了，只存在你自己手机上', code_lbl: '长按复制下面这段，发评论区或私信我们，下版统一改',
    mine: '这个点你改过位置', reset: '恢复原位', show: '看纠错码', reset_done: '已恢复原位', nosave: '版本太旧存不了，关掉会还原'
  };

  function readBuildVersion(lo) {
    var env = lo && lo.miniToolEnv;
    var v = env && env.buildVersion;
    if (typeof v !== 'number' && typeof v !== 'string') return null;
    if (!/^[1-9]\d{6,}$/.test(String(v))) return null;
    var n = Number(v);
    return Number.isSafeInteger(n) ? n : null;
  }
  // 容器方法有的同步抛错，有的返回被拒绝的 Promise，统一交给调用处处理。
  function invoke(mt, method, arg) {
    return Promise.resolve().then(function () {
      return arg === undefined ? mt[method]() : mt[method](arg);
    });
  }
  function getBuildVersion() {
    var xhs = window.xhs;
    var v = readBuildVersion(xhs && xhs.launchOptions);
    if (v !== null) return Promise.resolve(v);
    var mt = xhs && xhs.miniTool;
    if (!mt || typeof mt.getLaunchOptions !== 'function') return Promise.resolve(null);
    return invoke(mt, 'getLaunchOptions').then(readBuildVersion, function () { return null; });
  }
  var STORAGE_METHODS = ['getStorage', 'setStorage'];
  var CLOUD_METHODS = ['queryCloudStorage', 'addCloudStorage', 'updateCloudStorage', 'removeCloudStorage'];
  function getMiniToolForClient(min, names) {
    return getBuildVersion().then(function (bv) {
      if (bv === null || Math.floor(bv / 1000) < min) return null;
      var mt = window.xhs && window.xhs.miniTool;
      if (!mt) return null;
      for (var i = 0; i < names.length; i++) if (typeof mt[names[i]] !== 'function') return null;
      return mt;
    });
  }
  function fmtHM(ts) {
    var d = new Date(ts), h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }
  var TIME_KEY = 'progress_time_v1', localT = 0;
  var storage = null, progressReadFailed = false, localCommit = null;
  var READ_ONLY_TIP = '这里存不了进度。点笔记里的「进入地图」，打开完整版再勾。';
  var LEVEL_KEY = 'guide_level_v1', guideLevel = null;
  var progressKeys = Object.keys(STORES).concat(PLAT_KEY, FIX_KEY, LEVEL_KEY);
  function loadDone() {
    return getMiniToolForClient(STORAGE_MIN, STORAGE_METHODS).then(function (mt) {
      if (!mt) return;
      storage = mt;
      var data = {}, reads = Promise.resolve();
      progressKeys.concat(TIME_KEY, PREF_KEY, CLOUD_KEY).forEach(function (key) {
        reads = reads.then(function () { return readStorage(mt, key); }).then(function (value) {
          data[key] = value;
          if (value === undefined && key !== PREF_KEY && key !== CLOUD_KEY) progressReadFailed = true;
        });
      });
      return reads.then(function () { return restoreLocal(data); });
    });
  }
  function restoreLocal(data) {
    var m = {};
    for (var k in STORES) {
      var S = STORES[k], saved = data[k];
      if (!saved) continue;
      S.cats.forEach(function (c) { m[c.k] = S.obj ? saved[c.k] : saved; });
    }
    localCommit = data[TIME_KEY];
    if (localCommit && typeof localCommit.t === 'number') localT = localCommit.t;
    if (localCommit && localCommit.restoreEdits) openingEdits = localCommit.restoreEdits.slice();
    var result = applyProgressPayload({ m: m, p: data[PLAT_KEY], f: data[FIX_KEY], level: data[LEVEL_KEY] && data[LEVEL_KEY].level, restoreEdits: openingEdits }, false);
    var pref = data[PREF_KEY];
    if (pref && (!pref.on.length || pref.on.some(function (k) { return CAT[k]; }))) {
      st.on = {};
      pref.on.forEach(function (k) { if (CAT[k]) st.on[k] = 1; });
      syncOn();
    }
    cloudMeta = data[CLOUD_KEY];
    if (cloudMeta) cloudSyncedT = cloudMeta.syncedT || 0;
    // 迁移不改变进度时间。对账选中本地时，同时间的云档也要回写一次。
    var opening = buildProgressPayload(true);
    opening.migrated = result.movedKeys.length > 0;
    if (opening.migrated) saveProgress(result.movedKeys);
    return opening;
  }
  function progressData(key) {
    if (key === LEVEL_KEY) return { level: guideLevel };
    if (key === PLAT_KEY) return platDone;
    if (key === FIX_KEY) return fixes;
    var S = STORES[key], data = S.obj ? {} : [];
    S.cats.forEach(function (c) {
      var ids = Object.keys(c.done).map(Number);
      if (S.obj) data[c.k] = ids;
      else data = data.concat(ids);
    });
    return data;
  }
  function saveProgress(keys, edit, restoreEdits) {
    if (progressReadFailed) return saving;
    if (!storage) { toast('当前客户端没法存进度，关掉后勾选会清空'); return; }
    // 队列里的每批数据与时间必须来自同一次操作。恢复期间也可能再点一项。
    var stamp = localT;
    var batch = keys.map(function (key) { return { key: key, data: JSON.stringify(progressData(key)) }; });
    saving = saving.then(function () {
      // 先写恢复标记，再依次落盘。中断时保留标记，不能把混合档当成完整存档。
      function writeBatch(i) {
        if (i === batch.length) {
          if (!restoreEdits && localCommit && localCommit.restoreEdits) return;
          return getMiniToolForClient(CLOUD_MIN, CLOUD_METHODS).then(function (mt) {
            if (!mt) return;
            var commit = { t: stamp };
            return writeStorage(storage, TIME_KEY, JSON.stringify(commit)).then(function (ok) {
              if (ok) localCommit = commit;
            });
          });
        }
        var entry = batch[i], key = entry.key;
        return writeStorage(storage, key, entry.data).then(function (ok) {
          if (!ok) { toast(key === FIX_KEY ? FIX_T.nosave : '进度没保存成功'); return; }
          return writeBatch(i + 1);
        });
      }
      if (restoreEdits) localCommit = { restoreEdits: restoreEdits };
      else if (localCommit && localCommit.restoreEdits && edit) recordEdit(localCommit.restoreEdits, edit);
      else return writeBatch(0);
      return writeStorage(storage, TIME_KEY, JSON.stringify(localCommit)).then(function (ok) {
        if (ok || !restoreEdits) return writeBatch(0);
      });
    });
    return saving;
  }
  function savePref() {
    if (!storage) return;
    saving = saving.then(function () {
      if (progressReadFailed) { toast(READ_ONLY_TIP); return; }
      var data = JSON.stringify({ on: onCats.map(function (c) { return c.k; }) });
      return writeStorage(storage, PREF_KEY, data);
    });
  }
  function hasLocalProg(p) {
    return p.t > 0 || p.level || Object.keys(p.m).length || Object.keys(p.p).length || Object.keys(p.f).length;
  }
  // 同一条操作用于当场修改、查询后重放和中断恢复，只存最终选定的值。
  function recordEdit(edits, edit) {
    if (edit.replace) edits.length = 0;
    edits.push(edit);
  }
  function applyLocalEdit(edit) {
    if ('replace' in edit) return applyProgressPayload(edit, edit.replace);
    if (edit.level) { guideLevel = edit.level; return; }
    if (edit.fix) return applyProgressPayload({ f: edit.fix }, false);
    if (edit.resetFix) return clearFix(edit.resetFix);
    var done = edit.category ? CAT[edit.category].done : platDone;
    if (edit.done) done[edit.id] = 1; else delete done[edit.id];
  }
  function onLocalProgressChanged(edit, keys, backup) {
    if (loading) {
      loading.then(function () { onLocalProgressChanged(edit, keys, backup); refreshProgress(); });
      return;
    }
    var result;
    if (backup) result = applyProgressPayload(backup, edit.replace, edit);
    else applyLocalEdit(edit);
    if (progressReadFailed) { toast(READ_ONLY_TIP); return; }
    if (result) toast('已恢复 ' + result.restored + ' 条点位进度与白金清单');
    if (edit.resetFix) toast(FIX_T.reset_done);
    if (openingEdits) recordEdit(openingEdits, edit);
    localT = Math.max(Date.now(), localT + 1);
    saveProgress(keys, edit);
    scheduleCloudWrite();
  }
  function storageError(key, error) {
    if (key === PREF_KEY || key === SHARE_PROMPT_KEY) console.warn('界面偏好存取失败', key, error);
    else stopCloud({ key: key, error: error });
  }
  function readStorage(mt, key) {
    return invoke(mt, 'getStorage', { key: key }).then(function (r) {
      var raw = r.data;
      if (raw == null || raw === '') return null;
      var value = JSON.parse(raw);
      if (!value || typeof value !== 'object' || (key === CLOUD_KEY && Array.isArray(value)) ||
          (key === PREF_KEY && !Array.isArray(value.on))) {
        throw new Error('存档格式错误：' + key);
      }
      return value;
    }).catch(function (e) { storageError(key, e); });
  }
  // 只在打开对账期间保留操作。记录选定的值，重放时不能再反转一次。
  var openingEdits = [], pageHidden = document.visibilityState === 'hidden';
  var cloudTool = null, cloudId = null, cloudMeta = null, cloudSyncedT = 0;
  var cloudBlocked = false, cloudDirty = false, cloudWriting = false, cloudTimer = 0;
  function stopCloud(err) {
    console.warn('云存档已暂停', err);
    cloudBlocked = true;
    cloudTool = null;
    updateCloudUi();
  }
  function writeStorage(mt, key, data) {
    return invoke(mt, 'setStorage', { key: key, data: data }).then(function (r) {
      if (r && r.errMsg === 'setStorage:ok') return true;
      storageError(key, r);
      return false;
    }, function (e) {
      storageError(key, e);
      return false;
    });
  }
  function saveCloudMeta(syncedT, reconcile) {
    var meta = { id: cloudId, syncedT: syncedT };
    if (reconcile) meta.reconcile = 1;
    saving = saving.then(function () {
      if (!cloudTool) return;
      return writeStorage(cloudTool, CLOUD_KEY, JSON.stringify(meta)).then(function (ok) {
        if (!ok) return;
        cloudMeta = meta;
        cloudSyncedT = syncedT;
        updateCloudUi();
      });
    });
  }
  function scheduleCloudWrite() {
    if (!cloudTool || cloudBlocked) return;
    cloudDirty = true;
    if (pageHidden) flushCloud();
    else if (!cloudTimer) cloudTimer = setTimeout(flushCloud, CLOUD_THROTTLE);
  }
  function flushCloud() {
    clearTimeout(cloudTimer);
    cloudTimer = 0;
    if (!cloudTool || cloudBlocked || !cloudDirty || cloudWriting) return;
    cloudWriting = true;
    cloudDirty = false;
    var content = buildProgressPayload(true);
    var record = { content: content };
    if (cloudId) record.id = cloudId;
    return invoke(cloudTool, cloudId ? 'updateCloudStorage' : 'addCloudStorage', {
      collection: CLOUD_COL, items: [record]
    }).then(function (res) {
      finishCloudWrite(res && res.data && res.data[0]);
    }, function (error) { finishCloudWrite(null, error); });
  }
  function finishCloudWrite(item, error) {
    cloudWriting = false;
    if (!cloudTool) return;
    var code = error && error.errCode;
    if (item && item.status === 'SUCCESS') {
      if (!cloudId) cloudId = item.id;
      saveCloudMeta(cloudDirty ? cloudSyncedT : Date.now());
    } else if ((item && item.status === 'UNKNOWN') || code === 2004) {
      cloudBlocked = true;
      if (item && item.id) cloudId = item.id;
      saveCloudMeta(cloudSyncedT, true);
      return;
    } else if (code === 1006 || code === 10003 || code === 1003) {
      stopCloud(error);
      if (code === 1003) toast('进度太大，云存档存不下，用存档码备份吧');
      return;
    } else {
      console.warn('云存档写入失败', error || item);
      // 失败本身不触发下一轮。只有请求发出后发生的新操作才有自己的定时器。
      if (!cloudDirty) { cloudDirty = true; return; }
    }
    if (cloudDirty && (pageHidden || !cloudTimer)) flushCloud();
  }
  function onPageHidden() {
    pageHidden = true;
    flushCloud();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') onPageHidden();
    else pageHidden = false;
  });
  window.addEventListener('pagehide', onPageHidden);
  window.addEventListener('pageshow', function () { pageHidden = false; });
  function syncCloudOnOpen(opening) {
    if (cloudBlocked) { openingEdits = null; return; }
    return getMiniToolForClient(CLOUD_MIN, CLOUD_METHODS).then(function (mt) {
      if (!mt) { openingEdits = null; return; }
      return invoke(mt, 'queryCloudStorage', { collection: CLOUD_COL, limit: 100 }).then(function (res) {
        return reconcileCloud(opening, mt, res);
      }, function (e) { openingEdits = null; stopCloud(e); });
    });
  }
  function reconcileCloud(opening, mt, res) {
    var edits = openingEdits;
    openingEdits = null;
    if (cloudBlocked) return;
    if (!res || !Array.isArray(res.items)) return stopCloud(res);
    var best = null;
    for (var i = 0; i < res.items.length; i++) {
      var it = res.items[i];
      if (!it || !it.id || !it.content || typeof it.content !== 'object' || Array.isArray(it.content)) return stopCloud(it);
      if (!best || (it.content.t || 0) > (best.content.t || 0)) best = it;
    }
    // id 只认本次查询。UNKNOWN / 2004 的记录可能根本没有落库。
    cloudId = best ? best.id : null;
    var hasLocal = hasLocalProg(opening);
    var cloudT = best && typeof best.content.t === 'number' ? best.content.t : 0;
    var interrupted = localCommit && localCommit.restoreEdits;
    if (interrupted && !best) return stopCloud('上次恢复未完成，未查到原存档');

    var merge = best && !interrupted && hasLocal && !cloudMeta;
    var restore = best && !merge && (interrupted || !hasLocal || cloudT > opening.t);
    var changed = edits.length > 0;
    if (merge || restore) {
      if (merge) applyProgressPayload(opening, true);
      var cloudResult = applyProgressPayload(best.content, !merge);
      edits.forEach(applyLocalEdit);
      localT = changed || merge ? Math.max(Date.now(), cloudT + 1, opening.t + 1) : cloudT;
      refreshProgress();
      var savedT = localT;
      return saveProgress(progressKeys, null, restore ? edits : null).then(function () {
        changed = changed || localT !== savedT;
        finishOpen();
      });
    }
    if (!best && hasLocal && !localT) {
      localT = Date.now();
      return saveProgress([]).then(finishOpen);
    }
    finishOpen();
    function finishOpen() {
      if (cloudBlocked) return;
      cloudTool = mt;
      updateCloudUi();
      if (!best || merge) {
        if (hasLocal || changed) {
          cloudDirty = true;
          flushCloud();
        } else if (cloudMeta && cloudMeta.id) saveCloudMeta(0);
        return;
      }
      if (restore && !hasLocal) toast('已从云端恢复进度');
      var needsUpload = changed || (restore ? cloudResult.movedKeys.length > 0 : opening.migrated || opening.t > cloudT);
      if (restore || !cloudMeta || cloudMeta.id !== cloudId || cloudMeta.reconcile || (!needsUpload && !cloudSyncedT)) {
        saveCloudMeta(needsUpload ? cloudSyncedT : Date.now());
      }
      if (needsUpload) scheduleCloudWrite();
    }
  }

  // ---------- 顶部胶囊避让（客户端 9.49+） ----------
  function fitTop() {
    var mt = window.xhs && window.xhs.miniTool;
    if (!mt || typeof mt.getWindowInfo !== 'function') return Promise.resolve();
    return invoke(mt, 'getWindowInfo').then(function (info) {
      var mb = info.menuButtons || {};
      var vis = function (r) { return r && r.width > 0 && r.height > 0; };
      var rects = vis(mb.capsule) ? [mb.capsule] : [mb.back, mb.me, mb.share].filter(vis);
      var top = rects.reduce(function (t, r) { return Math.max(t, r.bottom); }, (info.safeArea && info.safeArea.top) || 0);
      // 关注提示的箭头指向胶囊里的「…」（胶囊从左往右 1/4 处）；胶囊不可见就指向「我的」按钮中心，都没有就保持默认位置
      var tip = vis(mb.capsule) ? mb.capsule.left + mb.capsule.width / 4 : vis(mb.me) ? mb.me.left + mb.me.width / 2 : null;
      if (tip !== null) document.body.style.setProperty('--tip-r', (document.documentElement.clientWidth - tip) + 'px');
      document.body.style.setProperty('--top', ((info.safeArea && info.safeArea.top) || info.statusBarHeight || 0) + 'px');
      document.body.style.setProperty('--content-top', top + 'px');
      document.body.style.setProperty('--cap-left', (rects.length ? Math.min.apply(null, rects.map(function (r) { return r.left; })) : document.documentElement.clientWidth) + 'px');
      if (mapReady && st.tab === 'map') { sizeCanvas(); clampView(); draw(); }
    }, function () { /* 保留安全区默认值 */ });
  }

  // ---------- 筛选 ----------
  // 郡和开法都能多选，一个都不勾就是全部；「特殊」单独看有收藏品或线索的保险箱
  function none(o) { return Object.keys(o).length === 0; }
  function passCounty(s) { return none(st.county) || !!st.county[s.c]; }
  function filtering() { return !none(st.facets) || !none(st.county) || (st.on.safe && !none(st.kind)) || st.hideDone || st.onlyV || st.onlyFixed; }
  function visibleIn(c, s, ignoreFoc) {
    if (!ignoreFoc && FOC && FOC.only) return inFoc(c, s);
    var special = st.on.safe && st.kind.special;
    if (special && (c.k !== 'safe' || !s.special)) return false;
    if (c.tmp || (!ignoreFoc && inFoc(c, s)) || (st.cur && st.cur.k === c.k && st.cur.id === s.id)) return true;
    var facet = st.facets[c.k];
    if (facet) {
      if (facet.who && !facet.who.includes(s.who)) return false;
      if (facet.cardSet && !facet.cardSet.includes(String(s.cs))) return false;
      if (facet.tag && (!s.tags || !facet.tag.every(function (tag) { return s.tags.includes(tag); }))) return false;
    }
    var safeOk = c.k !== 'safe' || special || none(st.kind) || !!st.kind[s.k];
    var vehOk = !st.onlyFixed || (c.g !== 'veh' && c.k !== 'randy' && c.k !== 'order') || !s.sr || s.sr === 'fixed';
    return passCounty(s) && safeOk && (!st.hideDone || !c.done[s.id]) && (!st.onlyV || s.v >= 1) && vehOk;
  }
  function sortedOf(c, ignoreFoc) {
    return c.list.filter(function (s) { return visibleIn(c, s, ignoreFoc); }).sort(function (a, b) {
      return countyOrder[a.c] - countyOrder[b.c] || (c.k === 'safe' ? KIND[a.k].order - KIND[b.k].order : 0) ||
        a.a.localeCompare(b.a, 'zh') || a.id - b.id;
    });
  }
  function doneCount(c) { return Object.keys(c.done).length; }

  // 整类都核实过的才打勾；点位卡上每个点自己的核实信息不动
  var CHECK_SVG = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  function vtag(c) { return c.unv ? '' : '<span aria-label="已核实">' + CHECK_SVG + '</span>'; }
  function ptName(c, s) { return s.nm || s.n; }
  function onChanged() {
    syncOn();
    Object.keys(st.facets).forEach(function (k) { if (!st.on[k]) delete st.facets[k]; });
    if (st.cur && !st.on[st.cur.k] && !(TMP && st.cur.k === TMP.k)) closeCard();
    savePref();
    labels = null;
    renderChips();
    renderRail();
    draw();
  }

  // ---------- 地图顶栏：开着的类别 ----------
  function renderChips() {
    var sets = st.facets.card && st.facets.card.cardSet;
    var fltLabel = sets ? (sets.length === 1 ? D.cardSets[sets[0]] : '收藏卡 ' + sets.length + ' 套') : '筛选中';
    var html = filtering() ? '<button type="button" class="chip flt" id="chipFlt"><span>' + esc(fltLabel) + '</span><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' : '';
    html += onCats.map(function (c) {
      return '<button type="button" class="chip" data-list="' + c.k + '" aria-pressed="false">' + pinSvg(c, 15) + '<span>' + esc(c.n) + '</span><span class="num">' + c.list.length + '</span></button>';
    }).join('');
    html += '<button type="button" class="chip add" id="chipAdd"><span>' + (onCats.length ? '＋ 选类别' : '还没开类别，点这里选') + '</span></button>';
    $('chips').innerHTML = html;
    syncChip();
  }
  // 开关只决定哪些类别可见，选中态跟着当前点位走，包括从地图点选和跨层翻页。
  function syncChip() {
    var chips = $('chips'), prev = chips.querySelector('[aria-pressed="true"]');
    var next = st.cur && chips.querySelector('[data-list="' + st.cur.k + '"]');
    if (prev === next) return;
    if (prev) prev.setAttribute('aria-pressed', 'false');
    if (next) {
      next.setAttribute('aria-pressed', 'true');
      next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
  $('chips').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'chipAdd') openPanel(onCats.length ? onCats[0].g : GROUPS[0].g);
    else if (b.id === 'chipFlt') { resetFilters(); refresh(); }
    else selectPt(b.getAttribute('data-list'));
  });

  // ---------- 地图左栏：照游戏地图的图例，左边一竖排分组，点开拉出这组的小类，点一行就开关 ----------
  var panelG = null;
  function renderRail() {
    $('rail').innerHTML = GROUPS.map(function (G) {
      var cs = CATS.filter(function (c) { return c.g === G.g; });
      if (!cs.length) return '';
      var anyOn = cs.some(function (c) { return st.on[c.k]; });
      return '<button type="button" class="ri' + (panelG === G.g ? ' on' : '') + '" data-g="' + G.g + '" aria-label="' + G.n + '">' + railSvg(G.ico) + '<span>' + (G.g === 'story' ? '彩蛋' : G.n.slice(0, 2)) + '</span>' +
        (anyOn ? '<em style="background:' + G.c + '"></em>' : '') + '</button>';
    }).join('');
    if (panelG) renderPanel();
  }
  function renderPanel() {
    var G = GROUP_BY[panelG];
    var cs = CATS.filter(function (c) { return c.g === panelG; });
    var onN = cs.filter(function (c) { return st.on[c.k]; }).length;
    $('gpTitle').textContent = G.n;
    $('gpClear').textContent = '全部清空 · ' + onCats.length;
    $('gpFilters').classList.toggle('active', !!filtering());
    $('gpNum').textContent = '开了 ' + onN + ' / ' + cs.length + ' 类';
    $('gpAll').firstChild.textContent = onN === cs.length ? '全关' : '全开';   // 这组全开着才是全关，开了一部分时点一下补全
    $('gpList').innerHTML = cs.map(function (c) {
      var on = !!st.on[c.k];
      return '<div class="layer-row"><button type="button" class="gr' + (on ? ' on' : '') + '" data-k="' + c.k + '" aria-pressed="' + on + '">' + pinSvg(c, 22) +
        '<span class="gn">' + esc(c.n) + vtag(c) + '</span><span class="num">' + c.list.length + '</span><i>' + (on ? CHECK_SVG : '') + '</i></button>' +
        '<button type="button" class="only" data-only="' + c.k + '" aria-label="只看' + esc(c.n) + '">只看</button></div>';
    }).join('');
    var COUNTY_IMG = {
      vd: './assets/home/hero_marina.webp',
      mr: './assets/home/card_keys.webp',
      kl: './assets/home/bg_gator.webp',
      lm: './assets/home/bg_sunset_brg.webp',
      ln: './assets/home/card_randy.webp'
    };
    var KIND_ICO = {
      code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/></svg>',
      free: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.6"/></svg>',
      find: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 .5c0 2-2.5 2-2.5 4M12 17.5h.01"/></svg>',
      special: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l9 9-9 9-9-9z"/></svg>',
      hide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
      ver: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
      fix: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/></svg>'
    };
    var f = '<div class="gf-row">' + D.counties.map(function (co) { return fb('county', co.id, co.n.replace(/郡$/, ''), !!st.county[co.id], COUNTY_IMG[co.id]); }).join('') + '</div>';
    if (st.on.safe) f += '<div class="gf-row"><span class="gf-l">保险箱</span>' + Object.keys(KIND).map(function (k) { return fb('kind', k, KIND[k].n, !!st.kind[k], null, KIND_ICO[k]); }).join('') + '</div>';
    f += onCats.map(layerFilters).join('') + renderCardSetFilter();
    var hasVehOn = st.on.car || st.on.rare || st.on.randy || st.on.order;
    $('gpF').innerHTML = f + '<div class="gf-row">' +
      fb('hide', '', '只看没拿到', st.hideDone, null, KIND_ICO.hide) +
      fb('onlyV', '', '只看已核实', st.onlyV, null, KIND_ICO.ver) +
      (hasVehOn ? fb('onlyFixed', '', '只看固定刷车', st.onlyFixed, null, KIND_ICO.fix) : '') +
      '</div>';
  }
  function layerFilters(c) {
    var tags = [], roles = {}, active = st.facets[c.k] || {};
    c.list.forEach(function (pt) {
      (pt.tags || []).forEach(function (tag) { if (tags.indexOf(tag) < 0) tags.push(tag); });
      if (pt.who) roles[pt.who] = true;
    });
    var buttons = tags.map(function (tag) { return fb('tag', tag, tag, active.tag && active.tag.includes(tag)); });
    if (roles.j) buttons.push(fb('who', 'j', '杰森', active.who && active.who.includes('j')));
    if (roles.l) buttons.push(fb('who', 'l', '露西娅', active.who && active.who.includes('l')));
    return buttons.length ? '<div class="gf-row" data-layer="' + esc(c.k) + '"><span class="gf-l">' +
      esc(c.n) + '</span>' + buttons.join('') + '</div>' : '';
  }
  function renderCardSetFilter() {
    if (!st.on.card || !CAT.card || !D.cardSets || !D.cardSets.length) return '';
    var tot = {}, got = {};
    CAT.card.list.forEach(function (s) {
      tot[s.cs] = (tot[s.cs] || 0) + 1;
      if (CAT.card.done[s.id]) got[s.cs] = (got[s.cs] || 0) + 1;
    });
    var sets = st.facets.card && st.facets.card.cardSet;
    var html = '<div class="gf-row gf-cards" data-layer="card"><span class="gf-l">收藏卡套系</span>' +
      fb('cardSet', 'all', '全部18套', !sets);
    D.cardSets.forEach(function (nm, i) {
      if (!tot[i]) return;
      html += fb('cardSet', String(i), nm + ' ' + (got[i] || 0) + '/' + tot[i], sets && sets.includes(String(i)));
    });
    return html + '</div>';
  }
  function fb(f, v, label, on, img, ico) {
    return '<button type="button" class="gf' + (img ? ' has-img' : '') + (on ? ' on' : '') + '" data-f="' + f + '" data-v="' + esc(v) + '" aria-pressed="' + on + '">' +
      (img ? '<img src="' + img + '" alt=""/>' : (ico || '')) + esc(label) + '</button>';
  }
  $('gpF').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var f = b.getAttribute('data-f'), v = b.getAttribute('data-v');
    var layer = b.parentNode.getAttribute('data-layer');
    if (layer) {
      var selected = st.facets[layer] || {};
      var group = selected[f] || [];
      if (v === 'all') group = [];
      else if (group.includes(v)) group.splice(group.indexOf(v), 1);
      else group.push(v);
      if (group.length) selected[f] = group; else delete selected[f];
      if (none(selected)) delete st.facets[layer]; else st.facets[layer] = selected;
      clearFoc();
    } else if (f === 'hide') st.hideDone = !st.hideDone;
    else if (f === 'onlyV') st.onlyV = !st.onlyV;
    else if (f === 'onlyFixed') st.onlyFixed = !st.onlyFixed;
    else if (st[f][v]) delete st[f][v];
    else {
      if (f === 'kind') {
        if (v === 'special') {
          st.kind = {};
          clearFoc();
        } else delete st.kind.special;
      }
      st[f][v] = 1;
    }
    refresh();
    var row = layer ? '[data-layer="' + layer + '"] ' : '';
    var button = this.querySelector(row + '[data-f="' + f + '"][data-v="' + CSS.escape(v) + '"]');
    if (button) button.classList.add('inked');
  });
  function openPanel(g) {
    closePinPick();
    if (st.cur) closeCard();
    panelG = g;
    showFilters(false);
    $('gpanel').hidden = false;
    renderRail();
    $('rail').querySelector('.on').classList.add('stamped');
    $('gpList').scrollTop = 0;
  }
  function closePanel() {
    if (!panelG) return;
    panelG = null;
    $('gpanel').hidden = true;
    renderRail();
  }
  $('rail').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var g = b.getAttribute('data-g');
    if (panelG === g) closePanel(); else openPanel(g);
  });
  $('gpList').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-only')) { onlyCat(b.getAttribute('data-only')); return; }
    var k = b.getAttribute('data-k');
    if (st.on[k]) delete st.on[k]; else st.on[k] = 1;
    onChanged();
    this.querySelector('[data-k="' + k + '"]').classList.add('stamped');
  });
  $('gpAll').addEventListener('click', function () {
    var cs = CATS.filter(function (c) { return c.g === panelG; });
    var allOn = cs.every(function (c) { return st.on[c.k]; });
    cs.forEach(function (c) { if (allOn) delete st.on[c.k]; else st.on[c.k] = 1; });
    onChanged();
  });
  function showFilters(open) {
    $('gpF').hidden = !open;
    $('gpList').hidden = open;
    $('gpFilters').textContent = open ? '返回图层 ↑' : '筛选条件 ↓';
    $('gpFilters').setAttribute('aria-expanded', String(open));
  }
  $('gpFilters').addEventListener('click', function () { showFilters($('gpF').hidden); });
  $('gpClear').addEventListener('click', function () {
    clearFoc();
    resetFilters();
    st.on = {};
    showFilters(false);
    onChanged();
  });
  $('gpX').addEventListener('click', closePanel);

  function refresh() {
    renderChips();
    if (panelG) renderPanel();
    draw();
    if (st.cur && !card.hidden) {
      var c = CAT[st.cur.k];
      st.nav = navOf(c);
      st.navI = navIndex(st.cur.k, st.cur.id);
      renderCard(0);
    }
  }

  function toggleDone(k, id) {
    var c = CAT[k];
    onLocalProgressChanged({ category: k, id: id, done: !c.done[id] }, [c.st.key]);
    draw();
    if (st.cur && st.cur.k === k && st.cur.id === id) renderCard(0);
    updateHomeStats();
  }

  var pendingFrame = null;
  function frameCats(keys) {
    var pts = [];
    keys.forEach(function (k) { if (CAT[k]) pts = pts.concat(CAT[k].list); });
    if (!pts.length) return;
    if (!mapReady) { pendingFrame = keys.slice(); return; }
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach(function (s) {
      var x = (s.rx ? s.cx : s.ox) / 100 * W, y = (s.rx ? s.cy : s.oy) / 100 * H, r = s.rx ? s.rx / 100 * W : 0;
      x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r);
    });
    var pad = 60, sc = Math.min((vw - pad) / Math.max(x1 - x0, 1), (vh - pad - 40) / Math.max(y1 - y0, 1));
    flyTo((x0 + x1) / 2, (y0 + y1) / 2, Math.min(sc, FOCUS_S));
  }
  function resetFilters() {
    st.county = {}; st.kind = {}; st.facets = {};
    st.hideDone = false; st.onlyV = false; st.onlyFixed = false;
  }
  // 只看指定类别时一并解除上次筛选，保证能看到它们的全部点。
  function onlyCats(keys) {
    var valid = keys.filter(function (k) { return !!CAT[k]; });
    if (!valid.length) { showTab('map'); return; }
    closePanel();
    clearFoc();
    resetFilters();
    st.on = {};
    valid.forEach(function (k) { st.on[k] = 1; });
    onChanged();
    closeCard();
    showTab('map');
    frameCats(valid);
  }
  function onlyCat(k) { onlyCats([k]); }

  // ---------- 攻略 ----------
  var GUIDES = D.guides || [], gOpen = null, gZone = null, gSearch = null;
  var guideView = $('guideView'), gQuery = $('gQuery'), guideByNo = {};
  var guideOf = {};   // 「类别」或「类别:点 id」-> 挂在上面的攻略
  GUIDES.forEach(function (g) {
    guideByNo[g.no] = g;
    g.go.forEach(function (x) {
      var key = x.length > 1 ? x[0] + ':' + x[1] : x[0];
      (guideOf[key] || (guideOf[key] = [])).push(g);
    });
  });
  function pointGuides(c, s) {
    var direct = guideOf[c.k + ':' + s.id] || [], general = guideOf[c.k] || [];
    if (!direct.length && !general.length) return '';
    // 具体点位优先。同图层内先找标题或关键词命中，再找步骤里提到的点名。
    var title = ptName(c, s), name = title.split(' · ')[0];
    function relevance(g) {
      if (g.t.indexOf(name) >= 0 || (g.kw || []).some(function (word) { return title.indexOf(word) >= 0; })) return 2;
      return g.steps.some(function (step) { return step.indexOf(name) >= 0; }) ? 1 : 0;
    }
    var list = direct.concat(general.filter(function (g) { return direct.indexOf(g) < 0; })
      .sort(function (a, b) { return relevance(b) - relevance(a) || a.no - b.no; }));
    var rows = list.map(function (g) {
      return '<button type="button" data-g="' + g.no + '" aria-label="' + esc(g.t) + '"><span>' +
        esc(shortTitles[g.no] || g.t) + '</span>' + R_SVG + '</button>';
    });
    return '<div class="point-guides"><b>相关攻略</b>' + rows.join('') + '</div>';
  }
  function guideGo(g) { return g.go.filter(function (x) { return CAT[x[0]]; }); }
  function goLabel(x) {
    var c = CAT[x[0]];
    return x.length > 1 ? ptName(c, c.byId[x[1]]) : c.n;
  }
  // 在原文上识别，逐段转义。长地名优先，任务名里的数字和地名不重复标记。
  var places = window.TJ_DATA.ar.map(function (a) { return a[0]; }).sort(function (a, b) { return b.length - a.length; });
  var names = /《[^《》\n]+》/.source + '|' + places.map(function (n) { return n.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&'); }).join('|');
  var warning = /不要|不能|千万别|切勿|务必|限时|不可逆|会错过|即错过|会失效|说法不一|无法补救/;
  var values = /第\s*\d+\s*章|\d{1,2}:\d{2}(?:[–—~～-]\d{1,2}:\d{2})?|\$\s*\d[\d,]*(?:\.\d+)?(?:\s*万)?|\b\d{4,6}\b|\d+(?:\.\d+)?\s*(?:万美元|美元|万|小时|分钟|秒|%)/;
  var keys = /\b[LR][123TB]\b|方向键(?:\s*[上下左右←→↑↓])?|(?:三角|方块|圆圈|交互|×\s*)键/;
  var focus = new RegExp('(' + warning.source + ')|(' + values.source + '|' + keys.source + ')|' + names, 'g');
  function guideText(s) {
    var html = '', start = 0;
    s.replace(focus, function (word, alert, value, at) {
      if (alert && s[at - 1] === '不') return word;
      html += esc(s.slice(start, at)) + '<mark class="' + (alert ? 'warn' : value ? 'value' : 'name') + '">' + esc(word) + '</mark>';
      start = at + word.length;
      return word;
    });
    return html + esc(s.slice(start));
  }
  // 一句一行：按句号、分号断开；一句超过手机上两行（约 40 字）的，在最靠中间的逗号后换行。只换行不改字
  function gLines(t) {
    var out = [];
    t.replace(/([。；！？])/g, '$1\n').split('\n').forEach(function (s) {
      if (!s) return;
      if (s.length > 40) {
        var best = -1;
        for (var i = s.indexOf('，'); i >= 0; i = s.indexOf('，', i + 1)) if (best < 0 || Math.abs(i - s.length / 2) < Math.abs(best - s.length / 2)) best = i;
        if (best > 0 && best < s.length - 2) { out.push(s.slice(0, best + 1), s.slice(best + 1)); return; }
      }
      out.push(s);
    });
    return out.map(function (s) { return '<p>' + guideText(s) + '</p>'; }).join('');
  }
  var CH_IMG = {
    '1': './assets/home/card_keys.webp',
    '2': './assets/home/card_randy.webp',
    '3': './assets/home/hero_marina.webp',
    '4': './assets/home/bg_night_city.webp',
    '5': './assets/home/bg_sunset_brg.webp',
    '全': './assets/home/bg_sunset_car.webp'
  };
  function chImg(ch) {
    var b = (String(ch || '').match(/\d+/) || ['全'])[0];
    return CH_IMG[b] || CH_IMG['全'];
  }
  var G_PIN_SVG = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 4.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z"/></svg>';
  // 热门按玩家调研中的题目排序，筛选后依次递补。
  var zones = [
    { name: '主线卡关', image: 'bg_beach_sun', hot: [9, 12, 26, 8, 32, 34, 13, 11, 41, 48, 45, 54, 51],
      icon: 'M5 21V4l5-1 6 2 4-1v10l-5 1-6-2-4 1' },
    { name: '赚钱', image: 'hero_marina', hot: [78, 1, 7, 2, 94, 55],
      icon: 'M12 2v20 M18 7c-1-5-12-5-12 1 0 5 12 2 12 8 0 5-10 6-12 1' },
    { name: '车', image: 'card_car_gold', hot: [28, 75, 5, 93, 81, 91, 20],
      icon: 'M3 17v-6l3-6h12l3 6v6z M3 11h18 M6 14h1m10 0h1 M5 18v2m14-2v2' },
    { name: '武器和格斗', image: 'bg_night_city', hot: [83, 24, 92, 59, 56],
      icon: 'M4 4l5 1 12 13-3 3L5 9z M15 21l6-6 M4 20l6-6 M3 15l6 6 M14 8l4-4 3-1-1 4-4 4' },
    { name: '白金和 100%', image: 'bg_twins', hot: [86, 85, 84, 68, 87],
      icon: 'M7 3h10v7a5 5 0 0 1-10 0z M7 5H2q0 7 5 7m10-7h5q0 7-5 7 M12 15v5m-5 1h10' },
    { name: '彩蛋和支线', image: 'bg_gator', hot: [77, 73, 74, 90, 88, 89],
      icon: 'M4 21V11a8 8 0 0 1 16 0v10l-4-3-4 3-4-3z M9 10v2m6-2v2' },
    { name: '新手问答', image: 'bg_neon_rose', hot: [80, 14, 58, 82, 69],
      icon: 'M9 8a3 3 0 1 1 5 2l-2 2v1m0 3v.1 M21 11a9 9 0 0 1-9 9H3l2-4A9 9 0 1 1 21 11' }
  ];
  function guideIcon(path) {
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>';
  }
  var lockIcon = guideIcon('M6 10h12v11H6z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3');
  function levelName(n) { return n === 6 ? '已通关' : '第 ' + n + ' 章'; }
  function zoneImage(zone) { return '<img src="./assets/home/' + zone.image + '.webp" alt="">'; }
  function guideMenu() {
    var label = !guideLevel ? '我打到第几章？' : (guideLevel === 6 ? '' : '我打到 ') + levelName(guideLevel);
    return '<div class="strip"><strong>' + (!gZone ? '想查什么？' : zones[gZone.index].name) + '</strong>' +
      '<button class="progress" data-filter>' + label + guideIcon('M6 9l6 6 6-6') + '</button></div>';
  }
  function showLevels() {
    var buttons = [1, 2, 3, 4, 5, 6].map(function (n) {
      return '<button data-level="' + n + '" aria-pressed="' + (guideLevel === n) + '">' + levelName(n) + '</button>';
    });
    $('guideBody').insertAdjacentHTML('beforeend', '<div class="veil" id="gLevels"><section class="picker" role="dialog" aria-label="章节筛选">' +
      '<header>我打到第几章？<button data-close aria-label="关闭">×</button></header><div>' + buttons.join('') +
      '</div><p>' + lockIcon + '选择进度后，自动折叠后续章节</p></section></div>');
  }
  // 分区列表用短题，详情和搜索仍使用原题。
  var shortTitles = {
    5: '兰迪心愿单的 19 个刷新点在哪？', 8: '凑够 15000 还卡在旅馆？', 9: '第一章的钱怎么留到下一章？',
    12: '错过阳台冥想还能补吗？', 13: '没任务图标，也等不到电话？', 14: '怎么手动存档、防止覆盖？',
    24: '第一章免费武器在哪？', 26: '《收工》怎么接才不会过期？', 32: '追击救护车会错过吗？',
    41: '砸了当铺玻璃柜怎么没进度？', 48: '第四章末什么时候不能自由逛？', 54: '通关后开作弊还能存档吗？',
    58: '过动画后长枪没了，怎么找回？', 59: '两位主角共用枪和配件吗？', 69: '各章哪些节点前要手动存档？',
    73: '怎么触发 UFO 绑架？', 74: '地狱之门什么时候开？', 75: '怎么免费拿特拉克斯（布加迪）？',
    77: '凌晨去哪找爬行女鬼？', 78: '帮派作业点怎么凑齐 39 处？', 80: '怎么快速原地消星？',
    81: '前期怎么免费拿极速超跑？', 82: '1.03.1 补丁改了什么？', 83: '消音款和金色款在哪查？',
    84: '两位主角的造型杂志在哪？', 85: '80 个挑战必须全做吗？', 86: '白金的三大门槛是什么？',
    89: '音乐公路、黑猫仪式在哪找？', 92: '哪些据点有独特掉落？', 93: '免费和隐藏车库怎么解锁？',
    94: '没存够 200 万影响白金吗？'
  };
  function guideQuestions(list) {
    var rows = list.map(function (g, i) {
      return '<button class="question" data-g="' + g.no + '"><i>' + guideRank(i) + '</i><span>' + esc(shortTitles[g.no] || g.t) + '</span>' + R_SVG + '</button>';
    });
    return rows.slice(0, 3).join('') + (rows.length <= 3 ? '' :
      '<div class="others"><button type="button" class="others-toggle" id="gMore" aria-expanded="false" aria-controls="gOthers">展开其余 ' +
      (rows.length - 3) + ' 篇</button><div id="gOthers" hidden>' + rows.slice(3).join('') +
      '<button type="button" class="others-toggle" data-guide-collapse>收起其余攻略</button></div></div>');
  }
  function setGuideOthers(expanded) {
    var more = $('gMore');
    more.setAttribute('aria-expanded', String(expanded));
    more.hidden = expanded;
    $('gOthers').hidden = !expanded;
  }
  function guideDirectory() {
    if (!gZone) return '<div class="posters">' + zones.map(function (zone, i) {
      return '<button class="poster" data-zone="' + i + '">' + zoneImage(zone) + '<i>' + guideIcon(zone.icon) + '</i><b>' +
        zone.name + '</b>' + (i === 0 ? '<span>第 1 – 5 章</span>' : '') + guideIcon('M9 5l7 7-7 7') + '</button>';
    }).join('') + '</div>';
    var zone = zones[gZone.index], hidden = 0, list = [];
    GUIDES.forEach(function (g) {
      if (g.zone !== zone.name) return;
      var chapter = g.fromChapter || Number(g.ch.replace(/\D/g, ''));
      if (guideLevel && chapter > guideLevel) hidden++;
      else list.push(g);
    });
    function rank(g) {
      var i = zone.hot.indexOf(g.no);
      return i < 0 ? zone.hot.length + g.no : i;
    }
    list.sort(function (a, b) { return rank(a) - rank(b); });
    var later = hidden ? '<div class="locked">' + lockIcon + '后续章节已折叠 · ' + hidden + ' 篇</div>' : '';
    if (gZone.index !== 0) return '<section class="topic"><div class="banner">' + zoneImage(zone) +
      '<b>' + zone.name + '</b><span class="hot">热门攻略</span></div>' + guideQuestions(list) + later + '</section>';
    // 未选进度时从第一章排起；选过后，当前章在最上方。
    var order = guideLevel ? [5, 4, 3, 2, 1] : [1, 2, 3, 4, 5];
    var active = gZone.chapter;
    if (!active || (guideLevel && active > guideLevel)) active = guideLevel ? Math.min(guideLevel, 5) : 1;
    return '<div class="chapters">' + order.map(function (n) {
      var rows = list.filter(function (g) { return g.ch === levelName(n); });
      if (!rows.length) return '';
      var card = '<button class="g-card" data-badge="' + n + '" aria-expanded="' + (active === n) + '"><span class="g-cover">' +
        '<img src="' + CH_IMG[n] + '" alt=""><strong>第<em>' + n + '</em>章</strong><span class="g-count num">' +
        rows.length + ' 篇' + (active === n ? '' : BACK_SVG) + '</span></span></button>';
      return active === n ? '<section class="topic">' + card + guideQuestions(rows) + '</section>' : card;
    }).join('') + later + '</div>';
  }
  function guideRank(idx) { return idx < 9 ? '0' + (idx + 1) : String(idx + 1); }
  function guideRow(o) {
    // 搜索结果的名次随排序单独更新，避免名次变化时重建整行。
    return '<button type="button" class="g-it" data-g="' + o.no + '"><span class="g-no num"></span><span class="mid"><b>' + esc(o.t) + '</b></span>' +
      (guideGo(o).length ? '<span class="g-pin">' + G_PIN_SVG + '含点位</span>' : '') + '<span class="ar">' + R_SVG + '</span></button>';
  }
  function renderGuideHits() {
    var box = $('guideBody'), q = norm(gSearch.term);
    var hits = q ? searchHits(guideIndex(), q).guide : [];
    if (!box.classList.contains('searching')) {
      box.classList.add('searching');
      box.innerHTML = '<div class="g-card"></div><p class="s-tip">没搜到，换个关键词试试</p>';
    }
    var card = box.firstChild, title = q ? '找到 ' + hits.length + ' 篇' : '搜索攻略';
    if ($('gChapterTitle').textContent !== title) $('gChapterTitle').textContent = title;
    card.hidden = !hits.length;
    box.lastChild.hidden = !q || !!hits.length;
    patchResults(card, hits.map(function (h) {
      var g = h[1].g;
      return { key: g.no, html: guideRow(g) };
    }));
    for (var i = 0; i < hits.length; i++) {
      var rank = card.children[i].firstChild;
      if (rank.textContent !== guideRank(i)) rank.textContent = guideRank(i);
    }
  }
  function renderGuide() {
    var box = $('guideBody'), g = guideByNo[gOpen];
    $('gChapter').hidden = !gSearch;
    $('gFind').hidden = !!(g || gSearch);
    $('gHome').hidden = !gZone;
    guideView.classList.toggle('directory', !g && !gSearch);
    $('gInput').hidden = !gSearch;
    var term = gSearch ? gSearch.term : '';
    $('gX').hidden = !term;
    if (gQuery.value !== term) gQuery.value = term;
    if (gSearch) { renderGuideHits(); return; }
    box.classList.remove('searching');
    if (!g) {
      box.innerHTML = guideMenu() + guideDirectory();
      return;
    }
    var go = guideGo(g);
    // 前置里写着「说法不一」的，整段挪进「注意」放第一条，不当前置条件；文字原样
    var shaky = g.need.indexOf('说法不一') >= 0, notes = shaky ? [g.need].concat(g.notes) : g.notes;
    box.innerHTML = '<div class="return-dock g-bar"><button type="button" class="g-back" id="gBack">' + BACK_SVG + '<span></span></button></div>' +
      '<div class="g-d"><header class="g-dhero"><img src="' + chImg(g.ch) + '" alt=""/><div class="g-dhero-scrim"></div><span class="g-ch">' + esc(g.zone) + ' / ' + esc(g.ch) + '</span><h2>' + esc(g.t) + '</h2></header>' +
      '<section class="walk">' +
      (shaky ? '' : '<div class="g-need"><b>前置</b><div>' + gLines(g.need) + '</div></div>') +
      '<ol class="g-steps">' + g.steps.map(function (t, i) { return '<li><i>' + (i + 1) + '</i><div>' + gLines(t) + '</div></li>'; }).join('') + '</ol>' +
      (notes.length ? '<div class="g-note"><div class="g-nh">注意</div><ul>' + notes.map(function (t) { return '<li>' + gLines(t) + '</li>'; }).join('') + '</ul></div>' : '') +
      '</section>' + (go.length ? '<div class="g-go">' + go.map(function (x, i) {
        return '<button type="button" class="sk p" data-go="' + i + '"><span>地图上看' + esc(goLabel(x)) + '</span></button>';
      }).join('') + '</div>' : '') + '</div>';
  }
  function syncGuideTop() {
    $('gTop').hidden = gOpen != null || guideView.scrollTop <= guideView.clientHeight;
  }
  guideView.addEventListener('scroll', syncGuideTop);
  $('gTop').addEventListener('click', function () { guideView.scrollTop = 0; });
  $('gChapterBack').addEventListener('click', routeBack);
  $('gHome').addEventListener('click', routeBack);
  // 空词也在搜索页，点入口时就记下目录位置。改词、清空都留在这一层。
  var startGuideSearch = routed(function () {
    openGuide(null, null, 0, { term: gQuery.value });
  });
  $('gFind').addEventListener('click', function () {
    startGuideSearch();
    gQuery.focus({ preventScroll: true });
  });
  var cancelGuideInput = bindSearch(gQuery, $('gX'), function () {
    if (!gSearch) { startGuideSearch(); syncHist(); return; }
    if (gQuery.value === gSearch.term) return;
    gSearch.term = gQuery.value;
    renderGuideHits();
    guideView.scrollTop = 0;
    syncGuideTop();
  });
  function openGuide(no, zone, y, search, expanded) {
    gSearch = search || null;
    gOpen = no;
    gZone = zone || null;
    showTab('guide');
    if (expanded && $('gMore')) setGuideOthers(true);
    guideView.scrollTop = y || 0;
    syncGuideTop();
  }
  $('guideBody').addEventListener('click', function (e) {
    if (e.target.id === 'gLevels') { e.target.remove(); return; }
    var b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'gBack') { routeBack(); return; }
    if (b.hasAttribute('data-filter')) { showLevels(); return; }
    if (b.hasAttribute('data-close')) { $('gLevels').remove(); return; }
    if (b.hasAttribute('data-level')) {
      onLocalProgressChanged({ level: +b.dataset.level }, [LEVEL_KEY]);
      if (gZone) gZone.chapter = null;
      renderGuide();
      guideView.scrollTop = 0;
      return;
    }
    if (b.hasAttribute('data-zone')) { routed(openGuide)(null, { index: +b.dataset.zone }); return; }
    if (b.hasAttribute('data-badge')) {
      gZone.chapter = +b.dataset.badge;
      renderGuide();
      $('guideBody').querySelector('.topic').scrollIntoView();
      return;
    }
    if (b.id === 'gMore') {
      var focused = document.activeElement === b;
      setGuideOthers(true);
      if (focused) $('gOthers').firstElementChild.focus();
      return;
    }
    if (b.hasAttribute('data-guide-collapse')) {
      setGuideOthers(false);
      var more = $('gMore');
      more.focus();
      more.scrollIntoView(false);
      return;
    }
    if (b.hasAttribute('data-g')) { routed(openGuide)(+b.getAttribute('data-g')); return; }
    if (b.hasAttribute('data-go')) routed(function () {
      var g = guideByNo[gOpen];
      var x = guideGo(g)[+b.getAttribute('data-go')];
      if (x.length > 1) {
        if (!st.on[x[0]]) { st.on[x[0]] = 1; onChanged(); }
        selectPt(x[0], x[1]);
      } else onlyCat(x[0]);
    })();
  });

  // ---------- 图片：按需加载 + 空闲预取 ----------
  var loaded = {};   // 文件名 -> true
  var queue = [];
  var active = 0;
  var MAX_PREFETCH = 2;
  var prefetchStarted = false;

  function markLoaded(name) { loaded[name] = true; }

  function pumpPrefetch() {
    while (active < MAX_PREFETCH && queue.length) {
      var name = queue.shift();
      if (loaded[name]) continue;
      active++;
      (function (n) {
        var img = new Image();
        img.onload = function () { markLoaded(n); active--; img = null; setTimeout(pumpPrefetch, 60); };
        img.onerror = function () { active--; img = null; setTimeout(pumpPrefetch, 60); };
        img.src = MAP_DIR + n;
      })(name);
    }
  }
  function startPrefetch() {
    if (prefetchStarted) return;
    prefetchStarted = true;
    var seen = {};
    var names = D.overview.parts.map(function (p) { return p.f; });
    var all = [];
    onCats.forEach(function (c) { all = all.concat(c.list); });
    CATS.forEach(function (c) { if (!st.on[c.k]) all = all.concat(c.list); });
    all.forEach(function (s) { if (s.img && !seen[s.img]) { seen[s.img] = 1; names.push(s.img); } });
    D.mid.tiles.forEach(function (t) { names.push(t.f); });
    queue = names;
    pumpPrefetch();
  }
  function prioritize(name) {
    var i = queue.indexOf(name);
    if (i > 0) { queue.splice(i, 1); queue.unshift(name); }
  }

  // ---------- 地图 ----------
  // 画在一张视口大小的画布上：每帧只画视野里已经解码好的图，高一层没好就露出下一层，不发灰不闪。
  // 层次：总览块打底（常驻），放大后叠 2 米一像素的中间层，再叠 1 米一像素的近景
  var mv = $('mapView'), cv = $('mapCanvas'), ctx = cv.getContext('2d'), card = $('selCard'), mark = $('selMark');
  var W = D.overview.w, H = D.overview.h, TW = D.overview.tw, TH = D.overview.th;
  var MAXS = Math.min(D.overview.max || 8, 9.0);  // 4层金字塔：含市区0.5m/px超清
  var FOCUS_S = 2.6;                 // 跳到一个点、点「放大」时的缩放
  var MT = D.mid.t;                  // 中间层 3×3 网格世界尺寸
  var UT = D.uhd ? D.uhd.t : 96.5;   // 市区 0.5m/px 超清网格世界尺寸
  var AREA_S = 0.32;                 // 放大到这个倍数，郡名换成区域名
  var AREA_VIEW_S = 0.7;             // 「放大」键没选中点时放到这一级
  var DOT_MAX = 180;                 // 视野里的点超过这么多就画小圆点，不画图钉
  var SEA = '#3190ad';
  var view = { s: 1, x: 0, y: 0, min: 0.1 };
  var vw = 0, vh = 0, dpr = 1;
  var mapReady = false, mapLoading = false, needFit = false;
  var layers = null, labels = null;

  // 按屏幕像素密度动态切层：3x屏上总览达到1:1物理像素(s≈0.35)立刻切中清，中清到1:1(s≈0.75)切1m高清，市区深放大(s≈1.47)自动切0.5m超清
  function layerMin(i) {
    var r = dpr || 1;
    if (i === 0) return 0;
    if (i === 1) return Math.min(0.45, 1.05 / r);
    if (i === 2) return Math.min(0.95, 2.25 / r);
    return Math.min(1.85, 4.40 / r);
  }
  function makeLayer(list, min, w, h, fixed) {
    return { min: min, fixed: !!fixed, items: list.map(function (t) {
      return { t: t, w: t.w || w, h: t.h || h, img: null, st: 0, at: 0, t0: 0 };
    }) };
  }
  function buildLayers() {
    layers = [
      makeLayer(D.overview.parts, 0, 0, 0, true),
      makeLayer(D.mid.tiles, 0.35, MT, MT),
      makeLayer(D.tiles, 0.75, TW, TH)
    ];
    if (D.uhd && D.uhd.tiles && D.uhd.tiles.length) {
      layers.push(makeLayer(D.uhd.tiles, 1.45, UT, UT));
    }
  }
  // 区域名和郡名的位置：取开着的各类点的重心（世界坐标＝总览像素），开关变了重算
  function buildLabels() {
    var pts = [];
    onCats.forEach(function (c) { pts = pts.concat(c.list); });
    if (!pts.length) pts = CAT.safe.list;
    function group(key, name) {
      var g = {};
      pts.forEach(function (s) {
        var k = s[key], o = g[k] || (g[k] = { n: name(k), x: 0, y: 0, c: 0 });
        o.x += s.ox / 100 * W; o.y += s.oy / 100 * H; o.c++;
      });
      return Object.keys(g).map(function (k) { var o = g[k]; o.x /= o.c; o.y /= o.c; return o; })
        .sort(function (a, b) { return b.c - a.c; });
    }
    labels = { county: group('c', function (k) { return countyName[k]; }), area: group('a', function (k) { return k; }) };
  }

  function loadItem(h, cb) {
    var img = new Image();
    h.img = img; h.st = 1;
    img.onload = function () {
      if (h.img !== img) return;
      var done = function () {
        if (h.img !== img) return;
        h.st = 2; h.t0 = Date.now(); markLoaded(h.t.f);
        if (cb) cb(true);
        draw();
      };
      // 先解码再上画布，画的那一帧不卡
      if (img.decode) img.decode().then(done, done); else done();
    };
    img.onerror = function () {
      if (h.img !== img) return;
      h.img = null; h.st = 0; h.at = Date.now() + 3000;
      if (cb) cb(false);
      else {
        toast('高清图没加载出来，3 秒后自动重试');
        setTimeout(draw, 3100);
      }
    };
    img.src = MAP_DIR + h.t.f;
  }
  function unloadItem(h) {
    if (h.img) h.img.onload = h.img.onerror = null;
    h.img = null; h.st = 0;
  }

  // 视野（世界坐标），m 为外扩
  function viewRect(m) {
    var x0 = -view.x / view.s, y0 = -view.y / view.s;
    return { x0: x0 - m, y0: y0 - m, x1: x0 + vw / view.s + m, y1: y0 + vh / view.s + m };
  }
  function hit(r, t, w, h) { return !(t.x > r.x1 || t.x + w < r.x0 || t.y > r.y1 || t.y + h < r.y0); }

  // 可视范围附近的块按需加载；离开视野一屏以外、或缩回门槛以下的卸掉，手机内存撑得住
  function updateTiles() {
    var now = Date.now(), near = viewRect(60 / view.s);
    var fw = vw / view.s, fh = vh / view.s, far = { x0: near.x0 - fw, y0: near.y0 - fh, x1: near.x1 + fw, y1: near.y1 + fh };
    for (var i = 1; i < layers.length; i++) {
      var L = layers[i], lm = layerMin(i), on = view.s >= lm, keep = view.s >= lm * 0.78;
      L.items.forEach(function (h) {
        if (on && hit(near, h.t, h.w, h.h)) {
          if (!h.st && h.at <= now) loadItem(h);
        } else if (h.st && (!keep || !hit(far, h.t, h.w, h.h))) unloadItem(h);
      });
    }
  }

  var raf = 0;
  // 拖动、缩放、飞行中用普通缩放质量，停手后补画一帧高质量：高质量缩小大图很费，低端机会卡
  var touching = 0, wheelT = 0;
  function draw() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (!mapReady || mv.hidden) return;
    updateTiles();
    var now = Date.now(), fading = false, r = viewRect(0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = SEA;
    ctx.fillRect(0, 0, vw, vh);
    ctx.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * view.x, dpr * view.y);
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = touching || wheelT || flyRaf ? 'low' : 'high';
    layers.forEach(function (L, idx) {
      if (!L.fixed && view.s < layerMin(idx) * 0.78) return;
      L.items.forEach(function (h) {
        if (h.st !== 2 || !hit(r, h.t, h.w, h.h)) return;
        // 新到的块 150ms 淡入，下层一直垫着，不会露灰
        var a = L.fixed || motion.matches ? 1 : Math.min(1, (now - h.t0) / 150);
        if (a < 1) fading = true;
        ctx.globalAlpha = a;
        ctx.drawImage(h.img, h.t.x, h.t.y, h.w, h.h);
      });
    });
    ctx.globalAlpha = 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawZones();
    var vis = visiblePins();
    drawLabels(vis);   // 地名先画、挪到没图钉的空处；挪不开的就让图钉压在字上，不挡图钉
    var popping = drawPins(vis);
    placeMark();
    syncQuick();
    if (fading || popping) draw();
  }

  function toScreen(wx, wy) { return { x: view.x + wx * view.s, y: view.y + wy * view.s }; }

  // 地名：缩小时显示郡名，放大后显示区域名；按点多的优先，挤在一起的跳过。
  // 不带底，像地图上印的字：白字加深色细描边。每个名字预先描好画成一张小图，每帧只贴图，拖地图不多花力气
  var FONT = '-apple-system,"PingFang SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif';
  var LAB_PAD = 4, labSp = {}, labDpr = 0;
  function labelSprite(n, fs) {
    if (labDpr !== dpr) { labSp = {}; labDpr = dpr; }
    var key = fs + n;
    if (labSp[key]) return labSp[key];
    var c = document.createElement('canvas'), g = c.getContext('2d');
    g.font = '700 ' + fs + 'px ' + FONT;
    var tw = g.measureText(n).width, w = Math.ceil(tw) + LAB_PAD * 2, h = Math.ceil(fs) + LAB_PAD * 2;
    c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.font = '700 ' + fs + 'px ' + FONT;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 3;
    g.strokeStyle = 'rgba(10,11,30,.85)';
    g.strokeText(n, w / 2, h / 2 + 0.5);
    g.fillStyle = '#fff';
    g.fillText(n, w / 2, h / 2 + 0.5);
    return (labSp[key] = { c: c, w: w, h: h, tw: tw });
  }
  // 候选位置（以字高、字宽为单位的偏移），按离原位的远近排好：原位优先，被图钉占了就往上下左右挪
  var LAB_OFFS = [];
  [-1, 0, 1].forEach(function (dx) { for (var dy = -3; dy <= 3; dy++) LAB_OFFS.push([dx, dy]); });
  LAB_OFFS.sort(function (a, b) { return Math.hypot(a[0] * 1.5, a[1]) - Math.hypot(b[0] * 1.5, b[1]); });
  function drawLabels(vis) {
    if (!labels) buildLabels();
    var big = view.s < AREA_S, list = big ? labels.county : labels.area;
    var fs = big ? 15 : 12.5, lh = fs + 8;
    var hx = pinMode ? 10 : 5, up = pinMode ? 26 : 5, dn = pinMode ? 4 : 5;   // 图钉（或圆点）在屏幕上占的框
    var placed = [];
    var still = !touching && !wheelT && !flyRaf;   // 手停下来才重新找空处；拖动、缩放、飞行中沿用上次的位置，不每帧扫图钉
    function pinsUnder(b, cap) {
      var n = 0;
      for (var i = 0; i < vis.length; i++) {
        var p = vis[i][2];
        if (b.x0 < p.x + hx && b.x1 > p.x - hx && b.y0 < p.y + dn && b.y1 > p.y - up && ++n >= cap) break;
      }
      return n;
    }
    list.forEach(function (o) {
      var p = toScreen(o.x, o.y);
      var y0 = p.y - (big ? 0 : 30);   // 区域名抬到图钉上方
      var sp = labelSprite(o.n, fs), w = sp.tw, best = null, bn = 1e9;
      if (p.x + w / 2 + 7 < 0 || p.x - w / 2 - 7 > vw || y0 + lh < 0 || y0 - lh > vh) return;
      var fresh = still || o.pick === undefined, j0 = fresh ? 0 : o.pick, j1 = fresh ? LAB_OFFS.length : o.pick + 1;
      for (var j = j0; j < j1 && bn > 0; j++) {
        var x = p.x + LAB_OFFS[j][0] * (w / 2 + 12), y = y0 + LAB_OFFS[j][1] * lh;
        var b = { x0: x - w / 2 - 7, x1: x + w / 2 + 7, y0: y - fs / 2 - 4, y1: y + fs / 2 + 4, x: x, y: y };
        if (b.x1 < 0 || b.x0 > vw || b.y1 < 0 || b.y0 > vh || (j && fresh && (b.x0 < 0 || b.x1 > vw))) continue;   // 挪过的位置要整个在屏内，不切字
        if (placed.some(function (q) { return b.x0 < q.x1 && b.x1 > q.x0 && b.y0 < q.y1 && b.y1 > q.y0; })) continue;
        var n = fresh ? pinsUnder(b, bn) : 0;
        if (n < bn) { bn = n; best = b; best.j = j; }
      }
      if (!best) return;
      o.pick = best.j;
      placed.push(best);
      ctx.drawImage(sp.c, best.x - sp.w / 2, best.y - sp.h / 2, sp.w, sp.h);
    });
  }

  // 图钉每类预先画好一张小图，每帧只贴图；点多时改画小圆点
  var PIN_W = 22, PK = PIN_W / 28;
  var sprites = {}, spriteDpr = 0;
  var hasPath2D = typeof Path2D === 'function';
  var bodyPath = {}, silPath = {};
  function pathOf(d) {
    try { return new Path2D(d); } catch (e) { return null; }
  }
  function sprite(c, done, special) {
    if (spriteDpr !== dpr) { sprites = {}; spriteDpr = dpr; }
    var key = c.k + (done ? '|d' : '') + (special ? '|s' : '');
    if (sprites[key]) return sprites[key];
    var s = document.createElement('canvas'), k = PK * dpr;
    s.width = Math.ceil(32 * k); s.height = Math.ceil(36 * k);
    var g = s.getContext('2d');
    g.setTransform(k, 0, 0, k, 2 * k, 2 * k);
    if (!bodyPath[c.g]) bodyPath[c.g] = pathOf(c.body);
    if (!(c.k in silPath)) silPath[c.k] = pathOf(silOf(c.k));
    g.shadowColor = 'rgba(0,0,0,.45)';
    g.shadowBlur = 2 * dpr;
    g.shadowOffsetY = 1 * dpr;
    g.fillStyle = done ? '#6e6c80' : c.c;
    g.fill(bodyPath[c.g]);
    g.shadowColor = 'transparent';
    g.strokeStyle = 'rgba(12,10,30,.6)';
    g.lineWidth = 1.3;
    g.stroke(bodyPath[c.g]);
    if (special) g.save();
    g.translate(4.6, 3.6);
    g.scale(0.78, 0.78);
    g.globalAlpha = done ? 0.6 : 1;
    g.fillStyle = done ? '#fff' : c.ink;
    if (silPath[c.k]) g.fill(silPath[c.k], 'evenodd');
    if (special) {
      g.restore();
      var badge = pathOf(SPECIAL_PIN);
      g.fillStyle = '#ffd26a';
      g.strokeStyle = '#241d2e';
      g.lineWidth = 1;
      g.fill(badge);
      g.stroke(badge);
    }
    sprites[key] = s;
    return s;
  }
  // 传说动物这类只知道刷新范围的，图钉底下垫一个半透明圈；选中的那只圈加深
  function drawZones() {
    drawCats().forEach(function (c) {
      c.list.forEach(function (s) {
        if (!s.rx || !visibleIn(c, s)) return;
        var p = toScreen(s.cx / 100 * W, s.cy / 100 * H), r = s.rx / 100 * W * view.s;
        if (p.x + r < 0 || p.x - r > vw || p.y + r < 0 || p.y - r > vh) return;
        var sel = isSel(c, s);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.globalAlpha = sel ? 0.32 : 0.16;
        ctx.fillStyle = c.c;
        ctx.fill();
        ctx.globalAlpha = sel ? 1 : 0.7;
        ctx.lineWidth = sel ? 2.4 : 1.5;
        ctx.strokeStyle = c.c;
        ctx.stroke();
        ctx.globalAlpha = 1;
      });
    });
  }
  function isSel(c, s) { return st.cur && st.cur.k === c.k && st.cur.id === s.id; }
  var pinMode = true;
  // 远景用小圆点时，特殊箱和图鉴正在看的少量点仍画成图钉
  function fullPin(c, s) { return pinMode || (hasPath2D && (s.special || (inFoc(c, s) && FOC.refs.length <= DOT_MAX))); }
  function visiblePins() {
    var vis = [];
    drawCats().forEach(function (c) {
      c.list.forEach(function (s) {
        if (!visibleIn(c, s) || isSel(c, s)) return;
        var p = toScreen(s.ox / 100 * W, s.oy / 100 * H);
        if (p.x < -16 || p.x > vw + 16 || p.y < -8 || p.y > vh + 34) return;
        vis.push([c, s, p]);
      });
    });
    pinMode = hasPath2D && vis.length <= DOT_MAX;
    return vis;
  }
  // 首次开图图钉从上到下错开，整组在 200ms 内落定。
  // 只播一次，之后缩放拖动都不再播；播完画布就不再为它重画。减少动态时不播
  var POP_STAGGER = 50, POP_DUR = 150, popT0 = motion.matches ? -1 : 0;
  function popScale(e) {
    if (e <= 0) return 0.6;
    if (e >= 1) return 1;
    return e < 0.6 ? 0.6 + 0.48 * Math.sin(e / 0.6 * Math.PI / 2) : 1.08 - 0.08 * (e - 0.6) / 0.4;
  }
  function drawPins(vis) {
    var TAU = Math.PI * 2, popping = false, now = 0;
    if (motion.matches) popT0 = -1;
    if (popT0 === 0 && vis.length) popT0 = performance.now();
    if (popT0 > 0) {
      now = performance.now() - popT0;
      if (now >= POP_STAGGER + POP_DUR) popT0 = -1;
      else popping = true;
    }
    // 已拿的先画，特殊箱压在普通箱上面
    // 从图鉴跳过来的那条的点最后画、压在最上面；其余图钉压暗，一眼分得出是这条图鉴的点
    vis.sort(function (a, b) {
      return (inFoc(a[0], a[1]) ? 1 : 0) - (inFoc(b[0], b[1]) ? 1 : 0) ||
        (a[1].special ? 1 : 0) - (b[1].special ? 1 : 0) || (b[0].done[b[1].id] ? 1 : 0) - (a[0].done[a[1].id] ? 1 : 0);
    });
    vis.forEach(function (v) {
      var c = v[0], s = v[1], p = v[2], done = !!c.done[s.id], k = 1, dim = FOC && !inFoc(c, s) ? 0.3 : 1;
      ctx.globalAlpha = dim;
      if (popping) {
        var e = (now - Math.max(0, Math.min(1, p.y / vh)) * POP_STAGGER) / POP_DUR;
        k = popScale(e);
        ctx.globalAlpha = Math.max(0, Math.min(1, e * 3)) * dim;
      }
      if (fullPin(c, s)) {
        ctx.drawImage(sprite(c, done, s.special), p.x - 16 * PK * k, p.y - 32.4 * PK * k, 32 * PK * k, 36 * PK * k);   // 以针尖为支点缩放
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, (done ? 2.6 : 3.8) * k, 0, TAU);
        ctx.fillStyle = done ? '#8d8b99' : c.c; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(16,17,48,.75)'; ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
    return popping;
  }
  // 点图钉：收集手指 22px 内的候选点（按距离排序），多个重叠点弹选择列表避免误触
  var pinPickEl = $('pinPick'), pinPickOpen = false, pinPickItems = [];
  function closePinPick() {
    if (!pinPickOpen) return;
    pinPickOpen = false;
    pinPickItems = [];
    if (pinPickEl) pinPickEl.hidden = true;
  }
  function openPinPick(hits) {
    if (!pinPickEl) return;
    closePanel();
    if (st.cur) closeCard();
    pinPickItems = hits;
    $('ppList').scrollTop = 0;
    $('ppTitle').textContent = '此处重叠 ' + hits.length + ' 个点位，点选查看';
    $('ppList').innerHTML = pinPickItems.map(function (h, i) {
      var c = CAT[h.k], s = c.byId[h.id], sub = c.n + ' · ' + s.a + (s.p && s.k === 'code' ? ' · 密码 ' + s.p : '');
      return '<button type="button" class="pp-row" data-pi="' + i + '">' + pinSvg(c, 22, !!c.done[s.id], s.special) +
        '<span class="pp-tx"><b>' + esc(ptName(c, s)) + '</b><small>' + esc(sub) + '</small></span><span class="pp-ar">' + R_SVG + '</span></button>';
    }).join('');
    pinPickEl.hidden = false;
    pinPickOpen = true;
  }
  if ($('ppClose')) $('ppClose').addEventListener('click', closePinPick);
  if ($('ppList')) $('ppList').addEventListener('click', function (e) {
    var b = e.target.closest('.pp-row');
    if (!b) return;
    var h = pinPickItems[+b.getAttribute('data-pi')];
    closePinPick();
    if (h) selectPt(h.k, h.id);
  });
  function hitPins(p) {
    var hits = [], r2 = 22 * 22;
    drawCats().forEach(function (c) {
      c.list.forEach(function (s) {
        if (!visibleIn(c, s)) return;
        var dy = fullPin(c, s) ? 17.4 * PK : 0;
        var q = toScreen(s.ox / 100 * W, s.oy / 100 * H), d = Math.pow(q.x - p.x, 2) + Math.pow(q.y - dy - p.y, 2);
        if (d < r2) hits.push({ k: c.k, id: s.id, d: d, x: q.x, y: q.y - dy });
      });
    });
    hits.sort(function (a, b) { return a.d - b.d; });
    return hits;
  }
  function curPt() { return st.cur && CAT[st.cur.k] ? CAT[st.cur.k].byId[st.cur.id] : null; }
  function placeMark() {
    var s = curPt();
    if (!s || !mapReady || fixing) { mark.hidden = true; return; }
    var p = toScreen(s.ox / 100 * W, s.oy / 100 * H);
    mark.style.transform = mark.style.webkitTransform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
    mark.hidden = false;
  }
  var ARC = '<svg width="70" height="70" viewBox="0 0 70 70"><path d="M19 15a26 26 0 0 0 0 40M51 15a26 26 0 0 1 0 40" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" style="filter:drop-shadow(1px 1px var(--c-ink))"/></svg>';
  function renderMark() {
    var s = curPt();
    if (!s) return;
    var c = CAT[st.cur.k];
    mark.innerHTML = '<span class="sm-arc">' + ARC + '</span><span class="sm-pin">' + pinSvg(c, 34, !!c.done[s.id], s.special) + '</span><span class="sm-lab">' + esc(ptName(c, s)) + '</span>';
  }

  function sizeCanvas() {
    vw = mv.clientWidth; vh = mv.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  }
  function apply() { draw(); }
  function clampView() {
    // 四边都留半屏的余量，地图最边上的点也能拖到屏幕中间；卡片开着时底下再多让出卡片那块
    var sw = W * view.s, sh = H * view.s, cs = cardSpace(), mx = vw / 2, top = vh / 2, bot = cs + (vh - cs) / 2;
    view.x = sw <= vw ? (vw - sw) / 2 : Math.min(mx, Math.max(vw - sw - mx, view.x));
    view.y = Math.min(top, Math.max(vh - sh - bot, view.y));
  }
  function zoomAt(ns, cx, cy) {
    stopFly();
    ns = Math.max(view.min, Math.min(MAXS, ns));
    view.x = cx - (cx - view.x) * ns / view.s;
    view.y = cy - (cy - view.y) * ns / view.s;
    view.s = ns;
    clampView();
    apply();
  }
  function fitS() { return vw / W; }
  function fitMap() {
    sizeCanvas();
    view.min = Math.min(vw / W, vh / H);
    view.s = fitS();
    view.x = 0;
    view.y = (vh - H * view.s) / 2;
    clampView();
    apply();
  }

  // 底部卡片挡住的那块不算可视区，目标点放在卡片上方的正中
  function cardSpace() { return st.cur && !card.hidden ? card.offsetHeight + 16 : 0; }
  function centerPt() { return { x: vw / 2, y: (vh - cardSpace()) / 2 + 20 }; }
  var flyRaf = 0;
  function stopFly() { if (flyRaf) { cancelAnimationFrame(flyRaf); flyRaf = 0; } }
  function flyTo(px, py, s1) {
    stopFly();
    var c = centerPt(), cx = c.x, cy = c.y;
    s1 = Math.max(view.min, Math.min(MAXS, s1));
    var s0 = view.s, wx0 = (cx - view.x) / s0, wy0 = (cy - view.y) / s0;
    var t0 = 0;
    function step(ts) {
      if (!t0) t0 = ts;
      var k = motion.matches ? 1 : Math.min(1, (ts - t0) / 200);
      var e = 1 - Math.pow(1 - k, 3);
      var s = s0 * Math.pow(s1 / s0, e);
      view.s = s;
      view.x = cx - (wx0 + (px - wx0) * e) * s;
      view.y = cy - (wy0 + (py - wy0) * e) * s;
      clampView();
      flyRaf = k < 1 ? requestAnimationFrame(step) : 0;
      frame();
    }
    flyRaf = requestAnimationFrame(step);
  }
  // 以当前画面中心为基准缩放（带动画）
  function zoomBy(k) {
    var c = centerPt();
    flyTo((c.x - view.x) / view.s, (c.y - view.y) / view.s, view.s * k);
  }
  function focusCur() {
    var s = curPt();
    if (!s || !mapReady) return;
    flyTo(s.ox / 100 * W, s.oy / 100 * H, Math.max(view.s, FOCUS_S));
  }
  // 一键：全图 ⇄ 放大到选中的点（没选中就放大画面中心到区域一级）
  function isWide() { return view.s < fitS() * 1.6; }
  function quickZoom() {
    if (!mapReady) return;
    if (!isWide()) { flyTo(W / 2, H / 2, fitS()); return; }
    var s = curPt();
    if (s) flyTo(s.ox / 100 * W, s.oy / 100 * H, FOCUS_S);
    else zoomBy(AREA_VIEW_S / view.s);
  }
  function syncQuick() {
    var b = $('zfit'), t = isWide() ? '放大' : '全图';
    if (b.textContent !== t) { b.textContent = t; b.setAttribute('aria-label', t === '放大' ? '一键放大' : '一键看全图'); }
  }

  function loadMap() {
    if (mapReady || mapLoading) return;
    mapLoading = true;
    if (!layers) buildLayers();
    $('mapState').innerHTML = '地图加载中…';
    var parts = layers[0].items, left = parts.length, failed = false;
    parts.forEach(function (h) {
      prioritize(h.t.f);
      loadItem(h, function (ok) {
        if (failed) return;
        if (!ok) {
          failed = true; mapLoading = false;
          parts.forEach(unloadItem);
          $('mapState').innerHTML = '地图没加载出来<br><button type="button" id="mapRetry">点这里重试</button>';
          $('mapRetry').addEventListener('click', function () { parts.forEach(function (p) { p.at = 0; }); loadMap(); });
          return;
        }
        if (--left) return;
        mapReady = true; mapLoading = false;
        $('mapState').innerHTML = '';
        if (mv.hidden) { needFit = true; return; }
        fitMap();
        if (FOC && FOC.only) frameAll(pointsForRefs(FOC.refs));
        else if (st.cur) focusCur();
        else if (pendingFrame) { var pf = pendingFrame; pendingFrame = null; frameCats(pf); }
      });
    });
  }

  // ---------- 选中一个点：地图飞过去，底部出卡片 ----------
  // 翻页列表每项是 [图层, 点]：平时是这一类筛完排好的全部点，图鉴一条对多个点时可以跨图层
  function navOf(c, ignoreFoc) { return sortedOf(c, ignoreFoc).map(function (o) { return [c.k, o.id]; }); }
  function navIndex(k, id) {
    for (var i = 0; i < st.nav.length; i++) if (st.nav[i][0] === k && st.nav[i][1] === id) return i;
    return -1;
  }
  function selectPt(k, id) {
    var c = CAT[k];
    if (!c || (id != null && !c.byId[id])) return;
    // 选整层时按退出图鉴后的范围算点位，有结果才退出「正在看」。
    var wholeLayer = id == null;
    var nav = FOC && FOC.set[k + ':' + id] && FOC.refs.length > 1 ? FOC.refs.slice() : navOf(c, wholeLayer);
    if (wholeLayer) {
      if (!nav.length) { toast('当前筛选下没有' + c.n + '点位'); return; }
      clearFoc();
      id = nav[0][1];
    }
    st.nav = nav;
    st.navI = navIndex(k, id);
    show(k, id, 0);
  }
  function show(k, id, dir) {
    dropFollow();
    closePanel();
    closePinPick();
    if (fixing) exitFix();
    st.cur = { k: k, id: id };
    fixShow = null;
    var s = CAT[k].byId[id];
    if (s.img) prioritize(s.img);
    if (st.tab !== 'map') showTab('map');
    renderCard(dir);
    placeMark();
    focusCur();
  }
  function step(d) {
    var n = st.nav.length;
    if (!n || !st.cur) return;
    var i = st.navI < 0 ? (d > 0 ? 0 : n - 1) : (st.navI + d + n) % n;
    st.navI = i;
    show(st.nav[i][0], st.nav[i][1], d);
  }
  function closeCard() {
    st.cur = null;
    syncChip();
    card.hidden = true;
    mv.classList.remove('has-card');
    if (mapReady) { clampView(); draw(); }
    placeMark();
  }

  // ---------- 点位纠错：屏幕中间固定一个图钉，拖地图对准真实位置，确认后只存在玩家手机上 ----------
  var fixing = null, fixShow = null, fixUi = $('fixUi');
  function fixKey() { return st.cur.k + ':' + st.cur.id; }
  function fixOrigin(s) { return s.ox0 === undefined ? [s.ox, s.oy] : [s.ox0, s.oy0]; }
  function f2(v) { return (+v).toFixed(2); }
  function fixCode(c, s, key) {
    var f = fixes[key];
    return FIX_PREFIX + c.n + '·' + ptName(c, s) + '｜' + c.k + '#' + s.id + '｜' + f2(f[0]) + ',' + f2(f[1]) + '→' + f2(f[2]) + ',' + f2(f[3]);
  }
  function startFix() {
    var s = curPt();
    if (!s || !mapReady) return;
    var c = CAT[st.cur.k];
    fixing = { k: st.cur.k, id: st.cur.id };
    card.hidden = true;
    mv.classList.remove('has-card');
    // 底栏进出会改变画布高度，定位和读取准星都要用当前尺寸。
    $('app').classList.add('fixing');
    syncBack();
    onResize();
    $('fixPin').innerHTML = pinSvg(c, 34, false);
    fixUi.hidden = false;
    placeMark();
    flyTo(s.ox / 100 * W, s.oy / 100 * H, Math.max(view.s, FOCUS_S));
  }
  function exitFix() {
    fixing = null;
    fixUi.hidden = true;
    $('app').classList.remove('fixing');
    syncBack();
    onResize();
  }
  function cancelFix() {
    exitFix();
    renderCard(0);
    placeMark();
    focusCur();
  }
  function confirmFix() {
    var s = curPt();
    if (!s) { exitFix(); return; }
    var p = centerPt(), key = fixKey();
    var nx = Math.round((p.x - view.x) / view.s / W * 10000) / 100, ny = Math.round((p.y - view.y) / view.s / H * 10000) / 100;
    var f = fixOrigin(s).concat(nx, ny);
    var change = {};
    change[key] = f;
    onLocalProgressChanged({ fix: change }, [FIX_KEY]);
    exitFix();
    fixShow = key;
    renderCard(0);
    placeMark();
    focusCur();   // 卡片弹回来后把点挪到卡片上方
  }
  function resetFix() {
    var s = curPt(), key = fixKey();
    if (!s || s.ox0 === undefined) return;
    onLocalProgressChanged({ resetFix: key }, [FIX_KEY]);
    fixShow = null;
    renderCard(0);
    placeMark();
    focusCur();
  }
  $('fixNo').addEventListener('click', cancelFix);
  $('fixOk').addEventListener('click', confirmFix);
  $('fixTip').textContent = FIX_T.tip;
  $('fixNo').firstChild.textContent = FIX_T.cancel;
  $('fixOk').firstChild.textContent = FIX_T.ok;

  var L_SVG = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.5L5.5 8l4.5 4.5"/></svg>';
  var R_SVG = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5L10.5 8 6 12.5"/></svg>';
  // 规范里统一的返回控件用的图标（Lucide arrow-left、x），颜色跟文字走
  var BACK_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>';
  var X_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
  function stc(label, val, cls) {
    return '<span class="stc' + (cls ? ' ' + cls : '') + '"><i>' + label + '</i><b>' + val + '</b></span>';
  }
  function fmtDist(m) { return m >= 1000 ? (m / 1000).toFixed(1) + 'km' : m + 'm'; }
  function nearestNext(c, s) {
    if (!c || c.tmp || c.list.length < 2) return null;
    var best = null, bd = 1e12;
    for (var i = 0; i < c.list.length; i++) {
      var p = c.list[i];
      if (p.id === s.id || c.done[p.id] || !visibleIn(c, p)) continue;
      var d = Math.hypot((p.ox - s.ox) * 120, (p.oy - s.oy) * 170);
      if (d < bd) { bd = d; best = p; }
    }
    return best ? { pt: best, m: Math.max(10, Math.round(bd / 10) * 10) } : null;
  }
  function buildVaultMain(c, s) {
    var isDoor = c.k === 'door', main = '';
    if (s.k === 'code') {
      if (!isDoor && s.p.indexOf('/') >= 0) {
        var pool = s.p.split('/');
        main = '<div class="d-lbl">' + (s.codeConflict ? '候选密码（点码复制）' : '随机密码池（每档抽其一）') + '</div><div class="d-pool-grid">' +
          pool.map(function (cp) { return '<button type="button" class="d-pool-btn" data-cp="' + esc(cp) + '"><span>' + esc(cp) + '</span></button>'; }).join('') +
          '</div>' + (s.codeConflict ? '' : '<p class="d-pool-sub">该点位每档会从上面候选码里随机生成 1 个，依次尝试即可</p>');
      } else {
        var cls = s.p.length >= 12 ? ' is-xl' : (s.p.length >= 6 ? ' is-long' : '');
        main = '<div class="d-lbl">' + (isDoor ? '门锁 / 电脑密码' : '密码') + '</div><div class="d-vrow"><div class="d-code' + cls + '">' + esc(s.p) +
          '</div><button type="button" class="d-copy" id="bCopyCode" data-cp="' + esc(s.p) + '">复制密码</button></div>';
      }
    } else if (s.k === 'free') main = '<div class="d-lbl">开法</div><div class="d-free">不用密码，直接开</div>';
    else main = '<div class="d-lbl">开法</div><div class="d-find">暂无已知密码，黏弹炸开或暴力破坏</div>';
    return main;
  }
  function renderCard(dir) {
    var s = curPt();
    if (!s) { closeCard(); return; }
    if (fixing) return;   // 改位置时卡片收着，退出时再画
    var c = CAT[st.cur.k], isVault = c.type === 'safe' || c.k === 'door', title = ptName(c, s), main = '', clue = '', hint = '点位经多源社区交叉核对，有偏差可点「位置不对」';
    if (isVault) {
      main = buildVaultMain(c, s);
      if (s.t && !(c.type === 'safe' && s.k === 'code' && s.p.indexOf('/') >= 0 && s.t.indexOf('随机密码池') === 0)) clue = (s.k === 'code' ? '<b>线索</b>　' : '') + esc(s.t);
      hint = '图上是俯视位置，具体楼层与进法看线索';
    } else if (c.type === 'old') {
      main = '<div class="d-lbl">' + c.lbl + '</div><div class="d-how">' + esc(s.n || c.how) + '</div>';
      title = s.n ? s.a + ' ' + c.word : ptName(c, s);
      clue = (c.tip ? c.tip + (s.t ? ' ' : '') : '') + (s.t ? esc(s.t) : '');
    } else if (c.type === 'shop') {
      if (c.sk === 'gun' && s.sub) main = '<div class="d-lbl">类别</div><div class="d-how">' + esc(c.n) + ' · ' + esc(s.sub) + '</div>';
      if (c.sk === 'garage') clue = s.buy ? '能买。' : '不能买，' + esc(s.t || '') + (s.t ? '。' : '');
      else if (s.t) clue = esc(s.t);
    } else if (s.fi) {   // 钓点：能钓的鱼、饵、水域
      main = '<div class="d-lbl">能钓</div><div class="d-how">' + esc(s.fi) + '</div>';
      hint = '图钉在钓区中心，附近这片水都能钓';
    } else if (s.t) {
      clue = esc(s.t);
    }
    // 顶部精准度与刷新规则胶囊条
    var tags = '';
    if (s.sr && SR_META[s.sr]) {
      tags += '<span class="sc-pill tag-status sr-' + s.sr + '">' + esc(SR_META[s.sr].n) + '</span>';
    }
    if (!c.tmp && !s.bt) {
      if (s.v >= 2) {
        tags += '<span class="sc-pill tag-status v-hi">多源核实' + (s.sc >= 2 ? ' ×' + s.sc : '') + (s.sh ? ' · 实图' : '') + '</span>';
      } else if (s.v === 1) {
        tags += '<span class="sc-pill tag-status v-ok">已核实' + (s.sc >= 2 ? ' ×' + s.sc : '') + '</span>';
      } else {
        tags += '<span class="sc-pill tag-status v-no">单源待核</span>';
        hint = '该点目前仅单源记录，位置可能偏几十米';
      }
    }
    var vCell = '';
    if (s.bt) vCell = stc('饵', esc(s.bt), s.ub ? 'warn' : '') + stc('水域', esc(s.wa)) + (s.ub ? stc('核实', '饵未核实', 'warn') : '');
    if (s.rx) {
      if (!s.sp) vCell += stc('图钉', '圈心');
      hint = '动物会在圈里走动';
    }
    if (c.tmp) {   // 图鉴补的点：把握中、高的不写核实，低的写未核实
      vCell = s.v ? '' : stc('核实', '未核实', 'warn');
      hint = c.hint || hint;
    }
    if (s.wt) vCell += stc('位置', '在水里');
    var n = st.nav.length, idx = st.navI >= 0 ? (st.navI + 1) + ' / ' + n : '共 ' + n;
    var on = !!c.done[s.id];
    var near = nearestNext(c, s);
    var nearHtml = near ? '<button type="button" class="sc-near" id="bNear" data-nk="' + c.k + '" data-nid="' + near.pt.id + '">' +
      '<span class="sc-near-tag">顺路最近</span><span class="sc-near-tx">' + esc(ptName(c, near.pt)) + '</span>' +
      '<span class="sc-near-d num">约 ' + fmtDist(near.m) + ' →</span></button>' : '';
    var key = fixKey(), fixBox = '';
    if (fixes[key]) {
      fixBox = '<div class="sc-fix"><p class="fx-mine">' + (fixShow === key && !progressReadFailed ? FIX_T.saved : FIX_T.mine) + '</p>' +
        (fixShow === key ? '<p class="fx-lbl">' + FIX_T.code_lbl + '</p><p class="fx-code">' + esc(fixCode(c, s, key)) + '</p>' : '') +
        '<div class="fx-act">' + (fixShow === key ? '' : '<button type="button" class="sk o" id="bFixShow"><span>' + FIX_T.show + '</span></button>') +
        '<button type="button" class="sk o" id="bFixReset"><span>' + FIX_T.reset + '</span></button></div></div>';
    }
    var clueWarn = s.sr === 'rng' || s.sr === 'miss' || s.sr === 'dlc';
    card.style.setProperty('--c', c.c);
    card.classList.toggle('is-safe', isVault);
    card.innerHTML =
      '<div class="hd"><button type="button" class="sc-x" id="scClose">' + X_SVG + '<span>关闭</span></button>' + glyphSvg(c, 18) + '<b>' + esc(c.n) + '</b>' +
      (c.tmp ? '' : '<button type="button" class="sc-fixb" id="bFix">' + FIX_T.btn + '</button>') + '</div>' +
      '<div class="sc-n">' + esc(title) + '</div>' +
      (main ? '<div class="' + (isVault ? 'sc-vault' : 'sc-main') + '">' + main + '</div>' : '') +
      (isVault && s.contents ? '<p class="d-contents">' + (c.k === 'door' ? '门内奖励：' : '箱里有：') + esc(s.contents) + '</p>' : '') +
      (tags ? '<div class="sc-tags">' + tags + '</div>' : '') +
      (clue ? '<p class="d-clue' + (s.t ? ' is-box' : '') + (clueWarn ? ' is-warn' : '') + '">' + clue + '</p>' : '') +
      pointGuides(c, s) +
      ((c.tmp ? c.back : window.TJ && TJ.has(c.k, s)) ? '<button type="button" class="d-guide d-tj" id="bTj">看图鉴 ›</button>' : '') +
      nearHtml + '<div class="stats">' + stc('区域', esc(s.a)) + vCell + '</div>' + fixBox +
      '<p class="sc-hint">' + (n > 1 ? '左右滑卡片换一个 · ' : '') + hint + (c.tmp ? '' : ' · ' + c.doneWord + ' ' + doneCount(c) + ' 个') + '</p>' +
      '<div class="sc-act">' +
      '<div class="sc-nav"><button type="button" id="bPrev" aria-label="上一个">' + L_SVG + '</button>' +
      '<span class="sc-idx num">' + idx + '</span>' +
      '<button type="button" id="bNext" aria-label="下一个">' + R_SVG + '</button></div>' +
      (c.tmp ? '' : '<button type="button" class="sk p b-done' + (on ? ' on' : '') + '" id="bDone"><span>' + c.btn[on ? 1 : 0] + '</span></button>') + '</div>';
    renderMark();
    syncChip();
    card.classList.toggle('arrive', card.hidden);
    card.hidden = false;
    card.scrollTop = 0;
    mv.classList.add('has-card');
    card.classList.remove('in-l', 'in-r');
    if (dir && !motion.matches) { void card.offsetWidth; card.classList.add(dir > 0 ? 'in-r' : 'in-l'); }
    mv.style.setProperty('--card-h', card.offsetHeight + 'px');
  }

  var swiped = false;
  card.addEventListener('click', function (e) {
    if (swiped) { swiped = false; return; }
    var b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'bDone') {
      toggleDone(st.cur.k, st.cur.id);
      $('bDone').classList.add('stamped');
    } else if (b.id === 'bCopyCode' || b.classList.contains('d-pool-btn')) { var cp = b.getAttribute('data-cp'); if (cp) copyText(b, cp, '已复制密码 ' + cp); }
    else if (b.id === 'bNear') selectPt(b.getAttribute('data-nk'), +b.getAttribute('data-nid'));
    else if (b.id === 'bPrev') step(-1);
    else if (b.id === 'bNext') step(1);
    else if (b.id === 'scClose') closeCard();
    else if (b.id === 'bTj') routed(function () { if (CAT[st.cur.k].tmp) CAT[st.cur.k].back(); else TJ.open(st.cur.k, curPt()); })();
    else if (b.id === 'bFix') startFix();
    else if (b.id === 'bFixReset') resetFix();
    else if (b.id === 'bFixShow') { fixShow = fixKey(); renderCard(0); }
    else if (b.hasAttribute('data-g')) routed(openGuide)(+b.getAttribute('data-g'));
  });
  // 卡片左右滑换上一个、下一个
  (function () {
    var pid = null, x0 = 0, y0 = 0, dx = 0, drag = false;
    card.addEventListener('pointerdown', function (e) {
      if (pid !== null) return;
      pid = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; drag = false;
    });
    card.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pid) return;
      dx = e.clientX - x0;
      var dy = e.clientY - y0;
      if (!drag && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        drag = true;
        if (card.setPointerCapture) { try { card.setPointerCapture(pid); } catch (er) { /* 忽略 */ } }
      }
      if (drag) {
        card.style.transform = 'translateX(' + dx + 'px)';
        card.style.opacity = 1 - Math.min(0.5, Math.abs(dx) / 400);
      }
    });
    function end(e) {
      if (e.pointerId !== pid) return;
      pid = null;
      card.style.transform = '';
      card.style.opacity = '';
      if (drag) {
        swiped = true;
        setTimeout(function () { swiped = false; }, 350);
        if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
      }
      drag = false;
    }
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
  })();
  (function () {
    var y0 = null, x0 = 0;
    card.addEventListener('touchstart', function (e) { y0 = card.scrollTop <= 0 ? e.touches[0].clientY : null; x0 = e.touches[0].clientX; }, { passive: true });
    card.addEventListener('touchend', function (e) {
      if (y0 === null) return;
      var t = e.changedTouches[0], dy = t.clientY - y0;
      if (dy > 80 && dy > Math.abs(t.clientX - x0) * 1.5) closeCard();
      y0 = null;
    }, { passive: true });
  })();
  document.addEventListener('keydown', function (e) {
    if (st.tab !== 'map' || !st.cur) return;
    if (fixing) { if (e.key === 'Escape') cancelFix(); return; }
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Escape') closeCard();
  });

  // 地图手势：拖动、双指缩放、双击放大、点图钉
  (function () {
    var pts = {}, startDist = 0, startS = 1, moved = 0, lastTap = 0, lastTapAt = null, startMid = null, startWorld = null;
    function count() { return Object.keys(pts).length; }
    function two() { var k = Object.keys(pts); return [pts[k[0]], pts[k[1]]]; }
    function dist(a, b) { return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2)); }
    function local(e) { var r = mv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function ui(e) { return e.target.closest('.map-ui,.sel-card,.state,.rail,.gpanel,.fix-bar'); }

    mv.addEventListener('pointerdown', function (e) {
      if (!mapReady || ui(e)) return;
      closePanel();   // 点地图就收起左栏面板，跟游戏一样
      stopFly();
      pts[e.pointerId] = local(e);
      if (mv.setPointerCapture) { try { mv.setPointerCapture(e.pointerId); } catch (er) { /* 忽略 */ } }
      touching = count();
      if (count() === 1) moved = 0;
      if (count() === 2) {
        var p = two(); startDist = dist(p[0], p[1]); startS = view.s; moved = 99;
        startMid = { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 };
        startWorld = { x: (startMid.x - view.x) / view.s, y: (startMid.y - view.y) / view.s };
      }
    });
    mv.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return;
      var p = local(e), prev = pts[e.pointerId];
      pts[e.pointerId] = p;
      if (count() === 1) {
        view.x += p.x - prev.x; view.y += p.y - prev.y;
        moved += Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y);
        if (moved >= 8 && pinPickOpen) closePinPick();
        clampView(); apply();
      } else if (count() === 2) {
        if (pinPickOpen) closePinPick();
        var q = two(), d = dist(q[0], q[1]);
        if (startDist > 0) {
          var ns = Math.max(view.min, Math.min(MAXS, startS * d / startDist));
          view.s = ns;
          view.x = (q[0].x + q[1].x) / 2 - startWorld.x * ns;
          view.y = (q[0].y + q[1].y) / 2 - startWorld.y * ns;
          clampView(); apply();
        }
      }
    });
    function up(e) {
      if (!pts[e.pointerId]) return;
      var p = pts[e.pointerId];
      delete pts[e.pointerId];
      touching = count();
      if (!touching) draw();
      if (count() === 0 && moved < 8 && e.type !== 'pointercancel') {
        var hits = fixing ? [] : hitPins(p);   // 改位置时点别的图钉、点空白都不换卡，双击放大照常
        if (hits.length >= 2 && (hits[1].d <= 16 * 16 || Math.hypot(hits[1].x - hits[0].x, hits[1].y - hits[0].y) <= 18)) {
          openPinPick(hits); lastTap = 0; return;
        }
        if (hits.length) { closePinPick(); selectPt(hits[0].k, hits[0].id); lastTap = 0; return; }
        if (pinPickOpen) { closePinPick(); lastTap = 0; return; }
        var now = Date.now();
        if (now - lastTap < 300 && lastTapAt && Math.abs(p.x - lastTapAt.x) + Math.abs(p.y - lastTapAt.y) < 40) { zoomAt(view.s * 2, p.x, p.y); lastTap = 0; }
        else {   // 点空白处收起点位卡；紧跟着再点一下照样双击放大
          if (st.cur && !fixing) closeCard();
          lastTap = now; lastTapAt = p;
        }
      }
      if (count() === 1) { startDist = 0; }
    }
    mv.addEventListener('pointerup', up);
    mv.addEventListener('pointercancel', up);
    mv.addEventListener('wheel', function (e) {
      if (!mapReady || ui(e)) return;
      e.preventDefault();
      var p = local(e);
      clearTimeout(wheelT);
      wheelT = setTimeout(function () { wheelT = 0; draw(); }, 160);
      zoomAt(view.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2), p.x, p.y);
    }, { passive: false });
    $('zfit').addEventListener('click', quickZoom);
    $('zloc').addEventListener('click', function () {
      if (!mapReady) return;
      if (st.cur) focusCur();
      else flyTo(W / 2, H / 2, fitS());
    });
  })();
  mv.style.touchAction = 'none';

  // ---------- 搜索 ----------
  // 搜类别、点位名、区域，支持中文、英文、全拼、拼音首字母和错字匹配。
  var srch = $('srch'), sIn = $('sIn'), sRes = $('sRes'), sEmpty = $('sEmpty'), sList = $('sList'), sOpenNow = false, sIdx = null;
  var PY = {};
  (function () {
    [D.py, window.TJ_DATA && window.TJ_DATA.py].forEach(function (src) {
      var h = (src || ['', ''])[0], l = (src || ['', ''])[1];
      for (var i = 0; i < h.length; i++) if (!PY[h[i]]) PY[h[i]] = l[i];
    });
  })();
  var PUNCT = /[\s·・'’‘"“”.,，。:：;；!！?？\-—_/\\()（）《》【】#&+|~]+/g;
  // 全角转半角、转小写、去掉空格和标点
  function norm(t) {
    return String(t || '').replace(/[！-～]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0xfee0);
    }).toLowerCase().replace(PUNCT, '');
  }
  // 汉字换拼音首字母，字母数字照留：佩嘉西风暴 → pjxfb
  function initials(t) {
    var out = '';
    for (var i = 0; i < t.length; i++) out += PY[t[i]] || (/[a-z0-9]/.test(t[i]) ? t[i] : '');
    return out;
  }
  // 仅收录离线包文本用到的字。按音节分组，不依赖数据文件中的字符顺序。
  var syllables = {};
  'a啊阿 ai埃挨爱矮艾 an安岸按暗案 ang昂肮 ao傲奥澳獒翱 ba八叭吧坝巴把拔爸芭霸靶鲅疤 bai摆柏白百败 ban伴办半扳搬斑板版班般 bang傍帮棒磅绑膀邦 bao保包堡宝报抱暴爆胞薄豹饱鲍 bei倍北卑备悲杯碑背被贝 ben奔本笨 beng崩泵 bi匕壁币弊彼必比毕毙碧笔臂蔽避闭鼻 bian便变扁编蝙辨辫边遍鞭 biao标表飙 bie别鳖 bin宾槟滨濒 bing兵冰并病饼 bo伯勃博拨搏播波玻脖铂驳 bu不哺布捕步簿补部卜 ca擦 cai彩才材猜菜裁财踩采 can参惨残餐 cang仓舱苍藏 cao操曹槽糙草 ce侧册厕测策 ceng层曾蹭 cha叉察差插查衩茶 chai拆柴 chan产缠蟾颤铲 chang厂唱场尝常敞鲳畅 chao嘲巢抄潮炒超钞 che彻撤车 chen尘晨沉衬趁陈 cheng乘呈城成承撑橙称程诚骋 chi吃尺持池炽翅赤迟驰齿斥 chong充冲宠虫 chou丑仇抽绸臭 chu储出初厨处橱础蜍触除 chuan串传喘川穿船 chuang创幢床窗闯 chui吹垂锤 chun唇春纯醇 ci伺刺次此瓷茨词雌鹚 cong丛从聪 cou凑 cu簇粗 cuan窜 cui催崔摧翠脆 cun存寸村 cuo错 da嗒大打搭答达 dai代带待戴歹袋贷逮 dan丹但单弹担旦氮淡胆蛋诞 dang党当挡档荡铛 dao倒刀到导岛捣盗道稻 de嘚地得德的 deng凳灯登等蹬邓 di低嘀堤帝底弟抵敌滴狄笛第蒂迪递 dian典垫店点电甸癫颠 diao叼吊掉调貂钓雕鲷 die叠蝶谍爹 ding丁定盯订钉顶 diu丢 dong东动栋洞董鸫 dou斗痘逗都 du嘟堵度杜毒渡独读赌镀 duan断段短端缎 dui堆对队 dun囤敦盾顿 duo剁多夺朵躲 e俄厄垩恶扼蛾颚额鳄鹅鹗 en恩 er二儿尔而耳饵 fa伐发法筏 fan凡反帆泛犯繁翻范贩返饭 fang仿坊房放方防 fei匪啡废绯翡肥菲蜚费非飞鲱 fen份分氛粉纷芬鲼 feng丰冯凤封疯缝蜂锋风 fou否 fu付伏佛俯副复夫妇富幅府弗扶服浮福符缚肤腐腹芙蝠蝮覆负赋辅辐附馥父 gai改概盖该 gan干感敢杆柑橄甘赶 gang刚杠港缸钢 gao告搞高 ge个割各哥戈搁格歌葛铬阁隔革鸽 gei给 gen根跟 geng更梗耕 gong供公共功宫工拱攻贡 gou勾够构沟狗篝购钩 gu估古固孤故毂沽谷辜雇顾骨鼓 gua刮剐卦寡挂瓜聒 guai怪拐 guan关冠官惯灌管罐观贯馆鹳 guang光广逛 gui归柜瑰硅规诡贵轨鬼鲑龟 gun棍滚 guo国果裹过 ha哈蛤 hai嗨孩害氦海还骸 han含悍撼汉汗罕翰涵 hang航 hao号嚎好毫耗豪 he何合和喝核河盒荷褐赫颌鹤 hei黑 hen很恨痕 heng亨恒横鸻衡 hong宏红虹轰魟 hou侯候厚后喉猴 hu乎互呼壶忽户护湖狐琥瑚糊胡虎蝴鹕 hua划化华滑画花话 huai坏徊怀踝 huan唤幻换欢浣焕獾环缓鹮 huang恍晃皇簧荒黄 hui会卉喙回彗徽恢悔惠慧挥毁汇灰绘辉鮰 hun婚混魂 huo伙惑或活火祸获货霍 ji几击剂即及吉圾基己急戟技挤既机极棘济激畸疾矶祭积籍级纪继缉羁肌脊计记迹际集饥髻鸡绩 jia价佳假加嘉夹家岬架甲茄贾颊驾 jian件健兼减剑剪坚尖建捡检渐溅监简箭肩舰茧荐见鉴键间鲣 jiang僵匠奖姜将浆疆酱降 jiao交叫娇教浇焦礁绞缴胶脚蕉角跤较郊铰骄鲛轿 jie介借劫姐戒截捷接杰界结节街解阶 jin仅今劲尽巾津烬禁紧谨近进金锦斤 jing井京净境径惊敬景晶睛竞精经警镜阱静颈鲸 jiu久九就救旧究纠酒鹫 ju举俱具剧句局居巨惧拒据橘狙矩聚距锯飓 juan卷鹃 jue决崛掘爵绝觉抉 jun军君均郡 ka卡咔咖喀 kai凯开 kan坎槛看瞰砍 kang康抗 kao尻拷烤考铐靠犒 ke克刻可嗑壳客柯渴瞌科颗 ken肯 keng坑 kong孔恐控空 kou口寇扣蔻 ku哭库窟苦裤酷骷 kua垮夸跨 kuai块快 kuan宽款 kuang况框狂矿筐鵟 kui亏奎窥葵蝰馈 kun困捆 kuo廓扩括阔 la喇垃拉辣蜡 lai来癞睐莱赖 lan兰婪岚懒拦揽斓栏榄澜篮蓝览 lang廊朗榔浪狼螂 lao佬劳捞牢老酪 le乐了 lei勒类累蕾雷 leng冷棱 li丽例利力励历厉厘李栗漓犁狸猁理璃砺礼离立莉蜊里隶鲡鲤鹂黎 lian帘廉恋涟炼练联脸连链镰鲢 liang两亮凉梁椋良辆量 liao料疗瞭聊 lie列烈猎鬣 lin临林淋琳赁邻鳞 ling令凌另灵羚菱蛉铃陵零领龄岭 liu六刘榴流浏溜留 long笼隆龙 lou楼漏镂陋髅 lu侣卢履录律戮撸旅榈滤炉率绿芦虑路陆露驴鲁鲈鸬鹭鹿 luan乱卵 lue掠略 lun伦论轮 luo洛络罗落螺裸逻骡 ma吗妈犸玛码蟆马麻 mai买卖埋迈麦 man慢曼满漫蛮鳗 mang忙莽蟒盲 mao冒帽毛猫茂铆锚 me么 mei妹媒枚梅每没煤玫眉美魅 men们门 meng孟梦猛盟蒙 mi咪密猕秘米蜜觅谜迷 mian免棉绵缅面 miao妙描瞄秒藐喵 mie灭 min敏民 ming冥名命明铭鸣 mo墨抹摩摸末模沫漠磨膜莫陌魔默 mou某缪谋 mu募墓姆幕慕拇木母牧目穆 na哪娜拿纳那 nai奈奶耐 nan南男难 nang囊 nao瑙脑闹 nei内 neng能 ni你匿妮尼拟泥溺逆霓 nian年念碾鲶黏 niao鸟 nie啮孽涅 nin您 ning凝宁拧柠 niu扭牛钮 nong农浓 nu努女怒 nuan暖 nuo挪诺 o哦 ou偶欧殴鸥 pa帕怕爬 pai徘拍排派牌 pan判叛攀畔盘 pang庞旁胖螃 pao抛泡炮跑 pei佩培沛配 pen喷 peng朋棚砰碰篷膨蓬 pi僻匹啤批披琵皮脾 pian偏片篇骗 piao嫖漂票 pie瞥 pin品拼贫频 ping凭坪屏平瓶苹评 po坡泊泼珀破迫 pu圃扑普曝浦瀑葡铺 qi其启器奇妻崎弃憩戚旗期栖歧气汽漆脐起骑鲯鳍齐 qian前千掮欠浅潜牵签茜迁钱铅钳 qiang墙强抢枪 qiao乔峭巧悄撬敲桥翘锹 qie且切窃 qin亲侵琴禽 qing倾庆情擎晴清蜻请轻青鲭 qiong琼穹 qiu丘囚求犰球糗鳅 qu区去取岖曲趣驱 quan全券圈拳权泉犬 que却确缺雀 qun群裙 ran染然燃 rang壤让 rao扰绕饶 re惹热 ren人任刃壬忍认 reng仍扔 ri日 rong容绒茸荣融 rou柔肉 ru乳入如 ruan软 rui瑞锐 run润 ruo若 sa撒洒萨 sai塞赛鳃 san三伞散 sang丧桑 sao扫骚 se瑟色 sen森 seng僧 sha刹厦杀沙煞砂纱莎鲨 shai晒筛 shan善山扇擅珊衫闪鳝 shang上伤商尚赏 shao勺哨少烧稍绍 she奢射摄涉猞社舌舍蛇设麝 shei谁 shen什伸审慎深甚申神肾身鲹绅 sheng剩升圣声牲生盛省绳胜 shi世事仕似使势匙十史噬士失始实室尸市师式拾施时是氏湿狮石示蚀视誓识试诗适逝释食饰驶嗜 shou兽受售守寿手授收狩瘦首 shu书墅属数曙术束枢树梳殊熟疏竖舒输述鼠蔬 shua刷 shuai帅摔甩衰 shuan栓 shuang双爽霜 shui水睡 shun顺瞬 shuo烁硕说 si丝司四思斯死私饲 song怂悚松讼送 sou搜艘 su俗塑宿素苏诉速 suan算 sui岁碎虽遂随隧 sun孙损隼 suo所梭索缩蓑锁 ta他塌塔她它拓獭踏 tai台太态抬泰胎苔 tan叹坍坦探摊毯滩碳谈贪 tang唐堂塘汤淌糖趟躺 tao套桃涛淘萄讨逃 te特 teng腾藤 ti体剃屉惕提替梯蹄题鹈 tian天甜田 tiao挑条跳 tie贴铁帖 ting亭停厅听庭挺艇蜓霆 tong同桶痛筒统通铜 tou偷头投透骰 tu兔凸图土徒涂秃突途 tuan团 tui推腿褪退 tun吞臀豚 tuo妥托拖椭脱驼 wa哇娃挖瓦蛙 wai外 wan万丸完弯挽晚湾玩腕顽宛 wang亡往忘旺望王网 wei为伟伪位卫危味唯围委威尉尾微未桅维胃违韦 wen吻文温稳纹问闻 weng翁 wo卧我握沃涡窝 wu乌五伍务午吾坞屋巫无武毋污物舞误雾鹉勿 xi习吸喜嬉希席徙息戏昔晰汐洗溪潟熄牺犀稀系细膝蜥蠵袭西锡阋禧 xia下侠匣吓夏峡狭瑕瞎虾 xian仙先县咸掀显涎献现纤线腺藓衔闲限险陷霰鲜 xiang乡享像厢向响巷想橡相祥箱翔详象镶项香 xiao哮啸小效枭校消笑肖销鸮 xie些写协卸屑斜械榭歇胁蝎蟹谢邪鞋携 xin信心新薪辛 xing兴刑型幸形性星猩行醒 xiong兄凶熊胸雄 xiu休修嗅朽秀绣羞袖锈 xu墟序恤续胥蓄虚许需须 xuan宣悬旋炫眩选 xue削学穴血雪靴 xun寻巡循熏训讯询迅逊 ya亚压娅崖押牙蚜雅鸦鸭 yan严宴岩延掩檐沿演炎烟焰燕盐眼研艳衍言雁颜验魇 yang仰佯养央扬样氧洋羊阳 yao咬妖幺摇曜耀肴腰舀药要遥邀钥鳐鹞 ye业也叶夜液爷耶野页 yi一义以仪伊依医夷宜已异弋忆意易椅毅溢漪疑益移翼艺蜴衣议译逸遗 yin印因引瘾银阴隐音饮淫 ying婴应影樱盈硬英荧营蝇赢迎鹦鹰 yong佣勇拥永泳用涌 you优又友右尤幽悠有油游由诱邮鲉鼬 yu与予于余域宇寓屿愉欲浴淤渔狱狳玉羽育裕誉语遇郁雨预鱼鹬娱愈 yuan元原员园圆怨愿援渊源猿缘苑远院 yue悦月约越跃阅 yun云允晕运陨 za杂砸 zai再在灾载 zan暂赞 zang脏赃 zao噪早澡蚤造遭 ze则择泽责 zei贼 zen怎 zeng增赠 zha扎栅渣炸诈 zhai宅寨摘窄 zhan占展战栈湛盏站粘詹 zhang帐张掌杖涨章胀蟑账长 zhao召找招昭沼照爪罩 zhe折着者著蔗褶赭这遮 zhen珍真诊针镇阵震 zheng争帧征政整正蒸证郑 zhi之值制只址帜志执指支智枝植止殖汁治滞直知秩纸织置职肢至致芝蜘质趾掷 zhong中众忠种终重钟 zhou周咒州洲皱舟轴 zhu主住助朱柱注烛猪珠竹筑蛛逐驻 zhua抓 zhuan专砖赚转 zhuang壮妆庄撞状装 zhui坠缀追锥 zhun准 zhuo卓啄捉桌灼镯酌 zi仔兹姿子字渍紫自资 zong宗总棕纵踪 zou走奏 zu租组诅足阻 zuan钻 zui嘴最罪醉 zun尊 zuo佐作做坐左座'.split(' ').forEach(function (group) {
    var py = group.match(/^[a-z]+/)[0];
    for (var i = py.length; i < group.length; i++) syllables[group[i]] = py;
  });
  function fullPinyin(zh) {
    return zh.replace(/[一-鿿]/g, function (ch) { return syllables[ch] || ch; });
  }
  var ALIAS = [];
  Object.keys(D.alias || {}).forEach(function (k) {   // 右边可以是几个词，各换一遍
    [].concat(D.alias[k]).forEach(function (v) { ALIAS.push([norm(k), norm(v)]); });
  });
  ALIAS.sort(function (a, b) { return b[0].length - a[0].length; });

  // 攻略页和全站共用标题、别名及拼音索引，单搜攻略时无需建地图和图鉴索引。
  var gIdx = null;
  function guideIndex() {
    if (!gIdx) gIdx = GUIDES.map(function (g) {
      var zh = norm(g.t + (g.kw || []).join(''));
      return { t: 'guide', g: g, zh: zh, full: fullPinyin(zh), py: initials(zh), len: g.t.length };
    });
    return gIdx;
  }
  function buildSearch() {
    var items = [], areas = {};
    CATS.forEach(function (c) {
      items.push({ t: 'cat', c: c, zh: norm(c.n), en: norm((D.catEn || {})[c.k]), py: initials(norm(c.n)), label: c.n, len: c.n.length });
      c.list.forEach(function (s) {
        var name = ptName(c, s), zh = norm(s.n || '');
        items.push({ t: 'pt', c: c, s: s, zh: zh, en: norm(s.e), code: s.p ? norm(s.p) : '', py: initials(zh), label: name, len: name.length });
        var a = areas[s.a] || (areas[s.a] = { x: 0, y: 0, n: 0, cn: {} });
        a.x += s.ox; a.y += s.oy; a.n++;
        a.cn[s.c] = (a.cn[s.c] || 0) + 1;
      });
    });
    Object.keys(areas).forEach(function (k) {
      var a = areas[k], zh = norm(k);
      var cty = Object.keys(a.cn).sort(function (p, q) { return a.cn[q] - a.cn[p]; })[0];
      items.push({ t: 'area', a: k, ox: a.x / a.n, oy: a.y / a.n, cty: cty, zh: zh, en: norm((D.areaEn || {})[k]), py: initials(zh), label: k, len: k.length });
    });
    // 图鉴条目：图鉴给原文，这里统一归一化、算拼音首字母
    if (window.TJ) TJ.searchItems().forEach(function (o) {
      var zh = norm(o.zh || o.label);
      items.push({ t: 'tj', o: o, cat: !!o.cat, zh: zh, en: norm(o.en || ''), py: initials(zh), kw: (o.kw || []).map(norm), label: o.label, len: o.label.length });
    });
    items.forEach(function (it) { it.full = fullPinyin(it.zh); });
    items = items.concat(guideIndex());
    items.forEach(function (it, i) { it.index = i; });
    return items;
  }
  // 名字里找一段和查询词最像的，返回最少要改几个字（允许从名字任意位置开始）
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
    if (han) {   // 中文按顺序都出现、中间少了几个字也算；英文这样配太乱，不做
      var j = 0;
      for (var k = 0; k < s.length && j < q.length; k++) if (s[k] === q[j]) j++;
      if (j === q.length && s.length <= q.length * 2 + 2) return 60;
    }
    // 错字：中文三个字起容一个、六个字起容两个；英文五个字母起容一个、八个起容两个。再短的不猜，太容易乱配
    var lim = han ? (q.length >= 6 ? 2 : q.length >= 3 ? 1 : 0) : (q.length >= 8 ? 2 : q.length >= 5 ? 1 : 0);
    if (lim && nearDist(s, q) <= lim) return 45;
    return 0;
  }
  // 图鉴条目的隐藏别名（现实原型、俗称）只认整段包含，分数压在名字命中之下；跟图鉴页同一套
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
    var best = Math.max(scoreText(it.zh, q), scoreText(it.en, q), it.kw && it.kw.length ? scoreKw(it.kw, q) : 0);
    if (it.code && it.code.indexOf(q) >= 0) best = Math.max(best, it.code === q ? 100 : 92);
    if (/^[a-z]+$/.test(q) && it.py) {   // 拼音首字母只认开头和整段包含，不猜错字
      if (q.length >= 3 && it.full.indexOf(q) >= 0) best = Math.max(best, it.full === q ? 99 : 81);
      var at = it.py.indexOf(q);
      if (at === 0) best = Math.max(best, it.py.length === q.length ? 85 : 70);
      else if (at > 0 && q.length >= 2) best = Math.max(best, 55);
    }
    return best;
  }
  function runSearch(raw) {
    var q = norm(raw);
    if (!q) return null;
    if (!sIdx) sIdx = buildSearch();
    // 搜的正好是某个类别的名字：只给那一行类别，不列一长串点位
    var exact = sIdx.filter(function (it) { return (it.t === 'cat' || it.cat) && (it.zh === q || it.full === q); });
    if (exact.length) {
      var one = [[100, exact[0]]], none = [];
      return { cat: exact[0].t === 'cat' ? one : none, tj: exact[0].t === 'tj' ? one : none, area: none, guide: none, pt: none, ptAll: 0 };
    }
    var hit = searchHits(sIdx, q);
    return { cat: hit.cat.slice(0, 6), area: hit.area.slice(0, 6), guide: hit.guide.slice(0, 4), tj: hit.tj.slice(0, 20), pt: hit.pt.slice(0, 50), ptAll: hit.pt.length };
  }
  function searchHits(items, q) {
    var qs = [[q, 0]];
    ALIAS.forEach(function (a) {   // 口语叫法换成正式叫法再搜一遍，分数略低于原词
      if (a[0] && q.indexOf(a[0]) >= 0) qs.push([q.replace(a[0], a[1]), 1]);
    });
    // 两字词没有连续命中时优先找同音词，再按一个错字补候选。
    var sound = /^[一-鿿]{2}$/.test(q) && !items.some(function (it) { return it.zh.indexOf(q) >= 0; }) ? fullPinyin(q) : '';
    var hit = { cat: [], area: [], pt: [], guide: [], tj: [] };
    items.forEach(function (it) {
      var sc = 0;
      qs.forEach(function (p) { var v = scoreItem(it, p[0]); if (v) sc = Math.max(sc, v - p[1]); });
      if (sound) {
        if (it.full === sound) sc = Math.max(sc, 99);
        else if (it.full.indexOf(sound) >= 0) sc = Math.max(sc, 80);
        else if (!sc && it.zh.length >= 2 && nearDist(it.zh, q) === 1) sc = 40;
      }
      if (sc) hit[it.t].push([sc - it.len * 0.01, it]);
    });
    Object.keys(hit).forEach(function (k) { hit[k].sort(function (a, b) { return b[0] - a[0]; }); });
    return hit;
  }
  var GUIDE_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--c-warn)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3.5h10l4 4v13H5z"/><path d="M8.5 11h7M8.5 15h7"/></svg>';
  var TJ_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="var(--c-hot)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="m3.5 16 5-5 4 4 2.5-2.5 5.5 5.5"/><circle cx="15.5" cy="9" r="1.5"/></svg>';
  var AREA_SVG = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 4.2a2.8 2.8 0 1 1 0 5.6a2.8 2.8 0 0 1 0-5.6z" fill="var(--c-ok)"/></svg>';
  function sRow(it, icon, name, sub, right, category) {
    var visited = it === lastResult;
    if (visited && sub) sub += ' · 刚看过';
    var html = '<button type="button" class="s-row' + (visited ? ' visited' : '') + (category ? ' category' : '') + '" data-i="' + it.index + '"><span class="s-ic">' + icon + '</span>' +
      '<span class="s-tx"><b>' + esc(name) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
      (right ? '<span class="s-r num">' + right + '</span>' : '') + '</button>';
    return { key: it.index, html: html };
  }
  // 保留同一命中项的节点。先摘掉消失的项，再按新顺序插入，过滤掉首行时不搬动后面的行。
  function patchResults(list, rows) {
    var old = {}, keep = {};
    rows.forEach(function (r) { keep[r.key] = r.html; });
    for (var i = list.children.length - 1; i >= 0; i--) {
      var node = list.children[i];
      if (keep[node.resultKey] === node.resultHtml) old[node.resultKey] = node;
      else list.removeChild(node);
    }
    rows.forEach(function (r, i) {
      var node = old[r.key], here = list.children[i];
      if (!node) {
        if (here) here.insertAdjacentHTML('beforebegin', r.html);
        else list.insertAdjacentHTML('beforeend', r.html);
        node = list.children[i];
        node.resultKey = r.key;
        node.resultHtml = r.html;
      } else if (node !== here) list.insertBefore(node, here || null);
    });
  }
  function renderSearch() {
    var r = runSearch(sIn.value), rows = [];
    $('sX').hidden = !sIn.value;
    sEmpty.hidden = !!r;
    sList.hidden = !r;
    sRes.scrollTop = 0;
    if (!r) return;
    var groups = {
      cat: function () {
        rows.push({ key: 'cat', html: '<div class="s-h"><b>类别</b></div>' });
        r.cat.forEach(function (h) {
          var c = h[1].c;
          rows.push(sRow(h[1], pinSvg(c, 20), c.n, GROUP_BY[c.g].n + ' · ' + c.list.length + ' 个', '只看这一类', true));
        });
      },
      area: function () {
        rows.push({ key: 'area', html: '<div class="s-h"><b>区域</b></div>' });
        r.area.forEach(function (h) {
          var it = h[1];
          rows.push(sRow(it, AREA_SVG, it.a, (countyName[it.cty] || '') + ' · 地图飞过去', ''));
        });
      },
      guide: function () {
        rows.push({ key: 'guide', html: '<div class="s-h"><b>攻略</b></div>' });
        r.guide.forEach(function (h) {
          var g = h[1].g;
          rows.push(sRow(h[1], GUIDE_SVG, g.t, g.ch + ' · 看攻略', ''));
        });
      },
      tj: function () {
        rows.push({ key: 'tj', html: '<div class="s-h"><b>图鉴</b></div>' });
        r.tj.forEach(function (h) {
          var o = h[1].o;
          rows.push(sRow(h[1], TJ_SVG, o.label, o.sub || '', ''));
        });
      },
      pt: function () {
        rows.push({ key: 'pt', html: '<div class="s-h"><b>点位</b><small>' + (r.ptAll > r.pt.length ? '先列最像的 ' + r.pt.length + ' 个，共 ' : '') + r.ptAll + ' 个</small></div>' });
        r.pt.forEach(function (h) {
          var it = h[1], c = it.c;
          var rBadge = (c.type === 'safe' || c.k === 'door') && it.s.k === 'code' && it.s.p ? esc(it.s.p) : '';
          rows.push(sRow(it, pinSvg(c, 20, !!c.done[it.s.id]), it.label, (it.s.nm ? '' : it.s.a + ' · ') + c.n, rBadge));
        });
      }
    };
    // 哪一组最像就排最上面；分数一样时类别优先
    ['cat', 'area', 'guide', 'tj', 'pt'].filter(function (g) { return r[g].length; })
      .sort(function (a, b) { return Math.round(r[b][0][0]) - Math.round(r[a][0][0]); })
      .forEach(function (g) { groups[g](); });
    if (!rows.length) rows.push({ key: 'empty', html: '<p class="s-tip">没搜到，换个叫法试试<br>中文、英文、全拼、拼音首字母都能搜</p>' });
    patchResults(sList, rows);
  }

  function bindSearch(input, clear, update) {
    var timer, composing = false;
    function cancel() {
      clearTimeout(timer);
      composing = false;
    }
    function queue(e) {
      clearTimeout(timer);
      if (composing || e.isComposing) return;
      clear.hidden = !input.value;
      if (input.value) timer = setTimeout(update, 90);
      else update();
    }
    input.addEventListener('compositionstart', function () { clearTimeout(timer); composing = true; });
    input.addEventListener('compositionend', function (e) { composing = false; queue(e); });
    input.addEventListener('input', queue);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !composing && !e.isComposing && e.keyCode !== 229) input.blur();
    });
    input.parentNode.addEventListener('click', function (e) {
      if (e.target !== input && !clear.contains(e.target)) input.focus({ preventScroll: true });
    });
    clear.addEventListener('mousedown', function (e) { e.preventDefault(); });
    clear.addEventListener('click', function () {
      cancel();
      input.value = '';
      clear.hidden = true;
      update();
      input.focus({ preventScroll: true });
    });
    return cancel;
  }
  var searchY = 0, lastResult = null;
  var cancelSearchInput = bindSearch(sIn, $('sX'), function () {
    if (!sIn.value) lastResult = null;
    renderSearch();
  });
  function openSearch(resume) {
    sOpenNow = true;
    srch.hidden = false;
    $('sBack').lastChild.textContent = '返回' + PAGE_N[st.tab];
    renderSearch();
    sRes.scrollTop = searchY;
    if (resume !== true) sIn.focus({ preventScroll: true });
    dropFollow();
  }
  function closeSearch() {
    sOpenNow = false;
    searchY = sRes.scrollTop;
    sIn.blur();
    cancelSearchInput();
    srch.hidden = true;
    onResize();   // 搜索期间暂停了地图尺寸更新
  }
  $('sBack').addEventListener('click', closeSearch);
  sRes.addEventListener('click', function (e) {
    var hr = e.target.closest('[data-hr]');
    if (hr) {
      closeSearch();
      dropRoute();
      if (window.TJ) TJ.openCat('cloth', hr.getAttribute('data-hr'));
      return;
    }
    var hq = e.target.closest('[data-hq]');
    if (hq) {
      sIn.value = hq.getAttribute('data-hq');
      renderSearch();
      sIn.blur();
      return;
    }
    var b = e.target.closest('.s-row');
    if (!b) return;
    var it = sIdx[+b.getAttribute('data-i')];
    if (!it) return;
    lastResult = it;
    routed(searchGo)(it);
  });
  function searchGo(it) {
    closeSearch();
    if (it.t === 'cat') { onlyCat(it.c.k); return; }
    if (it.t === 'guide') { openGuide(it.g.no); return; }
    if (it.t === 'tj') { it.o.open(); return; }
    if (it.t === 'pt') {
      if (!st.on[it.c.k]) { st.on[it.c.k] = 1; onChanged(); }
      selectPt(it.c.k, it.s.id);
      return;
    }
    closeCard();
    showTab('map');
    if (mapReady) flyTo(it.ox / 100 * W, it.oy / 100 * H, Math.max(view.s, AREA_VIEW_S));
  }
  sRes.addEventListener('touchmove', function () { if (document.activeElement === sIn) sIn.blur(); }, { passive: true });
  $('sOpen').addEventListener('click', openSearch);

  // ---------- 切页 ----------
  var TABS = { home: 'tabHome', map: 'tabMap', tj: 'tabTj', guide: 'tabGuide' };
  // 关注提示只在首开首页出现一次：切走或开搜索后摘掉，不存本地，下次打开还会出
  function dropFollow() {
    var fo = $('follow');
    if (!fo) return;
    fo.parentNode.removeChild(fo);
  }
  function showTab(t) {
    var was = st.tab;
    if (was === 'guide') {
      if (t !== 'guide' || !gSearch) gQuery.blur();
      cancelGuideInput();
    }
    if (fixing && t !== 'map') cancelFix();   // 改到一半切走就当取消
    st.tab = t;
    if (t !== 'home') dropFollow();
    if (was === 'tj' && t !== 'tj' && window.TJ) TJ.hide();
    var app = $('app');
    app.classList.toggle('mode-home', t === 'home');
    app.classList.toggle('mode-map', t === 'map');
    app.classList.toggle('mode-tj', t === 'tj');
    app.classList.toggle('mode-guide', t === 'guide');
    Object.keys(TABS).forEach(function (k) { $(TABS[k]).classList.toggle('on', k === t); });
    $('homeView').hidden = t !== 'home';
    $('guideView').hidden = t !== 'guide';
    $('tjView').hidden = t !== 'tj';
    mv.hidden = t !== 'map';
    if (t === 'home') updateHomeStats();
    if (t === 'guide') { renderGuide(); syncBack(); }   // 底栏影响列表可滚动高度，恢复位置前先切好
    if (t === 'tj' && window.TJ) TJ.show();
    if (t !== 'map') { closePanel(); closePinPick(); }
    if (t === 'map') {
      renderChips();
      renderRail();
      if (st.cur && !card.hidden) mv.style.setProperty('--card-h', card.offsetHeight + 'px');
      if (!mapReady) loadMap();
      else if (needFit) { needFit = false; fitMap(); if (st.cur) focusCur(); else if (pendingFrame) { var pf = pendingFrame; pendingFrame = null; frameCats(pf); } }
      else { sizeCanvas(); clampView(); frame(); }
    }
  }
  // 自己点底栏切页算重新开始，来路清空
  $('tabHome').addEventListener('click', function () { dropRoute(); if (st.tab === 'home') $('homeView').scrollTop = 0; else showTab('home'); });
  $('tabMap').addEventListener('click', function () { dropRoute(); showTab('map'); });
  // 再点一次已选中的图鉴格回到图鉴列表顶层，跟攻略格一样
  $('tabTj').addEventListener('click', function () { dropRoute(); if (st.tab === 'tj' && window.TJ) TJ.home(); else showTab('tj'); });
  $('tabGuide').addEventListener('click', function () { dropRoute(); openGuide(null); });
  function onResize() {
    if (st.tab === 'guide') syncGuideTop();
    if (!mapReady || st.tab !== 'map' || sOpenNow) return;   // 搜索层开着时键盘起落不动地图
    sizeCanvas(); view.min = Math.min(vw / W, vh / H); view.s = Math.max(view.s, view.min); clampView(); frame();
  }
  window.addEventListener('resize', onResize);

  // ---------- 给图鉴用的入口（地图图鉴合包接口约定） ----------
  function ensureOn(k) { if (!st.on[k]) { st.on[k] = 1; onChanged(); } }
  function pointsForRefs(refs) {
    return refs.map(function (r) { return CAT[r[0]].byId[r[1]]; });
  }
  // 一条图鉴对多个点（同一辆车好几个刷车点，可能跨图层）：全部点亮，第一个出卡，翻页只在这几个点之间翻，镜头框住全部
  function showMany(refs, n, only) {
    clearFoc();
    refs = refs.filter(function (r) { return CAT[r[0]] && CAT[r[0]].byId[r[1]]; });
    if (!refs.length) return;
    if (n) setFoc(n, refs, only);
    refs.forEach(function (r) { ensureOn(r[0]); });
    var k = refs[0][0];
    if (refs.length === 1) { selectPt(k, refs[0][1]); return; }
    st.nav = refs.map(function (r) { return [r[0], r[1]]; });
    st.navI = 0;
    dropFollow();
    if (fixing) exitFix();
    fixShow = null;
    st.cur = { k: k, id: refs[0][1] };
    if (st.tab !== 'map') showTab('map');
    renderCard(0);
    placeMark();
    frameAll(pointsForRefs(refs));
  }
  // 镜头框住这几个点（带圈的连圈一起框）
  function frameAll(pts) {
    if (!mapReady) return;   // 地图还在加载：加载完会对准第一个点
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach(function (s) {
      var x = s.ox / 100 * W, y = s.oy / 100 * H, r = s.rx ? s.rx / 100 * W : 0;
      x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r);
    });
    var pad = 80, sc = Math.min((vw - pad) / Math.max(x1 - x0, 1), (vh - cardSpace() - pad) / Math.max(y1 - y0, 1));
    flyTo((x0 + x1) / 2, (y0 + y1) / 2, Math.min(sc, FOCUS_S));
  }

  // ---------- 图鉴临时图层：图鉴里不在地图数据里的点（车的刷车点、枪的拾取点、动物的出没区域） ----------
  // 只登记在 CAT 里给卡片和翻页用，不进类别清单、不进存储；跟着下面的「正在看」一起清
  var TMP = null;
  var TMP_KIND = { car: ['car', 'veh'], gun: ['gun', 'wpn'], ani: ['legend', CAT.legend ? CAT.legend.g : 'col'] };
  function drawCats() { return TMP ? onCats.concat([TMP]) : onCats; }
  function clearTmp() {
    if (!TMP) return;
    if (st.cur && st.cur.k === TMP.k) closeCard();
    delete CAT[TMP.k];
    TMP = null;
    if (mapReady) draw();
  }
  // spec：{ kind: car|gun|ani, n: 条目名, lbl: 卡片顶上的类别名, hint, v: 把握不低,
  //         pts: [[横, 纵, 区域名, 在水里], …]（总览图百分比）, zones: [[区域名, 圈心横, 圈心纵, 半径], …], back: 回图鉴 }
  // 有 pts 就画点，没有才画区域圈
  function showSpots(spec) {
    var kd = TMP_KIND[spec.kind];
    if (!kd) return;
    clearFoc();
    if (st.cur) closeCard();
    var k = 'tj_' + spec.kind, G = GROUP_BY[kd[1]];
    SIL[k] = SIL[kd[0]];
    var list = (spec.pts && spec.pts.length ? spec.pts.map(function (p, i) {
      return { id: i, ox: p[0], oy: p[1], a: p[2], wt: p[3] ? 1 : 0 };
    }) : (spec.zones || []).map(function (z, i) {
      return { id: i, ox: z[1], oy: z[2], a: z[0], cx: z[1], cy: z[2], rx: z[3], sp: 1 };
    }));
    if (!list.length) return;
    if (fixing) exitFix();
    fixShow = null;
    var byId = {};
    list.forEach(function (s) {
      s.n = spec.n; s.v = spec.v ? 1 : 0;
      if (spec.sr) s.sr = spec.sr;
      if (spec.tip) s.t = spec.tip;
      byId[s.id] = s;
    });
    TMP = { k: k, tmp: true, n: spec.lbl, g: G.g, c: G.c, body: G.body || PIN_BODY, ink: G.ink || '#fff',
      list: list, byId: byId, done: {}, btn: ['', ''], doneWord: '', hint: spec.hint, back: spec.back };
    CAT[k] = TMP;
    st.nav = list.map(function (s) { return [k, s.id]; });
    setFoc(spec.n, st.nav.slice());
    st.navI = 0;
    dropFollow();
    closePanel();
    st.cur = { k: k, id: 0 };
    if (st.tab !== 'map') showTab('map');
    renderCard(0);
    placeMark();
    frameAll(list);
    draw();
  }
  // ---------- 正在看：从图鉴跳过来的那条，点一直亮着、其余压暗；关卡片不清，点顶上小条的 ✕、再跳一条、按返回回图鉴才清 ----------
  var FOC = null, focBar = $('focBar');
  function inFoc(c, s) { return !!(FOC && FOC.set[c.k + ':' + s.id]); }
  function setFoc(n, refs, only) {
    FOC = { refs: refs, set: {}, only: only };
    refs.forEach(function (r) { FOC.set[r[0] + ':' + r[1]] = 1; });
    focBar.querySelector('b').textContent = n;
    focBar.hidden = false;
  }
  function clearFoc() {
    if (!FOC) return;
    FOC = null;
    focBar.hidden = true;
    clearTmp();
    if (mapReady) draw();
  }
  $('focX').addEventListener('click', clearFoc);
  // ---------- 来路：地图、图鉴、攻略之间每跳一次记一层，返回退一层回到原来的画面（镜头、选中的点和卡片、详情、滚动位置） ----------
  // 跨页跳转和攻略内逐层打开都走 routed；点底栏切页清空。返回按钮、系统返回都走 routeBack
  var ROUTE = [], navBack = $('navBack'), PAGE_N = { home: '首页', map: '地图', tj: '图鉴', guide: '攻略' };
  function routeLabel(s) {
    if (s.search || (s.g && s.g.search)) return '搜索';
    if (s.plat) return '白金清单';
    return PAGE_N[s.tab];
  }
  function snapPage() {
    var s = { tab: st.tab, search: sOpenNow };
    if (st.tab === 'home') {
      s.hy = $('homeView').scrollTop;
    } else if (st.tab === 'map') {
      s.v = { x: view.x, y: view.y, s: view.s };
      s.cur = st.cur && !card.hidden ? { k: st.cur.k, id: st.cur.id } : null;
      if (s.cur) s.cardY = card.scrollTop;
      s.nav = st.nav; s.navI = st.navI;
      s.foc = FOC; s.focN = focBar.querySelector('b').textContent; s.tmp = TMP;
    } else if (st.tab === 'tj') s.tj = window.TJ && TJ.snap ? TJ.snap() : null;
    else s.g = { open: gOpen, zone: gZone, search: gSearch, y: guideView.scrollTop,
      expanded: !!$('guideBody').querySelector('#gMore[aria-expanded="true"]') };
    if (platOpen) s.plat = { mode: platMode, y: $('plBody').scrollTop };
    return s;
  }
  function routed(fn) {
    return function () {
      var s = snapPage(), r = fn.apply(this, arguments);
      var guideChanged = s.g && (s.g.open !== gOpen || s.g.zone !== gZone || s.g.search !== gSearch);
      if (s.search || st.tab !== s.tab || guideChanged || (s.plat && !platOpen)) { ROUTE.push(s); syncBack(); }
      return r;
    };
  }
  function dropRoute() { ROUTE.length = 0; syncBack(); }
  function restoreMap(s) {
    stopFly();
    clearFoc();
    if (s.tmp) { TMP = s.tmp; CAT[TMP.k] = TMP; }
    if (s.foc) setFoc(s.focN, s.foc.refs, s.foc.only);
    st.nav = s.nav; st.navI = s.navI;
    if (s.cur && CAT[s.cur.k] && CAT[s.cur.k].byId[s.cur.id]) {
      st.cur = s.cur; renderCard(0);
    } else closeCard();
    placeMark();
    if (mapReady) { view.s = s.v.s; view.x = s.v.x; view.y = s.v.y; clampView(); frame(); }
  }
  function routeBack() {
    var s = ROUTE.pop();
    if (!s) return;
    if (st.tab === 'map') clearFoc();   // 离开地图回别处：正在看和临时点一起清（回的要是地图，下面按记下的重画）
    if (s.tab === 'home') { showTab('home'); $('homeView').scrollTop = s.hy || 0; }
    else if (s.tab === 'map') { showTab('map'); restoreMap(s); }
    else if (s.tab === 'tj') { showTab('tj'); if (window.TJ && TJ.restore) TJ.restore(s.tj); }
    else openGuide(s.g.open, s.g.zone, s.g.y, s.g.search, s.g.expanded);
    if (s.search) openSearch(true);
    if (s.plat) {
      openPlat(s.plat.mode);
      $('plBody').scrollTop = s.plat.y || 0;
    }
    syncBack();
    // 返回栏决定点位卡可用高度，先恢复底栏再定位到刚才打开的攻略。
    if (s.cur) card.scrollTop = s.cardY;
  }
  // 跨页返回占用底部导航的位置，纠错和选点等临时层优先。
  function syncBack() {
    var top = ROUTE[ROUTE.length - 1];
    var inGuideDet = st.tab === 'guide' && gOpen != null;
    var inTjDet = st.tab === 'tj' && window.TJ && TJ.canBack();
    $('app').classList.toggle('detail', !!(inGuideDet || inTjDet));
    if (inGuideDet) {
      var gb = $('gBack');
      if (gb) gb.lastChild.textContent = top ? ('返回' + routeLabel(top)) : '全部攻略';
    }
    if (window.TJ && TJ.syncBack) TJ.syncBack();
    var showFloat = !!top && ((st.tab === 'map' && !fixing && !panelG && !pinPickOpen) ||
      (st.tab === 'tj' && !inTjDet));
    $('app').classList.toggle('routed', showFloat);
    navBack.parentNode.hidden = !showFloat;
    if (!showFloat) return;
    navBack.lastChild.textContent = '返回' + routeLabel(top);
  }
  navBack.addEventListener('click', routeBack);
  window.GTA_MAP = {
    show: routed(function (k, id, n) { showMany([[k, id]], n); }),   // n：图鉴条目名，给了才挂「正在看」
    showMany: routed(showMany),
    showSpots: routed(showSpots),         // 图鉴里不在地图数据里的点：临时画出来，跟「正在看」一起清
    tab: showTab,                 // 图鉴切底栏用，选中和镜头保持不动
    storage: function () { return getMiniToolForClient(STORAGE_MIN, STORAGE_METHODS); },         // 返回 Promise
    isDone: function (k, id) { return !!(CAT[k] && CAT[k].done[id]); },
    hasRoute: function () { return ROUTE.length > 0; },
    backLabel: function () { return ROUTE.length ? ('返回' + routeLabel(ROUTE[ROUTE.length - 1])) : ''; },
    back: routeBack
  };

  // ---------- 系统返回手势：先收搜索、面板、改位置这些临时层，再按来路退一页，来路空了才在当前页里退一层 ----------
  // 有能退的（临时层、来路、点位卡、攻略正文、图鉴详情和大图）时压一条历史记录；
  // 系统返回触发 popstate 就退最上面一层。层全退完把这条记录收回，再按返回交给容器
  var histOn = false, histSkip = 0;
  function topLayer() {
    if (st.tab === 'guide' && $('gLevels')) return function () { $('gLevels').remove(); };
    if (!$('lists').hidden) return closeLists;
    if (sOpenNow) return closeSearch;
    if (platOpen) return closePlat;
    if (st.tab === 'map' && pinPickOpen) return closePinPick;
    if (st.tab === 'map' && panelG) return closePanel;
    if (st.tab === 'map' && fixing) return cancelFix;
    if (ROUTE.length) return routeBack;
    if (st.tab === 'map') {
      if (st.cur && !card.hidden) return closeCard;
      if (FOC) return function () { clearFoc(); showTab('tj'); };
    }
    if (st.tab === 'tj' && window.TJ && TJ.canBack()) return TJ.back;
    return null;
  }
  function syncHist() {
    if (!window.history || !history.pushState) return;
    var has = !!topLayer();
    if (has && !histOn) {
      try { history.pushState({ gta: 1 }, ''); histOn = true; } catch (e) { histOn = false; }
    } else if (!has && histOn) {
      histOn = false;
      histSkip++;
      history.back();
    }
  }
  window.addEventListener('popstate', function () {
    if (histSkip) { histSkip--; syncHist(); return; }   // 自己收回记录引起的，不退层
    histOn = false;
    var back = topLayer();
    if (back) back();
    syncBack();
    syncHist();
  });
  // 层的开关都由点击、抬手、按键引起：这些事件处理完后对一次账
  ['click', 'pointerup', 'touchend', 'keyup'].forEach(function (ev) {
    document.addEventListener(ev, function () { setTimeout(function () { syncHist(); syncBack(); }, 0); }, true);
  });

  // ---------- 100% 白金进度清单（35 项官方指标）+ 进度码备份/恢复 ----------
  var PLAT_SECS = [
    {
      t: '主线、支线与活动（11 项）', items: [
        { id: 'story_main', n: '主线故事任务全通', req: '91 关主线', t: 91 },
        { id: 'story_opt', n: '可选任务与陌生人事件', req: '100 项', t: 100 },
        { id: 'heist_vault', n: '银行大金库劫案', req: '8 次', t: 8 },
        { id: 'gang_39', n: '帮派作业点全清', req: '39 / 39 处（地图联动）', cats: ['gang'], t: 39 },
        { id: 'bank_22', n: '银行差事全清', req: '22 / 22 处（地图联动）', cats: ['bank'], t: 22 },
        { id: 'loan_7', n: '发薪日贷款全清', req: '7 / 7 处（地图联动）', cats: ['loan'], t: 7 },
        { id: 'smash_34', n: '打砸抢店面', req: '34 / 35 处（地图联动）', cats: ['smash'], t: 34 },
        { id: 'holdup_50', n: '便利店街头抢劫', req: '50 家', t: 50 },
        { id: 'race_30', n: '赢下独特竞速赛事', req: '30 / 40 场（地图联动）', cats: ['race'], t: 30 },
        { id: 'race_chal', n: '竞速挑战金牌', req: '10 / 13 枚', go: 'race', raceName: / (?:Trial|Stunt Run)$/, t: 10 },
        { id: 'range_42', n: '武装国度靶场全金牌', req: '42 / 42 关', go: 'shop_gun', t: 42 }
      ]
    },
    {
      t: '销赃收益、挑战与小游戏（9 项）', items: [
        { id: 'fence_goods', n: '销赃违禁品达标', req: '累计 $100,000', go: 'fence' },
        { id: 'fence_jewel', n: '销赃珠宝达标', req: '累计 $100,000', go: 'fence' },
        { id: 'fence_bills', n: '销赃标记钞票达标', req: '累计 $250,000', go: 'fence' },
        { id: 'fence_cars', n: '销赃载具达标', req: '累计 $200,000', go: 'randy' },
        { id: 'chal_70', n: '游戏内挑战完成', req: '70 / 80 项', t: 70 },
        { id: 'arcade_4', n: '游玩 4 款不同街机小游戏', req: '4 / 4 款', go: 'minigame', pointName: /^街机(?:机台)?(?: · |$)/, t: 4 },
        { id: 'pool_5', n: '台球击败 5 名对手', req: '5 / 7 人', go: 'minigame', pointName: /^台球桌(?: · |$)/, t: 5 },
        { id: 'golf_2', n: '游玩 2 处迷你高尔夫', req: '2 / 2 处', go: 'minigame', pointName: /^迷你高尔夫 · /, t: 2 },
        { id: 'brett_15', n: '布雷特狩猎清单', req: '15 项（含传说动物）', go: 'legend', t: 15 }
      ]
    },
    {
      t: '全图探索、收集与图鉴（15 项）', items: [
        { id: 'card_15', n: '收藏卡集齐 15 套', req: '15 / 18 套（按套自动联动）', mode: 'cardSets', go: 'card', t: 15 },
        { id: 'flamingo_100', n: '粉色火烈鸟', req: '100 / 125 处（地图联动）', cats: ['flamingo'], t: 100 },
        { id: 'kenton_5', n: '肯顿的宝藏沉船遗物', req: '5 / 7 套（约 30/41 件联动）', cats: ['kenton'], t: 30 },
        { id: 'uw_33', n: '水下发现全清', req: '33 / 33 处（地图联动）', cats: ['uw'], t: 33 },
        { id: 'drone_42', n: '无人机计时赛全清', req: '42 / 42 关（地图联动）', cats: ['drone'], t: 42 },
        { id: 'hoop_90', n: '街头篮球框投进', req: '90 / 100 处（地图联动）', cats: ['hoop'], t: 90 },
        { id: 'stunt_300', n: '各类特技累计完成', req: '300 / 397（飞车/穿桥/侧飞/跳伞）', cats: ['stunt', 'bridge', 'knife', 'chute'], t: 300 },
        { id: 'waink_100', n: 'AI 爽窥扫描发现', req: '100 / 108（地标/雕塑/奇闻/涂鸦/广告）', cats: ['landmark', 'sculpt', 'curio', 'noflush', 'board'], t: 100 },
        { id: 'med_15', n: '冥想点完成', req: '15 / 18 处（地图联动）', cats: ['med'], t: 15 },
        { id: 'read_30', n: '杂志与书籍交换', req: '30 / 34 份（地图联动）', cats: ['mag', 'book'], t: 30 },
        { id: 'song_2', n: '隐藏歌曲收集', req: '2 / 2 首（地图联动）', cats: ['song'], t: 2 },
        { id: 'scan_car_200', n: '手机扫描载具图鉴', req: '200 / 277 辆', go: 'car', t: 200 },
        { id: 'std_wpn_50', n: '拥有标准武器', req: '50 把', go: 'shop_gun', t: 50 },
        { id: 'ani_100', n: '研究野生动物（望远镜可扫）', req: '100 / 255 种', t: 100 },
        { id: 'looks_50', n: '已发现造型穿搭与腕表', req: '衣柜/豪华腕表达标', go: 'watch' }
      ]
    }
  ];
  var platOpen = false, platMode = 'list', platById = {};
  PLAT_SECS.forEach(function (sec) {
    sec.items.forEach(function (it) { platById[it.id] = it; });
  });
  function countDoneCardSets() {
    if (!CAT.card) return 0;
    var tot = {}, got = {}, done = 0;
    CAT.card.list.forEach(function (s) {
      tot[s.cs] = (tot[s.cs] || 0) + 1;
      if (CAT.card.done[s.id]) got[s.cs] = (got[s.cs] || 0) + 1;
    });
    Object.keys(tot).forEach(function (k) { if (got[k] && got[k] >= tot[k]) done++; });
    return done;
  }
  function platItemState(it) {
    var cur = 0, linked = false;
    if (it.mode === 'cardSets') { cur = countDoneCardSets(); linked = true; }
    else if (it.cats) {
      it.cats.forEach(function (k) { if (CAT[k]) cur += doneCount(CAT[k]); });
      linked = true;
    }
    var autoDone = linked && it.t ? cur >= it.t : false;
    var done = !!platDone[it.id] || autoDone;
    var badge = linked && it.t ? (cur + '/' + it.t) : (done ? '已达标' : '待勾');
    return { done: done, cur: cur, linked: linked, badge: badge };
  }
  function platSummary() {
    var doneN = 0, totalN = 0;
    PLAT_SECS.forEach(function (sec) {
      sec.items.forEach(function (it) { totalN++; if (platItemState(it).done) doneN++; });
    });
    return { doneN: doneN, totalN: totalN };
  }
  function buildProgressPayload(includeT) {
    var m = {};
    CATS.forEach(function (c) {
      var ids = Object.keys(c.done).map(Number);
      if (ids.length) m[c.k] = ids;
    });
    var payload = { v: 1, m: m, p: Object.assign({}, platDone), f: Object.assign({}, fixes) };
    if (guideLevel) payload.level = guideLevel;
    if (includeT) payload.t = localT;
    return payload;
  }
  function exportBackupCode() {
    var json = JSON.stringify(buildProgressPayload(false));
    return SAVE_PREFIX + btoa(unescape(encodeURIComponent(json)));
  }
  function clearFix(key) {
    var c = CAT[key.split(':')[0]], s = c && c.byId[+key.split(':')[1]];
    if (s && s.ox0 !== undefined) { s.ox = s.ox0; s.oy = s.oy0; delete s.ox0; delete s.oy0; }
    delete fixes[key];
  }
  // 旧点已从 byId 移除，先按迁移表合并勾选和纠错，再校验当前点位。
  function migratePointIds(d) {
    var m = d.m || {}, moved = {};
    (D.idMoves || []).forEach(function (row) {
      var from = row[0], id = row[1], to = row[2], target = row[3];
      var ids = m[from], before = from + ':' + id, after = to + ':' + target;
      if (Array.isArray(ids) && ids.indexOf(id) !== -1) {
        m[from] = ids.filter(function (n) { return n !== id; });
        if (!Array.isArray(m[to])) m[to] = [];
        if (m[to].indexOf(target) === -1) m[to].push(target);
        moved[CAT[from].store] = moved[CAT[to].store] = true;
      }
      var fix = d.f && d.f[before];
      if (Array.isArray(fix)) {
        // 合并点的底图坐标可能有偏差，保留玩家指定的绝对位置。目标已有纠错时以目标为准。
        if (!d.f[after]) d.f[after] = fixOrigin(CAT[to].byId[target]).concat(fix.slice(2));
        delete d.f[before];
        moved[FIX_KEY] = true;
      }
      // 云端恢复中断时，待重放的取消勾选和恢复原位也要指向新点。
      (d.restoreEdits || []).forEach(function (edit) {
        if (edit.category === from && edit.id === id) { edit.category = to; edit.id = target; }
        if (edit.resetFix === before) edit.resetFix = after;
      });
    });
    return Object.keys(moved);
  }
  // 手动导入只记录实际接受的点位、白金和纠错，恢复重放不保留原存档码。
  function applyProgressPayload(d, replaceMode, imported) {
    var movedKeys = migratePointIds(d);
    if (replaceMode) {
      CATS.forEach(function (c) { c.done = {}; });
      platDone = {};
      Object.keys(fixes).forEach(clearFix);
    }
    // 旧码不含章节。合并云档时优先保留本机选择，手动导入以码中的选择为准。
    if (Number.isInteger(d.level) && d.level >= 1 && d.level <= 6) {
      if (replaceMode || imported || !guideLevel) guideLevel = d.level;
      if (imported) imported.level = d.level;
    }
    var restored = 0;
    Object.keys(d.m || {}).forEach(function (k) {
      var c = CAT[k];
      if (!c || !Array.isArray(d.m[k])) return;
      var ids = d.m[k].filter(function (id) { return c.byId[id]; });
      ids.forEach(function (id) { c.done[id] = 1; });
      restored += ids.length;
      if (imported && ids.length) {
        if (!imported.m) imported.m = {};
        imported.m[k] = ids;
      }
    });
    if (d.p && typeof d.p === 'object') {
      Object.keys(d.p).forEach(function (k) {
        if (!d.p[k]) return;
        platDone[k] = 1;
        if (imported) {
          if (!imported.p) imported.p = {};
          imported.p[k] = 1;
        }
      });
    }
    if (d.f && typeof d.f === 'object') {
      Object.keys(d.f).forEach(function (key) {
        var f = d.f[key], c = CAT[key.split(':')[0]], s = c && c.byId[+key.split(':')[1]];
        if (!s || !Array.isArray(f) || f.length < 4) return;
        var origin = fixOrigin(s);
        if (Math.abs(origin[0] - f[0]) > 0.005 || Math.abs(origin[1] - f[1]) > 0.005) return;
        s.ox0 = origin[0]; s.oy0 = origin[1]; s.ox = f[2]; s.oy = f[3];
        fixes[key] = origin.concat(f[2], f[3]);
        if (imported) {
          if (!imported.f) imported.f = {};
          imported.f[key] = fixes[key];
        }
      });
    }
    return { restored: restored, movedKeys: movedKeys };
  }
  function refreshProgress() {
    labels = null;
    updateHomeStats();
    if (mapReady) draw();
    if (st.cur && !card.hidden) renderCard(0);
    if (platOpen) renderPlat();
    if (st.tab === 'guide' && !gSearch && !gOpen) renderGuide();
    if (!$('lists').hidden) renderLists();
  }
  function importBackupCode(raw, replaceMode) {
    var s = String(raw || '').trim().replace(LEGACY_SAVE_RE, '');
    if (!s) { toast('请先粘贴存档码'); return false; }
    var d;
    try { d = JSON.parse(decodeURIComponent(escape(atob(s)))); } catch (e) { toast('存档码格式不对，请完整复制后再试'); return false; }
    if (!d || d.v !== 1 || typeof d.m !== 'object') { toast('不是有效的进度存档码'); return false; }
    onLocalProgressChanged({ replace: replaceMode }, progressKeys, d);
    refreshProgress();
    return true;
  }
  function renderPlatList() {
    var sm = platSummary(), pct = sm.totalN ? Math.round(sm.doneN / sm.totalN * 100) : 0;
    var html = '<div class="pl-sum"><div class="pl-sum-top"><b class="num">' + sm.doneN + ' / ' + sm.totalN + ' 项达标</b><span class="num">' + pct + '%</span></div>' +
      '<div class="pl-sum-bar"><i style="width:' + pct + '%"></i></div>' +
      '<p>对应游戏「统计 → 100% 完成度」全部 35 项硬指标。白金无必错过奖杯，地图上勾过的收集会自动同步到清单，也可点击左侧方框手动标完。</p></div>';
    PLAT_SECS.forEach(function (sec) {
      html += '<div class="pl-sec">' + esc(sec.t) + '</div><div class="pl-card">';
      sec.items.forEach(function (it) {
        var stt = platItemState(it), goK = it.go || (it.cats ? it.cats[0] : '');
        html += '<div class="pl-it' + (stt.done ? ' done' : '') + '">' +
          '<button type="button" class="pl-chk" data-pl-chk="' + it.id + '" aria-label="切换完成" aria-pressed="' + stt.done + '">' + (stt.done ? CHECK_SVG : '') + '</button>' +
          '<div class="pl-mid"><b>' + esc(it.n) + '</b><small>' + esc(it.req) + '</small></div>' +
          '<span class="pl-tag num">' + esc(stt.badge) + '</span>' +
          (goK && CAT[goK] ? '<button type="button" class="pl-go" data-pl-go="' + it.id + '">去地图</button>' : '') +
        '</div>';
      });
      html += '</div>';
    });
    return html;
  }
  function cloudStatusText() {
    if (!cloudTool) return '';
    return cloudSyncedT > 0 ? ('上次同步 ' + fmtHM(cloudSyncedT)) : '等待首次同步';
  }
  function renderCloudBanner() {
    var status = cloudStatusText();
    if (!status) return '';
    return '<div class="pl-cloud" id="plCloud"><b>云存档已开：换手机登同一个号，进度自动回来</b><small id="plCloudTime">' + esc(status) + '</small></div>';
  }
  function updateCloudUi() {
    if (!platOpen || platMode !== 'backup') return;
    var box = $('plCloud');
    var status = cloudStatusText();
    if (!status) {
      if (box && box.parentNode) box.parentNode.removeChild(box);
      return;
    }
    if (box) {
      var tm = $('plCloudTime');
      if (tm) tm.textContent = status;
    } else {
      renderPlat();
    }
  }
  function renderPlatBackup() {
    var code = exportBackupCode();
    return renderCloudBanner() + '<div class="pl-bk"><h4>导出我的进度存档码</h4>' +
      '<p>换手机、清理缓存、或者在网页版和小红书小工具之间同步进度时，复制下面这段存档码存到备忘录即可。</p>' +
      '<textarea class="pl-ta" id="plOut" readonly>' + esc(code) + '</textarea>' +
      '<div class="pl-bact"><button type="button" class="sk p" id="plCopy"><span>一键复制存档码</span></button></div></div>' +
      '<div class="pl-bk"><h4>导入进度存档码</h4>' +
      '<p>粘贴之前保存的「' + SAVE_PREFIX + '...」代码（旧版存档码同样支持）。点「合并导入」会保留本机已有勾选并叠加新进度。</p>' +
      '<textarea class="pl-ta" id="plIn" placeholder="把 ' + SAVE_PREFIX + '... 粘贴到这里"></textarea>' +
      '<div class="pl-bact"><button type="button" class="sk o" id="plReplace"><span>覆盖本机</span></button><button type="button" class="sk p" id="plMerge"><span>合并导入</span></button></div></div>';
  }
  function renderPlat() {
    var sw = $('plSw');
    if (sw) {
      sw.textContent = platMode === 'list' ? '备份 / 恢复' : '看 35 项清单';
      sw.classList.toggle('on', platMode === 'backup');
    }
    $('plBody').innerHTML = platMode === 'list' ? renderPlatList() : renderPlatBackup();
  }
  function openPlat(mode) {
    platMode = mode || 'list';
    platOpen = true;
    dropFollow();
    renderPlat();
    $('platModal').hidden = false;
    $('plBody').scrollTop = 0;
  }
  function closePlat() {
    if (!platOpen) return;
    platOpen = false;
    $('platModal').hidden = true;
    updateHomeStats();
  }
  if ($('plBack')) $('plBack').addEventListener('click', closePlat);
  if ($('plSw')) $('plSw').addEventListener('click', function () {
    platMode = platMode === 'list' ? 'backup' : 'list';
    renderPlat();
    $('plBody').scrollTop = 0;
  });
  if ($('plBody')) $('plBody').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-pl-chk')) {
      var id = b.getAttribute('data-pl-chk');
      onLocalProgressChanged({ id: id, done: !platDone[id] }, [PLAT_KEY]);
      renderPlat();
      $('plBody').querySelector('[data-pl-chk="' + id + '"]').classList.add('stamped');
      updateHomeStats();
    } else if (b.hasAttribute('data-pl-go')) {
      var it = platById[b.getAttribute('data-pl-go')];
      routed(function () {
        closePlat();
        if (it.pointName || it.raceName) {
          var refs = CAT[it.go].list.filter(function (s) {
            return it.pointName ? it.pointName.test(s.n) : it.raceName.test(s.e);
          }).map(function (s) { return [it.go, s.id]; });
          showMany(refs, it.n, true);
        } else onlyCats(it.cats || [it.go]);
      })();
    } else if (b.id === 'plCopy') {
      copyText(b, $('plOut').value, '已复制进度存档码，可粘贴到备忘录保存');
    } else if (b.id === 'plMerge') {
      importBackupCode($('plIn').value, false);
    } else if (b.id === 'plReplace') {
      importBackupCode($('plIn').value, true);
    }
  });

  // ---------- 首页：门面中枢（实数统计、动态探索进度、精选座驾抽换、高频直达、热门攻略） ----------
  var hmTotalPts = 0, spotPool = [], spotIdx = 0;
  // 清单和白金手动勾选共用 plat_v1 与存档码的 p，前缀隔开不同清单的同号条目。
  var listNames = { challenges: '挑战', trophies: '奖杯', cheats: '秘籍' }, listKey;
  function listKeys() {
    return Object.keys(listNames).filter(function (k) { return D.lists && D.lists[k] && D.lists[k].length; });
  }
  function progressId(it) { return listKey + ':' + it.id; }
  function cheatCodes(it) {
    if (typeof it.code === 'string') return [{ label: '秘籍', value: it.code }];
    var codes = it.code || it, result = [];
    if (codes.ps) result.push({ label: 'PS', value: codes.ps });
    if (codes.xb) result.push({ label: 'Xbox', value: codes.xb });
    return result;
  }
  function renderLists() {
    var items = D.lists[listKey], q = norm($('listQuery').value), cheats = listKey === 'cheats';
    var count = 0, done = 0;
    $('listTabs').innerHTML = listKeys().map(function (k) {
      return '<button type="button" data-key="' + k + '" aria-pressed="' + (k === listKey) + '">' + listNames[k] + '</button>';
    }).join('');
    $('listItems').innerHTML = items.map(function (it, i) {
      var tags = it.tag || [], checked = !cheats && !!platDone[progressId(it)];
      if (checked) done++;
      var codes = cheats ? cheatCodes(it) : [];
      var text = [it.n, it.e, it.d].concat(tags, codes.map(function (c) { return c.value; })).join(' ');
      if (q && norm(text).indexOf(q) < 0) return '';
      count++;
      var name = '<b>' + esc(it.n) + '</b>' + (it.e ? '<small>' + esc(it.e) + '</small>' : '');
      var head = cheats ? '<div class="entry-name">' + name + '</div>' :
        '<button type="button" class="entry-name" data-check="' + i + '" aria-pressed="' + checked +
        '"><i>' + (checked ? CHECK_SVG : '') + '</i>' + name + '</button>';
      return '<article>' + head + tags.map(function (tag) { return '<em>' + esc(tag) + '</em>'; }).join('') +
        '<p>' + esc(it.d) + '</p>' + codes.map(function (c) {
          return '<button type="button" class="list-code" data-code="' + esc(c.value) + '"><b>' + c.label + '</b><span>' +
            esc(c.value) + '</span><strong>复制</strong></button>';
        }).join('') + '</article>';
    }).join('') || '<p class="s-tip">没找到，换个词试试</p>';
    $('listCount').textContent = (cheats ? '共 ' + items.length + ' 条' : '已完成 ' + done + ' / ' + items.length) +
      (q ? ' · 找到 ' + count + ' 条' : '');
  }
  function closeLists() { $('lists').hidden = true; }
  $('hmLists').addEventListener('click', function () {
    dropFollow();
    listKey = listKeys()[0];
    $('listQuery').value = '';
    $('lists').hidden = false;
    renderLists();
    $('listItems').scrollTop = 0;
  });
  $('listBack').insertAdjacentHTML('afterbegin', BACK_SVG);
  $('listBack').addEventListener('click', closeLists);
  $('listTabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-key]');
    if (!b) return;
    listKey = b.getAttribute('data-key');
    renderLists();
    $('listTabs').querySelector('[aria-pressed=true]').classList.add('inked');
    $('listItems').scrollTop = 0;
  });
  $('listQuery').addEventListener('input', function () { renderLists(); $('listItems').scrollTop = 0; });
  $('listItems').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-code')) { copyText(b, b.getAttribute('data-code'), '已复制秘籍'); return; }
    var index = b.getAttribute('data-check');
    var id = progressId(D.lists[listKey][+index]);
    var y = $('listItems').scrollTop;
    onLocalProgressChanged({ id: id, done: !platDone[id] }, [PLAT_KEY]);
    renderLists();
    $('listItems').querySelector('[data-check="' + index + '"]').classList.add('stamped');
    $('listItems').scrollTop = y;
  });

  function fmtNum(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }
  function updateHomeStats() {
    var available = listKeys();
    $('hmLists').hidden = !available.length;
    $('hmListNames').textContent = available.map(function (key) { return listNames[key]; }).join(' / ');
    var totalDone = 0;
    CATS.forEach(function (c) { totalDone += doneCount(c); });
    var tp = $('hmTotalProg');
    if (tp) tp.innerHTML = '已探索 <b>' + fmtNum(totalDone) + '</b> / ' + fmtNum(hmTotalPts);
    var sm = platSummary();
    var ps = $('hmPlatSub'), pf = $('hmPlatFill');
    if (ps) ps.textContent = '已达标 ' + sm.doneN + ' / ' + sm.totalN + ' 项 · 支持进度码备份';
    if (pf) pf.style.width = (sm.totalN ? Math.round(sm.doneN / sm.totalN * 100) : 0) + '%';
  }
  function spotSegs(v) {
    var h = '';
    for (var i = 0; i < 10; i++) {
      var f = Math.max(0, Math.min(1, v - i));
      h += '<i>' + (f > 0 ? '<b style="width:' + Math.round(f * 100) + '%"></b>' : '') + '</i>';
    }
    return h;
  }
  function renderSpotlight() {
    var box = $('hmSpot');
    if (!box || !spotPool.length || !window.TJ) return;
    var it = spotPool[spotIdx];
    var spd = it.sv && it.sv.speed != null ? it.sv.speed : 0;
    var acc = it.sv && it.sv.accel != null ? it.sv.accel : null;
    var hdl = it.sv && it.sv.handle != null ? it.sv.handle : null;
    var topKmh = '';
    if (it.sp) {
      for (var si = 0; si < it.sp.length; si++) {
        if (it.sp[si][0] === '极速') { topKmh = it.sp[si][1]; break; }
      }
    }
    var loc = it.w ? it.w.split(/[、，,]/)[0] : '雷奥奈达';
    var hasSpot = !!(it.m || it.p);
    var srInfo = it.sr && SR_META[it.sr] ? SR_META[it.sr] : null;
    var badgeTxt = srInfo ? srInfo.n : '稀有定制款';
    var badgeCls = srInfo ? ' tag-status sr-' + it.sr : ' sticker';
    var locSuffix = srInfo ? '' : (hasSpot ? ' · 刷车点' : '');
    var specs = '';
    if (acc != null || hdl != null || topKmh) {
      specs = '<div class="hm-specs">' +
        (acc != null ? '<div class="hm-spec"><small>加速评分</small><b class="num">' + acc + ' / 10</b></div>' : '') +
        (hdl != null ? '<div class="hm-spec"><small>操控评分</small><b class="num">' + hdl + ' / 10</b></div>' : '') +
        (topKmh ? '<div class="hm-spec"><small>表显极速</small><b class="num">' + esc(topKmh) + '</b></div>' : '') +
      '</div>';
    }
    box.innerHTML =
      '<button type="button" class="hm-smedia" data-sp="det">' +
        '<span class="hm-spic" style="' + TJ.picStyle(it) + '"></span>' +
        '<span class="hm-sbadge' + badgeCls + '">' + esc(badgeTxt) + '</span>' +
        '<span class="hm-sloc">' + esc(loc) + locSuffix + '</span>' +
      '</button>' +
      '<div class="hm-sbody">' +
        '<div class="hm-shead">' +
          '<button type="button" class="hm-stit" data-sp="det"><b>' + esc(it.n) + '</b><span class="hm-sen">' + esc(it.e || '') + '</span></button>' +
          '<button type="button" class="hm-sgo" data-sp="' + (hasSpot ? 'map' : 'det') + '">' + (hasSpot ? '看点位 →' : '查看档案 →') + '</button>' +
        '</div>' +
        '<div class="hm-sbar"><span class="hm-slbl">极速</span><div class="hm-segs">' + spotSegs(spd) + '</div><span class="hm-sval num">' + spd + '</span></div>' +
        specs +
      '</div>';
  }
  function initHome() {
    hmTotalPts = 0;
    CATS.forEach(function (c) { hmTotalPts += c.list.length; });
    var shortcuts = [
      ['safe', '保险箱', '处'], ['card', '收藏卡', '张'], ['door', '密码门', '处'], ['stunt', '飞车特技', '处'],
      ['randy', '兰迪心愿单', '辆'], ['mural,egg', '1010 壁画 & 彩蛋', '处'],
      ['gang', '帮派据点', '处'], ['kenton', '肯顿宝藏', '处']
    ];
    var tiles = shortcuts.map(function (entry, i) {
      var keys = entry[0].split(','), count = 0;
      keys.forEach(function (k) { if (CAT[k]) count += CAT[k].list.length; });
      if (!count) return '';
      return '<button type="button" class="treasure' + (i > 3 ? ' minor' : '') + '" data-hm-cats="' + entry[0] + '">' +
        railSvg(keys[0]) + '<b>' + entry[1] + '</b><small class="num">' + count + ' ' + entry[2] + '</small></button>';
    });
    $('treasures').innerHTML = tiles.slice(0, 4).join('');
    $('moreTreasures').innerHTML = tiles.slice(4).join('');
    var tjC = window.TJ && TJ.counts ? TJ.counts() : { total: 2701, car: 584, gun: 192, ani: 236, cloth: 994, hair: 155, tat: 477, mk: 63 };
    $('hmHeroSub').textContent = CATS.length + ' 类图层 · ' + fmtNum(tjC.total) + ' 图鉴 · ' + GUIDES.length + ' 篇攻略';
    $('searchStats').textContent = $('hmHeroSub').textContent + ' · 支持直接搜密码';
    $('hmAllTj').textContent = '共 ' + fmtNum(tjC.total) + ' 条 · 全部 ›';
    $('hmTjCar').textContent = tjC.car + ' 辆 · 极速排行';
    $('hmTjGun').textContent = tjC.gun + ' 把 · 伤害与店址';
    $('hmTjAni').textContent = tjC.ani + ' 种';
    $('hmTjCloth').textContent = tjC.cloth + ' 件';
    $('hmTjHair').textContent = tjC.hair + ' 款';
    if ($('hmTjTat')) $('hmTjTat').textContent = tjC.tat + ' 款';
    if ($('hmTjMk')) $('hmTjMk').textContent = tjC.mk + ' 款 · 13 家沙龙与杂志造型';
    $('hmAllGuide').textContent = '全部 ' + GUIDES.length + ' 篇 ›';

    if (window.TJ && TJ.pickThumb) {
      var tGun = TJ.pickThumb('gun', 'duke');
      if (tGun) $('hmGunPic').setAttribute('style', TJ.picStyle(tGun));
      var tAni = TJ.pickThumb('ani', 'panther');
      if (tAni) $('hmAniPic').setAttribute('style', TJ.picStyle(tAni));
      var tCloth = TJ.pickThumb('cloth', 'jacket');
      if (tCloth) $('hmClothPic').setAttribute('style', TJ.picStyle(tCloth));
      var tHair = TJ.pickThumb('hair', '');
      if (tHair) $('hmHairPic').setAttribute('style', TJ.picStyle(tHair));
      var tTat = TJ.pickThumb('tat', 'butterfly');
      if (tTat && $('hmTatPic')) $('hmTatPic').setAttribute('style', TJ.picStyle(tTat));
      var tMk = TJ.pickThumb('mk', '夕阳红晕');
      if (tMk && $('hmMkPic')) $('hmMkPic').setAttribute('style', TJ.picStyle(tMk));
    }

    if (window.TJ && TJ.spotlightPool) {
      spotPool = TJ.spotlightPool().slice(0, 48);
      spotIdx = 0;
      renderSpotlight();
    }

    // 热门攻略：从真实数据里挑 4 篇最高频卡关题（白金总表、等不到电话反编译实锤、汤米传送门、粉丝粉保92665）
    var hotNos = [68, 13, 71, 4];
    var hots = hotNos.map(function (no) { return guideByNo[no]; }).filter(Boolean);
    if (hots.length < 4) hots = GUIDES.slice(0, 4);
    $('hmHotGuides').innerHTML = hots.map(function (g) {
      var chShort = g.ch.replace(/\s+/g, '');
      return '<button type="button" class="hm-grow" data-hm-g="' + g.no + '">' +
        '<span class="hm-gthumb"><img src="' + chImg(g.ch) + '" alt=""/><span>' + esc(chShort) + '</span></span>' +
        '<span class="hm-gt">' + esc(g.t) + '</span>' +
        '<span class="hm-gar">' + R_SVG + '</span></button>';
    }).join('');

    $('hmSearch').addEventListener('click', openSearch);
    if ($('hmPlatBtn')) $('hmPlatBtn').addEventListener('click', function () { openPlat('list'); });
    $('hmHeroMap').addEventListener('click', function () { dropRoute(); showTab('map'); });
    $('hmAllTj').addEventListener('click', function () { dropRoute(); showTab('tj'); });
    $('hmAllGuide').addEventListener('click', function () { dropRoute(); openGuide(null); });
    $('hmShuffle').addEventListener('click', function () {
      if (spotPool.length < 2) return;
      var next = spotIdx;
      while (next === spotIdx) next = Math.floor(Math.random() * spotPool.length);
      spotIdx = next;
      renderSpotlight();
    });
    $('hmSpot').addEventListener('click', function (e) {
      var b = e.target.closest('[data-sp]');
      if (!b || !spotPool.length || !window.TJ) return;
      var it = spotPool[spotIdx];
      if (b.getAttribute('data-sp') === 'map' && (it.m || it.p)) TJ.goMap(it);
      else routed(function () { TJ.openItem(it); })();
    });
    $('homeView').addEventListener('scroll', function () {
      this.classList.toggle('scrolled', this.scrollTop > 0);
    });
    $('homeView').addEventListener('click', function (e) {
      var b = e.target.closest('[data-hm-cats]');
      if (b) { routed(onlyCats)(b.getAttribute('data-hm-cats').split(',')); return; }
      var t = e.target.closest('[data-hm-tj]');
      if (t) { dropRoute(); if (window.TJ) TJ.openCat(t.getAttribute('data-hm-tj'), t.getAttribute('data-hm-role')); return; }
      var g = e.target.closest('[data-hm-g]');
      if (g) { routed(openGuide)(+g.getAttribute('data-hm-g')); return; }
    });
    updateHomeStats();
  }

  var SHARE_SVG = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>';
  var shareBusy = false;
  var sharePrompt = $('sharePrompt'), shareNow = $('shareNow'), shareClose = $('shareClose');
  var sharePromptFocus;
  function initSharePrompt(shareReady, homeReady) {
    var interacted = false;
    var interactionEvents = ['pointerdown', 'touchstart', 'mousedown', 'click', 'keydown', 'wheel', 'scroll'];
    function markInteraction() { interacted = true; }
    function removeInteractionListeners() {
      interactionEvents.forEach(function (type) {
        document.removeEventListener(type, markInteraction, true);
      });
    }
    interactionEvents.forEach(function (type) {
      document.addEventListener(type, markInteraction, true);
    });
    Promise.all([shareReady, homeReady]).then(function (ready) {
      if (!ready[0] || !storage) return;
      return readStorage(storage, SHARE_PROMPT_KEY).then(function (state) {
        if (state === null) return writeStorage(storage, SHARE_PROMPT_KEY, '{"opens":1}');
        // 旧弹框已关闭时留的是 {}；只有明确记录过第一次打开才会进入这里。
        if (!state || state.opens !== 1) return;
        var shown = !interacted && st.tab === 'home' && !sOpenNow && !platOpen && $('lists').hidden;
        if (shown) {
          sharePromptFocus = document.activeElement;
          sharePrompt.hidden = false;
          shareClose.focus();
        }
        return writeStorage(storage, SHARE_PROMPT_KEY, JSON.stringify({ opens: 2, shown: shown }));
      });
    }).then(removeInteractionListeners, function (error) {
      removeInteractionListeners();
      throw error;
    });
  }
  function dismissSharePrompt() {
    sharePrompt.hidden = true;
    if (sharePromptFocus) sharePromptFocus.focus();
  }
  sharePrompt.addEventListener('click', function (e) {
    if (e.target === sharePrompt || shareClose.contains(e.target)) dismissSharePrompt();
  });
  sharePrompt.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { dismissSharePrompt(); return; }
    if (e.key === 'Tab') {
      e.preventDefault();
      (document.activeElement === shareClose ? shareNow : shareClose).focus();
    }
  });
  function initShareBtn(mt) {
    if (!mt || $('hmShare')) return;
    var host = $('hmMastR');
    if (!host) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hm-share';
    btn.id = 'hmShare';
    btn.innerHTML = SHARE_SVG + '<span>分享给朋友</span>';
    function share() {
      if (shareBusy) return;
      dropFollow();
      shareBusy = true;
      btn.disabled = true;
      btn.classList.add('busy');
      invoke(mt, 'share', { type: 'card' }).catch(function (err) {
        if (err && err.errCode === 15503) toast('今天分享次数用完了，明天再来');
        else toast('这里拉不起分享，从笔记里点开工具再试');
      }).then(function () {
        shareBusy = false;
        btn.disabled = false;
        btn.classList.remove('busy');
      });
    }
    btn.addEventListener('click', share);
    shareNow.addEventListener('click', function () {
      dismissSharePrompt();
      share();
    });
    host.appendChild(btn);
    return true;
  }

  // ---------- 启动 ----------
  initHome();
  showTab('home');
  var loading = loadDone(), saving = loading;
  var homeReady = Promise.all([fitTop(), loading]);
  initSharePrompt(getMiniToolForClient(SHARE_MIN, ['share']).then(initShareBtn), homeReady);
  homeReady.then(function () {
    if (progressReadFailed) { dropFollow(); return; }
    // 位置定下来再显示提示、画箭头；只画这一次，播完摘掉动画类，切页回来不重播
    var fo = $('follow');
    if (!fo) return;
    var arrow = fo.querySelector('path');
    fo.classList.add('ready');
    arrow.classList.add('draw');
    arrow.addEventListener('animationend', function () { arrow.classList.remove('draw'); });
  });
  loading.then(function (opening) {
    loading = null;
    labels = null;
    updateHomeStats();
    if (st.tab !== 'home') showTab(st.tab);
    if (st.cur) renderCard(0);
    if (opening) syncCloudOnOpen(opening);
    else openingEdits = null;
  });
  setTimeout(startPrefetch, 1500);
})();
