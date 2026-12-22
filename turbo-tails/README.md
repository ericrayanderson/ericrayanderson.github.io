# Turbo Tails

**[Play Turbo Tails](https://ericrayanderson.github.io/turbo-tails/)** · **[Kids Mode](https://ericrayanderson.github.io/turbo-tails/?mode=kids)** · [Browse the source](src/) · [MIT license](LICENSE)

Collect stars on a gentle one-lap ride or race five computer drivers over three laps. Both modes feature Coral Coast, Amber Ridge, and Moonlit Bay. Turbo Tails is a single-player kart racer built with Three.js, WebGL 2 and Web Audio. The game generates its circuits, karts, drivers, scenery, and music in the browser.

[![The fox driver at the starting line on Coral Coast](preview.jpg)](https://ericrayanderson.github.io/turbo-tails/)

## Play

The game runs in a modern browser with WebGL 2. For offline play, [open the built file on GitHub](https://github.com/ericrayanderson/ericrayanderson.github.io/blob/master/turbo-tails/index.html), use **Download raw file**, and open it locally. All required assets are embedded.

Choose a course using the arrows or the D-pad. The game remembers the last mode you played in this browser. Bookmark [Kids Mode](https://ericrayanderson.github.io/turbo-tails/?mode=kids) or [Classic Race](https://ericrayanderson.github.io/turbo-tails/?mode=classic) to put that choice first every time.

### Kids Mode

**On iPad or iPhone**, hold the device sideways and open [Kids Mode in Safari](https://ericrayanderson.github.io/turbo-tails/?mode=kids). Tap **Kids Mode** and choose **Allow** if Safari asks for motion access. Dip one edge toward the floor to steer that way. Bring the two sides back to level to return to the middle.

Once the race starts, **just tilt**. The kart accelerates, follows bends, jumps on ramps and stays on the road. Friendly drivers move aside. Each lap takes about 30–45 seconds and never changes Classic Race records.

- **Fill five stars for turbo.** Pick up single stars and pairs. Each one plays a note and lights a slot in the boost meter. With two gold stars already lit, collecting a pair adds two mint stars. The score briefly shows **2 + 2**, then **4** as all four turn gold. A full set gives a longer boost with rainbow sparks. The counter on the left keeps the whole lap total.
- **Explore at any pace.** The middle lane earns stars all the way to the flag. Steering toward a pair or a bonus star changes which groups join together. No questions, penalties or extra buttons are involved.
- **Keep playing.** After a lap with tilt steering, the next course starts after a seven-second celebration. If the kart drove the whole lap by itself, tilt to begin the countdown. Setting the device flat pauses the countdown. **Main menu** ends the session.
- **Hand it over.** Hold the screen straight and tap the little wheel to recenter it. To switch to touch arrows, choose **Pause → Tilt steering → Turn off**.
- **Other controls.** If motion is unavailable or declined, the touch arrows work automatically. Tap the kart to hop while using touch controls. Press **K** to play with a keyboard, then use the arrows and Space. On a standard gamepad, highlight Kids Mode with the D-pad and press Start. Steer with the stick or D-pad and hop with any face button.

**Keeping the view sideways.** Kids Mode keeps its landscape view through sharp turns, pauses and new tracks. It requests a screen lock when available. If the browser declines, the game rotates its own picture and controls to match the same long edge. Safari’s own controls can still rotate. To keep the entire iPad screen still, hold it sideways, swipe down from the top-right corner and turn on **Rotation Lock** in Control Center. Return to the main menu to release the game’s lock. A system lock stays on until you switch it off.

Motion controls need a compatible browser and a secure page. Use the HTTPS game link on mobile. The game starts listening only after a tap, handles sensor readings on the device and discards them when you turn tilt off or leave the page.

### Classic Race

Select **Classic Race** and hold the accelerator through the countdown. To steer with an iPad or phone, tap **Tilt steering** on the main menu, allow motion access and check the moving wheel. Tap **Done**, choose **Classic Race** and hold **GO** while you turn.

| Action | Keyboard | Touch | Standard gamepad |
| --- | --- | --- | --- |
| Accelerate | W or ↑ | Go | A or RT |
| Brake and reverse | S or ↓ | Brake | B or LT |
| Steer | A and D or ← and → | Arrows or tilt | Left stick or D-pad |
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

Edit the files in [src](src/). The [main game module](src/main.js) runs the race, camera, menus and effects. [Kids Mode](src/kids.js) handles steering assistance, friendly drivers, and star pickups. The [boost meter](src/star-meter.js) shows how star groups combine. The [landscape view](src/landscape.js) keeps the camera and touch input aligned through display rotations. [World generation](src/world.js) builds the courses, [art](src/art.js) builds the models, [sound](src/sound.js) synthesizes the music and effects, and [gamepad input](src/gamepad.js) handles standard controllers. [Tilt steering](src/tilt.js) reads device orientation or gravity and filters small hand movements.

## Test and publish

Run `npx playwright install chromium` if Chromium is unavailable. The tests also accept `CHROMIUM_PATH` or a system installation at `/usr/bin/chromium`.

- `npm test` builds the game and checks the track geometry, pickups, jumps, full races, saved times, touch and gamepad inputs, and offline play. The [Kids Mode tests](test/kids.mjs) exercise seven steering patterns on each track, including hands-off play and holding either direction for the entire lap. They check each star group, sum and turbo award. [Landscape tests](test/landscape.mjs) cover screen changes, rotated pointer coordinates, and a rejected native lock. [Tilt tests](test/tilt.mjs) simulate different grips, rotation, sensor loss, recentering, motion permissions and hands-free progression to the next course.
- `npm run build` creates a standalone `dist/index.html` for testing or static hosting.
- `npm run pages` rebuilds the game and refreshes the published `turbo-tails/index.html`. Commit that generated file alongside the source changes. GitHub Pages serves it directly from the repository’s `master` branch.

## License

The [MIT license](LICENSE) covers the original Turbo Tails code and artwork in this directory. It applies only to this game. The built HTML also includes the license notices for [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE) and the [Russo One](https://fonts.google.com/specimen/Russo+One) and [Barlow Condensed](https://fonts.google.com/specimen/Barlow+Condensed) fonts.
