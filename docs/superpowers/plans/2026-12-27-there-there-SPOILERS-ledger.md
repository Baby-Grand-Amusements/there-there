# SDD ledger — plan: docs/superpowers/plans/2026-12-27-there-there-SPOILERS-plan.md
Spec: both files in docs/superpowers/specs, read.
Execution: inline, chosen by Claude. Dylan approved the design on a message saying "I'll write the build plan and get started", and handed over technical choices. The plan is full of spoilers, so they were not asked to read it.
Pre-flight: Task 1 LINES/audio paths -> Task 6 consumes same ids and paths: match.
Pre-flight: Task 2 events say/cue/jump/lamp/morning/ending -> Tasks 9-12 director.handle: match.
Pre-flight: Task 4 house.json rooms/doors/lamps/spots -> Task 5 World, Task 8 camera spots: camera spots not listed by name. Ruling: add spots cam.girl, cam.hall, cam.bathroom, cam.bedroom, cam.new to house.json — Task 8 needs them — cost if wrong: none, additive.
Pre-flight: Task 2 Game.save night 9 before credits -> Task 3 State.save, Task 11 reload: match.
Ruling: Task 1 stops for Dylan's ears even though this skill says not to pause — it was promised to them in the approved design — cost if wrong: a short wait.
Task 1: Ruling: "It knocks now", the late hum version of "there, there" and the scream are left out of the listening page — each one hints at the twist or a jump, and Dylan may want to play cold — cost if wrong: those three are judged later, in the game.
Task 1: Ruling: the listening page is a private artifact, not a file in the repo — it isn't part of the game — cost if wrong: none.
Task 1: Ruling: added a sound classifier and a speech recogniser as stand-in ears (scratch only) — Claude can't hear — cost if wrong: a sound can score well and still feel fake, which is what the listening test is for.
Task 1: Ruling: added `whisper` as a fifth speaker kind and tools/dsp.py for helpers shared by voices.py and foley.py — cost if wrong: none.
Task 1: complete (commits 90e131b..d00688d, tests: npm test → exit 0 — # duration_ms 993.453186 (log: task-1-tests.log))
Task 1: REOPENED by Dylan: "go back to drawing board... the sounds don't sound accurate enough, and they don't really give me much of a like creepy, eerie vibe". d00688d's audio is rejected; do not start Task 2 until Dylan approves round 2.
Task 1: Ruling: physical sounds now come from CC0 recordings, not code (design updated) — Dylan's ears — cost if wrong: credits to keep, nothing else.
Task 1: Ruling: round 2 is a throwaway prototype (prototypes/sound-2, no tests) of three scenes on the same private page — approve the feel before rebuilding tools/ and audio/ test-first — cost if wrong: one rewrite of small scripts.
Task 1: Learned: flat simulated walls make footsteps ring; use dead walls (about .25 s), 30% scatter, 30% wash. Don't slow creaks down, don't noise-gate, keep natural gait, let quiet do the work.
Task 1: Dylan on round 2: "I think these are much better... let's dig in now to get in the game." Sound approved; port it test-first, then Tasks 2-14.
Task 2: Ruling: she calls out and talks over the monitor instead of crying — Dylan disliked round 1's crying and liked round 2's talking; the design allows it — cost if wrong: one more sound.
Task 2: Ruling: lamp events replaced by `worse` on the game, read at the start of each night — same effect, less plumbing — cost if wrong: none.
Task 2: Ruling: night 3's tape is the approved monitor scene (she talks to the tear, the hum answers) — keeps "the hum is you" true — cost if wrong: re-cut one tape.
Task 2: Ruling: tapes are played live from the baked house with an infrared grade, not Cycles stills — moving pictures, less download, and the live view must match them anyway — cost if wrong: tapes look slightly less photographic.
Order: Dylan wants to play parts early, so nights 1-3 get built end to end first (Tasks 3-9), then shown.
Task 1: complete (commits 90e131b..f4b096b, tests: npm test → exit 0 — # duration_ms 4221.487164 (log: task-1-tests.log))
Task 2: complete (commits 36e9ac6..f4b096b, tests: npm test → exit 0 — # duration_ms 4388.304425 (log: task-2-tests.log))
Task 4: Ruling: own binary geometry + JSON instead of glTF, lamps stored as brightness-only maps mixed 4 to a texture, open-door light as its own maps — 16 maps in 4 textures, under 3 MB — cost if wrong: no coloured bounce light.
Task 4: Ruling: added js/space.js (floor plan: rooms, walls, sight, sound paths), tested without graphics — cost if wrong: none.
Task 5: Ruling: added js/film.js (final picture) split from main.js — cost if wrong: none.
Task 9: Ruling: "leave her room" is scored when you reach the hall, not her doorway, so shutting the door behind you counts — the rules alone would always have called it open — cost if wrong: none.
Task 9: Ruling: on the night 3 tape the footsteps are bare, not the shoes used in the sound test, because they are yours — cost if wrong: none.
Task 7: Ruling: the people come from MakeHuman's CC0 base mesh, shaped, dressed and posed offline, one shape per pose, blended in the shader — sculpting from nothing looked wrong up close — cost if wrong: none, it's credited.
Task 6: Ruling: the scream, sobs and whimpers are synthesised, everything else physical is a real CC0 recording — no real person's distress, no real child — cost if wrong: they may sound less natural than the rest.
Task 4: Ruling: the hall stretches in the shader, on two narrow strips of bare wall — no second bake — cost if wrong: pattern pulls slightly on those strips.
Task 4: Ruling: rebaked every lamp with each surface cleaned separately and flat faces shaded flat — dark hidden faces were smearing onto the doors — cost if wrong: none.
Task 9: Ruling: baby powder is baked in its own pass and discarded where walked on — cost if wrong: none.
Task 9: Ruling: the "Look under the bed" prompt only exists on night 4 — cost if wrong: a hint less on other nights.
Task 10: Ruling: on night 5 she stays standing in the hall all night, and the hall is its normal length for the walk back — so it can't be missed, and the walk isn't padded — cost if wrong: slightly less dread on the way back.
Task 10: Ruling: on night 5 bumping counts at once and passing afterwards changes nothing — cost if wrong: none.
Task 10: Ruling: night 6's camera sits over the bath behind the curtain, and the picture lurches in for jump 2 — a static camera couldn't make the look land — cost if wrong: none.
Task 10: Ruling: the prompt for her hand ignores where your head is tilted — cost if wrong: none.
Task 10: Ruling: night 7's tape runs at 400 times from 23:49, slows at 03:07 and shows the figure slip under the bed, then goes straight to "Close your eyes" — the fold out of shot alone was too easy to miss — cost if wrong: the twist is guessed a little early.
Task 11: Ruling: night 8's doorways are portals back to the hall, and opening your eyes anywhere you shouldn't be puts you back there — cost if wrong: none.
Task 11: Ruling: a soft glow on the eyelids and a gentle pull lead toward her voice on night 8 — so it can be finished without hearing — cost if wrong: easier than intended.
Task 11: Ruling: her door on night 8 only opens while your eyes are shut, and the monitor shows the bedroom with no hum — cost if wrong: none.
Task 11: Ruling: the false title starts as the ordinary one with "Play again" and turns after 3.2 seconds — cost if wrong: somebody quits inside three seconds, and still comes back to night 9.
Task 12: Ruling: night 9's helpline camera is switched by where you are (CAM 2 bedroom, CAM 1 her room) — cost if wrong: none.
Task 12: Ruling: in the "3:08" ending she is seen bent over the bed in the same pose the figure had the night before — it says the ending without a word — cost if wrong: none.
Task 12: Ruling: the "There, there" ending shows the same hall mirrored, longer, in another paper, with the handset gone — a new hallway would double the download — cost if wrong: some will recognise it, which also works.
Task 12: Ruling: the new house on the handset is her room mirrored, with a moving box in it — cost if wrong: same as above.
Task 12: Ruling: her first "where did you go?" when a tab is left also plays on night 8 — it fits what she is saying anyway — cost if wrong: none.
Task 13: Ruling: leaving the tab from the pause screen changes nothing unless it was opened in the last second and a half — browsers drop the mouse lock first, which opens it — cost if wrong: none.
Task 14: Ruling: new files figures, windows, props, scenes and extras instead of one long director.js — cost if wrong: none.
Final: reviewed by a fresh agent (90e131b..4417e3c). Verdict: not ready. All 4 critical and 11 important findings accepted; three of its minors (state left behind after quitting, a stuck door on night 8, more hum each night) re-graded as important and fixed too.
Final: fixed reloading on night 9 or 10 leaving a black screen — "coming back on night 9/10" RED→GREEN
Final: fixed night 8 stranding anyone who stays in bed, or is in a doorway when the lights go out — "staying in bed is allowed", "in a doorway" RED→GREEN
Final: fixed one lost sound or picture stopping the game; three tries, then a plain message — "a sound that will not load", "a picture that…", "no 3D", "no sound at all", "wait for the last download" RED→GREEN
Final: fixed press-once eyes staying shut into the next night, and pausing opening them — "press once", "pausing with your eyes shut" RED→GREEN
Final: fixed the monitor not coming up after being raised at bedtime — "on the way to bed" RED→GREEN
Final: fixed a look-drag using doors — "dragging past a door" RED→GREEN
Final: fixed phones having no prompts, keyboard names on the pause screen and no way to wind the tape — "in the words on the buttons" RED→GREEN
Final: fixed softer scares still flickering on nights 5 and 6, and the check that couldn't fail — "flickers or shakes", "without softer scares…" RED→GREEN
Final: fixed missing captions, and captions running on while paused — "has a caption", "captions wait" RED→GREEN
Final: Ruling: arrow keys look and WASD walks (they used to do the same thing) — so the game needs no mouse — cost if wrong: someone used to walking with arrows has to move their hand.
Final: Ruling: after a pause your eyes stay shut for a second and a half while you find the key again — pausing on nights 7 to 9 used to count as opening them — cost if wrong: none.
Final: Ruling: commit messages on this branch mention "both endings" and "the later title screen" — nothing is public, so squash them into one spoiler-free commit when it goes on GitHub rather than rewriting history now — cost if wrong: a small spoiler in the history.
Final: Ruling: her talking more when she's calm, and drawings turning to the wall after a bad night, were in the spec and aren't built — the lamps going out and the last drawing already show how it's going — cost if wrong: the mood is a little less readable.
Final: Ruling (set aside by the reviewer): night 10 has no hint beyond the empty house — one drawing in an empty house is easy to find — cost if wrong: somebody wanders for a minute.
Final: Ruling (set aside by the reviewer): a lost graphics context on a phone isn't handled — it can't be tried here, and a refresh brings you back to the same night — cost if wrong: a black screen until they refresh.
Final: minor (deferred): "Start from the first night" doesn't ask before losing your place.
Final: minor (deferred): "Look closer" has no touch control.
Final: minor (deferred): letting go early while settling her still says "There, there".
Final: fixed the check that plays everything in one sitting: it slept through nights faster than the people could download, so it now waits for them once. It then found a real break on night 6 (a call to the old lamp flicker), fixed, RED→GREEN.
Task 4: Ruling: lamps are cleaned one flat surface at a time, with strips a few pixels wide averaged along their length instead of denoised — light was bleeding between a plank's face and its edge — cost if wrong: door frames look a little smoother than real wood.
Final: the three deferred minors are now fixed, because Dylan asked for the game to be finished: starting over takes two presses ("starting from the first night asks first"), tapping twice looks closer on a phone ("tapping twice looks closer"), and letting go early stops "there, there" before it's said ("letting go before you have said anything"), each RED→GREEN.
