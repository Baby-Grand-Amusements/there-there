# There, There Implementation Plan (SPOILERS)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A 20-minute first-person browser horror game, ten nights long, that only haunts you and means something different once you know the twist.

**Architecture:** Three layers. `js/nights.js` holds the rules and knows nothing about graphics or sound. It takes what the player did and returns events. `js/director.js` turns events into things seen and heard. Everything visual is prepared offline by Blender scripts in `tools/`: a glTF house, one lightmap per lamp, and finished tape frames.

**Tech Stack:** Plain JavaScript, no build step. `babylonjs` and `babylonjs-loaders` 9.40.0, vendored. Node 22+ `node:test`. Playwright (preinstalled). Offline tools: Python 3.13, `bpy` 5.3.1, `kokoro-onnx`, numpy, scipy, ffmpeg.

**Spec:** `docs/superpowers/specs/2026-12-27-there-there-design.md` and `2026-12-27-there-there-SPOILERS.md`. Read both.

**Measured before planning:** a 960×600 Cycles frame takes 57 s and a 1024² lightmap at 64 samples takes 22 s on this machine. Tapes are therefore a few rendered stills with moving parts layered over them, not full video.

## Global Constraints

- Nothing can catch, hurt or kill the player. No game over.
- The girl is never hurt, threatened or shown in pain. No gore. No recordings of real children.
- No names, characters, lines, music, footage or recognisable scenes from P.T., 1408 or Paranormal Activity, in the game or its public text.
- The rules of the haunting in the spoilers file never bend. Any addition must make sense twice.
- Three big jumps: nights 3, 6 and 9. None on night 7.
- Every spoken line and important sound has a caption. Captions never name the mother before the ending: use "[Slippers]", "[Someone breathing]".
- Under 40 MB in all. Night 1 playable after about 15 MB.
- 60 fps on an ordinary laptop, 30 on a recent phone, lowering resolution first.
- Works in a sandboxed frame: pointer lock, storage and fullscreen may all be refused.
- All files are relative paths, so it runs from any subfolder with no network.
- Commit messages, README and page text stay spoiler-free.

## Review Focus

1. **The tab is hidden mid-night or mid-hold.** Time stops, no keys stay stuck, and sound picks up where it left off. (Tasks 2, 5)
2. **The player wanders off the script:** lies down before settling her, opens doors twice, ignores the phone. No night can become unfinishable. (Task 2)
3. **Storage is blocked or holds junk.** The game starts at night 1 with default options. (Task 3)
4. **Pointer lock is refused, or Esc ends it.** Drag to look takes over, and Esc pauses exactly once. (Task 5)
5. **A phone is rotated or a window resized mid-scene.** Picture, handset and touch buttons still fit. (Task 13)

## Files

| File | Job |
| --- | --- |
| `js/lines.js` | Every spoken line and caption, plain JSON, shared with `tools/voices.py` |
| `js/nights.js` | The rules: nights, calm, right and wrong, endings |
| `js/state.js` | Save and options |
| `js/sound.js` | Spatial sound, the hum, captions feed |
| `js/world.js` | Loads the house, doors, lamps, collision, room lookup, house-bending |
| `js/player.js` | Walking, looking, eyelids, getting in and out of bed |
| `js/figures.js` | The girl, the mother, the tall one |
| `js/monitor.js` | Handset, live picture, the tear, tapes |
| `js/director.js` | Plays each night's events |
| `js/ui.js` | Title, menus, captions, touch, credits |
| `js/main.js` | Start-up and the frame loop |
| `tools/*.py` | `voices`, `foley`, `house`, `bake`, `people`, `tapes` |
| `test/*.test.js`, `test/play.mjs` | Rules tests, and the real-browser playthrough |

---

### Task 1: Sound test

**Files:** Create `package.json`, `.gitignore`, `js/lines.js`, `tools/voices.py`, `tools/foley.py`, `test/sound.test.js`, `sound-test.html`

