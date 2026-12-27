Play here: https://nhquyetdev.github.io/marble-race-3D/

# Marble Race 3D

Enter names, pick a track, and up to 100 glass marbles race down a random course full of traps.
No build step and no server needed: open `index.html`.

| File | What is in it |
|---|---|
| `index.html`, `style.css` | Page and interface |
| `js/core.js` | Track generator and physics (same code = same track, so keep the order of the random calls) |
| `js/race.js` | Race flow, camera, leaderboard, main loop |
| `js/ui.js`, `js/text.js` | Options, flags and photos, all text in English and Vietnamese |
| `js/gfx.js`, `js/marbles.js` | Renderer, light, screen effects, marble glass |
| `js/track.js`, `js/track2.js` | Track, materials, traps |
| `js/scene-sky.js`, `js/scene-room.js` | The two scenes |
| `js/sound.js` | Sound, made in code |
| `portal.js` | CrazyGames SDK. Does nothing on any other site |
| `assets/` | Textures and fonts, packed as scripts so the game also runs from a double-click |

Third party: three.js r160 (MIT), country-flag-icons (MIT), Barlow Condensed and Be Vietnam Pro (SIL OFL 1.1).
All textures, the sky and the sounds were made for this game.
