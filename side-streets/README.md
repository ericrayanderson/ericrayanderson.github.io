# Side Streets

**[Play in the browser](https://ericrayanderson.github.io/side-streets/)** · [Source](src/) · [Physics tests](test/) · [MIT license](LICENSE)

Spend a summer evening in Briar Glen, 1994. Walk through a neighbor’s front door, put a basketball in a bin, load a package into your coupe or take a job that brings the patrol out. The neighborhood has 36 houses, two parks, a market, a diner, a repair shop, a storage depot and a rail yard with ramps.

[![Side Streets title screen with a teal coupe in Briar Glen](preview.jpg)](https://ericrayanderson.github.io/side-streets/)

## First drive

Choose **Play**. The diamond marks the object you can reach. Use the main action to lift the parcel in the driveway. Walk up to the teal coupe. The same button now loads the trunk, then gets you in. Cross Glen Boulevard, ease off the gas and stop inside the gold circle at Lucky Mart. You can also carry the package across on foot.

Open the map to switch activities. **Free roam** lets you pick a destination by tapping the map. The white arrow is you, teal marks your personal car and the gold diamond marks the objective. The line on the map points directly to it, so choose your own route around buildings.

## Controls

| Action | Keyboard and mouse | Touch | Standard gamepad |
| --- | --- | --- | --- |
| Walk or steer | WASD or arrow keys | Left pad | Left stick or D-pad |
| Look around | Drag, or I J K L | Swipe the right side | Right stick |
| Lift, drop, sit, open, load, enter or exit | E | Main action or Exit | Top face button |
| Push, kick, throw, unload or use lid | F | Context button | Left face button |
| Run | Shift | Run or full tilt | Right face button or R2 |
| Jump or handbrake | Space | Jump or Slide | Bottom face button or L1, respectively |
| Accelerate | W or up | Gas | R2 or bottom face button |
| Brake, then reverse | S or down | Brake | L2 |
| Horn, garage opener or service | F | Context button | Left face button |
| Headlights | H | Light icon | Press left stick |
| First or third person | C | Camera icon | R1 |
| Look behind | Hold R | Automatic in reverse | Press right stick |
| Map and pause | M or Esc | Pause or radar | Start or Select |

The main action changes with the object in reach. To lift a chair instead of sitting, use the secondary action. Hold the throw button for a projected arc and more power. Release to throw. On the court, look toward the hoop from a few metres away for shot assistance. The ball still hits the rim, backboard and any objects in the way.

On iPhone and iPad, open the HTTPS link in Safari. Landscape leaves more space for the controls. To use a Bluetooth controller such as an 8BitDo Lite 2, pair it in a mode supported by the device, then press a button while the page is visible. Look for **Controller connected**. The game expects the standard browser Gamepad API layout. Labels describe physical button positions because printed letters vary by controller. If Safari does not expose the gamepad, touch controls remain available.

## Jobs

| Activity | Objective | Reward |
| --- | --- | --- |
| Porch pickup | Take the driveway parcel to Lucky Mart. | $120 |
| Red handed | Take the red coupe at Bell Storage, escape and park at Torres Auto. | $600 |
| The lockup | Bring the cash case from the depot to Sunnyside after evading patrols. | $900 |
| Block run | Drive through the start and ten street gates. | $400, doubled under 65 seconds |
| Nothing but net | Sink three baskets in Pinewood Park. | $250, plus individual baskets before completion |

When a patrol spots you, the stars show how many levels of attention you have drawn. Break line of sight until the escape bar fills. A patrol can catch you if you stay close to it at low speed. A bust costs up to $150 and returns you home.

Stop in front of the center bay at Torres Auto for a $60 repair and respray. The map offers **Recover car** if you get stuck and **Return home** when walking. Recovery is unavailable during a pursuit. Cash, completed job counts, your best circuit time, the personal car’s paint and the sound preference are saved in this browser. Reloading starts a fresh physical world. No account, multiplayer service or cloud save is required.

## Physics

The world uses metres, kilograms, seconds and gravity of 9.81 m/s². [Rapier 3D](https://rapier.rs/) runs at a fixed 90 Hz simulation rate. [Three.js](https://threejs.org/) renders the neighborhood. The on-foot player is a dynamic capsule. Held items follow the hands with a limited spring force and can collide, lag behind or slip free. A seated player transfers weight through a joint to the chair or bench.

One rear-wheel-drive coupe design is shared by parked cars, other drivers and patrols. Its 1,470 kg chassis carries the driver and cargo as additional mass. Each wheel samples ground contact, applies spring and damper forces and shares tire grip between acceleration, braking and cornering. The simulation includes anti-roll forces, steering geometry, rear-wheel lockup, different grip on grass, air drag and rolling resistance. The suspension and tires use ray contacts. Body damage uses impact impulses and a condition meter. This is a gameplay model with rigid collision shapes, without soft-body crumpling or individual engine components.

The houses have ground-floor interiors. Doors and bin lids have hinges, refrigerators contain loose cans, garage shutters reopen over obstacles, and bins have a hollow shell and free wheels. Fences, signs, mailboxes, hydrants and glass respond to impacts. Some structures are fixed and have simplified shapes. Trim, cables, distant scenery and individual leaves are decorative.

## Build, test and publish

Use Node.js 22.12 or newer and npm. From this directory run the following commands.

```sh
npm ci
npm run dev
npm test
```

The development command serves the game with Vite. Run the tests in a separate terminal. They build the single-file release and check driving, interactions, jobs and traffic. Run optional browser checks against the build with Playwright.

```sh
npx playwright install chromium webkit
CONTROLS=keys npm run test:browser
BROWSER=webkit CONTROLS=touch npm run test:browser
BROWSER=webkit CONTROLS=pad npm run test:browser
```

The gamepad test substitutes the browser input API. Physical controller compatibility depends on the operating system and browser. Use the BROWSER_PATH environment variable to select a local browser executable. Use TEST_URL to test a deployed page.

```sh
npm run format
npm run pages
```

The pages command builds **dist/index.html** and copies it to **index.html** in this folder. Commit that generated file along with source changes. The published version lives at the **/side-streets/** path of this GitHub Pages site. Any static HTTPS host can serve the built HTML. All required art, scripts, fonts, WebAssembly and license texts are embedded. The game needs WebGL 2 and WebAssembly. To play offline on a desktop browser that permits local files, download the [built HTML](https://github.com/ericrayanderson/ericrayanderson.github.io/blob/master/side-streets/index.html) and open it locally.

## Code and credits

- [game.js](src/game.js) advances the simulation. [vehicle.js](src/vehicle.js), [player.js](src/player.js), [seats.js](src/seats.js) and [objects.js](src/objects.js) implement physical interactions.
- [neighborhood.js](src/neighborhood.js) builds the world. [traffic.js](src/traffic.js) and [jobs.js](src/jobs.js) handle neighbors, other drivers, jobs and patrols.
- [render.js](src/render.js), [actor.js](src/actor.js), [coupe.js](src/coupe.js), [furniture.js](src/furniture.js) and [landscape.js](src/landscape.js) create original 3D models and views. [sound.js](src/sound.js) synthesizes sound effects.
- The project’s code and original assets are distributed under the [MIT license](LICENSE). The title illustration was generated for Side Streets with OpenAI image generation. The game uses no assets from commercial games.
- Three.js is MIT-licensed. Rapier is distributed under [Apache 2.0](RAPIER-LICENSE.txt). Anton, Barlow, Barlow Condensed and IBM Plex Mono are distributed through Fontsource under their respective open font licenses. The build embeds third-party notices in the licenses element.
