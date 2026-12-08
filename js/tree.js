(() => {
  'use strict';

  const App = window.XmasApp;
  const root = document.getElementById('tree');
  const TAU = Math.PI * 2;
  const pageSize = 10;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = {
    rose: ['#ffd9db', '#e492a7', '#6b304d'], ruby: ['#f3aaa5', '#a74358', '#452031'],
    emerald: ['#bbdfbe', '#497f70', '#123b3c'], crystal: ['#e2f3ff', '#8ba5c7', '#334364'],
    amber: ['#ffe3b0', '#c78a54', '#674333'], gold: ['#fff1bd', '#e1b662', '#7f502f']
  };
  const width = 720, height = 750, base = 648;
  const canopy = [
    [440, 61, 91], [369, 98, 107], [291, 133, 135],
    [215, 174, 145], [134, 206, 155], [54, 238, 171]
  ];
  const hooks = [
    [-.89, 366], [.83, 312], [-.36, 240], [2.49, 288], [-2.17, 169],
    [1.52, 116], [.58, 148], [-1.33, 75], [2.32, 76], [-2.93, 376]
  ];
  root.innerHTML = '<canvas class="tree-art" aria-hidden="true"></canvas><div class="ornaments"></div>';
  const canvas = root.querySelector('canvas');
  const ornaments = root.querySelector('.ornaments');
  const context = canvas.getContext('2d');
  let seed = 773891;
  let yaw = 0, velocity = 0, previous = 0, motion, gesture;
  let idleSince = performance.now();
  let hovering = false;
  let lastDrag = -Infinity, highlight = -1, options = [], lastCount = '', frame = 0;
  let geometryDirty = true, stageScale = 1;
  let transformCache;
  let paintOrder = [];
  const buttons = [document.getElementById('turn-left'), document.getElementById('turn-right')];
  const pieces = [];
  const lightColors = ['#ffe5a4', '#fff0d4', '#ffb8ce', '#cbeef7'];

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function radial(ctx, x, y, r, stops) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    for (const [stop, color] of stops) gradient.addColorStop(stop, color);
    return gradient;
  }

  function sprite(w, h, draw) {
    const layer = document.createElement('canvas');
    layer.width = w;
    layer.height = h;
    draw(layer.getContext('2d'));
    return layer;
  }

  // Paint local branch textures once. Their attachment, end point and depth are projected in 3D.
  const sprays = Array.from({ length: 12 }, (_, variant) => sprite(252, 126, ctx => {
    const greens = ['#142e2f', '#214a47', '#346357', '#4d8070', '#6a9983', '#9cbd9c'];
    const shade = ctx.createLinearGradient(0, 12, 0, 109);
    shade.addColorStop(0, '#597f68');
    shade.addColorStop(.41, '#365a4b');
    shade.addColorStop(.65, '#244f43');
    shade.addColorStop(1, '#142c2e');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(4, 65);
    ctx.bezierCurveTo(40, 54, 83, 32, 131, 34);
    ctx.bezierCurveTo(178, 32, 210, 49, 244, 66);
    ctx.bezierCurveTo(198, 83, 157, 100, 111, 94);
    ctx.bezierCurveTo(66, 94, 24, 80, 4, 65);
    ctx.fill();
    for (let limb = 0; limb < 37; limb++) {
      const t = (.06 + limb / 44);
      const from = 18 + t * 204;
      const y = 68 - 13 * Math.sin(t * Math.PI);
      const side = limb % 2 ? -1 : 1;
      const spine = 10 + (14 + random() * 25) * Math.sin(t * Math.PI);
      const dx = 26 + random() * 27;
      const dy = spine * side;
      ctx.beginPath();
      ctx.moveTo(from, y);
      ctx.quadraticCurveTo(from + dx * .64, y + dy * .6, from + dx, y + dy);
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = greens[2];
      ctx.stroke();
      for (let needle = 1; needle < 14; needle++) {
        const s = needle / 14;
        const x = from + s * dx, yy = y + dy * s ** 1.06;
        for (const fork of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x, yy);
          ctx.quadraticCurveTo(x + (7 + random() * 7) * (1 - s * .5), yy + fork * 4, x + 8 + random() * 13, yy + fork * (3 + random() * 12));
          ctx.strokeStyle = greens[Math.floor(random() ** 1.45 * greens.length)];
          ctx.globalAlpha = .45 + random() * .49;
          ctx.lineWidth = .55 + random() * 1.07;
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    if (variant % 4 === 3) return;
    const frost = ctx.createLinearGradient(0, 18, 0, 83);
    frost.addColorStop(0, '#f5f7e2');
    frost.addColorStop(.61, '#d5e2d2');
    frost.addColorStop(1, '#839fa4');
    ctx.fillStyle = frost;
    for (let i = 0; i < 11; i++) {
      const x = 45 + i * 15 + random() * 10;
      const y = 42 - 12 * Math.sin(i / 10 * Math.PI) + random() * 20;
      const l = 10 + random() * 24;
      ctx.globalAlpha = .12 + random() * .38;
      ctx.beginPath();
      ctx.moveTo(x - 8, y + 6);
      ctx.bezierCurveTo(x, y - 7, x + l * .39, y - 6, x + l * .69, y);
      ctx.quadraticCurveTo(x + l, y + 2, x + l, y + 8);
      ctx.quadraticCurveTo(x + l * .50, y + 13, x - 8, y + 6);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }));

  const bulbs = lightColors.map(color => sprite(30, 30, ctx => {
    ctx.fillStyle = radial(ctx, 15, 15, 15, [[0, color], [.13, color], [.3, color + '90'], [1, color + '00']]);
    ctx.fillRect(0, 0, 30, 30);
    ctx.fillStyle = '#fff9e7';
    ctx.beginPath();
    ctx.arc(15, 15, 2.25, 0, TAU);
    ctx.fill();
  }));

  const backdrop = sprite(width, height, ctx => {
    ctx.fillStyle = radial(ctx, 350, 372, 322, [[0, '#f6b98d55'], [.46, '#dda4ad28'], [1, '#e9a9cc00']]);
    ctx.fillRect(0, 15, width, 680);
    ctx.fillStyle = radial(ctx, 410, 331, 278, [[0, '#ed9ec12d'], [1, '#ed9ec100']]);
    ctx.fillRect(104, 15, 618, 630);
    ctx.save();
    ctx.translate(360, base + 27);
    ctx.scale(1, .17);
    ctx.fillStyle = radial(ctx, 0, 0, 351, [[0, '#edf0f8b8'], [.48, '#abb5d28b'], [.81, '#6b799e6a'], [1, '#7482a400']]);
    ctx.fillRect(-351, -351, 702, 702);
    ctx.restore();
  });

  const toPoint = (angle, radius, y) => ({ x: Math.sin(angle) * radius, y, z: Math.cos(angle) * radius });
  const wrapAngle = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
  function projection(point) {
    const z = point.z * transformCache.cos - point.x * transformCache.sin;
    const x = point.x * transformCache.cos + point.z * transformCache.sin;
    const scale = 1050 / (1050 - z);
    return { x: 360 + x * scale, y: base + (-point.y + z * .145) * scale, z, scale };
  }

  function envelope(y) {
    return Math.max(12, 250 * (1 - y / 529));
  }

  for (const [tier, [y, radius, rise]] of canopy.entries()) {
    const count = 14 + tier * 2;
    for (let i = 0; i < count; i++) {
      const angle = i * TAU / count + tier * .39 + (random() - .5) * .12;
      const tip = toPoint(angle, radius * (.82 + random() * .20), y + (random() - .50) * 44);
      const foot = toPoint(angle - .11, radius * (.12 + random() * .29), y + rise * (.22 + random() * .39));
      pieces.push({ kind: 'branch', from: foot, at: tip, texture: sprays[(i + tier * 3) % sprays.length], spread: 35 + tier * 9 + random() * 23 });
      const inner = toPoint(angle + .1, radius * (.53 + random() * .18), y + 35 + random() * 29);
      pieces.push({ kind: 'branch', from: toPoint(angle, radius * .12, inner.y + rise * .32), at: inner, texture: sprays[(i * 3 + tier + 2) % sprays.length],
        spread: 25 + tier * 7 + random() * 14 });
      for (let j = 0; j < 2; j++) {
        pieces.push({ kind: 'light', at: toPoint(angle + (random() - .5) * .25, radius * (.87 + random() * .15), y + random() * 38 - 13),
          color: Math.floor(random() * bulbs.length), phase: random() * TAU, size: 13 + random() * 16 });
      }
    }
  }

  for (let ribbon = 0; ribbon < 3; ribbon++) {
    const steps = 174;
    let from;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = 60 + (462 - ribbon * 21) * t + ribbon * 13;
      const radius = envelope(y) * (1.00 + ribbon * .013) + 21;
      const angle = t * TAU * 3.24 + ribbon * .112 + .36;
      const at = toPoint(angle, radius, y);
      if (from) pieces.push({ kind: 'garland', from, at, t, ribbon });
      from = at;
    }
  }

  for (const [index, style] of ['rose', 'gold', 'emerald', 'amber', 'ruby'].entries()) {
    const angle = index * 1.26 + .58;
    const radius = 116 + (index % 3) * 28;
    pieces.push({ kind: 'parcel', at: toPoint(angle, radius, -4), angle, size: 30 + index % 3 * 10, style });
  }
  for (let i = 0; i < 56; i++) {
    const angle = i * TAU / 56;
    pieces.push({ kind: 'orbit', from: toPoint(angle, 48, 577 + 14 * Math.sin(angle + .45)),
      at: toPoint(angle + TAU / 56, 48, 577 + 14 * Math.sin(angle + TAU / 56 + .45)), spark: i % 18 === 0 });
  }
  const core = { kind: 'core', at: { x: 0, y: 0, z: -.01 } };
  const star = { kind: 'star', at: { x: 0, y: 564, z: 0 } };
  pieces.push(core, star);

  function drawCore(ctx) {
    const bark = ctx.createLinearGradient(341, 0, 379, 0);
    bark.addColorStop(0, '#302126'); bark.addColorStop(.45, '#9d6850'); bark.addColorStop(1, '#30222b');
    ctx.fillStyle = bark;
    ctx.beginPath();
    ctx.moveTo(346, 575); ctx.lineTo(374, 575); ctx.lineTo(376, base + 22);
    ctx.quadraticCurveTo(361, base + 31, 341, base + 22); ctx.fill();
    for (let i = canopy.length - 1; i >= 0; i--) {
      const [y, radius, rise] = canopy[i];
      const edge = base - y;
      const foliage = ctx.createLinearGradient(360, edge - rise, 360, edge + 24);
      foliage.addColorStop(0, '#477665');
      foliage.addColorStop(.62, '#244d43');
      foliage.addColorStop(1, '#142f31');
      ctx.fillStyle = foliage;
      ctx.beginPath();
      ctx.moveTo(360, edge - rise - 7);
      ctx.bezierCurveTo(365 + radius * .35, edge - rise * .52, 360 + radius * .51, edge - 20, 360 + radius * .88, edge);
      ctx.quadraticCurveTo(360 + radius * .39, edge + 24, 360, edge + 9);
      ctx.quadraticCurveTo(360 - radius * .35, edge + 25, 360 - radius * .89, edge);
      ctx.bezierCurveTo(359 - radius * .56, edge - 15, 357 - radius * .29, edge - rise * .56, 360, edge - rise - 7);
      ctx.fill();
    }
  }

  const wood = sprite(width, height, drawCore);
  const starGlow = sprite(128, 128, ctx => {
    ctx.fillStyle = radial(ctx, 64, 64, 64, [[0, '#fff0acda'], [.3, '#ffdc8d89'], [.7, '#ffc08528'], [1, '#ffc08500']]);
    ctx.fillRect(0, 0, 128, 128);
  });

  function drawSpray(ctx, from, at, piece) {
    const dx = at.x - from.x, dy = at.y - from.y;
    const length = Math.hypot(dx, dy);
    const x = dx / length, y = dy / length;
    const fullness = Math.max(47, length + 15) / 242;
    const thickness = (piece.spread + 24 * (1 - Math.abs(x))) * at.scale / 126;
    const dim = at.z < 0 ? .84 : 1;
    const right = Math.max(0, Math.min(1, (x + .2) / .4));
    for (const [orientation, opacity] of [[-1, 1 - right], [1, right]]) {
      if (opacity < .02) continue;
      ctx.save();
      ctx.globalAlpha = dim * opacity;
      ctx.transform(x * fullness, y * fullness, -y * thickness * orientation, x * thickness * orientation, from.x, from.y);
      ctx.drawImage(piece.texture, -4, -61);
      ctx.restore();
    }
  }

  function polygon(ctx, fill, ...points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function parcel(ctx, piece, p) {
    const angle = piece.angle;
    const center = piece.at;
    const half = piece.size * .58;
    const top = piece.size * .69;
    const [light, mid, dark] = colors[piece.style];
    const corners = [[-1,-1], [1,-1], [1,1], [-1,1]].map(([u, v]) => {
      const point = { x: center.x + half * (u * Math.cos(angle) + v * Math.sin(angle)),
        y: center.y, z: center.z + half * (-u * Math.sin(angle) + v * Math.cos(angle)) };
      return [projection(point), projection({ ...point, y: top })];
    });
    ctx.fillStyle = '#090d235c';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, half * 1.6, 7, 0, 0, TAU); ctx.fill();
    const sides = corners.map(([bottom, lid], i) => ({ a: bottom, b: corners[(i + 1) % 4][0], c: corners[(i + 1) % 4][1], d: lid, color: i % 2 ? dark : mid }));
    sides.sort((a, b) => a.a.z + a.b.z - b.a.z - b.b.z);
    for (const { a, b, c, d, color } of sides.slice(2)) {
      polygon(ctx, color, a,b,c,d);
      const mix = (first, second, t) => ({ x: first.x + (second.x - first.x) * t, y: first.y + (second.y - first.y) * t });
      polygon(ctx, '#f5cc83', mix(a,b,.42), mix(a,b,.57), mix(d,c,.57), mix(d,c,.42));
    }
    polygon(ctx, light, ...corners.map(pair => pair[1]));
    const cap = projection({ ...center, y: top });
    ctx.strokeStyle = '#ffe6a8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cap.x, cap.y + 1);
    ctx.bezierCurveTo(cap.x - 22, cap.y - 9, cap.x - 12, cap.y - 20, cap.x, cap.y + 1);
    ctx.bezierCurveTo(cap.x + 12, cap.y - 22, cap.x + 25, cap.y - 12, cap.x, cap.y + 1);
    ctx.stroke();
  }

  function drawStar(ctx, point) {
    const x = point.x, y = point.y;
    ctx.drawImage(starGlow, x - 64, y - 64);
    ctx.save();
    ctx.translate(x, y);
    const gild = ctx.createLinearGradient(-32, -35, 34, 38);
    gild.addColorStop(0, '#fff8d9'); gild.addColorStop(.51, '#ffe7a3'); gild.addColorStop(1, '#ed9d51');
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const direction = i * TAU / 16 - Math.PI / 2;
      const r = i % 2 ? 9 : i % 4 ? 25 : 44;
      ctx.lineTo(Math.cos(direction) * r, Math.sin(direction) * r * 1.14);
    }
    ctx.closePath(); ctx.fillStyle = gild; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0,-34); ctx.lineTo(2,-3); ctx.lineTo(33,0); ctx.lineTo(2,3);
    ctx.lineTo(0,35); ctx.lineTo(-2,3); ctx.lineTo(-31,0); ctx.lineTo(-2,-3);
    ctx.fillStyle = '#fffcef'; ctx.fill();
    ctx.restore();
  }

  function renderTree(time) {
    if (geometryDirty) {
      transformCache = { sin: Math.sin(yaw), cos: Math.cos(yaw) };
      paintOrder = pieces.map(piece => {
        const p = projection(piece.at);
        const q = piece.from ? projection(piece.from) : null;
        return { piece, p, q, depth: q ? p.z * .88 + q.z * .12 : p.z };
      }).sort((a, b) => a.depth - b.depth);
      projectOrnaments();
      geometryDirty = false;
    }
    const ctx = context;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(backdrop, 0, 0);
    for (const { piece, p, q } of paintOrder) {
      if (piece.kind === 'branch') drawSpray(ctx, q, p, piece);
      else if (piece.kind === 'core') ctx.drawImage(wood, 0, 0);
      else if (piece.kind === 'parcel') parcel(ctx, piece, p);
      else if (piece.kind === 'star') drawStar(ctx, p);
      else if (piece.kind === 'light') {
        const size = piece.size * p.scale;
        ctx.globalAlpha = (p.z < 0 ? .59 : 1) * (.66 + .33 * Math.sin(piece.phase + time / 990));
        ctx.drawImage(bulbs[piece.color], p.x - size / 2, p.y - size / 2, size, size);
        ctx.globalAlpha = 1;
      } else if (piece.kind === 'garland' || piece.kind === 'orbit') {
        const orbit = piece.kind === 'orbit';
        const glow = orbit ? .62 : .81 + .19 * Math.sin(piece.t * 105 - time / 380);
        ctx.globalAlpha = glow * (p.z < -10 ? .26 : 1);
        ctx.strokeStyle = orbit ? '#ffe4aa88' : ['#ffcc80cc', '#fff1bd', '#f7b664a0'][piece.ribbon];
        ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y);
        if (!orbit && p.z >= -10 && piece.ribbon === 1) {
          ctx.globalAlpha *= .19;
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.globalAlpha = glow;
        }
        ctx.lineWidth = orbit ? 1.05 : 1.3 + .42 * Math.sin(piece.t * 80);
        ctx.stroke();
        if ((orbit && piece.spark) || (!orbit && piece.ribbon === 1 && Math.sin(piece.t * 210 - time / 470) > .96)) {
          ctx.drawImage(bulbs[0], p.x - 6, p.y - 6, 12, 12);
        }
        ctx.globalAlpha = 1;
      }
    }
  }
  function ornament(style, withCord = true) {
    const [light, mid, dark] = colors[style] || colors.rose;
    const css = `--gift-light:${light};--gift-mid:${mid};--gift-dark:${dark}`;
    const shine = style === 'crystal'
      ? `<svg class="ornament-shine" viewBox="0 0 28 25" aria-hidden="true">
          <use href="#i-star" x="4" y="3" width="19" height="19"/>
          <use href="#i-star" x="0" y="0" width="7" height="7"/>
          <use href="#i-star" x="20" y="15" width="7" height="7"/>
          <circle cx="24" cy="6" r=".65"/><circle cx="5" cy="19" r=".55"/>
        </svg>`
      : '<i class="ornament-shine" aria-hidden="true">✦</i>';
    return `<span class="ornament-art ${style === 'crystal' ? 'crystal' : ''}" style="${css}">
      ${withCord ? '<i class="ornament-cord"></i>' : ''}
      <i class="ornament-body"></i><i class="ornament-lid"></i>
      <svg class="ornament-bow" viewBox="0 0 44 26" aria-hidden="true">
        <path d="M22 17C13 14 3 17 5 8 8-1 18 6 22 17ZM22 17C31 14 41 17 39 8 36-1 26 6 22 17Z" fill="#e9b96f" stroke="#ffedc3" stroke-width="1.1"/>
        <path d="M22 17q-7-6-13-7m13 7q7-6 13-7m-13 7q-7 0-10 7m10-7q7 0 10 7" fill="none" stroke="#9e6444" stroke-opacity=".6" stroke-width="1.4"/>
        <circle cx="22" cy="17" r="3.1" fill="#ffedc3"/>
      </svg>${shine}
    </span>`;
  }

  function box(style) {
    const [light, mid, dark] = colors[style] || colors.rose;
    return `<span class="openable-box" aria-hidden="true" style="--gift-light:${light};--gift-mid:${mid};--gift-dark:${dark}">
      <span class="box-halo"></span><span class="box-rays"></span>
      <span class="box-base"></span><span class="box-side"></span>
      <span class="box-lid">
        <svg class="box-bow" viewBox="0 0 140 70">
          <defs><linearGradient id="box-satin" x2=".78" y2="1"><stop stop-color="#fff1bf"/><stop offset=".37" stop-color="#eac17c"/><stop offset=".72" stop-color="#a46843"/><stop offset="1" stop-color="#f5d594"/></linearGradient></defs>
          <path d="M66 45Q54 55 35 63L48 67 42 74Q63 69 73 52Q84 63 109 67L103 59 116 56Q96 54 74 43Z" fill="url(#box-satin)" stroke="#ffe1a5"/>
          <path d="M70 47C53 49 10 53 9 26 8 7 38 4 53 18 61 25 67 37 70 47ZM70 47C86 46 127 53 132 25 136 8 108 7 94 14 83 20 74 37 70 47Z" fill="url(#box-satin)" stroke="#ffe6af" stroke-width="2"/>
          <path d="M66 44Q45 20 21 25 18 37 49 43M74 44Q100 19 122 23 116 38 94 41" fill="none" stroke="#995a42" stroke-opacity=".66" stroke-width="3" stroke-linecap="round"/>
          <rect x="63" y="39" width="16" height="14" rx="5" fill="#ffe5ae" stroke="#cf985c"/>
        </svg>
      </span><span class="box-spark">✧</span>
    </span>`;
  }

  function mount(slots, enabled, onPick) {
    options = [];
    ornaments.replaceChildren();
    for (const [index, slot] of slots.entries()) {
      const [angle, level] = hooks[index];
      const point = toPoint(angle, envelope(level) * 1.015 + 19, level);
      const element = document.createElement(slot.taken ? 'span' : 'button');
      element.className = slot.taken ? 'memory-tag' : 'tree-gift';
      element.style.setProperty('--sway', (3 + index % 4 * .58).toFixed(2) + 's');
      element.style.setProperty('--delay', -index * .46 + 's');
      if (slot.taken) {
        element.textContent = '✦';
        element.title = '已摘星愿纪念签';
        element.setAttribute('aria-label', '已摘星愿纪念签');
        element.setAttribute('role', 'img');
      } else {
        element.type = 'button';
        element.dataset.slot = slot.id;
        element.dataset.style = slot.style;
        element.disabled = !enabled;
        const hint = `枝头上的神秘心意 #${slot.number}`;
        element.innerHTML = ornament(slot.style) + '<span class="gift-tip" aria-hidden="true"></span>';
        element.addEventListener('pointerenter', () => { if (!gesture) App.audio.sound('chime'); });
        element.addEventListener('focus', () => { velocity = 0; });
        element.addEventListener('click', event => {
          if (event.detail && performance.now() - lastDrag < 340) return;
          onPick(slot.id);
        });
        const tip = element.lastElementChild;
        options.push({ point, angle, slot, element, hint, tip });
      }
      if (slot.taken) options.push({ point, angle, slot, element });
      ornaments.append(element);
    }
    lastCount = '';
    geometryDirty = true;
    renderTree(previous || 0);
    requestFrame();
  }

  function projectOrnaments() {
    let front = 0, back = 0;
    for (const item of options) {
      const { point, angle, slot, element, hint, tip } = item;
      const p = projection(point);
      const behind = Math.cos(angle + yaw) <= -.2;
      element.style.setProperty('--x', p.x / 7.2 + '%');
      element.style.setProperty('--y', p.y / 7.5 + '%');
      element.style.setProperty('--depth-scale', Math.min(1.18, p.scale * (behind ? .87 : 1)));
      element.style.zIndex = String(Math.round(300 + p.z) + (behind ? 0 : 400));
      element.classList.toggle('tree-back', behind);
      element.classList.toggle('spotlight', slot.id === highlight);
      if (slot.taken) continue;
      const tipSide = p.x < width * .30 ? 'start' : p.x > width * .70 ? 'end' : 'center';
      if (element.dataset.tipSide !== tipSide) element.dataset.tipSide = tipSide;
      if (item.behind !== behind) {
        const desc = behind ? '转到正面查看' : '点击摘取';
        element.setAttribute('aria-label', hint + ' · ' + desc);
        tip.textContent = '✦ ' + hint + ' · ' + desc;
        item.behind = behind;
      }
      if (behind) back++;
      else front++;
    }
    const label = `正面可见 ${front} 份 · 树背面还藏着 ${back} 份`;
    if (label !== lastCount) {
      document.getElementById('space-count').textContent = label;
      lastCount = label;
    }
  }

  function locate(id) {
    const target = ornaments.querySelector('[data-slot="' + id + '"] .ornament-body')?.getBoundingClientRect();
    return target && { x: target.x + target.width / 2, y: target.y + target.height / 2 };
  }

  function spotlight(id) {
    highlight = id;
    projectOrnaments();
  }

  function requestFrame() {
    if (!frame) frame = requestAnimationFrame(animate);
  }

  function setAngle(value) {
    yaw = value;
    geometryDirty = true;
  }

  function animate(time) {
    frame = 0;
    const dt = previous ? Math.min(.06, (time - previous) / 1000) : 0;
    previous = time;
    if (motion) {
      const progress = Math.min(1, (time - motion.start) / motion.duration);
      setAngle(motion.from + motion.delta * (1 - (1 - progress) ** 3));
      if (motion.spin && Math.floor(progress * 13) !== motion.tick) {
        motion.tick = Math.floor(progress * 13);
        App.audio.sound('tick', motion.tick % 7);
      }
      if (progress === 1) {
        const done = motion.resolve;
        motion = null;
        done(true);
      }
    } else if (!gesture && Math.abs(velocity) > .018 && !reduced.matches) {
      setAngle(yaw + velocity * dt);
      velocity *= Math.exp(-4.8 * dt);
    } else if (!gesture) {
      velocity = 0;
      if (!reduced.matches && !hovering && !buttons[0].disabled && time - idleSince > 10000 &&
        time - lastPaint >= 31 && !root.contains(document.activeElement) && !document.querySelector('dialog[open]')) {
        setAngle(yaw + .0018);
      }
    }
    if (geometryDirty || (!reduced.matches && time - lastPaint >= 31)) {
      renderTree(reduced.matches ? 0 : time);
      lastPaint = time;
    }
    if (!reduced.matches || motion) requestFrame();
  }

  let lastPaint = 0;
  function turn(delta, duration, spin = false) {
    if (motion) return Promise.resolve(false);
    velocity = 0;
    idleSince = performance.now();
    if (reduced.matches) {
      setAngle(yaw + delta);
      renderTree(0);
      return Promise.resolve(true);
    }
    return new Promise(resolve => {
      motion = { from: yaw, delta, duration, start: performance.now(), resolve, tick: -1, spin };
      requestFrame();
    });
  }

  function face(id, spin = false) {
    const item = options.find(option => option.slot.id === id);
    if (!item) return Promise.resolve(false);
    if (motion) {
      motion.resolve(false);
      motion = null;
    }
    const shortest = wrapAngle(-item.angle - yaw);
    const delta = spin ? TAU * 2 + shortest : shortest;
    return turn(delta, spin ? 2200 : 670, spin);
  }

  function userTurn(delta) {
    if (motion || buttons[0].disabled) return;
    turn(delta, 535).then(moved => { if (moved) App.avatar?.react('rotate'); });
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    stageScale = root.clientWidth / width;
    canvas.width = Math.max(1, Math.round(root.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(root.clientHeight * ratio));
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    geometryDirty = true;
    requestFrame();
  }

  root.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || motion || buttons[0].disabled) return;
    velocity = 0;
    idleSince = performance.now();
    gesture = { id: event.pointerId, start: event.clientX, startY: event.clientY, x: event.clientX, time: event.timeStamp, drag: false, speed: 0 };
  });
  window.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;
    if (!gesture.drag) {
      const dx = event.clientX - gesture.start, dy = event.clientY - gesture.startY;
      if (Math.hypot(dx, dy) <= 7) return;
      if (Math.abs(dy) > Math.abs(dx)) { gesture = null; lastDrag = performance.now(); return; }
      gesture.drag = true;
      root.setPointerCapture(event.pointerId);
      root.classList.add('dragging');
    }
    const dx = event.clientX - gesture.x;
    const delta = dx / Math.max(75, 225 * stageScale);
    const dt = Math.max(10, event.timeStamp - gesture.time);
    gesture.speed = gesture.speed * .32 + Math.max(-5, Math.min(5, delta * 1000 / dt)) * .68;
    gesture.time = event.timeStamp;
    gesture.x = event.clientX;
    setAngle(yaw + delta);
    requestFrame();
  }, { passive: true });
  function finishGesture(event) {
    if (gesture?.id !== event.pointerId) return;
    if (gesture.drag) {
      lastDrag = performance.now();
      idleSince = lastDrag;
      if (event.type === 'pointerup' && event.timeStamp - gesture.time < 110) velocity = gesture.speed;
      root.classList.remove('dragging');
      App.avatar?.react('rotate');
      requestFrame();
    }
    gesture = null;
  }
  root.addEventListener('pointerenter', event => {
    hovering = event.pointerType !== 'touch';
    if (!gesture && !motion && hovering) velocity = 0;
  });
  root.addEventListener('pointerleave', () => {
    hovering = false;
    idleSince = performance.now();
  });
  window.addEventListener('pointerup', finishGesture);
  window.addEventListener('pointercancel', finishGesture);
  buttons[0].addEventListener('click', () => userTurn(-Math.PI / 3));
  buttons[1].addEventListener('click', () => userTurn(Math.PI / 3));
  reduced.addEventListener('change', requestFrame);
  new ResizeObserver(resize).observe(root);
  resize();

  function resetAngle() {
    if (motion) motion.resolve(false);
    motion = null;
    gesture = null;
    velocity = 0;
    highlight = -1;
    idleSince = performance.now();
    root.classList.remove('dragging');
    setAngle(0);
    requestFrame();
  }

  App.tree = { mount, locate, spotlight, face, resetAngle, isBack: id => options.find(item => item.slot.id === id)?.behind,
    setBusy: busy => { for (const button of buttons) button.disabled = busy; },
    ornament, box, pageSize, colors };
})();
