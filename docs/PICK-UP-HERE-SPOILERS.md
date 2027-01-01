# Pick up here (spoilers)

All ten nights, both endings and both later title screens are built. The review is done and its fixes are in. The game is live at https://baby-grand-amusements.github.io/there-there/ and the code is public, on `main`, squashed into one commit because the working history had spoilers in it.

Read first: `docs/superpowers/specs/*-SPOILERS.md` (what happens each night, and the rules that never bend) and `docs/superpowers/plans/*-SPOILERS-ledger.md` (every decision, on the `Ruling:` lines).

## Commands
- Play: `npm start`, or `node test/serve.mjs` and open the address. `?test` exposes `window.__game` and stops the clock.
- Tests: `npm test`, then `node test/play.mjs`, which plays every night in a real browser. Add words to run only the checks whose names contain them, or `-word` to leave some out. The longest one, "one sitting", plays the whole game without a reload and takes a few minutes.
- Private page: `node tools/publish.mjs`, then update the page with whatever changed in `build/`. `ROOT=$PWD/build` tests the packed copy.
- Public page: `.github/workflows/pages.yml` puts `main` on https://baby-grand-amusements.github.io/there-there/ after every push, if the tests pass. It skips itself if the repo is ever made private again.
- Screenshots and sound recordings of the running game: `tools/dev/shoot.mjs`, `tools/dev/record.mjs`.

## Making the assets again
You need Python 3.13 and `tools/requirements.txt`. W is any scratch folder.
- Pictures: `python tools/paint.py W/tex`
- House: `python tools/bake.py W/tex W mesh`, then `light NAMES`, then `pack`. Each lamp takes 2 to 5 minutes and there are 16 maps. `pack` only keeps lamps whose `lm_*.npy` is in W, so a fresh machine must bake all of them. Any change to the geometry means baking every lamp again. `clean NAMES` only takes the grain out again, from the `raw_*.npy` files a bake leaves in W.
- People: `python tools/people.py CACHE` (downloads MakeHuman's base mesh into CACHE).
- Sounds: `python tools/voices.py`, `python tools/foley.py`.

## Where to change things
- The words: `js/lines.js`, then record them again with `voices.py`.
- What counts as right or wrong: `js/nights.js`, with `test/nights.test.js`.
- What happens and when: `js/director.js` (nights 1 to 3 and everything shared), `js/scenes.js` (4 to 10, morning, endings).

## Not tested
Real graphics cards, real phones, and the balance of the sound in the game by human ears.
