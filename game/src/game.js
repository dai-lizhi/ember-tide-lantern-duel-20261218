// Ember & Tide — duel rules. Pure state machine; main.js renders it.
// A duelist has hull (life), shield, a hand, a deck and lantern-light.
(function () {
  'use strict';
  var Cards = window.ETCards;

  function makeDuelist(name, hull, isPlayer) {
    return {
      name: name, isPlayer: !!isPlayer,
      hull: hull, maxHull: hull, shield: 0,
      hand: [], deck: [], discard: [],
      light: 0, maxLight: 3
    };
  }

  function drawCards(d, n, rng) {
    var drawn = [];
    for (var i = 0; i < n; i++) {
      if (d.deck.length === 0) {
        if (d.discard.length === 0) break;
        d.deck = Cards.shuffle(d.discard.slice(), rng);
        d.discard = [];
      }
      var card = d.deck.pop();
      if (d.hand.length < 8) { d.hand.push(card); drawn.push(card); }
      else d.discard.push(card);
    }
    return drawn;
  }

  function dealDamage(target, amount, pierce) {
    var blocked = 0;
    if (!pierce && target.shield > 0) {
      blocked = Math.min(target.shield, amount);
      target.shield -= blocked;
      amount -= blocked;
    }
    target.hull = Math.max(0, target.hull - amount);
    return { dealt: amount, blocked: blocked };
  }

  function newDuel(rivalIndex, difficulty, rng) {
    var rivalDef = Cards.RIVALS[Math.min(rivalIndex, Cards.RIVALS.length - 1)];
    var hullBonus = [ -4, 0, 6 ][difficulty] || 0;
    var player = makeDuelist('You — Lantern Keeper', 32, true);
    var rival = makeDuelist(rivalDef.name, rivalDef.hull + hullBonus, false);
    player.deck = Cards.buildDeck(rng);
    rival.deck = Cards.buildDeck(rng);
    drawCards(player, 5, rng);
    drawCards(rival, 5, rng);
    var state = {
      rivalIndex: rivalIndex, difficulty: difficulty, rivalDef: rivalDef,
      player: player, rival: rival,
      turn: 1, phase: 'player', // player | rival | won | lost
      lastSuit: null, combo: 0, score: 0, cardsPlayed: 0,
      log: [], lastPlayed: null, rng: rng || Math.random
    };
    startTurn(state, player);
    log(state, rivalDef.title + ' — ' + rivalDef.name + ' lights their lanterns.');
    return state;
  }

  function log(state, text) {
    state.log.push(text);
    if (state.log.length > 40) state.log.shift();
  }

  function startTurn(state, d) {
    d.maxLight = Math.min(8, 2 + state.turn);
    d.light = d.maxLight;
    d.shield = Math.floor(d.shield / 2); // shield fades between turns
    drawCards(d, d.isPlayer ? 2 : 2, state.rng);
    if (d.isPlayer) { state.lastSuit = null; state.combo = 0; }
  }

  function comboBonus(state, card) {
    if (!state.lastSuit) return 0;
    if (card.suit === 'star' || state.lastSuit === 'star' || card.suit === state.lastSuit) return 2;
    return 0;
  }

  // Play hand[index] for `actor` against `foe`. Returns an event summary,
  // or null when the card cannot be afforded / the duel is over.
  function playCard(state, actor, foe, index) {
    if (state.phase === 'won' || state.phase === 'lost') return null;
    var card = actor.hand[index];
    if (!card || card.cost > actor.light) return null;
    actor.hand.splice(index, 1);
    actor.light -= card.cost;
    actor.discard.push(card);
    var bonus = actor.isPlayer ? comboBonus(state, card) : 0;
    var ev = { card: card, actor: actor, combo: bonus, dealt: 0, blocked: 0, healed: 0, shielded: 0, drew: 0 };
    if (card.kind === 'hit' || card.kind === 'pierce' || card.kind === 'drain') {
      var res = dealDamage(foe, card.power + bonus, card.kind === 'pierce');
      ev.dealt = res.dealt; ev.blocked = res.blocked;
      if (actor.isPlayer) state.score += res.dealt * 10 + bonus * 15;
      if (card.kind === 'drain') {
        var before = actor.hull;
        actor.hull = Math.min(actor.maxHull, actor.hull + 3);
        ev.healed = actor.hull - before;
      }
    } else if (card.kind === 'shield') {
      actor.shield += card.power; ev.shielded = card.power;
    } else if (card.kind === 'mend') {
      var b2 = actor.hull;
      actor.hull = Math.min(actor.maxHull, actor.hull + card.power);
      ev.healed = actor.hull - b2;
    } else if (card.kind === 'draw') {
      ev.drew = drawCards(actor, card.power, state.rng).length;
      if (card.bonusMend) {
        var b3 = actor.hull;
        actor.hull = Math.min(actor.maxHull, actor.hull + card.bonusMend);
        ev.healed = actor.hull - b3;
      }
    } else if (card.kind === 'surge') {
      actor.light += card.power;
    }
    if (card.bonusDraw) ev.drew += drawCards(actor, card.bonusDraw, state.rng).length;
    if (actor.isPlayer) {
      state.combo = bonus ? state.combo + 1 : 0;
      state.lastSuit = card.suit;
      state.cardsPlayed++;
    }
    state.lastPlayed = ev;
    log(state, (actor.isPlayer ? 'You play ' : foe.name === state.player.name ? state.rivalDef.name + ' plays ' : 'Rival plays ') +
      card.name + (bonus ? ' — suit combo +' + bonus + '!' : '.'));
    checkEnd(state);
    return ev;
  }

  function checkEnd(state) {
    if (state.rival.hull <= 0) {
      state.phase = 'won';
      state.score += 300 + state.player.hull * 10 + Math.max(0, 12 - state.turn) * 25;
      log(state, state.rivalDef.name + '’s lanterns go dark. You win the duel!');
    } else if (state.player.hull <= 0) {
      state.phase = 'lost';
      log(state, 'Your hull gives way. The harbour lights fade…');
    }
  }

  // Rival AI: heal when hurt, shield when the player is loaded, otherwise
  // spend light on the best damage-per-light it can afford.
  function rivalChoose(state) {
    var r = state.rival, p = state.player;
    var best = -1, bestScore = -1;
    for (var i = 0; i < r.hand.length; i++) {
      var c = r.hand[i];
      if (c.cost > r.light) continue;
      var s = 0;
      if (c.kind === 'hit' || c.kind === 'pierce') s = c.power * state.rivalDef.aggression + (c.kind === 'pierce' && p.shield > 3 ? 4 : 0);
      else if (c.kind === 'drain') s = c.power + (r.hull < r.maxHull * 0.6 ? 4 : 0);
      else if (c.kind === 'mend') s = r.hull < r.maxHull * 0.55 ? c.power * 0.9 : 1;
      else if (c.kind === 'shield') s = r.shield < 5 ? c.power * 0.55 : 1;
      else if (c.kind === 'draw') s = r.hand.length <= 3 ? 5 : 2;
      else if (c.kind === 'surge') s = 6;
      s -= c.cost * 0.6;
      s += state.rng() * 1.5;
      if (s > bestScore) { bestScore = s; best = i; }
    }
    return best;
  }

  function endPlayerTurn(state) {
    if (state.phase !== 'player') return [];
    state.phase = 'rival';
    startTurn(state, state.rival);
    var events = [];
    var guard = 0;
    while (state.phase === 'rival' && guard++ < 12) {
      var idx = rivalChoose(state);
      if (idx < 0) break;
      var ev = playCard(state, state.rival, state.player, idx);
      if (!ev) break;
      events.push(ev);
      if (state.player.hull <= 0) { checkEnd(state); break; }
    }
    if (state.phase === 'rival') {
      state.turn++;
      state.phase = 'player';
      startTurn(state, state.player);
      log(state, 'Turn ' + state.turn + ' — your lanterns refill to ' + state.player.light + ' light.');
    }
    return events;
  }

  window.ETGame = {
    newDuel: newDuel, playCard: playCard, endPlayerTurn: endPlayerTurn,
    drawCards: drawCards, comboBonus: comboBonus, dealDamage: dealDamage,
    rivalChoose: rivalChoose, startTurn: startTurn, checkEnd: checkEnd, log: log
  };
})();
