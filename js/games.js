(() => {
  'use strict';

  const App = window.XmasApp;
  const $ = id => document.getElementById(id);
  const dialog = $('game-dialog');
  const linkSymbols = ['🧣', '🧦', '🎄', '🍎', '🦌', '🔔', '⛄', '🎀'];
  const sudokuSymbols = ['🎄', '⭐', '🔔', '🦌'];
  const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const cells = Array.from({ length: 16 }, (_, index) => index);
  const puzzles = {};
  let current = 'link';
  let numberMode = false;
  let victory = false;
  let onReward;
  let traceTimer = 0;
  let traceToken = 0;
  let lastFocus;

  function shuffle(items) {
    const shuffled = items.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  const row = index => Math.floor(index / 4);
  const col = index => index % 4;
  const padded = index => (row(index) + 1) * 6 + col(index) + 1;

  // 最外一圈（6×6 棋盘的边缘）始终允许通行。每个搜索状态记录进入方向与已用转角。
  function connection(board, first, last) {
    const occupied = new Set(board.flatMap((value, i) => value === null ? [] : [padded(i)]));
    const start = padded(first), end = padded(last);
    const queue = [{ at: start, direction: -1, turns: 0, path: [start] }];
    const best = new Map();
    for (let index = 0; index < queue.length; index++) {
      const { at, direction, turns, path } = queue[index];
      for (const [nextDirection, [dy, dx]] of directions.entries()) {
        const y = Math.floor(at / 6) + dy, x = at % 6 + dx;
        const next = y * 6 + x;
        const bends = turns + Number(direction >= 0 && direction !== nextDirection);
        if (x < 0 || x > 5 || y < 0 || y > 5 || bends > 2 || next === start) continue;
        if (next === end) return [...path, next];
        if (occupied.has(next)) continue;
        const key = next * 4 + nextDirection;
        if ((best.get(key) ?? 3) <= bends) continue;
        best.set(key, bends);
        queue.push({ at: next, direction: nextDirection, turns: bends, path: [...path, next] });
      }
    }
    return null;
  }

  function availablePair(board, match = true) {
    return cells.flatMap(a => board[a] === null ? [] : cells.slice(a + 1)
      .filter(b => board[b] !== null && (!match || board[a] === board[b]))
      .map(b => [a, b])).find(([a, b]) => connection(board, a, b));
  }

  function ensureLinkMove(board) {
    if (availablePair(board)) return false;
    const [a, b] = availablePair(board, false);
    const filled = shuffle(board.filter(value => value !== null));
    const guaranteed = filled[0];
    filled.splice(filled.lastIndexOf(guaranteed), 1);
    filled.shift();
    board.forEach((value, index) => {
      if (value !== null) board[index] = index === a || index === b ? guaranteed : filled.pop();
    });
    return true;
  }

  function newLink() {
    const board = shuffle([...linkSymbols, ...linkSymbols]);
    ensureLinkMove(board);
    return { board, selected: -1, hints: [] };
  }

  function peer(a, b) {
    return a !== b && (row(a) === row(b) || col(a) === col(b) ||
      (row(a) >> 1) === (row(b) >> 1) && (col(a) >> 1) === (col(b) >> 1));
  }

  function countSolutions(board) {
    const first = board.indexOf(0);
    if (first === -1) return 1;
    let count = 0;
    for (let value = 1; value <= 4; value++) {
      if (board.some((other, i) => other === value && peer(i, first))) continue;
      board[first] = value;
      count += countSolutions(board);
      board[first] = 0;
      if (count > 1) break;
    }
    return count;
  }

  function newSudoku() {
    const pairOrder = () => shuffle([0, 1]).flatMap(group => shuffle([group * 2, group * 2 + 1]));
    const rows = pairOrder(), columns = pairOrder(), digits = shuffle([1, 2, 3, 4]);
    const solution = rows.flatMap(r => columns.map(c => digits[(2 * r + Math.floor(r / 2) + c) % 4]));
    const given = solution.slice();
    const holes = Math.random() < .5 ? 6 : 7;
    let empty = 0;
    for (const index of shuffle(cells)) {
      const value = given[index];
      given[index] = 0;
      if (countSolutions(given) === 1) empty++;
      else given[index] = value;
      if (empty === holes) break;
    }
    return { given, board: given.slice(), solution, selected: given.indexOf(0), hinted: -1 };
  }

  const newPuzzle = () => current === 'link' ? newLink() : newSudoku();
  const symbol = value => !value ? '' : numberMode ? String(value) : sudokuSymbols[value - 1];
  const say = message => { $('game-message').textContent = message; };

  function tile(index, value, label, classes, disabled = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.index = index;
    button.className = classes;
    button.disabled = disabled;
    button.textContent = value || '';
    button.setAttribute('aria-label', label);
    return button;
  }

  function drawLink() {
    const { board, selected, hints } = puzzles.link;
    $('link-grid').replaceChildren(...board.map((value, index) =>
      tile(index, value, value ? `第 ${row(index) + 1} 行第 ${col(index) + 1} 列 ${value}` : '已消除',
        `game-cell ${selected === index ? 'selected' : ''} ${hints.includes(index) ? 'hinted' : ''} ${value ? '' : 'cleared'}`, !value)
    ));
  }

  function drawSudoku() {
    const { board, given, selected, hinted } = puzzles.sudoku;
    $('sudoku-grid').replaceChildren(...board.map((value, i) => {
      const conflict = value && board.some((other, j) => other === value && peer(i, j));
      return tile(i, symbol(value), `第 ${row(i) + 1} 行第 ${col(i) + 1} 列，${symbol(value) || '空格'}`,
        `game-cell ${given[i] ? 'given' : ''} ${selected === i ? 'selected' : ''} ${conflict ? 'conflict' : ''} ${hinted === i ? 'hinted' : ''}`,
        Boolean(given[i]));
    }));
    $('sudoku-values').replaceChildren(...[1, 2, 3, 4, 0].map(value => {
      const button = tile(value, symbol(value) || '⌫', value ? '填入 ' + symbol(value) : '清空格子', 'game-cell');
      button.dataset.value = value;
      return button;
    }));
    $('sudoku-display').textContent = numberMode ? '改用圣诞图案' : '改用数字';
  }

  function resetTrace() {
    clearTimeout(traceTimer);
    traceTimer = 0;
    traceToken++;
    $('link-trace').firstElementChild.removeAttribute('points');
  }

  function draw() {
    const isLink = current === 'link';
    $('link-board').hidden = !isLink;
    $('sudoku-panel').hidden = isLink;
    $('game-rules').textContent = isLink
      ? '找出两件相同的圣诞萌物。连线最多转两次弯，也可以绕到棋盘外侧。'
      : '每行、每列和每个 2×2 小方格都各有四种不同图案。先选空格，再填入图案。';
    $('game-hint').textContent = isLink ? '✧ 小杰帮你找一对' : '✧ 小杰帮填一格';
    $('game-restart').textContent = isLink ? '重开一局' : '换一题';
    $('game-area').hidden = victory;
    $('game-victory').hidden = !victory;
    for (const button of dialog.querySelectorAll('[data-game]')) {
      button.setAttribute('aria-pressed', String(button.dataset.game === current));
    }
    if (isLink) drawLink();
    else drawSudoku();
  }

  function win(source) {
    if (victory) return;
    victory = true;
    onReward?.();
    say(App.avatar.react('win'));
    App.audio.sound('reveal');
    draw();
    const box = source || $('game-victory').getBoundingClientRect();
    App.scene.spawnCelebrationBurst(box.x + box.width / 2, box.y + box.height / 2, { inside: 'game' });
    $('game-return').focus({ preventScroll: true });
  }

  $('link-grid').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || victory || traceTimer) return;
    const game = puzzles.link;
    const index = Number(button.dataset.index);
    const first = game.selected;
    game.hints = [];
    if (first < 0 || first === index || game.board[first] !== game.board[index]) {
      game.selected = first === index ? -1 : index;
      drawLink();
      $('link-grid').children[index].focus({ preventScroll: true });
      return;
    }
    const path = connection(game.board, first, index);
    if (!path) {
      say('这条路拐弯太多啦。试试另一对，也可以请小杰提示。');
      game.selected = index;
      drawLink();
      return;
    }
    const rect = button.getBoundingClientRect();
    App.scene.spawnCelebrationBurst(rect.x + rect.width / 2, rect.y + rect.height / 2, { inside: 'game', small: true });
    App.audio.sound('chime');
    $('link-trace').firstElementChild.setAttribute('points', path.map(point => `${point % 6 + .5},${Math.floor(point / 6) + .5}`).join(' '));
    say('');
    const token = ++traceToken;
    traceTimer = setTimeout(() => {
      if (token !== traceToken) return;
      resetTrace();
      game.board[first] = game.board[index] = null;
      game.selected = -1;
      if (game.board.every(value => value === null)) { win(rect); return; }
      if (ensureLinkMove(game.board)) say('给剩下的萌物换了个位置，现在又能连啦。');
      drawLink();
      $('link-grid').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
    }, 260);
  });

  $('sudoku-grid').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    puzzles.sudoku.selected = Number(button.dataset.index);
    drawSudoku();
    $('sudoku-grid').children[puzzles.sudoku.selected].focus({ preventScroll: true });
  });

  function fillSudoku(index, value, hint = false) {
    const game = puzzles.sudoku;
    if (victory || index < 0 || game.given[index]) return;
    const source = $('sudoku-grid').children[index].getBoundingClientRect();
    game.board[index] = value;
    game.hinted = hint ? index : -1;
    App.audio.sound('chime');
    if (game.board.every((entry, position) => entry === game.solution[position])) { win(source); return; }
    const conflict = value && game.board.some((other, j) => other === value && peer(index, j));
    say(conflict ? '同一行、列或小方格里有重复图案。' : hint ? '小杰已经替你填好了一格。' : '');
    drawSudoku();
  }

  $('sudoku-values').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    fillSudoku(puzzles.sudoku.selected, Number(button.dataset.value));
  });

  $('sudoku-display').addEventListener('click', () => { numberMode = !numberMode; drawSudoku(); });
  $('game-hint').addEventListener('click', () => {
    if (victory || traceTimer) return;
    if (current === 'link') {
      const game = puzzles.link;
      game.hints = availablePair(game.board) || [];
      game.selected = -1;
      drawLink();
      say('发光的两件萌物可以连起来。');
    } else {
      const game = puzzles.sudoku;
      const selected = game.selected;
      const index = game.board[selected] !== game.solution[selected] ? selected : game.board.findIndex((value, i) => value !== game.solution[i]);
      game.selected = index;
      fillSudoku(index, game.solution[index], true);
    }
  });

  function changeGame(next, fresh = false) {
    resetTrace();
    if (victory) delete puzzles[current];
    current = next;
    victory = false;
    if (fresh || !puzzles[current]) puzzles[current] = newPuzzle();
    say('');
    draw();
  }

  for (const button of dialog.querySelectorAll('[data-game]')) {
    button.addEventListener('click', () => changeGame(button.dataset.game));
  }
  $('game-restart').addEventListener('click', () => changeGame(current, true));
  $('game-close').addEventListener('click', () => dialog.close());
  $('game-return').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    resetTrace();
    lastFocus?.focus({ preventScroll: true });
  });

  function open(reward, locked = false) {
    if (dialog.open) return;
    onReward = reward;
    lastFocus = document.activeElement;
    changeGame(current);
    say(App.avatar.react(locked ? 'locked' : 'game'));
    dialog.showModal();
    dialog.querySelector('[data-game][aria-pressed="true"]').focus({ preventScroll: true });
  }

  function reset() {
    resetTrace();
    delete puzzles.link;
    delete puzzles.sudoku;
    current = 'link';
    numberMode = false;
    victory = false;
    onReward = undefined;
    lastFocus = undefined;
  }

  App.games = { open, reset, hasProgress: () => Boolean(puzzles.link || puzzles.sudoku) };
})();
