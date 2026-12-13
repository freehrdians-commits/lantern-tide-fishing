# Lantern Tide — Seven Days of Fishing

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/freehrdians-commits/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/freehrdians-commits/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

The lagoon town lights its festival lanterns for seven days, and the
fishmonger sets a coin quota for every day's catch. Cast from the dock,
fight what bites, sell the basket, upgrade your tackle — and don't let
the lanterns go out. A complete fishing game that runs offline in desktop
Chrome from plain static files: no build step, no network, no downloaded
assets.

![Cover screenshot](screenshots/1-cover.jpg)

## How to play

- **Aim** with the mouse (or **A/D**): a dotted arc and a landing ring show
  where the cast will fall — near, mid or far water. Far water holds rarer,
  stronger fish.
- **Hold SPACE or the mouse** to charge the cast, release to throw.
- **Strike** when the bobber dips: press SPACE inside the shrinking ring.
  A perfect hook tires the fish and pays +15%.
- **Fight**: hold to reel, release when the fish runs. Keep the line
  tension out of the red or it snaps; let it go slack and the hook falls
  out. Fish stamina, distance and surges are all on the meter.
- **The day**: 06:00 to 19:00, about a dozen casts. The basket is counted
  live against the day's quota; unsold fish sell at dusk. Miss the quota
  and a festival lantern goes out — lose all three and the festival ends.
  Meet day 7's quota to win.
- **Spots** (**1/2/3**): Dawn Dock, Reed Marsh, and Lantern Reef (needs a
  Reef Pass), each with its own species. Weather (clear, breeze, rain,
  mist, golden calm) and the hour tilt the odds toward rare fish.
- **14 species** from Pebble Minnow to the Golden Tide Serpent, each with
  its own colours, pattern, weight range and fight. The **catch log**
  (**L**) tracks counts and personal records.
- **Shop** (**B**): sell the basket and buy rod, line, reel and bait
  upgrades (five tiers each), glow bait for one rare-attracting cast, and
  the Reef Pass. **G** ties on glow bait, **H** help, **M** mute.
- Add `?seed=123` to replay a festival exactly — every run is deterministic.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. `main.ts` is the
hand-in program: it copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the vendored make.fun library.

## Layout

| File | Job |
| --- | --- |
| `game/index.html` | page shell, HUD, panels and all CSS |
| `game/src/random.js` | seeded PRNG — every run reproducible from its seed |
| `game/src/data.js` | 14 species, 3 spots, weather, quotas, tackle shop |
| `game/src/engine.js` | pure game rules: cast, bite, hook, tension fight, day, shop, log |
| `game/src/render.js` | canvas painter: sky by the hour, living water, fish, dock, line |
| `game/src/audio.js` | WebAudio-synthesised splashes, reel clicks, coins, ambience |
| `game/src/shots.js` | deterministic screenshot staging (`?shot=cover\|fight\|catch\|shop`) |
| `game/src/main.js` | input, HUD, catch card / shop / log panels, frame loop |
| `main.ts` / `serve.ts` | dossier hand-in / local static server |
| `vendor/makefun-game.ts` | the kit's dossier library, unchanged |

## Credits

Original game, art and sound. Every fish, lantern and ripple is drawn from
code on a canvas, and every sound is synthesised with WebAudio oscillators
and filtered noise — no third-party assets, libraries, fonts or samples, so
no third-party credits are owed. The only vendored file is make.fun's own
`vendor/makefun-game.ts` from the bounty kit.

## License

SPDX-License-Identifier: MIT — see [LICENSE](LICENSE).
