# Turbo Tails

**[Play Turbo Tails](https://ericrayanderson.github.io/turbo-tails/)** · [Browse the source](src/) · [MIT license](LICENSE)

Race five computer drivers over three laps on Coral Coast, Amber Ridge, or Moonlit Bay. Turbo Tails is a single-player kart racer built with Three.js, WebGL 2 and Web Audio. The game generates its circuits, karts, drivers, scenery, and music in the browser.

[![The fox driver at the starting line on Coral Coast](preview.jpg)](https://ericrayanderson.github.io/turbo-tails/)

## Play

The game runs in a modern browser with WebGL 2. For offline play, [open the built file on GitHub](https://github.com/ericrayanderson/ericrayanderson.github.io/blob/master/turbo-tails/index.html), use **Download raw file**, and open it locally. All required assets are embedded.

Choose a course with the on-screen arrows or left and right keys. Select **Start Race** and hold the accelerator through the countdown.

| Action | Keyboard | Touch | Standard gamepad |
| --- | --- | --- | --- |
| Accelerate | W or ↑ | Go | A or RT |
| Brake and reverse | S or ↓ | Brake | B or LT |
| Steer | A and D or ← and → | Arrows | Left stick or D-pad |
| Drift while turning | Shift | Drift includes throttle | RB |
| Use item | Space | Tap the item | X |
| Pause or resume | Esc or P | Pause button | Start |
| Sound | M | Speaker button | |

The kart follows the direction of the circuit. Steer into corners to counter the outward slide. Release a charged drift when the meter turns blue. Drive over orange arrows for a boosted jump. Lightning cubes hold one item at a time.

- **Turbo** increases top speed for a short burst.
- **Pulse** spins nearby rivals and slows them down.
- **Shield** prevents bump penalties and rough ground slowdown for six seconds.

The results show individual lap times, total race time and your fastest run on that course. Records stay in the current browser when local storage is available.

## Develop

With Node.js 22.12 or later installed, check out just this project and start Vite.

```sh
git clone --filter=blob:none --sparse https://github.com/ericrayanderson/ericrayanderson.github.io.git
cd ericrayanderson.github.io
git sparse-checkout set turbo-tails
cd turbo-tails
npm ci
npm run dev
```

Edit the files in [src](src/). The [main game module](src/main.js) runs the race, camera, menus and effects. [World generation](src/world.js) builds the courses, [art](src/art.js) builds the models, [sound](src/sound.js) synthesizes the music and effects, and [gamepad input](src/gamepad.js) handles standard controllers.

## Test and publish

Run `npx playwright install chromium` if Chromium is unavailable. The tests also accept `CHROMIUM_PATH` or a system installation at `/usr/bin/chromium`.

- `npm test` builds the game and checks the track geometry, pickups, jumps, full races, saved times, touch and gamepad inputs, and offline play.
- `npm run build` creates a standalone `dist/index.html` for testing or static hosting.
- `npm run pages` rebuilds the game and refreshes the published `turbo-tails/index.html`. Commit that generated file alongside the source changes. GitHub Pages serves it directly from the repository’s `master` branch.

## License

The [MIT license](LICENSE) covers the original Turbo Tails code and artwork in this directory. It applies only to this game. The built HTML also includes the license notices for [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE) and the [Russo One](https://fonts.google.com/specimen/Russo+One) and [Barlow Condensed](https://fonts.google.com/specimen/Barlow+Condensed) fonts.
