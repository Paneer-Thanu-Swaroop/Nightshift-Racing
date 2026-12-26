# Nightshift-Racing
A cyberpunk style car race game

A single-player arcade racer built with JavaScript, Three.js and Web Audio. Race five computer-controlled drivers, escape a police pursuit or learn the corners in Free Drive. Eight circuits take you from the neon streets of the city to a highway under the northern lights.

![Starting grid in Neon District](media/neon-district.png)

## Play

Download the repository ZIP, extract it and open the top-level **index.html** in a desktop browser. Leave **game.js** next to **index.html**. These two files contain the game, graphics, music and fonts and work offline. To start your first race, choose **Race → Street race → Choose track → Start race**.

The game saves your garage, balance, settings and records in your browser. The offline and hosted editions keep separate profiles.

| Control | Action |
| --- | --- |
| W or ↑ | Accelerate |
| A and D or ← and → | Steer |
| S or ↓ | Brake, then reverse |
| Space | Handbrake. Hold while steering at speed to drift |
| Shift | Use nitrous. Drifting restores it faster |
| L | Toggle headlights |
| C | Cycle through three camera views |
| R | Reset the car to the road |
| Esc or P | Pause or resume |

Touch controls appear on compatible devices. Enable WebGL 2 for the full 3D scene or choose Performance in Settings for a lighter workload.

## Racing and progression

| Mode | Objective |
| --- | --- |
| Street Race | Finish first in a one-lap race to advance one level |
| Drift Attack | Reach 3,500 points in 75 seconds |
| Checkpoint | Clear five gates before the timer expires |
| Pursuit | Open a 160 m gap or evade capture for 60 seconds |
| Free Drive | Practice unlimited laps without rivals or a timer |

The Kairo GT is available from the start. Each of the first five Street Race wins unlocks a car, ending with the Apex Zero at level 6. Spend credits on paint, wheels, underglow, liveries and wings. A purchased part stays available for that car.

Each finish earns 100 participation credits. The totals below include participation and the placement adjustment. Losses stop at a balance of zero.

| Finish | 1st | 2nd | 3rd | 4th | 5th | 6th |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Net credits | +1,200 | +700 | +400 | −150 | −200 | −250 |

| Solar Coast | Aurora Ridge |
| --- | --- |
| ![Solar Coast at sunset](media/solar-coast.png) | ![Aurora Ridge at night](media/aurora-ridge.png) |

## Publish on GitHub Pages

Keep **index.html** and **game.js** at the top level of the repository. In **Settings → Pages**, choose **Deploy from a branch**, select the branch containing the game and the **/(root)** folder, then save. The checked-in game is ready to serve without a build step.

## Development

Use Node.js and npm to change the game. The following commands install the locked dependencies, run the gameplay simulations and rebuild the playable version.

```sh
npm ci
npm test
npm run build
```

Edit files in `src/` and commit the regenerated `index.html` and `game.js` along with the changes.

To make a single offline file, run `npm run build:offline` and open `Nightshift.html`. This leaves the two GitHub Pages files unchanged.

| Source | Responsibility |
| --- | --- |
| `src/drive.js` | Track splines, driving physics, opponents, scoring and progression |
| `src/main.js`, `src/template.html`, `src/layout.css` | Menus, input, saved profile and race display |
| `src/car.js`, `src/world.js`, `src/view.js` | Vehicle meshes, scenery and cameras |
| `src/effects.js` | Clearcoat, reflections, road relief, smoke, water and motion blur |
| `src/lite.js`, `src/raster.js` | Software rendering fallback |
| `src/media.js`, `src/sound.js` | Embedded media, engine audio and radio |
| `src/test.mjs` | Driving simulations, race results and garage checks |
| `scripts/build.mjs` | Packaging for offline play and GitHub Pages |

See [asset credits](licenses/ASSET-CREDITS.md) for texture sources, scanned tree geometry and third-party notices.
