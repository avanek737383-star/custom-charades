// Pure game logic for Custom Charades — shared by the page and Node tests.
(function (root) {
  "use strict";

  function shuffle(arr, rand) {
    var a = arr.slice(), r = rand || Math.random;
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Parse a custom deck typed/pasted by the user: one card per line
  // (commas also split). Trims, drops blanks, dedupes case-insensitively.
  function parseCards(text) {
    var seen = {}, out = [];
    String(text || "").split(/[\n,;]+/).forEach(function (raw) {
      var card = raw.trim().replace(/\s+/g, " ");
      if (!card) return;
      var key = card.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      out.push(card);
    });
    return out;
  }

  // Merge selected decks into one shuffled queue, deduped.
  function buildQueue(decks, rand) {
    var seen = {}, cards = [];
    (decks || []).forEach(function (d) {
      (d.cards || []).forEach(function (c) {
        var k = String(c).toLowerCase();
        if (!seen[k]) { seen[k] = true; cards.push(c); }
      });
    });
    return shuffle(cards, rand);
  }

  // Tilt classification from devicemotion's accelerationIncludingGravity.
  // Phone on forehead, screen facing out, roughly vertical: the z
  // component (out of the screen) sits near 0. Nodding DOWN tips the
  // screen normal toward the ground, so z goes strongly negative =
  // CORRECT. Tilting UP (looking at the ceiling) sends z strongly
  // positive = PASS. This is independent of landscape direction.
  // Returns "correct" | "pass" | "neutral".
  var TILT_ON = 0.52;   // |z|/|g| beyond this (~31 degrees) triggers
  var TILT_OFF = 0.30;  // must return inside this (~17 degrees) to re-arm
  function tiltState(gx, gy, gz) {
    var mag = Math.sqrt(gx * gx + gy * gy + gz * gz);
    if (!mag || mag < 4) return "neutral";
    var nz = gz / mag;
    if (nz <= -TILT_ON) return "correct";
    if (nz >= TILT_ON) return "pass";
    if (Math.abs(nz) <= TILT_OFF) return "neutral";
    return "between";
  }

  // Shake = pass. Uses jerk between successive acceleration samples
  // (gravity removed by the browser when available).
  function isShake(prev, cur, threshold) {
    if (!prev || !cur) return false;
    var dx = cur.x - prev.x, dy = cur.y - prev.y, dz = cur.z - prev.z;
    var jerk = Math.sqrt(dx * dx + dy * dy + dz * dz);
    return jerk >= (threshold || 18);
  }

  function formatTime(sec) {
    sec = Math.max(0, Math.ceil(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  var api = {
    shuffle: shuffle, parseCards: parseCards, buildQueue: buildQueue,
    tiltState: tiltState, isShake: isShake, formatTime: formatTime,
    TILT_ON: TILT_ON, TILT_OFF: TILT_OFF
  };
  root.CharadesGame = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
