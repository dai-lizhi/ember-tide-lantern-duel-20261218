// Ember & Tide — rendering, input and screen flow.
// Step 1: painted harbour backdrop + screen plumbing.
(function () {
  'use strict';
  var Cards = window.ETCards;
  var Game = window.ETGame;
  var Audio = window.ETAudio;

  var els = {};
  ['bg', 'title-screen', 'battle-screen', 'end-screen', 'end-card', 'opponent-row',
   'table-row', 'player-row', 'match-info', 'start-btn', 'difficulty', 'help-btn',
   'help-overlay', 'help-close', 'sound-btn', 'toast'].forEach(function (id) {
    els[id] = document.getElementById(id);
  });

  var state = null;          // current duel (ETGame state)
  var ladderScore = 0;       // score carried across the three duels
  var selected = 0;          // keyboard-selected hand index
  var busy = false;          // rival is playing / animation running
  var shotMode = new URLSearchParams(location.search).get('shot');

  // ---------- backdrop: dusk harbour, lanterns, water ----------
  function paintBackdrop() {
    var c = els.bg, ctx = c.getContext('2d');
    var W = c.width, H = c.height;
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0a1a33'); sky.addColorStop(0.45, '#17365c');
    sky.addColorStop(0.72, '#7a3b4f'); sky.addColorStop(1, '#0d2b3a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // stars
    var seed = 42;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    ctx.fillStyle = 'rgba(255,244,214,0.85)';
    for (var i = 0; i < 150; i++) {
      var sx = rnd() * W, sy = rnd() * H * 0.5, r = rnd() * 1.7 + 0.4;
      ctx.globalAlpha = 0.35 + rnd() * 0.65;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // moon
    var moon = ctx.createRadialGradient(1090, 105, 8, 1090, 105, 120);
    moon.addColorStop(0, 'rgba(255,240,200,0.95)'); moon.addColorStop(0.25, 'rgba(255,230,170,0.35)');
    moon.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = moon; ctx.fillRect(950, 0, 300, 260);
    ctx.fillStyle = '#fff3d0';
    ctx.beginPath(); ctx.arc(1090, 105, 34, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(220,195,150,0.5)';
    [[1078, 92, 7], [1102, 118, 5], [1088, 122, 4]].forEach(function (cr) {
      ctx.beginPath(); ctx.arc(cr[0], cr[1], cr[2], 0, 7); ctx.fill();
    });
    // distant rooftops + masts
    ctx.fillStyle = '#081426';
    ctx.beginPath(); ctx.moveTo(0, 520);
    var x = 0;
    while (x < W) { var w = 60 + rnd() * 90, h = 40 + rnd() * 85; ctx.lineTo(x, 520 - h); ctx.lineTo(x + w / 2, 520 - h - 26); ctx.lineTo(x + w, 520 - h); x += w; }
    ctx.lineTo(W, 520); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(8,20,38,0.9)'; ctx.lineWidth = 4;
    [150, 420, 860, 1160].forEach(function (mx) {
      ctx.beginPath(); ctx.moveTo(mx, 545); ctx.lineTo(mx, 330); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx, 345); ctx.lineTo(mx + 62, 470); ctx.lineTo(mx, 470); ctx.closePath();
      ctx.fillStyle = 'rgba(240,225,195,0.16)'; ctx.fill();
    });
    // water shimmer
    for (var j = 0; j < 90; j++) {
      var wy = 545 + rnd() * 165, wx = rnd() * W, wl = 14 + rnd() * 60;
      ctx.strokeStyle = 'rgba(' + (140 + Math.floor(rnd() * 110)) + ',' + (190 + Math.floor(rnd() * 50)) + ',220,' + (0.08 + rnd() * 0.2) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + wl, wy); ctx.stroke();
    }
    // strings of lanterns
    function lanternString(x0, y0, x1, y1, sag, n) {
      ctx.strokeStyle = 'rgba(20,14,8,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1); ctx.stroke();
      var cols = ['#ff9a4d', '#ffd94d', '#ff7a6e', '#7ed9c9'];
      for (var k = 1; k < n; k++) {
        var t = k / n;
        var lx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + x1) / 2 + t * t * x1;
        var ly = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + sag) + t * t * y1;
        var glow = ctx.createRadialGradient(lx, ly + 12, 2, lx, ly + 12, 30);
        glow.addColorStop(0, 'rgba(255,205,110,0.75)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly + 12, 30, 0, 7); ctx.fill();
        ctx.fillStyle = cols[k % cols.length];
        ctx.beginPath(); ctx.ellipse(lx, ly + 12, 8, 11, 0, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(90,50,10,0.9)'; ctx.fillRect(lx - 4, ly - 1, 8, 3);
      }
    }
    lanternString(-20, 70, 560, 40, 95, 9);
    lanternString(700, 36, 1300, 84, 100, 9);
  }

  function show(screen) {
    ['title-screen', 'battle-screen', 'end-screen'].forEach(function (id) {
      els[id].classList.toggle('hidden', id !== screen);
    });
  }

  var toastTimer = null;
  function toast(text) {
    els.toast.textContent = text;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove('show'); }, 1700);
  }

  paintBackdrop();
  window.__ET = { els: els, show: show, toast: toast,
    getState: function () { return state; },
    setState: function (s) { state = s; },
    getLadder: function () { return ladderScore; },
    setLadder: function (v) { ladderScore = v; },
    getSelected: function () { return selected; },
    setSelected: function (v) { selected = v; },
    isBusy: function () { return busy; },
    setBusy: function (v) { busy = v; },
    shotMode: shotMode, Cards: Cards, Game: Game, Audio: Audio };
})();