**Interfaces:**
- Produces: `globalThis.LINES = { id: [who, text, caption?] }`, where `who` is `girl | agent | mother | you | mimic`. Files `audio/voice/<id>.mp3` and `audio/sfx/<name>.mp3`. `voices.py KOKORO_DIR OUT_DIR [id…]` and `foley.py OUT_DIR [name…]` rebuild any subset.

- [ ] Write `test/sound.test.js`: every file listed in the sound test exists, decodes with ffprobe, has a peak between −12 and −0.5 dBFS, has under 150 ms of leading silence, and loops (`hum`, `cry`, `breath`) differ by under 0.05 between first and last sample. Run it. Expected: FAIL, files missing.
- [ ] Write the seven sound-test items: `cry` (girl crying through the handset, no words), `hello1` (girl, "Hello?"), `leave1` ("Leave it open. So I can see."), `knocks1` (whisper, "It knocks now."), `agent1` (the night 5 call from the spoilers file, exact text), `breath` (close, asleep, slowing), `hum`, `there1` and `there9` (the same words, ordinary and then nearly all hum), `scream`, plus a 40-second `night` scene that puts bare feet, slippers stopping late, the hum and the handset together.
- [ ] `sound-test.html`: one play button per item with a plain, spoiler-free name, and three replies to copy for each: good, sounds fake, wrong mood.
- [ ] Look at a spectrogram of each voice and sound. Fix clipping, dead air and obvious machine noise.
- [ ] Run `npm test`. Expected: PASS. Commit.
- [ ] **Stop. Send it to Dylan and wait for their ears.** Anything they call fake is redone, or its scene is changed to need less of it.

### Task 2: The rules

**Files:** Create `js/nights.js`, `test/nights.test.js`, `test/bots.js`

**Interfaces:**
- Produces: `class Game { constructor({ night=1, calm=5 } = {}); do(action, arg) → Event[]; step(dt, { eyesShut, room, moving, hidden }) → Event[]; get band() → 'low'|'middle'|'high'; night; calm; phase; save() → {night, calm} }`.
- Actions: `tape`, `open`, `shut`, `knock`, `settle`, `lookUnder`, `takeBlanket`, `giveBlanket`, `liftPhone`, `pass`, `bump`, `peel`, `curtain`, `leadGirl`, `lieDown`, `getUp`, `findHer`, `stairs`, `seeDrawing`. `arg` is a door or room id.
- Events: `{type:'say',id}`, `{type:'cue',name}`, `{type:'calm',by}`, `{type:'jump',n}`, `{type:'lamp',lit}`, `{type:'night',n}`, `{type:'morning'}`, `{type:'ending',which:'there'|'308'}`.

- [ ] Tests, one per line of the spec:
  - calm starts at 5, moves by 1 on nights 2 to 8 only, stays within 0 to 10; bands are 0–3, 4–6, 7–10
  - for each of nights 2 to 8: the right way gives `calm +1`, the wrong way gives `calm −1`, and each is scored once however often it's repeated
  - jump 1 fires on night 3 whether you knock or not; jump 2 on leaving the bathroom on night 6; no jump on night 7
  - night 7: opening your eyes three times is wrong; 25 s shut in one go is right
  - night 8: 90 s with eyes open emits `cue:lightsOut`; `findHer` then `morning`; the save says night 9 before the credits start
  - night 9: jump 3 fires when eyes open after the torch, or by itself after 20 s shut
  - night 10: 40 s of eyes shut in total gives ending `308`; opening pauses it without resetting; `getUp` at any point gives `there`; eyes open for 90 s emits the "Are you coming?" line and never ends
  - 90 s idle on nights 2 to 8 gives that night's hint once
  - `hidden: true` freezes all timers; a single `dt` over 0.25 s is clamped
  - every action in every phase of every night returns an array and never throws; `lieDown` before settling is refused with a hint, except on night 7
