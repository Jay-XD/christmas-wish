(() => {
  'use strict';

  const App = window.XmasApp;
  const root = document.getElementById('avatar');
  root.innerHTML = `<div class="avatar-bubble"><strong></strong><p aria-live="polite"></p></div>
    <button class="avatar-button" type="button">
      <svg viewBox="0 0 160 185" aria-hidden="true" class="avatar-art">
        <defs>
          <linearGradient id="aj-coat" x2=".93" y2="1"><stop stop-color="#91a798"/><stop offset=".49" stop-color="#577e76"/><stop offset="1" stop-color="#28484f"/></linearGradient>
          <linearGradient id="aj-skin" x2=".55" y2="1"><stop stop-color="#ffebd2"/><stop offset=".74" stop-color="#f8c9a8"/><stop offset="1" stop-color="#e7a294"/></linearGradient>
          <linearGradient id="aj-hair" x2=".7" y2="1"><stop stop-color="#bb8057"/><stop offset=".42" stop-color="#805340"/><stop offset="1" stop-color="#4a2e30"/></linearGradient>
          <linearGradient id="aj-red" x2=".7" y2="1"><stop stop-color="#d88280"/><stop offset=".53" stop-color="#ae4d5d"/><stop offset="1" stop-color="#78354b"/></linearGradient>
          <radialGradient id="aj-wand"><stop stop-color="#ffeba8" stop-opacity=".78"/><stop offset="1" stop-color="#ffdfa0" stop-opacity="0"/></radialGradient>
        </defs>
        <ellipse cx="75" cy="169" rx="46" ry="8" fill="#030c21" opacity=".34"/>
        <path d="M54 146h20l-2 20H51c-7-2-8-9-4-12l6-2Zm23 0h20l5 10c5 0 9 8 3 11H80z" fill="#513b42" stroke="#231e34" stroke-width="2.5"/>
        <path d="M52 153h20m9 0h17" stroke="#d7baa7" stroke-width="4" stroke-linecap="round"/>
        <path d="M52 107C37 119 34 139 42 148c5 4 12 1 16-3l35 6c6 1 13-2 12-12-1-17-9-26-20-34Z" fill="url(#aj-coat)" stroke="#283f48" stroke-width="2"/>
        <path d="M73 119v27m-17-10-7 4m41-5 6 4" fill="none" stroke="#c2c7a5" stroke-opacity=".58" stroke-width="2"/>
        <circle cx="77" cy="131" r="2.1" fill="#f6d398"/><circle cx="77" cy="142" r="2.1" fill="#f6d398"/>
        <g class="avatar-wand">
          <path d="M88 113c10 0 20 6 26 5l10-5 5 10c-10 12-21 12-32 6Z" fill="url(#aj-coat)" stroke="#29454e" stroke-width="2"/>
          <path d="M117 130 139 80" stroke="#ddac73" stroke-width="4" stroke-linecap="round"/>
          <circle cx="138" cy="81" r="23" fill="url(#aj-wand)"/>
          <path d="m139 64 3 11 11 4-11 4-6 12-2-12-10-6 11-2Z" fill="#fff1b6" stroke="#eeb36b" stroke-width="1.3"/>
          <ellipse cx="122" cy="121" rx="7" ry="6" fill="url(#aj-skin)" transform="rotate(-24 122 121)"/>
        </g>
        <path d="M44 69c-16-5-15 14-7 18l9 1m57-19c16-5 15 14 7 18l-9 1" fill="url(#aj-skin)" stroke="#b87976" stroke-width="1.4"/>
        <path d="M39 68C37 35 101 29 107 63c9 31-10 46-32 47-22 0-42-15-36-42Z" fill="url(#aj-skin)" stroke="#b87774" stroke-width="1.4"/>
        <path d="M38 74C27 68 28 51 36 39c-8 0-11-3-12-7 10 2 18-12 31-13 1-6 3-8 8-11-1 7 0 8 3 10 24-12 54 8 53 30-9-3-8 17-12 23-2-7-4-13-7-17-12 3-27 2-36-9-2 7-10 12-17 14l-5-4Z" fill="url(#aj-hair)" stroke="#4e3434" stroke-width="2"/>
        <path d="M37 45c11-15 27-15 40-19m-21 20c8-4 14-10 16-13m9 3c8 8 19 10 30 8" fill="none" stroke="#dfaa7a" stroke-opacity=".47" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="49" cy="88" rx="9" ry="4.6" fill="#ed9290" opacity=".56"/><ellipse cx="96" cy="88" rx="9" ry="4.6" fill="#ed9290" opacity=".56"/>
        <path d="M51 67q5-3 10 0m23 0q5-3 10 0" fill="none" stroke="#754d47" stroke-width="2.2" stroke-linecap="round"/>
        <g class="avatar-eyes"><g class="avatar-pupils">
          <ellipse cx="57" cy="78" rx="4.5" ry="6.2" fill="#4b3337"/><ellipse cx="89" cy="78" rx="4.5" ry="6.2" fill="#4b3337"/>
          <circle cx="58.6" cy="76" r="1.55" fill="#fff8e8"/><circle cx="90.6" cy="76" r="1.55" fill="#fff8e8"/>
        </g></g>
        <g class="avatar-glasses">
          <rect x="46" y="70.4" width="23.5" height="16.7" rx="2.4"/>
          <rect x="77" y="70.4" width="23.5" height="16.7" rx="2.4"/>
          <path d="M69.6 76.5c2.5-2.9 5.1-2.9 7.4 0m-36.6-3.4 5.1 2.2m55.4 0 5.1-2.2" fill="none" stroke-linecap="round"/>
          <path class="glasses-reflection" d="M48.5 81.4v-4l7-5h4.2Zm31 0v-4l7-5h4.2Z"/>
          <path class="glasses-rim-light" d="M48.7 70h17m13.3 0h17"/>
        </g>
        <path d="M68 93q5 6 11 0" fill="none" stroke="#a75b63" stroke-width="2.3" stroke-linecap="round"/>
        <g class="avatar-scarf">
          <path d="M89 108c11 4 16 13 25 13l-2 13c-14 0-23-7-28-14Z" fill="url(#aj-red)" stroke="#783d50" stroke-width="1.3"/>
          <path d="m100 116-5 9m13-5-5 9m8-7 4 1" stroke="#f3cfba" stroke-width="3"/>
        </g>
        <path d="M53 104q14 8 38 0l5 8c-7 12-36 12-47 3Z" fill="url(#aj-red)" stroke="#8c4a59" stroke-width="1.6"/>
        <path d="m58 108-1 10m11-9-1 11m11-11 1 11m9-12 2 8" stroke="#f9d3ba" stroke-width="2.4" opacity=".85"/>
        <g class="avatar-santa">
          <path d="M33 46C26 18 45 0 74 2c18 1 38 10 53 22l-10 11c-9-5-16-8-22-8l7 15Z" fill="url(#aj-red)" stroke="#713d4f" stroke-width="2"/>
          <path d="M31 42q33-14 69-6c6 2 8 12 2 15-25-3-44 1-64 7-9 2-13-9-7-16Z" fill="#fbedd7" stroke="#c7a8a4" stroke-width="1.5"/>
          <circle cx="124" cy="30" r="10" fill="#fff1da" stroke="#d8b8aa" stroke-width="1.4"/>
          <path d="M44 34C55 15 79 11 103 20" fill="none" stroke="#f0a0a3" stroke-opacity=".54" stroke-width="2.4" stroke-linecap="round"/>
        </g>
        <g class="avatar-reindeer" fill="none" stroke="#bb8154" stroke-width="5" stroke-linecap="round">
          <path d="M44 42Q34 28 37 13m0 16-10-7m11 0 7-9M96 39q14-15 11-29m0 18 11-8m-11 1-7-10"/>
          <path d="M43 39q26-17 54-2" stroke="#ebc39a" stroke-width="4"/>
        </g>
      </svg>
      <img class="avatar-custom" alt="" hidden referrerpolicy="no-referrer" />
      <span class="avatar-hearts" aria-hidden="true"><i>♥</i><i>♥</i><i>♥</i></span>
    </button>`;

  const bubble = root.querySelector('.avatar-bubble p');
  const button = root.querySelector('button');
  const art = root.querySelector('svg');
  const custom = root.querySelector('img');
  const lines = [
    '戳我干嘛呀～今天也是超喜欢你的一天！',
    '拖动圣诞树转一转，树背面也藏着我挂的礼物哦 ✨',
    '冷不冷？快拆开看看我给你准备了什么温暖好物！',
    '这一树的星星，最亮的那颗在看着我呀。'
  ];
  let name = '小杰';
  let animationTimer;
  let lastLine = '';
  let lastRotation = 0;
  let lastImage = '';

  function update(config) {
    name = config.avatarName || '小杰';
    root.querySelector('strong').textContent = name;
    button.setAttribute('aria-label', '和' + name + '互动');
    root.dataset.hat = config.avatarHat;
    root.classList.toggle('with-glasses', config.avatarGlasses);
    if (lastImage === config.avatarImage) return;
    lastImage = config.avatarImage;
    art.removeAttribute('hidden');
    custom.hidden = true;
    if (lastImage) custom.src = lastImage;
    else custom.removeAttribute('src');
  }

  custom.addEventListener('load', () => {
    art.setAttribute('hidden', '');
    custom.hidden = false;
  });

  function react(event, gift) {
    const messages = {
      rotate: '转到另一面啦！看看枝头上冒出了什么 ✨',
      locked: '先玩一局超简单的连连看或数独，赢取摘礼物机会吧～',
      game: '挑一个想玩的，猜猜我最喜欢哪一局？',
      win: '好厉害！又多了一次机会，回树下挑一份吧！',
      gift: `哇！拆到了「${gift}」，快拿卡片来找真·${name}兑现吧！`
    };
    if (event === 'rotate') {
      if (performance.now() - lastRotation < 1200 && lastRotation) return lastLine;
      lastRotation = performance.now();
    }
    const choices = App.state.config.gameUnlock ? [...lines, '玩一局连连看或小数独，就能解锁摘礼物机会啦～'] : lines;
    const pool = choices.filter(line => line !== lastLine);
    const line = messages[event] || pool[Math.floor(Math.random() * pool.length)];
    lastLine = bubble.textContent = line;
    root.classList.remove('avatar-cheer');
    void root.offsetWidth;
    root.classList.add('avatar-cheer');
    clearTimeout(animationTimer);
    animationTimer = setTimeout(() => root.classList.remove('avatar-cheer'), 1100);
    return line;
  }

  button.addEventListener('click', () => { react('tap'); App.audio.sound('chime'); });
  if (matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', event => {
      const bounds = button.getBoundingClientRect();
      const x = (event.clientX - bounds.left - bounds.width / 2) / 90;
      const y = (event.clientY - bounds.top - bounds.height / 2) / 100;
      root.style.setProperty('--eye-x', Math.max(-2.6, Math.min(2.6, x)) + 'px');
      root.style.setProperty('--eye-y', Math.max(-1.65, Math.min(1.65, y)) + 'px');
    }, { passive: true });
  }
  function reset() {
    clearTimeout(animationTimer);
    root.classList.remove('avatar-cheer');
    lastRotation = 0;
    lastLine = bubble.textContent = '我在树下陪你。转一转，看看藏在枝头的星愿吧。';
  }

  reset();
  App.avatar = { update, react, reset };
})();
