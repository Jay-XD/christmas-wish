(() => {
  'use strict';

  const App = window.XmasApp;
  const sky = document.getElementById('night-sky');
  const tree = document.getElementById('tree');
  const effects = document.getElementById('effects');
  const ritualEffects = document.getElementById('ritual-effects');
  const gameEffects = document.getElementById('game-effects');
  const effectLayers = [effects, ritualEffects, gameEffects];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lights = {
    starlit: ['94,111,236', '166,110,206', '245,145,166', '#121d37', '#080f20'],
    aurora: ['47,217,183', '112,116,236', '134,208,247', '#102b35', '#081b29'],
    velvet: ['160,68,110', '224,112,151', '255,170,101', '#2e1a30', '#170b1b']
  };
  const TAU = Math.PI * 2;
  const snowCounts = { light: [64, 29, 9], flurry: [120, 72, 26], storm: [208, 125, 44] };
  const palette = ['#ffe0a0', '#fff4de', '#ffa9c9', '#ffd192'];
  const scenery = document.createElement('canvas');
  const aurora = document.createElement('canvas');
  const snowGlow = document.createElement('canvas');
  let width, height, theme, snowMode, treeBounds, flakes = [], stars = [], stardust = [], wind = 0, targetWind = 0;
  let previous = 0, lastMotion = 0, meteorAt = 5000, meteor, frame;
  const particles = [];

  function setup(canvas, w, h, ratio) {
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return ctx;
  }

  function randomFrom(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function glow(ctx, x, y, radius, rgb, alpha) {
    const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
    fill.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
    fill.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = fill;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function moon(ctx, tint) {
    const radius = Math.min(30, Math.max(17, treeBounds.width * .047));
    const x = Math.min(width - radius * 2, treeBounds.x + treeBounds.width * .83);
    const y = treeBounds.y + treeBounds.height * .135;
    glow(ctx, x, y, radius * 5.4, tint, .29);
    glow(ctx, x, y, radius * 2.45, '255,224,179', .27);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-.24);
    ctx.scale(radius, radius);
    const sheen = ctx.createLinearGradient(-1, -1, .62, .93);
    sheen.addColorStop(0, '#fff0d6');
    sheen.addColorStop(.5, '#ffe5b8');
    sheen.addColorStop(1, '#dcb2bd');
    ctx.globalAlpha = .85;
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.moveTo(.26, -.97);
    ctx.bezierCurveTo(-.32, -.68, -.49, -.14, -.22, .34);
    ctx.bezierCurveTo(.03, .77, .55, .83, .93, .49);
    ctx.bezierCurveTo(.66, .98, -.06, 1.19, -.58, .76);
    ctx.bezierCurveTo(-1.26, .24, -1.02, -.86, .26, -.97);
    ctx.fill();
    ctx.restore();
  }

  function pine(ctx, x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    for (const side of [-1, 1]) {
      if (side === 1) ctx.moveTo(x, y - size);
      for (let i = 1; i <= 7; i++) {
        const tier = i / 7;
        ctx.quadraticCurveTo(x + side * size * tier * .10, y - size * (1 - tier + .13), x + side * size * tier * .28, y - size * (1 - tier));
        ctx.lineTo(x + side * size * tier * .105, y - size * (1 - tier + .019));
      }
      ctx.lineTo(x, y + size * .09);
      ctx.closePath();
    }
    ctx.fill();
  }

  function horizon(ctx, ridge, color, seed, scale) {
    const random = randomFrom(seed);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, height + 5);
    ctx.lineTo(0, ridge(0));
    for (let x = 8; x <= width + 8; x += 8) ctx.lineTo(x, ridge(x));
    ctx.lineTo(width, height + 5);
    ctx.fill();
    const separation = Math.max(10, width / 85);
    for (let x = -12; x <= width + 20; x += separation) {
      pine(ctx, x + random() * 11, ridge(x) + 5, (17 + random() ** 2 * 95) * scale);
    }
  }

  function renderBackdrops() {
    const [blue, violet, pink, distant, near] = lights[theme];
    const ctx = setup(scenery, width, height, 1);
    const a = setup(aurora, width, height * .66, .65);
    const random = randomFrom(471);
    glow(ctx, width * .27, height * .48, Math.max(220, width * .39), blue, .13);
    glow(ctx, width * .53, height * .24, Math.max(180, width * .46), violet, .155);
    for (let i = 0; i < 23; i++) {
      const x = random() * width;
      const y = height * (.19 + random() * .66);
      const radius = 12 + random() ** 3 * 47;
      glow(ctx, x, y, radius, i % 2 ? pink : '255,197,133', .045 + random() * .11);
    }
    moon(ctx, pink);
    horizon(ctx, x => height * .85 + 39 * Math.sin(x / width * 3.6) + 14 * Math.sin(x / width * 13), distant, 801, .92);
    horizon(ctx, x => height * .94 + 32 * Math.sin(x / width * 6 + .4) - 11 * Math.cos(x / width * 17), near, 299, 1.17);

    for (let i = 0; i < 17; i++) {
      const offset = i * 3.2;
      a.beginPath();
      a.moveTo(-80, height * .32 + offset);
      a.bezierCurveTo(width * .22, height * .02 + offset, width * .31, height * .34 + offset, width * .56, height * .19 + offset);
      a.bezierCurveTo(width * .77, height * .06 + offset, width * .84, height * .22 + offset, width + 30, height * .12 + offset);
      const gradient = a.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, 'rgba(' + blue + ',0)');
      gradient.addColorStop(.25, 'rgba(' + blue + ',.18)');
      gradient.addColorStop(.52, 'rgba(' + violet + ',.22)');
      gradient.addColorStop(.78, 'rgba(' + pink + ',.14)');
      gradient.addColorStop(1, 'rgba(' + violet + ',0)');
      a.strokeStyle = gradient;
      a.lineWidth = 4.5;
      a.shadowColor = 'rgba(' + blue + ',.35)';
      a.shadowBlur = 18;
      a.globalAlpha = Math.sin((i + 1) / 18 * Math.PI) * .46;
      a.stroke();
    }
  }

  function makeSnow() {
    const density = Math.max(.59, Math.min(1.32, Math.sqrt(width * height / (1440 * 900))));
    const radiusScale = width < 600 ? .79 : 1;
    flakes = snowCounts[snowMode].flatMap((count, layer) => Array.from({ length: Math.round(count * density) }, () => ({
      x: Math.random() * width, y: Math.random() * height, layer,
      speed: [10, 23, 36][layer] * (.6 + Math.random() * .94),
      radius: [.95, 2.15, 7.65][layer] * (.49 + Math.random() ** 1.2 * .65) * radiusScale,
      alpha: [.36, .49, .72][layer] + Math.random() * [.28, .27, .12][layer],
      diffuse: layer === 1 && Math.random() < .4,
      phase: Math.random() * TAU
    })));
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const bounds = tree.getBoundingClientRect();
    treeBounds = { x: bounds.left, y: bounds.top + window.scrollY, width: bounds.width, height: bounds.height };
    const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
    for (const canvas of [sky, ...effectLayers]) setup(canvas, width, height, ratio);
    const random = randomFrom(122);
    const count = Math.min(250, Math.ceil(width * height / 6000));
    stars = Array.from({ length: count }, () => ({
      x: random() * width, y: random() * height * .91, radius: .3 + random() ** 3 * 1.65, phase: random() * TAU
    }));
    stardust = Array.from({ length: Math.round(24 + treeBounds.width / 25) }, (_, i) => ({
      side: i % 2 ? -1 : 1, life: random(), speed: .024 + random() * .026,
      spread: random(), phase: random() * TAU, radius: .7 + random() ** 2 * 1.7,
      color: palette[i % palette.length]
    }));
    renderBackdrops();
    makeSnow();
  }

  function ice(ctx, x, y, radius, angle) {
    ctx.beginPath();
    for (let spoke = 0; spoke < 6; spoke++) {
      const direction = angle + spoke * TAU / 6;
      const dx = Math.cos(direction), dy = Math.sin(direction);
      const bx = x + dx * radius * .63, by = y + dy * radius * .63;
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx * radius, y + dy * radius);
      for (const side of [-1, 1]) {
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(direction + side * .91) * radius * .34, by + Math.sin(direction + side * .91) * radius * .34);
      }
    }
    ctx.stroke();
  }

  function diamond(ctx, x, y, radius) {
    ctx.beginPath();
    ctx.moveTo(x - radius, y);
    ctx.quadraticCurveTo(x, y - radius * .16, x, y - radius * 1.7);
    ctx.quadraticCurveTo(x + radius * .15, y, x + radius, y);
    ctx.quadraticCurveTo(x, y + radius * .16, x, y + radius * 1.7);
    ctx.quadraticCurveTo(x - radius * .15, y, x - radius, y);
    ctx.fill();
  }

  function drawStardust(ctx, time, dt) {
    const { x: left, y: top, width: w, height: h } = treeBounds;
    for (const mote of stardust) {
      mote.life = (mote.life + dt * mote.speed) % 1;
      const level = 1 - mote.life;
      const x = left + w * .5 + mote.side * w * (.09 + level * .27 + mote.spread * .145) +
        12 * Math.sin(mote.phase + time / 2500);
      const y = top + h * (.20 + level * .73);
      const twinkle = .62 + .38 * Math.sin(time / 770 + mote.phase);
      ctx.globalAlpha = Math.sin(mote.life * Math.PI) ** .65 * twinkle;
      ctx.fillStyle = mote.color;
      diamond(ctx, x, y, mote.radius);
      if (mote.radius > 1.6) {
        ctx.globalAlpha *= .48;
        const halo = mote.radius * 4.3;
        ctx.drawImage(snowGlow, x - halo, y - halo, halo * 2, halo * 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawSky(time, dt) {
    const ctx = sky.getContext('2d');
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = .83 + .1 * Math.sin(time / 5000);
    ctx.drawImage(aurora, 0, 6 * Math.sin(time / 4100), width, height * .66);
    ctx.globalAlpha = 1;
    ctx.drawImage(scenery, 0, 0, width, height);

    ctx.fillStyle = '#fff3dd';
    for (const star of stars) {
      ctx.globalAlpha = .23 + .63 * (.5 + .5 * Math.sin(star.phase + time / 1200));
      if (star.radius > 1.55) diamond(ctx, star.x, star.y, star.radius * 2.35);
      else {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    drawStardust(ctx, time, dt);

    if (!reduced.matches && time > meteorAt && !meteor) {
      meteor = { start: time, x: width * (.55 + Math.random() * .35), y: height * (.10 + Math.random() * .19) };
      meteorAt = time + 17000 + Math.random() * 14000;
    }
    if (meteor) {
      const progress = (time - meteor.start) / 1400;
      const x = meteor.x - progress * 205, y = meteor.y + progress * 83;
      const trail = ctx.createLinearGradient(x, y, x + 91, y - 36);
      trail.addColorStop(0, '#fff3d4');
      trail.addColorStop(1, 'rgba(255,207,167,0)');
      ctx.globalAlpha = Math.max(0, Math.sin(progress * Math.PI)) * .85;
      ctx.strokeStyle = trail;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 91, y - 36);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (progress >= 1) meteor = null;
    }

    wind += (targetWind - wind) * .05;
    targetWind *= .98;
    ctx.strokeStyle = '#edf5ff';
    ctx.fillStyle = '#eef4ff';
    for (const flake of flakes) {
      const { layer, radius, phase } = flake;
      flake.x += (Math.sin(time / 1530 + phase) * (4 + 4 * layer) + wind * (layer + .3)) * dt;
      flake.y += flake.speed * dt;
      if (flake.y > height + 10) { flake.y = -10; flake.x = Math.random() * width; }
      if (flake.x > width + 10) flake.x = -10;
      if (flake.x < -10) flake.x = width + 10;
      ctx.globalAlpha = flake.alpha;
      if (layer === 2) {
        ctx.lineWidth = .55 + radius * .065;
        ice(ctx, flake.x, flake.y, radius, phase + time / 3100);
      } else if (flake.diffuse) {
        const halo = radius * 3.7;
        ctx.drawImage(snowGlow, flake.x - halo, flake.y - halo, halo * 2, halo * 2);
      } else {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, radius, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function heart(ctx, x, y, radius) {
    ctx.beginPath();
    ctx.moveTo(x, y + radius);
    ctx.bezierCurveTo(x - radius * 2, y - radius * .1, x - radius, y - radius * 1.7, x, y - radius * .55);
    ctx.bezierCurveTo(x + radius, y - radius * 1.7, x + radius * 2, y - radius * .1, x, y + radius);
    ctx.fill();
  }

  function drawParticles(dt) {
    for (const canvas of effectLayers) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, width, height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (p.canvas !== canvas) continue;
        p.life -= dt;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.vx *= Math.pow(.55, dt);
        ctx.globalAlpha = Math.min(1, p.life * 2) * p.alpha;
        ctx.fillStyle = ctx.strokeStyle = p.color;
        if (p.shape === 1) heart(ctx, p.x, p.y, p.size);
        else if (p.shape === 2) { ctx.lineWidth = .85; ice(ctx, p.x, p.y, p.size * 1.6, p.life); }
        else diamond(ctx, p.x, p.y, p.size);
      }
      ctx.globalAlpha = 1;
    }
  }

  function animate(time) {
    const dt = Math.min(.034, (time - (previous || time)) / 1000);
    previous = time;
    drawSky(time, reduced.matches ? 0 : dt);
    drawParticles(dt);
    if (!reduced.matches || particles.length) frame = requestAnimationFrame(animate);
    else frame = null;
  }

  function refresh() {
    if (width && !frame) frame = requestAnimationFrame(animate);
  }

  function setAtmosphere(nextTheme, nextSnow) {
    if (theme === nextTheme && snowMode === nextSnow) return;
    theme = nextTheme;
    snowMode = nextSnow;
    if (width) { renderBackdrops(); makeSnow(); }
    else resize();
    refresh();
  }

  function spawnCelebrationBurst(x, y, { inside = false, small = false } = {}) {
    const canvas = inside === 'game' ? gameEffects : inside ? ritualEffects : effects;
    const count = reduced.matches ? 16 : small ? 28 : 185;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * TAU;
      const speed = (small ? 35 : 95) + Math.random() ** .7 * (small ? 112 : 540);
      particles.push({
        canvas, x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 35,
        color: palette[i % palette.length], alpha: .53 + Math.random() * .47, shape: i % 7 > 2 ? 0 : i % 3,
        size: 1 + Math.random() * (small ? 2 : 4), life: .48 + Math.random() * (small ? .55 : 1.7), gravity: 82
      });
    }
    refresh();
  }

  window.addEventListener('resize', () => {
    if (!theme) return;
    resize();
    refresh();
  }, { passive: true });
  window.addEventListener('pointermove', event => {
    if (reduced.matches || event.timeStamp - lastMotion < 27) return;
    lastMotion = event.timeStamp;
    targetWind = (event.clientX / width - .5) * 34;
    particles.push({
      canvas: document.getElementById('ritual').open ? ritualEffects : effects,
      x: event.clientX, y: event.clientY, color: '#ffe0a0', alpha: .71, shape: 0,
      size: 1 + Math.random() * 1.75, life: .42, vx: (Math.random() - .5) * 33, vy: -12, gravity: 15
    });
  }, { passive: true });
  reduced.addEventListener('change', refresh);
  glow(setup(snowGlow, 40, 40, 1), 20, 20, 20, '236,244,255', .98);
  App.scene = { setAtmosphere, spawnCelebrationBurst };
})();
