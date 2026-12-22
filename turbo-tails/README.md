# Turbo Tails

**[Play Turbo Tails](https://ericrayanderson.github.io/turbo-tails/)** · **[Kids Mode](https://ericrayanderson.github.io/turbo-tails/?mode=kids)** · [Browse the source](src/) · [MIT license](LICENSE)

Collect stars on a gentle one-lap ride or race five computer drivers over three laps. Both modes feature Coral Coast, Amber Ridge, and Moonlit Bay. Turbo Tails is a single-player kart racer built with Three.js, WebGL 2 and Web Audio. The game generates its circuits, karts, drivers, scenery, and music in the browser.

[![The fox driver at the starting line on Coral Coast](preview.jpg)](https://ericrayanderson.github.io/turbo-tails/)

## Play

The game runs in a modern browser with WebGL 2. For offline play, [open the built file on GitHub](https://github.com/ericrayanderson/ericrayanderson.github.io/blob/master/turbo-tails/index.html), use **Download raw file**, and open it locally. All required assets are embedded.

Choose a course using the arrows or the D-pad. The game remembers the last mode you played in this browser. Bookmark [Kids Mode](https://ericrayanderson.github.io/turbo-tails/?mode=kids) or [Classic Race](https://ericrayanderson.github.io/turbo-tails/?mode=classic) to put that choice first every time.

### Kids Mode

Tap **Kids Mode** with the star or press **K**. With a standard gamepad, use the D-pad up or down to highlight Kids Mode in gold and press Start. One lap takes about 30–45 seconds.

- **Just steer.** Press either big arrow or use the left stick or D-pad. Let go to return to the middle. The kart accelerates on its own and follows every turn, even if you hold the brake or steer the wrong way.
- **Collect stars.** Every path through a row earns a star. Steer toward single stars for extras. Tap the kart, press Space, or use any gamepad face button to hop.
- **Celebrate.** Friendly drivers move aside. Everyone finishes with stars and a celebration. The bar shows the distance to the flag. There’s no time limit, and classic records stay separate.
- **Play again** and **Next track** keep Kids Mode active. Choose **Main menu** to switch modes.

### Classic Race

Select **Classic Race** and hold the accelerator through the countdown.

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

Edit the files in [src](src/). The [main game module](src/main.js) runs the race, camera, menus and effects. [Kids Mode](src/kids.js) handles steering assistance, friendly drivers, and stars. [World generation](src/world.js) builds the courses, [art](src/art.js) builds the models, [sound](src/sound.js) synthesizes the music and effects, and [gamepad input](src/gamepad.js) handles standard controllers.

## Test and publish

Run `npx playwright install chromium` if Chromium is unavailable. The tests also accept `CHROMIUM_PATH` or a system installation at `/usr/bin/chromium`.

- `npm test` builds the game and checks the track geometry, pickups, jumps, full races, saved times, touch and gamepad inputs, and offline play. The [Kids Mode tests](test/kids.mjs) exercise seven steering patterns on each track, including hands-off play and holding either direction for the entire lap.
- `npm run build` creates a standalone `dist/index.html` for testing or static hosting.
- `npm run pages` rebuilds the game and refreshes the published `turbo-tails/index.html`. Commit that generated file alongside the source changes. GitHub Pages serves it directly from the repository’s `master` branch.

## License

The [MIT license](LICENSE) covers the original Turbo Tails code and artwork in this directory. It applies only to this game. The built HTML also includes the license notices for [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE) and the [Russo One](https://fonts.google.com/specimen/Russo+One) and [Barlow Condensed](https://fonts.google.com/specimen/Barlow+Condensed) fonts.
