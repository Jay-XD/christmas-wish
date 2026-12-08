(() => {
  'use strict';

  const App = window.XmasApp;
  const state = App.state;
  const $ = id => document.getElementById(id);
  const ritual = $('ritual');
  const admin = $('admin-dialog');
  const bag = $('bag-dialog');
  const letter = $('letter-dialog');
  const form = $('admin-form');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = ms => new Promise(resolve => setTimeout(resolve, reduced.matches ? 0 : ms));
  const random = items => items[Math.floor(Math.random() * items.length)];
  const iconArrow = '<svg class="icon" aria-hidden="true"><use href="#i-arrow"/></svg>';
  const closedMessage = '🎄 树上的所有礼物都飞进你怀里啦，快去找你的专属小杰兑现吧！';
  const emojis = '🎁 🧣 🧦 🎄 🍎 🔥 🧧 💐 🧸 💍 💌 ✨ 🌟 🍫 🍬 🍪 ☕ 🕯️ 💝 🩷 ❄️ 🎀 💎 🌹 🌙 🎟️ 🧤 🎧'.split(' ');
  let phase = 'idle';
  let branch = 0;
  let pending;
  let turning = false;
  let currentCard;
  let rollToken = 0;
  let toastTimer;
  let brandClicks = [];

  function write(id, value) {
    $(id).textContent = value;
  }

  function showToast(value) {
    write('toast', value);
    $('toast').classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 2800);
  }

  function inventory() {
    const config = state.config;
    const replace = config.mode === 'replace';
    const drawsById = new Map();
    for (const record of state.history) {
      if (record.mode === 'no-replace') {
        const draws = drawsById.get(record.gift.id) || [];
        draws.push(record);
        drawsById.set(record.gift.id, draws);
      }
    }
    const consumed = [];
    const slots = [];
    const available = [];
    for (const gift of config.gifts) {
      if (gift.weight <= 0) continue;
      const total = replace ? 1 : gift.stock;
      const used = replace ? [] : (drawsById.get(gift.id) || []).slice(0, total);
      consumed.push(...used);
      if (total > used.length) available.push(gift);
      for (let i = 0; i < total; i++) {
        slots.push({ id: slots.length, number: slots.length + 1, style: gift.style, taken: false });
      }
    }

    // 挂点是视觉位置，奖品在选中挂点后按权重抽取。库存调整时尽量保留已有纪念签。
    let movedMarks = 0;
    for (const record of consumed) {
      const slot = slots[record.slot];
      if (!slot || slot.taken) movedMarks++;
      else slot.taken = true;
    }
    if (movedMarks) {
      const fallback = slots.filter(slot => !slot.taken).slice(-movedMarks);
      for (const slot of fallback) slot.taken = true;
    }
    const regular = replace ? available : available.filter(gift => !gift.finale);
    const active = slots.filter(slot => !slot.taken);
    return { slots, active, eligible: regular.length ? regular : available };
  }

  function weighted(gifts) {
    const max = gifts.reduce((largest, gift) => Math.max(largest, gift.weight), 0);
    const weights = gifts.map(gift => gift.weight / max);
    let pick = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
    for (const [index, weight] of weights.entries()) {
      pick -= weight;
      if (pick < 0) return gifts[index];
    }
    return gifts.at(-1);
  }

  function limitReached() {
    return state.config.maxDraws > 0 && state.history.length >= state.config.maxDraws;
  }

  function musicUI() {
    const active = App.audio.isPlaying();
    $('music-button').setAttribute('aria-pressed', String(active));
    $('music-button').setAttribute('aria-label', active ? '静音八音盒' : '播放八音盒');
    $('music-button').title = active ? '静音八音盒' : '播放八音盒';
  }

  function render() {
    const config = state.config;
    document.documentElement.dataset.theme = config.theme;
    document.title = config.title || '圣诞星愿树';
    App.scene.setAtmosphere(config.theme, config.snow);
    write('theme-label', App.themes[config.theme]);
    $('theme-button').setAttribute('aria-label', '选择主题，当前' + App.themes[config.theme]);
    write('snow-label', App.snow[config.snow]);
    $('snow-button').setAttribute('aria-label', '切换飘雪，当前' + App.snow[config.snow]);
    $('snow-button').title = App.snow[config.snow];
    for (const option of $('theme-menu').querySelectorAll('button')) {
      option.setAttribute('aria-pressed', String(option.dataset.themeChoice === config.theme));
    }
    $('admin-button').hidden = config.girlfriendMode;
    $('quick-reset-button').hidden = config.girlfriendMode;
    $('quick-reset-button').disabled = phase !== 'idle' || turning;
    $('letter-button').classList.toggle('unread', !state.letterRead);
    write('nickname', config.nickname);
    write('main-title', config.title || '圣诞星愿树');
    write('subtitle', config.subtitle);
    write('letter-title', config.letterTitle || '圣诞情书');
    write('letter-body', config.letterBody);
    write('letter-sign', config.letterSign);
    App.avatar.update(config);

    const pool = inventory();
    const first = branch * App.tree.pageSize;
    const maxBranch = Math.max(0, Math.ceil(pool.slots.length / App.tree.pageSize) - 1);
    if (branch > maxBranch) { branch = maxBranch; return render(); }
    const slice = pool.slots.slice(first, first + App.tree.pageSize);
    const enabled = phase === 'idle' && !turning && pool.eligible.length > 0 && !limitReached();
    const locked = config.gameUnlock && state.chances < 1;
    const amount = document.createElement('small');
    amount.textContent = '份';
    $('remaining').replaceChildren(String(pool.active.length), amount);
    $('draw-button').disabled = !enabled;
    App.tree.setBusy(phase !== 'idle' || turning);
    $('chance-row').hidden = !config.gameUnlock;
    $('more-games').hidden = !enabled || !config.gameUnlock || locked;
    write('chance-count', state.chances + ' 次');
    $('branches').hidden = !maxBranch;
    $('branch-prev').disabled = branch === 0 || phase !== 'idle';
    $('branch-next').disabled = branch === maxBranch || phase !== 'idle';
    write('branch-status', `${branch + 1} / ${maxBranch + 1}`);
    const buttonText = $('draw-button').querySelector('span');
    $('draw-icon').setAttribute('href', locked && enabled ? '#i-game' : '#i-star');
    buttonText.textContent = !pool.active.length ? '星愿已摘完'
      : limitReached() ? '本次星愿已送达'
      : locked ? '玩圣诞小游戏 · 解锁摘礼机会'
      : config.gameUnlock ? `从圣诞树抽取礼物（可用 ${state.chances} 次）` : '从圣诞树抽取专属礼物';
    let note = '';
    if (!pool.active.length) {
      note = pool.slots.length || state.history.length ? closedMessage : '树上还没有可摘的星愿。';
    } else if (limitReached()) {
      note = '这次的惊喜已全部送出，去礼袋看看你的兑换卡吧。';
    } else if (config.maxDraws) {
      note = `还可以摘取 ${config.maxDraws - state.history.length} 次`;
    } else if (config.mode === 'replace') {
      note = '每次都可以重新挑选喜欢的枝头';
    }
    write('draw-note', note);
    $('draw-note').hidden = !note;
    App.tree.mount(slice, enabled, startDraw);

    write('bag-count', state.history.length);
    const preview = state.history.slice(-2).reverse().map(record => {
      const item = document.createElement('li');
      item.textContent = (record.gift.art || '🎁') + ' ' + (record.gift.name || '未命名礼物');
      return item;
    });
    $('bag-preview').replaceChildren(...preview);
  }

  function positionBurst(source, options) {
    if (source) App.scene.spawnCelebrationBurst(source.x, source.y, options);
  }

  function fly(source, style) {
    if (!source || reduced.matches) return Promise.resolve();
    const flying = document.createElement('div');
    flying.className = 'flying-gift';
    flying.style.left = source.x + 'px';
    flying.style.top = source.y + 'px';
    flying.innerHTML = App.tree.ornament(style, false);
    $('flight-layer').append(flying);
    const dx = innerWidth * .5 - source.x;
    const dy = innerHeight * .46 - source.y;
    const animation = flying.animate([
      { transform: 'translate(0, 0) scale(.8)', opacity: 1 },
      { transform: `translate(${dx * .45}px, ${dy * .3 - 85}px) rotate(-13deg) scale(1.24)`, opacity: 1, offset: .47 },
      { transform: `translate(${dx}px, ${dy}px) rotate(5deg) scale(2.25)`, opacity: .82, offset: .91 },
      { transform: `translate(${dx}px, ${dy}px) scale(2.4)`, opacity: 0 }
    ], { duration: 730, easing: 'cubic-bezier(.17,.54,.39,1)', fill: 'forwards' });
    return animation.finished.catch(() => {}).finally(() => flying.remove());
  }

  async function startDraw(id) {
    if (phase !== 'idle' || turning || limitReached() || document.querySelector('dialog[open]')) return;
    const pool = inventory();
    const manual = typeof id === 'number';
    const target = manual ? pool.active.find(slot => slot.id === id) : random(pool.active);
    if (!target || !pool.eligible.length) return;
    if (state.config.gameUnlock && state.chances < 1) {
      openGames(manual);
      return;
    }
    if (manual && App.tree.isBack(id)) {
      turning = true;
      render();
      const moved = await App.tree.face(id);
      turning = false;
      render();
      if (moved) {
        App.avatar.react('rotate');
        const button = document.querySelector(`.tree-gift[data-slot="${id}"]`);
        button?.focus({ preventScroll: true });
        showToast('已经转到正面，再点一下就能摘取。');
      }
      return;
    }

    phase = 'selecting';
    const gift = weighted(pool.eligible);
    pending = { slot: target.id, style: target.style, gift: { ...gift }, mode: state.config.mode };
    branch = Math.floor(target.id / App.tree.pageSize);
    render();

    if (!manual) await App.tree.face(target.id, true);
    App.tree.spotlight(target.id);
    App.audio.sound('lift');
    const source = App.tree.locate(target.id);
    positionBurst(source, { small: true });
    await wait(manual ? 180 : 200);
    await fly(source, target.style);
    App.tree.spotlight(-1);

    phase = 'awaiting';
    ritual.setAttribute('aria-labelledby', 'ritual-title');
    $('open-box').innerHTML = App.tree.box(pending.style);
    $('open-box').classList.remove('opened');
    for (const id of ['open-box', 'open-now', 'ritual-close']) $(id).disabled = false;
    $('unboxing').hidden = false;
    $('result').hidden = true;
    ritual.showModal();
    if (state.config.gameUnlock) {
      state.chances--;
      App.save();
      write('chance-count', state.chances + ' 次');
    }
    $('open-box').focus({ preventScroll: true });
  }

  function openGames(locked = false) {
    if (phase !== 'idle' || turning || document.querySelector('dialog[open]')) return;
    App.games.open(() => {
      state.chances = Math.min(Number.MAX_SAFE_INTEGER, state.chances + 1);
      App.save();
      render();
    }, locked);
  }

  function artInto(element, gift) {
    const fallback = gift.art || '🎁';
    element.textContent = fallback;
    if (!gift.image) return;
    const image = new Image();
    image.alt = '';
    image.referrerPolicy = 'no-referrer';
    image.decoding = 'async';
    image.addEventListener('error', () => { element.textContent = fallback; }, { once: true });
    element.replaceChildren(image);
    image.src = gift.image;
  }

  function formattedTime(value) {
    const time = new Date(value);
    const two = number => String(number).padStart(2, '0');
    return `${time.getFullYear()}/${two(time.getMonth() + 1)}/${two(time.getDate())} ${two(time.getHours())}:${two(time.getMinutes())}`;
  }

  async function animateCashRoll(record, fresh) {
    const token = ++rollToken;
    const { gift } = record;
    const rollBox = $('result-roll');
    const digitsEl = $('roll-digits');
    const amount = Math.floor(Number(gift.rollAmount) || 0);
    if (amount <= 0) {
      rollBox.hidden = true;
      rollBox.classList.remove('rolling', 'settled');
      return;
    }
    const target = String(amount);
    const len = Math.max(3, target.length);
    const padTarget = target.padStart(len, '0');
    rollBox.hidden = false;
    rollBox.title = '点击可重播随机摇号动效';

    if (!fresh || reduced.matches) {
      rollBox.classList.remove('rolling');
      rollBox.classList.add('settled');
      digitsEl.textContent = target;
      return;
    }

    rollBox.classList.remove('settled');
    rollBox.classList.add('rolling');
    write('result-name', '惊喜随机现金红包');
    write('result-message', '正在为你随机摇出圣诞专属红包金额…');
    $('result-reaction').hidden = true;
    $('save-card').disabled = true;

    const luckyPool = ['168', '188', '268', '288', '366', '520', '666', '688', '777', '999'];
    const totalSteps = 22;
    for (let step = 0; step < totalSteps; step++) {
      if (token !== rollToken) return;
      let display = '';
      if (step < 11 && len === 3) {
        display = luckyPool[(step + Math.floor(Math.random() * luckyPool.length)) % luckyPool.length];
      } else {
        const lockedCount = step < 11 ? 0 : step < 16 ? Math.max(1, len - 2) : Math.max(2, len - 1);
        for (let i = 0; i < len; i++) {
          if (i < lockedCount) {
            display += padTarget[i];
          } else {
            const minDigit = i === 0 ? 1 : 0;
            let d = String(minDigit + Math.floor(Math.random() * (10 - minDigit)));
            if (i === len - 1 && step === totalSteps - 1 && d === padTarget[i]) {
              d = String((Number(d) + 1) % 10);
            }
            display += d;
          }
        }
      }
      digitsEl.textContent = display;
      App.audio.sound('tick', step % 7);
      const delay = step < 11 ? 48 : step < 16 ? 78 : 115 + (step - 16) * 24;
      await wait(delay);
    }
    if (token !== rollToken) return;

    digitsEl.textContent = target;
    rollBox.classList.remove('rolling');
    void rollBox.offsetWidth;
    rollBox.classList.add('settled');
    write('result-name', gift.name || `现金 ${target} 大红包`);
    write('result-message', gift.message);
    $('save-card').disabled = false;
    App.audio.sound('reveal');
    const rect = rollBox.getBoundingClientRect();
    if (rect.width > 0) {
      App.scene.spawnCelebrationBurst(rect.x + rect.width / 2, rect.y + rect.height / 2, { inside: true });
    }
    $('result-reaction').hidden = false;
    write('result-reaction', App.avatar.react('gift', gift.name || `现金 ${target} 大红包`));
  }

  function reveal(record, fresh = false) {
    currentCard = record;
    phase = 'result';
    const { gift } = record;
    const hasRoll = Math.floor(Number(gift.rollAmount) || 0) > 0;
    $('unboxing').hidden = true;
    $('result').hidden = false;
    ritual.setAttribute('aria-labelledby', 'result-name');
    artInto($('result-art'), gift);
    write('result-tag', gift.tag);
    write('result-name', gift.name || '未命名礼物');
    write('result-message', gift.message);
    write('result-time', formattedTime(record.time));
    $('result-time').dateTime = record.time;
    write('result-redeem', record.redeem);
    $('save-card').disabled = false;
    $('result-reaction').hidden = !fresh || hasRoll;
    if (fresh && !hasRoll) write('result-reaction', App.avatar.react('gift', gift.name || '这份星愿'));
    $('ritual-close').disabled = false;
    if (!ritual.open) ritual.showModal();
    animateCashRoll(record, fresh);
    $('keep-gift').focus({ preventScroll: true });
  }

  async function unwrap() {
    if (phase !== 'awaiting' || !pending) return;
    phase = 'opening';
    const record = {
      ...pending, time: new Date().toISOString(), redeem: state.config.redeem
    };
    state.history.push(record);
    App.save();

    for (const id of ['open-box', 'open-now', 'ritual-close']) $(id).disabled = true;
    $('open-box').classList.add('opened');
    App.audio.sound('reveal');
    const rect = $('open-box').getBoundingClientRect();
    App.scene.spawnCelebrationBurst(rect.x + rect.width / 2, rect.y + rect.height * .43, { inside: true });
    await wait(790);
    reveal(record, true);
    render();
  }

  function closeRitual() {
    if (phase === 'opening') return;
    ritual.close();
  }

  function showBag() {
    if (phase !== 'idle') return;
    write('bag-empty', '礼袋还是空的，去树上摘一份星愿吧。');
    $('bag-empty').hidden = !!state.history.length;
    $('bag-list').replaceChildren(...state.history.slice().reverse().map(record => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'bag-item';
      button.innerHTML = '<span class="bag-art"></span><span><strong></strong><small></small></span>' + iconArrow;
      artInto(button.firstElementChild, record.gift);
      button.querySelector('strong').textContent = record.gift.name || '未命名礼物';
      button.querySelector('small').textContent = [record.gift.tag, formattedTime(record.time)].filter(Boolean).join(' · ');
      button.addEventListener('click', () => { bag.close(); reveal(record); });
      item.append(button);
      return item;
    }));
    bag.showModal();
  }

  function safeExportImage(url) {
    if (!url) return Promise.resolve(null);
    return new Promise(resolve => {
      const image = new Image();
      const timeout = setTimeout(() => resolve(null), 3000);
      const done = value => { clearTimeout(timeout); resolve(value); };
      image.crossOrigin = 'anonymous';
      image.referrerPolicy = 'no-referrer';
      image.onload = () => done(image);
      image.onerror = () => done(null);
      image.src = url;
    });
  }

  function wrapCanvas(ctx, value, maxWidth) {
    return String(value || '').split(/\r?\n/).flatMap(paragraph => {
      const lines = [];
      const measured = ctx.measureText(paragraph).width;
      const lineCount = Math.max(1, Math.ceil(measured / maxWidth));
      const lineWidth = Math.min(maxWidth, measured * 1.1 / lineCount);
      let line = '';
      for (const char of paragraph) {
        if (line.length && ctx.measureText(line + char).width > lineWidth) {
          if (/^[，。！？；：、）】》」』…,.!?;:)]$/u.test(char) && ctx.measureText(line + char).width <= maxWidth) {
            line += char;
            continue;
          }
          const previous = Array.from(line);
          const carry = /^[，。！？；：、）】》」』…,.!?;:)]$/u.test(char) && previous.length > 1 ? previous.pop() : '';
          lines.push(previous.join(''));
          line = carry;
        }
        line += char;
      }
      lines.push(line);
      return lines;
    });
  }

  async function saveCard() {
    const record = currentCard;
    if (!record || $('save-card').disabled) return;
    const button = $('save-card');
    button.disabled = true;
    button.textContent = '正在绘制兑换纪念卡…';
    try {
      const { gift } = record;
      const image = await safeExportImage(gift.image);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const serif = getComputedStyle(document.documentElement).getPropertyValue('--display').trim();
      const sans = getComputedStyle(document.documentElement).getPropertyValue('--body').trim();
      const width = 1000;
      ctx.font = '600 55px ' + serif;
      const titles = wrapCanvas(ctx, gift.name || '未命名礼物', 760);
      ctx.font = '34px ' + serif;
      const lines = wrapCanvas(ctx, gift.message, 752);
      ctx.font = '25px ' + sans;
      const redeemLines = wrapCanvas(ctx, record.redeem, 740);
      const hasRoll = Math.floor(Number(gift.rollAmount) || 0) > 0;
      const rollExtra = hasRoll ? 92 : 0;
      const titleHeight = titles.length * 73;
      const textHeight = lines.length * 52;
      const height = 746 + rollExtra + titleHeight + textHeight + redeemLines.length * 39;
      canvas.width = width;
      canvas.height = height;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const backdrop = ctx.createLinearGradient(0, 0, width, height);
      backdrop.addColorStop(0, '#fff4df');
      backdrop.addColorStop(.50, '#f8e9d5');
      backdrop.addColorStop(1, '#ebcba7');
      ctx.fillStyle = backdrop;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#9a6542';
      ctx.lineWidth = 3;
      ctx.strokeRect(32, 32, width - 64, height - 64);
      ctx.strokeStyle = '#c19b6e';
      ctx.lineWidth = 1;
      ctx.strokeRect(44, 44, width - 88, height - 88);

      for (const flip of [-1, 1]) {
        ctx.save();
        ctx.translate(500, 139);
        ctx.scale(flip, 1);
        ctx.strokeStyle = '#5e7763';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(45, 4);
        ctx.quadraticCurveTo(111, 11, 198, -39);
        for (let i = 0; i < 11; i++) {
          const x = 64 + i * 10.8, y = 4 - i ** 1.45 * 1.02;
          ctx.moveTo(x, y);
          ctx.lineTo(x + 20, y - 20);
          ctx.moveTo(x + 4, y);
          ctx.lineTo(x + 25, y + 7);
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#ac764a';
      ctx.font = '48px Georgia, serif';
      ctx.fillText('✦', 500, 130);
      ctx.fillStyle = '#7d4d39';
      ctx.font = 'italic 36px Georgia, serif';
      ctx.fillText('Merry Christmas', 500, 200);

      const photo = ctx.createRadialGradient(500, 381, 12, 500, 381, 240);
      photo.addColorStop(0, '#f3c97f');
      photo.addColorStop(.61, '#f5dfbb');
      photo.addColorStop(1, '#fbefdc');
      ctx.fillStyle = photo;
      ctx.fillRect(112, 246, 776, 260);
      ctx.strokeStyle = '#c7a078';
      ctx.strokeRect(112, 246, 776, 260);
      if (image) {
        const scale = Math.min(590 / image.naturalWidth, 232 / image.naturalHeight);
        const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
        ctx.drawImage(image, (width - w) / 2, 376 - h / 2, w, h);
      } else {
        ctx.font = '128px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        ctx.fillText(gift.art || '🎁', 500, 379, 670);
      }

      if (gift.tag) {
        ctx.font = '26px ' + sans;
        const badgeWidth = Math.min(750, ctx.measureText(gift.tag).width + 60);
        ctx.beginPath();
        ctx.roundRect(500 - badgeWidth / 2, 526, badgeWidth, 52, 26);
        ctx.strokeStyle = '#ba8858';
        ctx.stroke();
        ctx.fillStyle = '#825032';
        ctx.fillText(gift.tag, 500, 553, 711);
      }
      ctx.fillStyle = '#522b3d';
      ctx.font = '600 55px ' + serif;
      titles.forEach((line, index) => ctx.fillText(line, 500, 614 + index * 73));
      if (hasRoll) {
        const rollText = String(Math.floor(Number(gift.rollAmount)));
        ctx.font = '700 48px Georgia, ' + serif;
        const boxW = Math.max(250, ctx.measureText('¥ ' + rollText).width + 86);
        const boxY = 588 + titleHeight;
        const grad = ctx.createLinearGradient(500 - boxW / 2, boxY, 500 + boxW / 2, boxY + 72);
        grad.addColorStop(0, '#8b2332');
        grad.addColorStop(.52, '#b53545');
        grad.addColorStop(1, '#781c2b');
        ctx.beginPath();
        ctx.roundRect(500 - boxW / 2, boxY, boxW, 72, 20);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#f4cf8b';
        ctx.stroke();
        ctx.fillStyle = '#fff3ca';
        ctx.fillText('¥ ' + rollText, 500, boxY + 38);
      }
      ctx.fillStyle = '#644239';
      ctx.font = '34px ' + serif;
      lines.forEach((line, index) => ctx.fillText(line, 500, 607 + titleHeight + rollExtra + index * 52));

      const y = 616 + titleHeight + rollExtra + textHeight;
      ctx.strokeStyle = '#af805e';
      ctx.beginPath();
      ctx.moveTo(200, y);
      ctx.lineTo(800, y);
      ctx.stroke();
      ctx.fillStyle = '#6b3c43';
      ctx.font = '25px ' + sans;
      ctx.fillText('星愿摘取时刻 · ' + formattedTime(record.time), 500, y + 36);
      ctx.fillStyle = '#684b45';
      ctx.font = '25px ' + sans;
      redeemLines.forEach((line, index) => ctx.fillText(line, 500, y + 78 + index * 39));

      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Canvas did not produce a PNG');
      const filename = (gift.name || '未命名礼物').replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').trim().replace(/[ .]+$/, '') || '礼物';
      App.download(blob, '圣诞星愿-' + filename + '.png');
    } catch {
      button.textContent = '保存失败，点击重试';
      return;
    } finally {
      button.disabled = false;
    }
    button.textContent = '保存高清兑换纪念卡 (PNG)';
  }

  function labelForGift(gift) {
    return (gift.art || '🎁') + ' ' + (gift.name || '未命名礼物') + (gift.finale ? ' · 压轴' : '');
  }

  function editor(openIds = new Set()) {
    const gifts = state.config.gifts;
    const fields = gifts.map((gift, index) => {
      const details = document.createElement('details');
      details.className = 'gift-form';
      details.dataset.giftId = gift.id;
      details.open = openIds.has(gift.id);
      details.innerHTML = `<summary></summary>
        <div class="gift-form-body">
          <div class="admin-actions">
            <button type="button" class="secondary" data-action="up">↑ 上移</button>
            <button type="button" class="secondary" data-action="down">↓ 下移</button>
            <button type="button" class="secondary" data-action="delete">删除此礼物</button>
          </div>
          <div class="form-grid">
            <label>名称<input data-field="name" maxlength="80"></label>
            <label>标签<input data-field="tag" maxlength="40"></label>
            <label>图标 Emoji<input data-field="art" maxlength="30"></label>
            <label>自定义图片 URL<input data-field="image" type="url" maxlength="2048" placeholder="https://…"></label>
            <div class="emoji-picker wide" aria-label="选择礼物图标"></div>
            <label>树上礼盒配色<select data-field="style"></select></label>
            <label>实物库存（1～10）<input data-field="stock" type="number" min="1" max="10" step="1"></label>
            <label>抽取权重<input data-field="weight" type="number" min="0" step="any"></label>
            <label>随机滚动定格金额（0 为关闭）<input data-field="rollAmount" type="number" min="0" max="9999999" step="1"></label>
            <label class="check wide"><input data-field="finale" type="checkbox">压轴大奖（不放回模式留到最后）</label>
            <label class="wide">专属甜蜜寄语<textarea data-field="message" rows="2" maxlength="500"></textarea></label>
          </div>
        </div>`;
      details.querySelector('summary').textContent = labelForGift(gift);
      details.querySelector('[data-action="up"]').disabled = index === 0;
      details.querySelector('[data-action="down"]').disabled = index === gifts.length - 1;
      details.querySelector('[data-field="style"]').replaceChildren(...Object.entries(App.styles).map(([key, name]) => new Option(name, key)));
      details.querySelector('.emoji-picker').replaceChildren(...emojis.map(emoji => {
        const choice = document.createElement('button');
        choice.type = 'button';
        choice.textContent = choice.dataset.emoji = emoji;
        choice.setAttribute('aria-label', '使用图标 ' + emoji);
        return choice;
      }));
      for (const input of details.querySelectorAll('[data-field]')) {
        if (input.type === 'checkbox') input.checked = gift[input.dataset.field];
        else input.value = gift[input.dataset.field];
      }
      return details;
    });
    $('gift-editor').replaceChildren(...fields);
  }

  const openGiftIds = () => new Set(Array.from($('gift-editor').querySelectorAll('details[open]'), row => row.dataset.giftId));

  function openAdmin() {
    if (admin.open || phase !== 'idle' || document.querySelector('dialog[open]')) return;
    for (const input of form.querySelectorAll('[name]')) {
      if (input.type === 'checkbox') input.checked = state.config[input.name];
      else input.value = state.config[input.name];
    }
    write('admin-feedback', '');
    write('prep-status', '');
    $('share-fallback').hidden = true;
    editor();
    admin.showModal();
  }

  function updateConfig(message) {
    state.config = App.normalize(state.config);
    const saved = App.save();
    render();
    if (admin.open && (!saved || message)) {
      write('admin-feedback', saved ? message : '浏览器未允许保存设置，本次打开期间仍可体验。');
    }
  }

  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', event => {
    const input = event.target;
    if (!input.name && !input.dataset.field) return;
    if (input.type === 'number' && input.value === '') return;
    const value = input.type === 'checkbox' ? input.checked : input.type === 'number' ? input.valueAsNumber : input.value;
    if (input.name) {
      state.config[input.name] = value;
      updateConfig(input.name === 'girlfriendMode' && input.checked ? '女友模式已开启。可通过徽章五连点、Shift + S 或 ?admin=1 打开后台。' : undefined);
      return;
    }
    const details = input.closest('details');
    const gift = state.config.gifts.find(item => item.id === details.dataset.giftId);
    if (!gift) return;
    gift[input.dataset.field] = value;
    details.querySelector('summary').textContent = labelForGift(gift);
    updateConfig();
  });
  form.addEventListener('change', event => {
    const input = event.target;
    if (input.type !== 'number') return;
    const source = input.name ? state.config : state.config.gifts.find(item => item.id === input.closest('details').dataset.giftId);
    if (source) input.value = source[input.name || input.dataset.field];
  });

  $('gift-editor').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const details = button.closest('details');
    if (button.dataset.emoji) {
      const input = details.querySelector('[data-field="art"]');
      input.value = button.dataset.emoji;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const gifts = state.config.gifts;
    const index = gifts.findIndex(gift => gift.id === details.dataset.giftId);
    const keepOpen = openGiftIds();
    if (button.dataset.action === 'delete') gifts.splice(index, 1);
    if (button.dataset.action === 'up' && index > 0) [gifts[index - 1], gifts[index]] = [gifts[index], gifts[index - 1]];
    if (button.dataset.action === 'down' && index < gifts.length - 1) [gifts[index + 1], gifts[index]] = [gifts[index], gifts[index + 1]];
    updateConfig();
    editor(keepOpen);
  });

  $('add-gift').addEventListener('click', () => {
    const id = 'gift-' + Array.from(crypto.getRandomValues(new Uint32Array(2)), value => value.toString(36)).join('');
    state.config.gifts.push({ id, name: '新的圣诞礼物', art: '🎁', style: 'rose', stock: 1, weight: 20 });
    const open = openGiftIds().add(id);
    updateConfig();
    editor(open);
    $('gift-editor').lastElementChild.querySelector('[data-field="name"]').focus();
  });

  $('restore-gifts').addEventListener('click', () => {
    if (!confirm('恢复默认的 6 件礼物？现有的礼物配置将被替换，已抽记录会保留。')) return;
    state.config.gifts = App.defaultGifts();
    updateConfig('已恢复默认礼物。');
    editor();
  });

  function resetProgress(prepareForHer) {
    if (phase !== 'idle' || turning) return;
    state.history = [];
    state.chances = state.config.initialChances;
    state.letterRead = false;
    branch = 0;
    App.games.reset();
    App.avatar.reset();
    App.tree.resetAngle();
    if (prepareForHer) state.config.girlfriendMode = true;
    const saved = App.save();
    render();

    const message = prepareForHer
      ? '已恢复全新未选状态并隐藏后台。连点左上角徽章 5 次或按 Shift+S 可重新打开。'
      : '已恢复未选礼物初始状态。';
    const status = saved ? message : message + ' 当前浏览器未允许保存。';
    if (prepareForHer) {
      admin.close();
      ($('draw-button').disabled ? $('brand') : $('draw-button')).focus({ preventScroll: true });
    }
    if (admin.open) write('prep-status', status);
    else showToast(status);
  }

  $('quick-reset-button').addEventListener('click', () => {
    if (state.config.girlfriendMode || document.querySelector('dialog[open]')) return;
    if (!state.history.length && state.chances === state.config.initialChances && !state.letterRead && !App.games.hasProgress()) {
      showToast('当前已是未选礼物的全新状态。');
      return;
    }
    resetProgress(false);
  });
  $('reset-draws').addEventListener('click', () => resetProgress(false));
  $('reset-and-hide').addEventListener('click', () => resetProgress(true));
  $('grant-chance').addEventListener('click', () => {
    state.chances = Math.min(Number.MAX_SAFE_INTEGER, state.chances + 1);
    updateConfig(`已赠送 1 次机会，当前可摘 ${state.chances} 次。`);
  });

  $('share-button').addEventListener('click', async () => {
    const url = App.shareURL();
    const input = $('share-url');
    let copied = false;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      $('share-fallback').hidden = false;
      input.value = url;
      input.focus();
      input.select();
      try { copied = document.execCommand('copy'); } catch { /* 保留选中的链接以便手动复制。 */ }
    }
    if (copied) $('share-fallback').hidden = true;
    const help = location.protocol === 'file:' ? ' 当前是本地文件地址。公开分享时，请在部署后的网页重新复制链接。' : '';
    write('admin-feedback', (copied ? '分享链接已复制。' : '请手动复制上方链接。') + help);
  });
  $('export-js').addEventListener('click', () => App.exportConfig('js'));
  $('export-json').addEventListener('click', () => App.exportConfig('json'));

  $('theme-button').addEventListener('click', () => {
    $('theme-menu').hidden = !$('theme-menu').hidden;
    $('theme-button').setAttribute('aria-expanded', String(!$('theme-menu').hidden));
  });
  const closeThemes = () => {
    $('theme-menu').hidden = true;
    $('theme-button').setAttribute('aria-expanded', 'false');
  };
  document.addEventListener('click', event => { if (!event.target.closest('.theme-control')) closeThemes(); });
  $('theme-menu').addEventListener('click', event => {
    const button = event.target.closest('[data-theme-choice]');
    if (!button) return;
    state.config.theme = button.dataset.themeChoice;
    updateConfig();
    closeThemes();
    $('theme-button').focus();
  });
  $('snow-button').addEventListener('click', () => {
    const modes = Object.keys(App.snow);
    state.config.snow = modes[(modes.indexOf(state.config.snow) + 1) % modes.length];
    updateConfig();
  });

  $('music-button').addEventListener('click', async () => {
    state.music = !App.audio.isPlaying();
    if (state.music) await App.audio.play();
    else App.audio.pause();
    App.save();
    musicUI();
  });
  const startMusic = async () => {
    if (state.music && !App.audio.isPlaying()) await App.audio.play();
    musicUI();
  };
  document.addEventListener('click', event => {
    if (!event.target.closest('#music-button')) startMusic();
  }, { capture: true });

  $('brand').addEventListener('click', () => {
    const now = Date.now();
    brandClicks = brandClicks.filter(click => now - click < 2300);
    brandClicks.push(now);
    if (brandClicks.length >= 5) { brandClicks = []; openAdmin(); }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('theme-menu').hidden) closeThemes();
    if (event.shiftKey && !event.ctrlKey && !event.metaKey && event.code === 'KeyS' &&
      !event.target.closest?.('textarea, input, select, [contenteditable]')) {
      event.preventDefault();
      openAdmin();
    }
  });

  $('admin-button').addEventListener('click', openAdmin);
  $('branch-prev').addEventListener('click', () => { branch--; render(); });
  $('branch-next').addEventListener('click', () => { branch++; render(); });
  $('draw-button').addEventListener('click', startDraw);
  $('more-games').addEventListener('click', () => openGames());
  $('open-box').addEventListener('click', unwrap);
  $('open-now').addEventListener('click', unwrap);
  $('ritual-close').addEventListener('click', closeRitual);
  $('keep-gift').addEventListener('click', () => {
    closeRitual();
    showToast('星愿已收进你的圣诞礼袋');
  });
  $('save-card').addEventListener('click', saveCard);
  $('result-roll').addEventListener('click', () => {
    if (currentCard && !$('result-roll').classList.contains('rolling')) animateCashRoll(currentCard, true);
  });
  ritual.addEventListener('cancel', event => { if (phase === 'opening') event.preventDefault(); });
  ritual.addEventListener('close', () => {
    rollToken++;
    $('save-card').disabled = false;
    pending = null;
    currentCard = null;
    phase = 'idle';
    render();
    const focus = $('draw-button').disabled ? $('bag-button') : $('draw-button');
    focus.focus({ preventScroll: true });
  });
  $('bag-button').addEventListener('click', showBag);
  $('letter-button').addEventListener('click', () => {
    if (phase !== 'idle') return;
    state.letterRead = true;
    App.save();
    $('letter-button').classList.remove('unread');
    letter.showModal();
  });
  for (const dialog of [letter, bag, admin]) {
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  }

  render();
  musicUI();
  if (new URLSearchParams(location.search).get('admin') === '1') openAdmin();
})();
