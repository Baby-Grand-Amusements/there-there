# There, There: design

*Safe to read before you play. The twist, the script and the night-by-night plan are in `2026-12-27-there-there-SPOILERS.md`. Builders need both files.*

It's 3:07 a.m. and your daughter is crying. You get up, walk down the hall, settle her and go back to bed. Then it's 3:07 a.m.

## Why we're making it

One more horror game for a just-for-fun game jam. The ask was to lean hard into creepy, unnerving and weird. The yardstick is P.T., with the feeling of 1408 and Paranormal Activity folded in.

**It works if** a player hesitates before pressing the button that closes their eyes, and is still thinking about the house the next day.

**It fails if** it feels like a string of loud noises, a tribute act to three films, or a tech demo you walk through. It also fails if players shrug once they work out that nothing can hurt them. What holds the tension is that getting it wrong makes things worse for *her*, and the player should feel that straight away. The rest of the answer is in the spoilers file.

## What kind of game it is

First-person, on foot, in one small upstairs. You walk, look closely, listen, check the baby monitor, and use ordinary things: doors, lamps, a phone. The challenge is noticing what's wrong and then daring to act on it.

- About ten short nights, roughly 20 minutes in all.
- **It only haunts you.** Nothing can catch, hurt or kill you, and there is no game over. *(Dylan's decision.)*
- If you get a night wrong, the house gets worse. You still move on.

### What each film is for

| Film | Its job here |
| --- | --- |
| Paranormal Activity | The bed. Searching a still picture, dreading what moves. |
| P.T. | The hallway. Walking down it again when you'd rather not. |
| 1408 | The house. It's clever, and it seems to be enjoying this. |

We take the feeling only. No names, characters, lines, music, footage or recognisable scenes from any of them, in the game or in how we describe it publicly.

### One night

1. **Watch.** You wake at 3:07 with the baby monitor. From night 2 on, it has a recording. You speed through it and find what changed.
2. **Walk.** Down the hall, around the corner, to her room.
3. **Settle her.** Sit with her and hold to say "there, there". What you noticed tells you what to do first.
4. **Sleep.** Lie down and hold to keep your eyes shut. You can only listen. This is the only way to the next night, and every night there's something new to hear.

Later nights bend or skip steps on purpose. The spoilers file lists which.

### The house

```
 [YOUR BED]──┐
             │  hallway
 [BATHROOM]──┤
             │
     [PHONE]─┴──── corner ────[HER ROOM]
                      │
                [STAIRS DOWN]
```

You can't see around the corner. The stairs are always there and never lead out. The bathroom is locked until night 6.

### Three kinds of night

- **Spot it.** The footage shows her door shutting *after* something went in. So don't open it. Knock.
- **Read it.** The footprints in the powder go into your bedroom and don't come out. Check before you lie down.
- **Dare it.** Someone in the hall shows up only on the monitor. Walk past them watching the screen.

The player is never told the rule. If they've stood around for 90 seconds, she says something over the monitor that hints at it.

### Things that run through the whole game

- **The clock** beside your bed always says 3:07.
- **The hum** is a low rumble that comes before anything bad, until the night it doesn't.
- **The helpline** is a cheerful support number for the monitor. "Is she asleep? Lovely. Please don't turn around."
- **Someone else is up.** Mostly you hear them stop walking just after you do.
- **The powder** is already on the hall floor when you wake on night 4. *(Changed from the pitch, where you put it down yourself. The spoilers file says why.)*
- **The fake ending.** Morning, credits, title screen. You're not out.
- **The browser.** Switch tabs and you come back facing the other way. Finish, return later, and the house remembers.

### Scares

- Mostly quiet things you find for yourself. Some you'll miss, and that's fine.
- Many are your own doing: you opened the door, or you opened your eyes.
- Three big jumps in the whole game, placed in the spoilers file.
- Every scare must make sense twice: once while you're playing, and again once you know the twist. If it only works once, it's cut.

## Limits

- The girl is never hurt, threatened or shown in pain.
- No gore. No demons, lore dumps or big ghost effects.
- The twist is never explained out loud.
- The title screen warns about jump scares, flashing light, a crying child and being watched while asleep. The warning doesn't give away the twist.
- **Softer scares** removes flashing and swaps the three jumps for quiet versions.
- Captions, volume, look speed and brightness are adjustable. Eye-closing can be a press instead of a hold. The camera sway can be turned off.
- Tab tricks only happen inside our own page. No pop-ups, fake virus warnings, camera, microphone or location.

## Controls

| | Mouse and keyboard | Touch |
| --- | --- | --- |
| Walk | WASD or arrows | Left thumb |
| Look | Mouse, or drag if the browser won't capture it | Drag |
| Use | Click or E. Hold to open a door or settle her | Button, same rule |
| Look closer | Right mouse or Shift | Pinch or button |
| Raise the monitor | Q or wheel. It sometimes comes up by itself | Button |
| Close your eyes | Hold Space | Hold button |
| Pause | Esc | Button |

## Approaches

Three ways to get a believable house into a browser. Dylan left the technical choice to me, and I picked the first.

1. **Work out the lighting in advance, then walk through it live (picked).** A film-quality renderer calculates how light falls in each room, and the game wears the result. It looks close to a photograph, still lets you walk freely, and is light work for a phone. It costs a bigger download and more preparation, and each big change of lighting has to be prepared separately.
2. **Light everything live,** as May I Be Excused? does. Faster to make and more flexible, but it looks like a game, and slower machines struggle.
3. **Step between finished pictures,** like Myst. The most realistic, but you can't walk freely. That kills the footsteps behind you.

The monitor's recordings do use finished pictures. They're a fixed camera, so they can be fully rendered in advance and look real.

## How it's built (my calls)

- **Engine:** Babylon.js 9.40, as in May I Be Excused? Plain JavaScript, no build step, everything it needs stored in the project.
- **House and recordings:** modelled, lit and rendered with Blender's Cycles from scripts, using the `bpy` package. The scripts live in `tools/`.
- **People:** the hard part. Nobody is ever seen clearly in good light. They're shapes, backs, hands, or grainy figures on the monitor. The one exception is in the spoilers file.
- **Nearly everything is made for this game.** Voices are Kokoro text-to-speech, processed. Pictures and models come from code. Footsteps, doors, breathing, clocks and rooms are built from real public-domain (CC0) recordings, with credit, because sounds made purely in code didn't fool Dylan's ears. If a sculpted body looks wrong, a CC0 base body is allowed too.
- **Sound** is placed around the player's head and carries half the game, so it comes first. Crying, close breathing and a scream are hard to make from scratch. If one isn't convincing, the scene changes to need less of it (she calls out instead of crying, say). No recordings of real children.
- **Lamps** are lit as separate layers, so any one of them can go out without preparing the whole house again.
- **The rules live apart from the graphics,** so every night can be tested without drawing anything.
- **Saving:** the current night, options and whether you've finished, on the player's own device. The game still runs if saving is blocked.

### Targets

- Under 40 MB in all, with night 1 playable after about 15 MB.
- 60 frames a second on an ordinary laptop and 30 on a recent phone. Sharpness drops automatically before smoothness does.
- Current Chrome, Edge, Firefox and Safari.

### Checks before calling it done

- Automated tests for every night's right way, wrong way and doing nothing, plus a simulated player that finishes the whole game.
- Full playthroughs in a real browser at desktop and phone sizes, with screenshots of every night looked at by eye.
- **Dylan judges a short sound test by ear before the rest is built.** Claude can measure sound but can't hear it.
- The whole game played with captions on and sound off, and with Softer scares on.
- A list of what couldn't be tested here, such as real phones, real graphics cards and how it sounds to a person.

## Where it goes

The project folder is `there-there`. A private playable link comes first. After that it gets its own GitHub repository and page, set up like the other jam games, once Dylan says so. The code is MIT, and the art, writing and characters are Dylan's, as with the others.

## Not in this version

More houses, difficulty settings, achievements, other languages, VR, controller support, scoreboards.

## Left to the builder

Exact room sizes, furniture, colours, wallpaper, the lighting recipe, file formats, code layout, sound recipes, fine timing, and small background oddities, as long as each one makes sense twice.
