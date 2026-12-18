// Ember & Tide — card catalogue. Four original suits, no borrowed names.
// Every card: cost (lantern-light), suit, kind and the numbers it applies.
(function () {
  'use strict';
  var SUITS = {
    ember: { name: 'Ember', glyph: '◆', colour: '#ff7a45', dark: '#8a2f16' },
    tide:  { name: 'Tide',  glyph: '●', colour: '#3ec6d8', dark: '#14586b' },
    grove: { name: 'Grove', glyph: '▲', colour: '#7ed957', dark: '#2c6420' },
    star:  { name: 'Star',  glyph: '★', colour: '#ffd94d', dark: '#8a6a12' }
  };

  // kind: hit (damage), shield, mend (heal), draw, surge (gain light),
  //       drain (damage + heal), pierce (damage ignores shield)
  var CATALOGUE = [
    { id: 'cinder-spark',   name: 'Cinder Spark',   suit: 'ember', cost: 1, kind: 'hit',    power: 4,  text: 'Deal 4 damage.', art: '✦' },
    { id: 'lantern-flare',  name: 'Lantern Flare',  suit: 'ember', cost: 2, kind: 'hit',    power: 7,  text: 'Deal 7 damage.', art: '♨' },
    { id: 'harbour-blaze',  name: 'Harbour Blaze',  suit: 'ember', cost: 3, kind: 'hit',    power: 11, text: 'Deal 11 damage.', art: '♜' },
    { id: 'ember-volley',   name: 'Ember Volley',   suit: 'ember', cost: 2, kind: 'pierce', power: 5,  text: 'Deal 5 damage through shield.', art: '➶' },
    { id: 'tide-ward',      name: 'Tide Ward',      suit: 'tide',  cost: 1, kind: 'shield', power: 6,  text: 'Gain 6 shield.', art: '⛨' },
    { id: 'deep-current',   name: 'Deep Current',   suit: 'tide',  cost: 2, kind: 'shield', power: 11, text: 'Gain 11 shield.', art: '≋' },
    { id: 'undertow',       name: 'Undertow',       suit: 'tide',  cost: 2, kind: 'drain',  power: 5,  text: 'Deal 5, mend 3.', art: '◎' },
    { id: 'chart-the-reef', name: 'Chart the Reef', suit: 'tide',  cost: 1, kind: 'draw',   power: 2,  text: 'Draw 2 cards.', art: '✧' },
    { id: 'grove-salve',    name: 'Grove Salve',    suit: 'grove', cost: 1, kind: 'mend',   power: 6,  text: 'Mend 6 hull.', art: '❀' },
    { id: 'old-willow',     name: 'Old Willow',     suit: 'grove', cost: 3, kind: 'mend',   power: 13, text: 'Mend 13 hull.', art: '♣' },
    { id: 'thorn-briar',    name: 'Thorn Briar',    suit: 'grove', cost: 2, kind: 'hit',    power: 6,  text: 'Deal 6 damage.', art: '✿' },
    { id: 'seed-keeper',    name: 'Seed Keeper',    suit: 'grove', cost: 2, kind: 'draw',   power: 2,  text: 'Draw 2, mend 2.', art: '⚘', bonusMend: 2 },
    { id: 'falling-star',   name: 'Falling Star',   suit: 'star',  cost: 3, kind: 'pierce', power: 9,  text: 'Deal 9 through shield.', art: '★' },
    { id: 'star-chart',     name: 'Star Chart',     suit: 'star',  cost: 0, kind: 'surge',  power: 2,  text: 'Gain 2 lantern-light.', art: '✩' },
    { id: 'moon-lantern',   name: 'Moon Lantern',   suit: 'star',  cost: 2, kind: 'shield', power: 8,  text: 'Gain 8 shield, draw 1.', art: '☾', bonusDraw: 1 },
    { id: 'comet-tail',     name: 'Comet Tail',     suit: 'star',  cost: 1, kind: 'hit',    power: 5,  text: 'Deal 5 damage. Wild suit.', art: '☄' }
  ];

  function byId(id) {
    for (var i = 0; i < CATALOGUE.length; i++) if (CATALOGUE[i].id === id) return CATALOGUE[i];
    return null;
  }

  // A 26-card duelling deck, weighted toward cheap plays early.
  var DECK_RECIPE = [
    ['cinder-spark', 3], ['lantern-flare', 2], ['harbour-blaze', 1], ['ember-volley', 2],
    ['tide-ward', 3], ['deep-current', 1], ['undertow', 2], ['chart-the-reef', 2],
    ['grove-salve', 2], ['old-willow', 1], ['thorn-briar', 2], ['seed-keeper', 1],
    ['falling-star', 1], ['star-chart', 1], ['moon-lantern', 1], ['comet-tail', 1]
  ];

  function buildDeck(rng) {
    var deck = [];
    DECK_RECIPE.forEach(function (pair) {
      for (var i = 0; i < pair[1]; i++) deck.push(byId(pair[0]));
    });
    shuffle(deck, rng);
    return deck;
  }

  function shuffle(list, rng) {
    var rand = rng || Math.random;
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }

  // The three rival captains, in ladder order.
  var RIVALS = [
    { name: 'Pippa the Harbour Novice', title: 'Duel I · The Quayside', hull: 26, aggression: 0.55, face: '⚓', colour: '#3ec6d8',
      quips: ['My lanterns are lit!', 'Mind the tide, friend.', 'Ooh, a spark!'] },
    { name: 'Captain Rook, Bazaar Duelist', title: 'Duel II · The Night Bazaar', hull: 34, aggression: 0.8, face: '♞', colour: '#ff7a45',
      quips: ['Every card has a price.', 'The bazaar always collects.', 'Nice hand. Shame about your hull.'] },
    { name: 'The Moon Archivist', title: 'Duel III · The Silent Archive', hull: 44, aggression: 1.0, face: '☾', colour: '#ffd94d',
      quips: ['I have read your ending.', 'The archive keeps every flame.', 'Turn the page, duelist.'] }
  ];

  window.ETCards = { SUITS: SUITS, CATALOGUE: CATALOGUE, byId: byId, buildDeck: buildDeck, shuffle: shuffle, RIVALS: RIVALS };
})();
