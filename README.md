# Custom Charades

Heads-up charades for Andrew's tailnet — the Ellen-style forehead game,
but with unlimited decks. Hold the phone on your forehead, screen facing
your friends: **tilt down = correct**, **tilt up = pass**, **shake =
pass**. Every round is a flat **60 seconds**, like Heads Up. Big
Correct/Pass buttons always work as a fallback.

**Live:** https://nucwol3-ssd.taile72a68.ts.net:8495/ (tailnet only)
**Version:** 1.0.2 (see `VERSION`)

## Decks

- **28 built-in decks, 1,300+ cards:** Animals, Movies, TV Shows, Food,
  Jobs, Sports, Actions, Christmas, Halloween, Thanksgiving, Easter &
  Spring, Summer, Winter, 1980s, 1990s, 2000s, 2010s, Video Games,
  Music & Artists, Books, Places, Around the House, School Days, Bible
  Stories, Michigan & GVSU, Kids & Family, Hard Mode, Superheroes —
  plus a Party Mix of everything.
- **Mix decks:** tap several decks to combine them into one shuffled
  round, deduped, no repeats until the queue runs out.
- **Custom decks, unlimited:** name it, paste cards one per line, save.
  Stored in the browser's localStorage on that device — they never
  leave the phone, and the server has no API that could receive them.
  Edit/delete anytime.

## How tilt works

The page listens to `devicemotion`. With the phone vertical on your
forehead, gravity sits in the screen plane, so the out-of-screen (z)
component of `accelerationIncludingGravity` hovers near zero. Nodding
down tips the screen normal toward the ground (z strongly negative =
correct); tilting up sends it positive (pass). The rule is independent
of which landscape direction the phone is rotated. A trigger must
return near neutral before it can fire again (hysteresis), and actions
debounce at 700 ms, so one nod can't burn three cards. Shake is
detected as acceleration jerk. iOS asks motion permission when the
round starts — that's the tap that grants it.

## Fleet conventions

- Persistent NUC service, tailnet-only via Tailscale Serve `:8495`.
- Joins the Service Launcher registry (Fun) — same viewer, same ✕,
  same **Awake toggle, off by default**; tap Awake before a round so
  the screen stays on. The game reserves the top strip so nothing
  hides under the launcher's Awake/✕ controls.
- Automatic light/dark following the system (`prefers-color-scheme`).
- Own momentum scroll container with overscroll contained, so the deck
  list scrolls inside the launcher viewer on iOS without chaining.
- No fullscreen/wake controls of its own — the launcher owns those.
- Service worker caches the page + decks for offline play; bump the
  cache name in `public/sw.js` together with `VERSION` each release.
  Add to Home Screen for an app-like icon.

## Privacy model

Everything is client-side. The server only serves static files, rejects
non-GET requests (405), and request logging is disabled. Custom decks
and settings live in localStorage on the device.

## How it runs (NUC)

- `server.py` — Python 3 stdlib static server on `127.0.0.1:8495`
  (`CUSTOM_CHARADES_PORT` overrides, used by tests).
  `GET /api/health` returns
  `{"ok": true, "name": "Custom Charades", "version": "1.0.2"}`.
- Tailscale Serve proxies tailnet HTTPS `:8495` → `127.0.0.1:8495`:
  `tailscale serve --bg --https=8495 http://127.0.0.1:8495`
- OpenRC service `custom-charades` (source: `custom-charades.initd`),
  enabled in the default runlevel, supervise-daemon with respawn.
  Restart: `sudo rc-service custom-charades restart`
- Manual run: `cd ~/custom-charades && python3 server.py`

## Layout

- `public/index.html` — UI + game flow
- `public/decks.js` — built-in deck data (shared with tests)
- `public/game.js` — pure logic: shuffle, custom-deck parsing, queue
  building, tilt classification, shake detection (shared with tests)
- `public/icon.svg`, `public/manifest.webmanifest`, `public/sw.js`
- `server.py`, `custom-charades.initd`, `VERSION`, `tests/`

## Tests

```sh
cd ~/custom-charades && node tests/test_game.js && python3 -m unittest discover -s tests
```

## Changelog

- **1.0.2** (2026-12-17): setup page scrolls again on iPhone. The
  height:100% + body-overflow lock froze touch scrolling inside the
  Service Launcher iframe; setup/results now scroll as a normal
  document, and only the game screen stays locked.
- **1.0.1** (2026-12-16): timer is a flat 60 seconds, exactly like
  Heads Up — the timer selector (and practice/no-timer mode) is gone,
  so there's one less thing to set before playing.
- **1.0.0** (2026-12-16): first release — 28 built-in decks, unlimited
  custom decks, tilt/shake/button controls, countdown, timer, results.
