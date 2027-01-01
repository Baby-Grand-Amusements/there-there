<p align="center">
  <img src="docs/images/cover.jpg" alt="There, There. A narrow upstairs hallway at night, seen by one dim ceiling lamp. In the foreground a hand-held baby monitor shows a grainy night-vision picture of a child's bedroom" width="800">
</p>

<h1 align="center">There, There</h1>

<p align="center">It's 3:07 and she's awake.<br>Go down the hall, settle her, and go back to bed.</p>

<p align="center"><a href="https://baby-grand-amusements.github.io/there-there/"><b>Play it in your browser</b></a></p>

A short first-person horror game about being woken up. It happens for ten nights, always at the same time. You listen to the baby monitor, walk down the hallway, settle a little girl, walk back, and close your eyes. It's the same hallway every time.

It takes about twenty minutes, and remembers which night you're on. Wear headphones and turn the lights off. Nothing in the house can hurt you.

> **Contains jump scares, darkness, and a child who can't sleep.** There's no gore. "Softer scares, no flashing" in the options takes the jumps out.

| | |
| --- | --- |
| ![A hand-held baby monitor in the dark. Its screen says Last night, and shows a grainy green picture of a child's bedroom](docs/images/watch.jpg) | ![A long dark hallway with patterned wallpaper. The only light comes from the far end and from a door left open](docs/images/hall.jpg) |
| **Watch.** Somebody should check what it recorded. | **Walk.** It's only down the hall. |
| ![A child's bedroom lit by a small night light. There's a bed in the corner with a shape under the covers](docs/images/settle.jpg) | ![A bedroom window at night between dark curtains, with bare branches outside](docs/images/sleep.jpg) |
| **Settle her.** You know what to say. | **Go back to bed.** Close your eyes. Listen. |

**Please don't look anything up before you've finished it.** The files in `docs/` with SPOILERS in their names mean it.

## Play

**[Play online](https://baby-grand-amusements.github.io/there-there/)**, nothing to install. It's about a 30 MB download altogether, and starts after the first half. It's best on a computer, and works on a phone too.

To run it yourself you need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm start
```

Then open http://localhost:8080. There is no build step, but it does need a web server, because browsers won't load the house from a file you double-click.

| | Mouse and keyboard | Touch |
| --- | --- | --- |
| Look | Move the mouse, or use the arrow keys | Drag on the right side |
| Walk | W A S D | Drag on the left side |
| Use, get up | Click or E. Hold it for doors, and for settling her. | The big button. Hold it for the same things. |
| Close your eyes | Hold Space | Hold **Eyes** |
| Raise the monitor | Q, or the mouse wheel | **Monitor** |
| Look closer | Shift or the right mouse button | Tap twice on the right side |
| Pause | Esc | **II**, top right |

The options have captions, brightness, volume, look speed, camera sway, softer scares, and a way to close your eyes without holding a key.

`npm test` checks the rules of all ten nights, and the sound files too if you have ffmpeg. `node test/play.mjs` plays every night in a real browser, the right way and the wrong way, and needs [Playwright](https://playwright.dev).

## How it is made

[Babylon.js](https://www.babylonjs.com) does the 3D. The rest is plain JavaScript. The light in the house was worked out beforehand, one lamp at a time, so the game can mix the lamps and open the doors without any shadows to calculate.

| Where | What |
| --- | --- |
| `js/nights.js` | The rules. It knows nothing about graphics. Spoilers inside. |
| `js/director.js`, `js/scenes.js` | Run each night, from waking up to going back to sleep. The worst spoilers. |
| `js/world.js` | The house and its light |
| `js/space.js`, `js/player.js` | Walls, doors, and getting about |
| `js/monitor.js` | The baby monitor in your hand |
| `js/sound.js` | Places every sound around your head |
| `js/film.js` | Grain, eyelids, and eyes getting used to the dark |
| `js/figures.js`, `js/props.js`, `js/extras.js`, `js/windows.js` | Everything else you might see |
| `js/lines.js` | Everything anybody says. More spoilers. |
| `test/` | The checks |
| `tools/` | The scripts that built the house, worked out the light, made the people, painted the pictures, recorded the voices and cut the sounds. You don't need them to play. |

## Credits

- [Babylon.js](https://www.babylonjs.com) ([Apache 2.0](licenses/babylonjs-apache-2.0.txt)).
- The people started as the [MakeHuman](http://www.makehumancommunity.org) base mesh (CC0). The house was modelled and lit in [Blender](https://www.blender.org), by code.
- The voices are [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) text-to-speech (Apache 2.0), processed. No real child was recorded for this.
- The noises are real recordings that people gave away. They're all [listed here](docs/RECORDINGS.md).
- The fonts are Andika by SIL International and Cormorant Infant by Christian Thalmann, both under the SIL Open Font License ([Andika](licenses/andika-OFL.txt), [Cormorant Infant](licenses/cormorant-infant-OFL.txt)).
- From the same place: [May I Be Excused?](https://github.com/dills122/may-i-be-excused), which is also not nice, and [Uninstall Wizard](https://github.com/dills122/uninstall-wizard), [Emotional Baggage](https://github.com/dills122/emotional-baggage) and [Nothing There](https://github.com/dills122/nothing-there), which are.

## License

The code is [MIT](LICENSE). The art, the writing and the characters are not: see the [art license](ART_LICENSE.md). The engine and fonts keep their own licenses, listed above.