- [ ] Run. Expected: FAIL, no module. Implement. Run. Expected: PASS.
- [ ] `test/bots.js`: a right bot, a wrong bot, a do-nothing-then-comply bot, and 200 random bots with seeded choices. All must reach night 10 and an ending within 60 simulated minutes. Commit.

### Task 3: Saving and options

**Files:** Create `js/state.js`, `test/state.test.js`

**Interfaces:**
- Produces: `State.load(storage) → {night, calm, seen:null|'there'|'308', lastPlayed, options}`, `State.save(storage, state)`, `State.nightsAway(state, now) → integer`. Options: `volume .9, captions true, soft false, look 1, bright 1, sway true, toggleEyes false`.

- [ ] Tests: defaults for a missing store, a store that throws, bad JSON, and out-of-range values; a round trip; `nightsAway` counts local midnights and is 0 on the same day. Fail, implement, pass, commit.

### Task 4: The house

**Files:** Create `tools/house.py`, `tools/bake.py`, `assets/house.glb`, `assets/light/<lamp>.webp`, `assets/house.json`, `test/assets.test.js`

**Interfaces:**
- Produces: `house.json = { rooms:{id:{min,max}}, walls:[[x1,z1,x2,z2]], doors:{id:{hinge,axis,width}}, spots:{id:[x,y,z,yaw]}, lamps:[id] }` in metres, y up. Rooms: `bedroom, hall, corner, bathroom, girl, landing, cupboard`. Lamps: `nightlight, hall, landing, bathroom, bedside, girlLamp, moon, morning`.

- [ ] `test/assets.test.js`: every spec'd room, door, lamp and spot exists; every room is reachable on foot with a 0.25 m radius player; bed slats sit 0.32 to 0.40 m above the floor; total assets under 30 MB. Fail first.
- [ ] Model the upstairs in `house.py`: hall 1.05 m wide, L-shaped, worn 1970s wallpaper, painted panel doors, carpet runner, photos, phone table. Door frames 1.95 m. Eye height 1.86 m.
- [ ] `bake.py` renders one denoised lightmap per lamp on a shared second UV set, so the game adds the lit ones together. Also bake an `empty` variant for night 10 and `morning`.
- [ ] Render each room from the player's eye height and look at it. Fix, rebake. Run tests. Expected: PASS. Commit.

### Task 5: Walking around

**Files:** Create `index.html`, `style.css`, `js/world.js`, `js/player.js`, `js/main.js`, `lib/`, `test/play.mjs`

**Interfaces:**
- Produces: `World.load(scene, onProgress)`, `world.setLamp(id, 0..1)`, `world.door(id).open(0..1)`, `world.roomAt(x,z)`, `world.stretchHall(k)`, `world.empty(bool)`; `player.step(dt)`, `player.eyes` (0 open, 1 shut), `player.wake()`, `player.lieDown()`, `player.faceAway()`. `window.__game` exposes state for tests only when the address has `?test`.

- [ ] `test/play.mjs` drives Chromium with trace off: loads, walks to every room, cannot pass through walls, tap knocks and hold opens, drag-look works with pointer lock stubbed to reject, one Esc pauses once, hiding the tab releases all keys.
- [ ] Implement with a lightmap-adding material plugin, grain, slight lens distortion, exposure that adapts slowly, and automatic resolution scaling.
- [ ] Screenshots of every room at 1280×800 and 390×844, looked at by eye against the Cycles renders. Commit.

### Task 6: Sound in the house

**Files:** Create `js/sound.js`. Extend `tools/foley.py`, `tools/voices.py`

**Interfaces:**
- Produces: `sound.play(name, {at, gain, loop, via:'room'|'handset'|'head'})`, `sound.hum(distanceToCamera, 0..1)`, `sound.follow(player)` for slippers that stop 0.3 to 0.6 s after you do, `sound.pause()`, `sound.resume()`, `onCaption(fn)`.