// Step 2: the battle table — hands, played cards, life totals, input.
(function () {
  'use strict';
  var ET = window.__ET;
  var Cards = ET.Cards, Game = ET.Game, Audio = ET.Audio, els = ET.els;
  var playedPair = { player: null, rival: null };

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  function cardEl(card, opts) {
    opts = opts || {};
    var suit = Cards.SUITS[card.suit];
    var b = el(opts.button ? 'button' : 'div', 'card' + (opts.cls ? ' ' + opts.cls : ''));
    if (opts.button) b.type = 'button';
    b.style.setProperty('--suit', suit.colour);
    b.style.setProperty('--suit-dark', suit.dark);
    b.innerHTML =
      '<span class="cost" title="Lantern-light cost">' + card.cost + '</span>' +
      (opts.combo ? '<span class="combo-tag">COMBO +2</span>' : '') +
      '<span class="suit-glyph">' + suit.glyph + '</span>' +
      '<div class="card-name">' + esc(card.name) + '</div>' +
      '<div class="art">' + card.art + '</div>' +
      '<div class="card-text">' + esc(card.text) + '</div>' +
      '<span class="suit-name">' + suit.name.toUpperCase() + '</span>' +
      '<span class="power">' + suit.glyph + card.power + '</span>';
    b.title = card.name + ' — ' + suit.name + ', cost ' + card.cost + ': ' + card.text;
    return b;
  }

  function duelistBar(d, opts) {
    var pct = Math.max(0, Math.round(100 * d.hull / d.maxHull));
    var bar = el('div', 'duelist-bar');
    bar.innerHTML =
      '<div class="portrait" style="border-color:' + opts.colour + '">' + opts.face + '</div>' +
      '<div><div class="duelist-name">' + esc(d.name) + '</div>' +
      '<div class="duelist-sub">' + esc(opts.sub) + '</div></div>' +
      '<div class="hull-wrap"><div class="hull-label"><span>' + (d.isPlayer ? 'YOUR HULL' : 'RIVAL HULL') +
      '</span><span>♥ ' + d.hull + ' / ' + d.maxHull + '</span></div>' +
      '<div class="hull-bar"><div class="hull-fill' + (d.isPlayer ? ' player' : '') + '" style="width:' + pct + '%"></div></div></div>' +
      '<div class="stat-chip chip-shield"><b>⛨ ' + d.shield + '</b><span>SHIELD</span></div>' +
      '<div class="stat-chip chip-light"><b>✦ ' + d.light + '/' + d.maxLight + '</b><span>LIGHT</span></div>' +
      (opts.score != null ? '<div class="stat-chip chip-score"><b>' + opts.score + '</b><span>SCORE</span></div>' : '') +
      '<div class="stat-chip"><b>' + d.deck.length + '</b><span>DECK</span></div>';
    return bar;
  }

  function render() {
    var s = ET.getState();
    if (!s) return;
    els['match-info'].textContent = s.rivalDef.title + ' · Turn ' + s.turn +
      (s.phase === 'player' ? ' · Your move' : s.phase === 'rival' ? ' · Rival plays…' : '');

    // opponent: bar + face-down hand
    var opp = els['opponent-row']; opp.innerHTML = '';
    opp.appendChild(duelistBar(s.rival, { face: s.rivalDef.face, colour: s.rivalDef.colour, sub: '“' + s.rivalDef.quips[s.turn % s.rivalDef.quips.length] + '”' }));
    var rhand = el('div', 'hand rival-hand');
    s.rival.hand.forEach(function () {
      var back = el('div', 'card-back', '◆');
      back.title = 'Rival card (face down)';
      rhand.appendChild(back);
    });
    if (!s.rival.hand.length) rhand.appendChild(el('div', 'turn-banner', '— rival hand empty —'));
    opp.appendChild(rhand);

    // centre table: deck pile, last played cards, log, end turn
    var tbl = els['table-row']; tbl.innerHTML = '';
    var centre = el('div', 'table-centre');
    var pile = el('div', 'pile', '<div class="card-back small">★</div><div class="pile-label">DRAW PILE<br>' + s.player.deck.length + ' cards</div>');
    centre.appendChild(pile);
    var zone = el('div', 'played-zone');
    if (playedPair.rival) zone.appendChild(cardEl(playedPair.rival, { cls: 'played-card rival-played pop-in' }));
    else zone.appendChild(el('div', 'vs-badge', '⚔<small>rival’s last card</small>'));
    zone.appendChild(el('div', 'vs-badge', 'VS<small>turn ' + s.turn + (s.combo ? ' · combo ×' + (s.combo + 1) : '') + '</small>'));
    if (playedPair.player) zone.appendChild(cardEl(playedPair.player, { cls: 'played-card pop-in' }));
    else zone.appendChild(el('div', 'vs-badge', '✦<small>your last card</small>'));
    centre.appendChild(zone);
    var logBox = el('div', 'log-box', '<div class="log-title">DUEL LOG</div>' +
      s.log.slice(-5).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join(''));
    centre.appendChild(logBox);
    var endBtn = el('button', '', 'End turn ⏎<br><small>(E)</small>');
    endBtn.id = 'end-turn-btn'; endBtn.type = 'button';
    endBtn.disabled = s.phase !== 'player' || ET.isBusy();
    endBtn.addEventListener('click', endTurn);
    centre.appendChild(endBtn);
    tbl.appendChild(centre);

    // player: hand + bar
    var pl = els['player-row']; pl.innerHTML = '';
    var hand = el('div', 'hand');
    s.player.hand.forEach(function (card, i) {
      var afford = card.cost <= s.player.light && s.phase === 'player' && !ET.isBusy();
      var combo = afford && Game.comboBonus(s, card) > 0;
      var c = cardEl(card, { button: true, combo: combo,
        cls: (afford ? 'playable' : 'unaffordable') + (combo ? ' combo-ready' : '') +
             (i === ET.getSelected() && afford ? ' selected' : '') });
      c.addEventListener('click', function () { ET.setSelected(i); playAt(i); });
      c.addEventListener('mouseenter', function () { ET.setSelected(i); markSelected(); });
      hand.appendChild(c);
    });
    if (!s.player.hand.length) hand.appendChild(el('div', 'turn-banner', '— no cards: end your turn to draw —'));
    pl.appendChild(hand);
    pl.appendChild(duelistBar(s.player, { face: '✦', colour: '#7ed957', sub: 'Lantern Keeper of the harbour', score: ET.getLadder() + s.score }));
    var controls = el('div', 'player-controls',
      '<span>Click a glowing card to play · ← → choose · Enter play · 1–' + Math.min(8, s.player.hand.length) + ' quick-play · E end turn · M mute</span>');
    pl.appendChild(controls);
  }

  function markSelected() {
    var cards = els['player-row'].querySelectorAll('.hand .card');
    cards.forEach(function (c, i) { c.classList.toggle('selected', i === ET.getSelected()); });
  }

  function describe(ev) {
    var who = ev.actor.isPlayer ? 'You play ' : 'Rival plays ';
    var bits = [];
    if (ev.dealt) bits.push(ev.dealt + ' damage');
    if (ev.blocked) bits.push(ev.blocked + ' blocked');
    if (ev.shielded) bits.push('+' + ev.shielded + ' shield');
    if (ev.healed) bits.push('mend ' + ev.healed);
    if (ev.drew) bits.push('draw ' + ev.drew);
    if (ev.combo) bits.push('COMBO +' + ev.combo);
    return who + ev.card.name + (bits.length ? ' — ' + bits.join(', ') : '');
  }

  function soundFor(ev) {
    if (ev.combo) Audio.play('combo');
    else if (ev.card.kind === 'pierce') Audio.play('pierce');
    else if (ev.dealt) Audio.play(ev.actor.isPlayer ? 'hit' : 'hurt');
    else if (ev.shielded) Audio.play('shield');
    else if (ev.healed) Audio.play('mend');
    else if (ev.drew) Audio.play('draw');
    else Audio.play('play');
  }

  function playAt(i) {
    var s = ET.getState();
    if (!s || ET.isBusy() || s.phase !== 'player') return;
    var card = s.player.hand[i];
    if (!card) return;
    if (card.cost > s.player.light) {
      Audio.play('denied');
      ET.toast('Not enough lantern-light — ' + card.name + ' costs ' + card.cost + ' ✦');
      return;
    }
    var ev = Game.playCard(s, s.player, s.rival, i);
    if (!ev) return;
    playedPair.player = ev.card;
    ET.setSelected(Math.max(0, Math.min(ET.getSelected(), s.player.hand.length - 1)));
    soundFor(ev); ET.toast(describe(ev)); render();
    if (s.phase === 'won' || s.phase === 'lost') finishDuel();
  }

  function endTurn() {
    var s = ET.getState();
    if (!s || ET.isBusy() || s.phase !== 'player') return;
    ET.setBusy(true);
    s.phase = 'rival';
    Game.startTurn(s, s.rival);
    Audio.play('turn'); render();
    var steps = 0;
    (function rivalStep() {
      if (s.phase !== 'rival' || steps++ > 12) return afterRival();
      var idx = Game.rivalChoose(s);
      if (idx < 0) return afterRival();
      var ev = Game.playCard(s, s.rival, s.player, idx);
      if (!ev) return afterRival();
      playedPair.rival = ev.card;
      soundFor(ev); ET.toast(describe(ev)); render();
      if (s.phase === 'lost' || s.phase === 'won') { ET.setBusy(false); return finishDuel(); }
      setTimeout(rivalStep, ET.shotMode ? 10 : 780);
    })();
    function afterRival() {
      if (s.phase === 'rival') {
        s.turn++; s.phase = 'player';
        Game.startTurn(s, s.player);
        Game.log(s, 'Turn ' + s.turn + ' — your lanterns refill to ' + s.player.light + ' light.');
        Audio.play('draw');
      }
      ET.setBusy(false); ET.setSelected(0); render();
      if (s.phase === 'won' || s.phase === 'lost') finishDuel();
    }
  }

  function finishDuel() {
    var s = ET.getState();
    ET.setBusy(true);
    els.toast.classList.remove('show');
    setTimeout(function () {
      ET.setBusy(false);
      if (s.phase === 'won') {
        Audio.play('win');
        ET.setLadder(ET.getLadder() + s.score);
        var last = s.rivalIndex >= Cards.RIVALS.length - 1;
        els['end-card'].innerHTML =
          '<div class="end-emoji">🏆</div><h1>' + (last ? 'Harbour Champion!' : 'Duel Won!') + '</h1>' +
          '<p class="subtitle">' + esc(s.rivalDef.name).toUpperCase() + ' — LANTERNS DARK</p>' +
          '<p class="blurb">' + (last
            ? 'All three captains are sunk and every lantern on the quay burns for you. The harbour is yours, Lantern Keeper.'
            : 'Their lanterns gutter and go out. A stronger captain is already shuffling at the next table…') + '</p>' +
          statsHtml(s) +
          '<button class="big-btn" id="next-btn" type="button">' + (last ? '↻ Play the ladder again' : '▶ Face ' + esc(Cards.RIVALS[s.rivalIndex + 1].name)) + '</button>' +
          '<button class="big-btn" id="menu-btn" type="button" style="background:linear-gradient(180deg,#bfe9f2,#6fc7d8)">Title screen</button>';
        ET.show('end-screen');
        document.getElementById('next-btn').addEventListener('click', function () {
          if (last) { ET.setLadder(0); startDuel(0); } else startDuel(s.rivalIndex + 1);
        });
        document.getElementById('menu-btn').addEventListener('click', function () { ET.show('title-screen'); });
      } else {
        Audio.play('lose');
        els['end-card'].innerHTML =
          '<div class="end-emoji">🌑</div><h1>Lanterns Dark</h1>' +
          '<p class="subtitle">DEFEATED BY ' + esc(s.rivalDef.name).toUpperCase() + '</p>' +
          '<p class="blurb">Your hull splinters and the harbour lights fade to embers. ' +
          'Shield earlier, chain suit combos, and keep a Grove card for the late turns.</p>' +
          statsHtml(s) +
          '<button class="big-btn" id="retry-btn" type="button">↻ Relight and retry this duel</button>' +
          '<button class="big-btn" id="menu-btn" type="button" style="background:linear-gradient(180deg,#bfe9f2,#6fc7d8)">Title screen</button>';
        ET.show('end-screen');
        document.getElementById('retry-btn').addEventListener('click', function () { startDuel(s.rivalIndex); });
        document.getElementById('menu-btn').addEventListener('click', function () { ET.show('title-screen'); });
      }
    }, ET.shotMode ? 10 : 950);
  }

  function statsHtml(s) {
    return '<div class="end-stats">' +
      '<div><b>' + (ET.getLadder()) + '</b><span>TOTAL SCORE</span></div>' +
      '<div><b>' + s.turn + '</b><span>TURNS</span></div>' +
      '<div><b>' + s.cardsPlayed + '</b><span>CARDS PLAYED</span></div>' +
      '<div><b>♥ ' + s.player.hull + '</b><span>HULL LEFT</span></div></div>';
  }

  function startDuel(rivalIndex) {
    var diff = parseInt(els.difficulty.value, 10) || 0;
    ET.setState(Game.newDuel(rivalIndex, diff));
    playedPair = { player: null, rival: null };
    ET.setSelected(0); ET.setBusy(false);
    ET.show('battle-screen'); render();
    Audio.play('draw');
    ET.toast(Cards.RIVALS[rivalIndex].title + ' — your move!');
  }

  // ---------- wiring ----------
  els['start-btn'].addEventListener('click', function () {
    Audio.unlock(); ET.setLadder(0); startDuel(0);
  });
  els['help-btn'].addEventListener('click', function () { els['help-overlay'].classList.remove('hidden'); });
  els['help-close'].addEventListener('click', function () { els['help-overlay'].classList.add('hidden'); });
  els['sound-btn'].addEventListener('click', function () {
    els['sound-btn'].textContent = Audio.toggleMute() ? '♪ Sound off' : '♪ Sound on';
  });

  document.addEventListener('keydown', function (e) {
    var s = ET.getState();
    if (e.key === 'm' || e.key === 'M') { els['sound-btn'].click(); return; }
    if (!s || els['battle-screen'].classList.contains('hidden')) {
      if (e.key === 'Enter' && !els['title-screen'].classList.contains('hidden')) els['start-btn'].click();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'a') {
      ET.setSelected(Math.max(0, ET.getSelected() - 1)); markSelected(); e.preventDefault();
    } else if (e.key === 'ArrowRight' || e.key === 'd') {
      ET.setSelected(Math.min(s.player.hand.length - 1, ET.getSelected() + 1)); markSelected(); e.preventDefault();
    } else if (e.key === 'Enter' || e.key === ' ') {
      playAt(ET.getSelected()); e.preventDefault();
    } else if (e.key === 'e' || e.key === 'E') {
      endTurn();
    } else if (/^[1-8]$/.test(e.key)) {
      playAt(parseInt(e.key, 10) - 1);
    }
  });

  ET.render = render; ET.startDuel = startDuel; ET.playAt = playAt; ET.endTurn = endTurn;
  ET.setPlayedPair = function (p) { playedPair = p; };
})();

