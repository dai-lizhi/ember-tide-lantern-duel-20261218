// Ember & Tide — all sound is synthesised with WebAudio; no audio files.
(function () {
  'use strict';
  var ctx = null;
  var muted = false;

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo, delay) {
    if (muted) return;
    var ac = ensure();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(gain || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(ac.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain, delay) {
    if (muted) return;
    var ac = ensure();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource(); src.buffer = buf;
    var filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
    var g = ac.createGain(); g.gain.value = gain || 0.1;
    src.connect(filter); filter.connect(g); g.connect(ac.destination);
    src.start(t0);
  }

  var sounds = {
    draw:   function () { noise(0.12, 0.05); tone(520, 0.08, 'triangle', 0.05, 760); },
    play:   function () { tone(340, 0.14, 'triangle', 0.12, 620); noise(0.08, 0.04); },
    hit:    function () { tone(190, 0.22, 'sawtooth', 0.1, 70); noise(0.18, 0.12); },
    pierce: function () { tone(980, 0.2, 'square', 0.05, 240); noise(0.14, 0.08); },
    shield: function () { tone(420, 0.25, 'sine', 0.12, 840); tone(630, 0.25, 'sine', 0.07, 1050, 0.05); },
    mend:   function () { [523, 659, 784].forEach(function (f, i) { tone(f, 0.28, 'sine', 0.09, null, i * 0.09); }); },
    combo:  function () { [784, 988, 1319].forEach(function (f, i) { tone(f, 0.16, 'triangle', 0.1, null, i * 0.06); }); },
    hurt:   function () { tone(140, 0.3, 'sawtooth', 0.12, 60); },
    turn:   function () { tone(440, 0.12, 'triangle', 0.08, 660); },
    denied: function () { tone(160, 0.16, 'square', 0.06, 120); },
    win:    function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.42, 'triangle', 0.12, null, i * 0.13); }); },
    lose:   function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.5, 'sine', 0.12, null, i * 0.18); }); }
  };

  window.ETAudio = {
    play: function (name) { if (sounds[name]) sounds[name](); },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    unlock: function () { ensure(); }
  };
})();