- [ ] Browser tests: the hum's gain rises as distance falls and is only ever routed to the handset; pause and resume keep loop positions; every `LINES` id has a file and a caption. Record the remaining lines and sounds. Commit.

### Task 7: People

**Files:** Create `tools/people.py`, `assets/people.glb`, `js/figures.js`

**Interfaces:**
- Produces: `figures.girl.pose('curled'|'sit'|'wave'|'shush'|'lead')`, `figures.mother.pose('stand'|'bath'|'sleep'|'look'|'peer')`, `figures.tall.pose('stand'|'fold'|'bend')`, `figures.tall.mirror(player)`. Layers: the mother and the tall one render only to the camera's picture, never to the player's view. The night 9 `peer` pose is the one exception.

- [ ] Sculpt, pose and light them. Judge each only in the conditions it's seen in: grain, darkness, from behind, or for under a second. If a body fails, use a CC0 base with credit. Test that layer masks keep both out of the player's view on every night but 9. Commit.

### Task 8: The monitor

**Files:** Create `js/monitor.js`, `tools/tapes.py`, `assets/tapes/`

**Interfaces:**
- Produces: `monitor.place(cameraSpot)`, `monitor.up(0..1)`, `monitor.live()`, `monitor.tape(night, {onSeen})`, `monitor.clarity` (0 tear, .6 smear, 1 clear figure), `monitor.clock(text)`.

- [ ] Browser tests: the tear's column matches the player's projected position within 5% of the picture width; within 0.8 m of the camera the signal drops unless `clarity` is 1; scrubbing works forwards and back; `onSeen` fires only when the event is on screen for 1 s.
- [ ] Tapes for nights 2, 3, 4, 6 and 7, built from Cycles stills with layered movement, night-vision grade, and timestamps. The hum starts 10 s before the tear appears. Look at contact sheets. Commit.

### Task 9: Nights 1 to 4 — **Task 10:** Nights 5 to 7 — **Task 11:** Night 8, morning, false ending, browser tricks — **Task 12:** Nights 9 and 10

**Files, each:** Extend `js/director.js`, `test/play.mjs`

**Interfaces:**
- Consumes: everything above.
- Produces: `director.start(night)`, `director.handle(event)`.

For each night, in order:
- [ ] Extend `play.mjs` to play the night the right way and the wrong way in the browser with time sped up, asserting the event order and that the next night starts. Fail first.
- [ ] Build it from its section of the spoilers file, exact lines included. Every row of the eyes-shut table gets its own sound scene.
- [ ] Take screenshots of its key moments and look at them. Then check it against the rules of the haunting: is each thing true in the second reading?
- [ ] Commit per night.

Task 11 also covers: tab switching (not on nights 7, 9 and 10), "You were gone for *n* nights", credits of 25 s skippable, crying within 5 s of the false title, and a reload there coming back to the same place.
Task 12 also covers: both endings, the three drawings, and the title screen each ending leaves behind.

### Task 13: Title, menus, comfort, phones

**Files:** Create `js/ui.js`. Extend `style.css`, `test/play.mjs`

- [ ] Title with the content warning, pause, options, captions, touch controls. Softer scares swaps all three jumps and removes flashing.
- [ ] Tests: every option takes effect and survives a reload; with Softer on, no frame-to-frame average brightness change over 20% more than 3 times a second; rotating a phone mid-scene keeps handset and buttons on screen; keyboard alone can reach every menu control. Commit.

### Task 14: Finish

- [ ] Full real-time playthrough by script at desktop and phone sizes, with no console errors. Bots pass. Assets under 40 MB.
- [ ] Frame timing under software rendering, with draw calls under 150 and triangles under 400,000 as a stand-in for the real thing.
- [ ] README, licences and cover in the style of the other jam games, spoiler-free.
- [ ] One fresh reviewer reads the whole project against both spec files. Fix what matters.
- [ ] Publish a private link, and list what wasn't tested. GitHub only when Dylan says so.