// Step 3: staged screenshot states (?shot=1..4) — real renders of the
// game's own code, arranged mid-duel / title / victory / defeat.
(function () {
  'use strict';
  var ET = window.__ET;
  if (!ET.shotMode) return;
  document.body.classList.add('shot');
  var Cards = ET.Cards, Game = ET.Game;

  function seeded(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hand(ids) { return ids.map(function (id) { return Cards.byId(id); }); }

  if (ET.shotMode === '2') { ET.show('title-screen'); return; }

  var s = Game.newDuel(1, 1, seeded(20261218));
  ET.setState(s);
  s.turn = 5;
  s.player.hull = 23; s.player.shield = 6; s.player.light = 5; s.player.maxLight = 7;
  s.rival.hull = 19; s.rival.shield = 4; s.rival.light = 3; s.rival.maxLight = 7;
  s.score = 940; ET.setLadder(380); s.cardsPlayed = 14; s.combo = 1; s.lastSuit = 'ember';
  s.player.hand = hand(['lantern-flare', 'tide-ward', 'comet-tail', 'grove-salve', 'falling-star', 'chart-the-reef']);
  s.rival.hand = hand(['cinder-spark', 'deep-current', 'thorn-briar', 'star-chart', 'undertow']);
  ET.setPlayedPair({ player: Cards.byId('cinder-spark'), rival: Cards.byId('ember-volley') });
  s.log = [
    'Captain Rook lights their lanterns.',
    'Rival plays Ember Volley — 5 through shield.',
    'You play Cinder Spark — combo +2!',
    'Turn 5 — chain Ember or Star for +2 damage.'
  ];
  ET.setSelected(0);
  ET.show('battle-screen');
  ET.render();

  if (ET.shotMode === '3' || ET.shotMode === '4') {
    // Drive the real end-of-duel flow from a finished position.
    if (ET.shotMode === '3') { s.rival.hull = 3; s.player.light = 7; ET.playAt(0); }
    else { s.player.hull = 2; s.player.shield = 0; s.rival.hull = 21; ET.endTurn(); }
  }
})();
