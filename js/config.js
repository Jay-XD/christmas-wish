/*
 * 圣诞星愿树配置
 * 可以编辑下方的默认配置，也可以在网页「定制礼物」中编辑并导出本文件。
 * 礼物的 id 用于记录实物库存和历史兑换卡，请给每件礼物设置唯一值。
 * stock 是实物库存（1～10），weight 越大越容易抽到。权重为 0 时不可抽取。
 * finale 在不放回模式下会留到普通礼物全部抽完后。放回模式直接按权重抽取。
 * art 可填 Emoji，image 可填图片 URL。style 有 rose、ruby、emerald、crystal、amber、gold。
 * maxDraws 为 0 时不限次数。要体验修改后的默认配置，请使用未保存过设置的浏览器窗口。
 */
(() => {
  'use strict';

  const customConfig = null;
  const defaultConfig = {
    nickname: '亲爱的小悦宝',
    title: '只属于你的圣诞星愿树',
    subtitle: '把想送你的温柔藏进枝桠里。\n这一夜的雪和惊喜，都为你而来。',
    redeem: '凭此卡向你的专属小杰现场兑换礼物',
    letterTitle: '写给我最喜欢的你',
    letterBody: '小悦宝，圣诞快乐。\n\n我在树上悄悄挂了几份礼物。看见它们的时候，我总会想起你在冬天缩进围巾里的样子，想起你被逗笑时微微眯起的眼睛。\n\n愿你今夜拆到喜欢的惊喜，也愿往后的每一个冬天，我都能在你身边，把你的手牵得暖暖的。',
    letterSign: '永远偏爱你的小杰',
    gameUnlock: true,
    initialChances: 0,
    avatarName: '小杰',
    avatarGlasses: true,
    avatarHat: 'santa',
    avatarImage: '',
    mode: 'no-replace',
    maxDraws: 0,
    girlfriendMode: typeof location !== 'undefined' && /\.github\.io$/i.test(location.hostname),
    theme: 'starlit',
    snow: 'flurry',
    gifts: [
      { id: 'scarf', name: '温暖羊绒围巾', art: '🧣', image: '', style: 'rose', tag: '冬日暖意', stock: 1, weight: 20, finale: false, message: '把整个冬天的温柔都绕在你颈间，出门在外就像我一直抱着你。' },
      { id: 'socks', name: '圣诞萌趣暖袜', art: '🧦', image: '', style: 'ruby', tag: '软萌治愈', stock: 1, weight: 20, finale: false, message: '从脚尖暖到心尖，愿你走的每一步都踩在松软的幸福里。' },
      { id: 'plush', name: '软萌圣诞树公仔', art: '🎄', image: '', style: 'emerald', tag: '圣诞限定', stock: 1, weight: 20, finale: false, message: '抱得住的小小圣诞树，陪你度过每一个甜甜的夜晚。' },
      { id: 'apple', name: '甜心平安果', art: '🍎', image: '', style: 'crystal', tag: '岁岁平安', stock: 1, weight: 20, finale: false, message: '平安夜的专属偏爱，愿我的女孩岁岁平安、万事顺遂。' },
      { id: 'warmer', name: '恒温暖手宝', art: '🔥', image: '', style: 'amber', tag: '掌心温度', stock: 1, weight: 15, finale: false, message: '我不在身边的几分钟里，先让它替我焐热你的小手。' },
      { id: 'cash', name: '现金 888 大红包', art: '🧧', image: '', style: 'gold', tag: '心动特等奖', stock: 1, weight: 10, finale: true, rollAmount: 888, message: '清空购物车的小小底气！想买什么都算我的，圣诞快乐小悦宝！' }
    ]
  };

  function installConfig(customConfig, defaultConfig) {
    const App = window.XmasApp = window.XmasApp || {};
    const styles = {
      rose: '绯粉丝绒盒', ruby: '圣诞红金盒', emerald: '松绿星光盒',
      crystal: '星光水晶球', amber: '香槟流光盒', gold: '璀璨鎏金盒'
    };
    const themes = { starlit: '星夜鎏金', aurora: '极光冰雪', velvet: '绯色暖冬' };
    const snow = { light: '微雪', flurry: '漫天飞雪', storm: '星尘暴雪' };
    const copy = value => JSON.parse(JSON.stringify(value));
    const object = value => value && typeof value === 'object' && !Array.isArray(value);
    const string = (value, fallback = '', length = 3000) => typeof value === 'string' ? value.slice(0, length) : fallback;
    const number = (value, fallback, min, max) => typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
    const boolean = (value, fallback) => typeof value === 'boolean' ? value : fallback;
    const oldRedeem = '凭此卡向你的专属圣诞老人（男友）现场兑换真实礼物';
    const oldSign = '永远偏爱你的圣诞老人';
    const redeemText = value => value === oldRedeem ? '凭此卡向你的专属小杰现场兑换礼物' : value;

    function imageURL(value) {
      const url = string(value, '', 2048).trim();
      try {
        if (['https:', 'http:'].includes(new URL(url).protocol)) return url;
      } catch {
        return '';
      }
      return '';
    }

    function normalize(source, base = defaultConfig) {
      const raw = object(source) ? source : {};
      const ids = new Set();
      const gifts = (Array.isArray(raw.gifts) ? raw.gifts : base.gifts).filter(object).map((gift, index) => {
        let id = string(gift.id, '', 100).trim() || 'gift-' + (index + 1);
        while (ids.has(id)) id += '-';
        ids.add(id);
        return {
          id,
          name: string(gift.name, '未命名礼物', 80),
          art: string(gift.art, '🎁', 30),
          image: imageURL(gift.image),
          style: Object.hasOwn(styles, gift.style) ? gift.style : 'rose',
          tag: string(gift.tag, '', 40),
          stock: Math.floor(number(gift.stock, 1, 1, 10)),
          weight: number(gift.weight, 20, 0, Number.MAX_SAFE_INTEGER),
          finale: gift.finale === true,
          rollAmount: Math.floor(number(gift.rollAmount, 0, 0, 9999999)),
          message: string(gift.message, '', 500)
        };
      });
      return {
        nickname: string(raw.nickname, base.nickname, 60),
        title: string(raw.title, base.title, 90),
        subtitle: string(raw.subtitle, base.subtitle, 250),
        redeem: redeemText(string(raw.redeem, base.redeem, 200)),
        letterTitle: string(raw.letterTitle, base.letterTitle, 90),
        letterBody: string(raw.letterBody, base.letterBody),
        letterSign: raw.letterSign === oldSign ? '永远偏爱你的小杰' : string(raw.letterSign, base.letterSign, 90),
        gameUnlock: boolean(raw.gameUnlock, base.gameUnlock ?? true),
        initialChances: Math.floor(number(raw.initialChances, base.initialChances ?? 0, 0, 9999)),
        avatarName: string(raw.avatarName, base.avatarName ?? '小杰', 24),
        avatarGlasses: boolean(raw.avatarGlasses, base.avatarGlasses ?? true),
        avatarHat: ['santa', 'reindeer', 'none'].includes(raw.avatarHat) ? raw.avatarHat : base.avatarHat ?? 'santa',
        avatarImage: raw.avatarImage === undefined ? (base.avatarImage || '') : imageURL(raw.avatarImage),
        mode: ['replace', 'no-replace'].includes(raw.mode) ? raw.mode : base.mode,
        maxDraws: Math.floor(number(raw.maxDraws, base.maxDraws, 0, Number.MAX_SAFE_INTEGER)),
        girlfriendMode: typeof raw.girlfriendMode === 'boolean' ? raw.girlfriendMode : base.girlfriendMode,
        theme: Object.hasOwn(themes, raw.theme) ? raw.theme : base.theme,
        snow: Object.hasOwn(snow, raw.snow) ? raw.snow : base.snow,
        gifts
      };
    }

    function decode(value) {
      const binary = atob(value.replaceAll('-', '+').replaceAll('_', '/'));
      return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, char => char.charCodeAt(0))));
    }

    function encode(value) {
      const binary = Array.from(new TextEncoder().encode(JSON.stringify(value)), byte => String.fromCharCode(byte)).join('');
      return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
    }

    const fragment = new URLSearchParams(location.hash.slice(1)).get('gift');
    let shared = null;
    if (fragment) {
      try {
        const candidate = decode(fragment);
        if (object(candidate)) shared = candidate;
      } catch {
        // 无效的分享链接使用当前页面的默认配置。
      }
    }

    const initial = normalize(shared || customConfig, normalize(customConfig));
    const key = 'xmas-wish-v1:' + (shared ? fragment : location.pathname);
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(key)) || {};
    } catch {
      // file:// 或隐私设置限制 Web Storage 时，本次会话仍可抽奖。
    }

    const config = normalize(saved.config, initial);
    // 旧版本默认摘下眼镜。升级一次，之后保留用户主动切换的选择。
    if (saved.config && saved.blackSquareGlassesMigrated !== true) config.avatarGlasses = true;
    const toXiaoyuebao = text => typeof text === 'string' ? text.replaceAll('宝贝', '小悦宝') : text;
    if (saved.xiaoyuebaoMigrated !== true) {
      for (const field of ['nickname', 'title', 'subtitle', 'redeem', 'letterTitle', 'letterBody', 'letterSign']) {
        config[field] = toXiaoyuebao(config[field]);
      }
      for (const gift of config.gifts) {
        for (const field of ['name', 'tag', 'message']) gift[field] = toXiaoyuebao(gift[field]);
      }
    }
    const upgradeCashGift = gift => {
      if (object(gift) && gift.id === 'cash' && (gift.name === '惊喜现金大礼包' || !gift.rollAmount)) {
        return {
          ...gift,
          name: gift.name === '惊喜现金大礼包' ? '现金 888 大红包' : gift.name,
          rollAmount: gift.rollAmount || 888
        };
      }
      return gift;
    };
    if (saved.cash888Migrated !== true) {
      config.gifts = config.gifts.map(upgradeCashGift);
    }
    const state = {
      config,
      blackSquareGlassesMigrated: true,
      xiaoyuebaoMigrated: true,
      cash888Migrated: true,
      chances: Math.floor(number(saved.chances, config.initialChances, 0, Number.MAX_SAFE_INTEGER)),
      letterRead: saved.letterRead === true,
      music: saved.music !== false,
      history: Array.isArray(saved.history) ? saved.history.filter(entry =>
        object(entry) && object(entry.gift) &&
        typeof entry.time === 'string' && Number.isFinite(Date.parse(entry.time))
      ).map(({ code, ...entry }) => {
        let nextGift = saved.xiaoyuebaoMigrated !== true
          ? { ...entry.gift, name: toXiaoyuebao(entry.gift.name), tag: toXiaoyuebao(entry.gift.tag), message: toXiaoyuebao(entry.gift.message) }
          : entry.gift;
        if (saved.cash888Migrated !== true) nextGift = upgradeCashGift(nextGift);
        const nextRedeem = redeemText(string(entry.redeem, config.redeem, 200));
        return { ...entry, gift: nextGift, redeem: saved.xiaoyuebaoMigrated !== true ? toXiaoyuebao(nextRedeem) : nextRedeem };
      }) : []
    };

    function save() {
      try {
        localStorage.setItem(key, JSON.stringify(state));
        return true;
      } catch {
        return false;
      }
    }

    if (saved.config || saved.history) save();

    function shareURL() {
      const url = new URL(location.href);
      url.searchParams.delete('admin');
      url.hash = 'gift=' + encode({ ...state.config, girlfriendMode: true });
      return url.href;
    }

    function download(blob, filename) {
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }

    function exportConfig(format) {
      const content = JSON.stringify(state.config, null, 2);
      const script = '/* 圣诞星愿树配置。可编辑 customConfig 后替换 js/config.js。' +
        '\n * stock 为库存，weight 为权重，finale 为不放回模式的压轴开关。 */\n' +
        '(() => {\n  "use strict";\n  const customConfig = ' + content +
        ';\n  const defaultConfig = ' + JSON.stringify(defaultConfig, null, 2) +
        ';\n  (' + installConfig.toString() + ')(customConfig, defaultConfig);\n})();\n';
      download(new Blob([format === 'json' ? content : script], {
        type: format === 'json' ? 'application/json' : 'text/javascript'
      }), 'config.' + format);
    }

    Object.assign(App, { state, styles, themes, snow, normalize, save, defaultGifts: () => copy(defaultConfig.gifts), shareURL, exportConfig, download });
  }

  installConfig(customConfig, defaultConfig);
})();
