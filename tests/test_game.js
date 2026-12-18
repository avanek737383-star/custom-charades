// Node tests for Custom Charades pure logic + deck data.
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const G = require("../public/game.js");
const DECKS = require("../public/decks.js");

// Decks: plenty, unique ids, no dup cards inside a deck, holiday/decade coverage.
assert(DECKS.length >= 24, "expected 24+ built-in decks, got " + DECKS.length);
const ids = new Set(DECKS.map(d => d.id));
assert.strictEqual(ids.size, DECKS.length, "deck ids unique");
for (const want of ["christmas", "halloween", "thanksgiving", "eighties", "nineties", "two-thousands", "twenty-tens"]) {
  assert(ids.has(want), "missing deck " + want);
}
let total = 0;
for (const d of DECKS) {
  assert(d.cards.length >= 40, d.id + " should have 40+ cards");
  assert.strictEqual(new Set(d.cards.map(c => c.toLowerCase())).size, d.cards.length, d.id + " dup cards");
  total += d.cards.length;
}
assert(total >= 1000, "1000+ built-in cards, got " + total);

// parseCards: lines/commas, trim, dedupe case-insensitive.
assert.deepStrictEqual(
  G.parseCards(" Pizza \nSushi\npizza, Tacos; \n\nSUSHI"),
  ["Pizza", "Sushi", "Tacos"]);

// buildQueue: merge + dedupe + shuffle keeps every card once.
const q = G.buildQueue([{ cards: ["A", "B"] }, { cards: ["b", "C"] }], () => 0.5);
assert.deepStrictEqual(q.slice().sort(), ["A", "B", "C"]);

// Tilt: vertical phone (gravity along -y in device coords) = neutral.
assert.strictEqual(G.tiltState(0, -9.8, 0), "neutral");
// Nod down: screen normal tips toward ground, z strongly negative.
assert.strictEqual(G.tiltState(0, -6, -7.7), "correct");
// Tilt up: z strongly positive.
assert.strictEqual(G.tiltState(0, -6, 7.7), "pass");
// Slight tilt stays between (no trigger, no re-arm).
assert.strictEqual(G.tiltState(0, -9.2, -3.4), "between");
// Landscape either direction: gravity along x, same z rule.
assert.strictEqual(G.tiltState(-9.8, 0, 0), "neutral");
assert.strictEqual(G.tiltState(9.8, 0, 0), "neutral");
assert.strictEqual(G.tiltState(-6, 0, -7.7), "correct");
assert.strictEqual(G.tiltState(6, 0, 7.7), "pass");
// Garbage / free-fall never triggers.
assert.strictEqual(G.tiltState(0, 0, 0), "neutral");

// Shake: big jerk passes, gentle motion does not.
assert.strictEqual(G.isShake({ x: 0, y: 0, z: 0 }, { x: 20, y: 0, z: 0 }), true);
assert.strictEqual(G.isShake({ x: 0, y: 0, z: 0 }, { x: 2, y: 1, z: 0 }), false);
assert.strictEqual(G.isShake(null, { x: 99, y: 0, z: 0 }), false);

assert.strictEqual(G.formatTime(60), "1:00");
assert.strictEqual(G.formatTime(9.2), "0:10");
assert.strictEqual(G.formatTime(0), "0:00");

// Timer is flat 60 seconds, like Heads Up: no selector, no saved duration.
const html = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");
assert(html.includes("var ROUND_SECONDS = 60;"), "round length hard-coded to 60s");
assert(!html.includes('id="duration"'), "no timer selector");
assert(!/s\.duration|Number\(\$\("duration"\)/.test(html), "saved duration never read");


// Scroll contract (v1.0.3): setup/results scroll in body's own momentum
// container (Decibel pattern) — plain document scroll refuses touch
// scrolling inside the launcher's fixed iframe on iOS (v1.0.2 regression).
// Only the game screen locks.
assert(html.includes("html,body{height:100dvh}"), "body pinned to viewport height");
assert(/body\{[^}]*overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y/.test(html),
  "body is the momentum scroll container");
assert(html.includes("body.playing{padding:0;overflow:hidden;position:fixed"),
  "game screen locks the body");
assert(/#game\{position:fixed;inset:0;touch-action:none/.test(html),
  "game screen ignores scroll gestures");
assert(!html.includes('fetch("api/health")'),
  "version badge is the page version, not masked by health fetch");
assert(html.includes('updateViaCache:"none"'), "SW script always revalidates");

// Redesign contract (v1.1.0): single deck tap -> Ready -> Start, no
// custom decks, no mixing; tilt forward correct, back/shake pass.
assert(html.includes('id="readyWrap"') && html.includes("function showReady(d)"), "Ready screen exists");
assert(html.includes('b.addEventListener("click", function () { showReady(d); })'), "deck tap goes to Ready");
assert(!html.includes("customName") && !html.includes("saveCustom") && !html.includes("Your custom decks"), "custom decks removed");
assert(!html.includes("selSummary") && !html.includes("new Set()"), "no deck mixing");
assert(html.includes("Tilt forward/down") && html.includes("Tilt back/up") && html.includes("no points"), "tilt rules stated");

console.log("custom-charades game tests OK (" + DECKS.length + " decks, " + total + " cards)");
