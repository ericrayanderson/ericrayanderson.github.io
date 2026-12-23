# Side Streets · Groton Long Point

**[Play in the browser](https://ericrayanderson.github.io/side-streets/)** · [Start at home](https://ericrayanderson.github.io/side-streets/?home=1) · [Start Scenic Drive](https://ericrayanderson.github.io/side-streets/?tour=1) · [Briar Glen](https://ericrayanderson.github.io/side-streets/?map=briar) · [MIT license](LICENSE)

Drive a rear-wheel-drive coupe along East Shore Avenue, walk out on the dock or spend the afternoon shooting baskets. Side Streets is a single-player 3D game set on a stylized version of Connecticut’s Groton Long Point. It runs in one HTML file.

[![Side Streets title screen with a teal coupe on the Connecticut coast](preview.jpg)](https://ericrayanderson.github.io/side-streets/)

## Two ways to start

**Play** starts you in front of an octagonal cedar house. Walk past the car to the porch, open the door and take the stairs up to the living room. Try the television, slide open the glass doors or take a seat outside on the deck.

For a first job, lift the parcel in the driveway. Walk up to the teal coupe and use the same button to load the trunk, then get in. Follow the gold route to Lucky Mart. Brake inside the delivery area to finish the job.

**Scenic Drive** starts in motion beside the seawall. The car follows a 3.59 km circuit past East Dock, South Beach, West Shore Avenue and the marshes. A lap takes about seven minutes. Look around or change cameras while the car steers itself. Steer, press a pedal or choose **Take over** to drive from that point. If something blocks the road for long enough, the driver hands control back to you.

Open the map to pause, switch jobs or choose **Free roam**. On the Point, zoom, pan or expand the map, then tap a landmark or road to get directions. The white arrow marks you. Teal marks your car. Gold marks the objective and the route through the street network. Setting a waypoint during the tour puts you in control.

From the pause map, choose **Title screen**. **Resume** keeps your current session. **Scenic Drive** or **Start at home** opens the other starting point in a fresh session. Cash, paint, best time and job records carry over. Your position and any unfinished job reset.

The **Switch to Briar Glen** button opens the original suburban town. The two maps have separate saves.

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
| Change camera | C | Camera icon | R1 |
| Look behind | Hold R | Automatic in reverse | Press right stick |
| Map and pause | M or Esc | Pause or radar | Start or Select |

In Groton Long Point, cycle between chase, cockpit and hood views in the car. On foot, switch between first and third person.

The main action changes with the object in reach. To lift a chair instead of sitting, use the secondary action. Hold the throw button for a projected arc and more power. Release to throw. On the court, look toward the hoop from a few metres away for shot assistance. The ball still hits the rim, backboard and any objects in the way.

On iPhone and iPad, open the HTTPS link in Safari. Landscape leaves more space for the controls. To use a Bluetooth controller such as an 8BitDo Lite 2, pair it in a mode supported by the device, then press a button while the page is visible. Look for **Controller connected**. The game expects the standard browser Gamepad API layout. Labels describe physical button positions because printed letters vary by controller. If Safari does not expose the gamepad, touch controls remain available.

## Jobs

| Activity | Objective | Reward |
| --- | --- | --- |
| Porch pickup | Take the driveway parcel to Lucky Mart. | $120 |
| Red handed | Take the red coupe at Bell Storage, escape and park at Torres Auto. | $600 |
| The lockup | Bring the cash case from the depot to Sunnyside after evading patrols. | $900 |
| Shore run | Follow the gates around a 3.25 km coastal circuit. | $400, doubled under 205 seconds |
| Block run in Briar Glen | Drive through the start and ten street gates. | $400, doubled under 65 seconds |
| Nothing but net | Sink three baskets in Pinewood Park. | $250, plus individual baskets before completion |

When a patrol spots you, the stars show how many levels of attention you have drawn. Break line of sight until the escape bar fills. A patrol can catch you if you stay close to it at low speed. A bust costs up to $150 and returns you home.

Stop in front of the center bay at Torres Auto for a $60 repair and respray. The map offers **Recover car** if you get stuck and **Return home** when walking. Recovery is unavailable during a pursuit. Cash, completed job counts, your best circuit time, the personal car’s paint and the sound preference are saved in this browser. Reloading starts a fresh physical world. No account, multiplayer service or cloud save is required.

## Physics

The world uses metres, kilograms, seconds and gravity of 9.81 m/s². [Rapier 3D](https://rapier.rs/) runs at a fixed 90 Hz simulation rate. [Three.js](https://threejs.org/) renders the neighborhood. The on-foot player is a dynamic capsule. Held items follow the hands with a limited spring force and can collide, lag behind or slip free. A seated player transfers weight through a joint to the chair or bench.

One rear-wheel-drive coupe design is shared by parked cars, other drivers and patrols. Its 1,470 kg chassis carries the driver and cargo as additional mass. Each wheel samples ground contact, applies spring and damper forces and shares tire grip between acceleration, braking and cornering. The simulation includes anti-roll forces, steering geometry, rear-wheel lockup, different grip on grass, air drag and rolling resistance. The suspension and tires use ray contacts. Body damage uses impact impulses and a condition meter. This is a gameplay model with rigid collision shapes, without soft-body crumpling or individual engine components.

The houses have ground-floor interiors. Doors and bin lids have hinges, refrigerators contain loose cans, garage shutters reopen over obstacles, and bins have a hollow shell and free wheels. Fences, signs, mailboxes, hydrants and glass respond to impacts. Some structures are fixed and have simplified shapes. Trim, cables, distant scenery and individual leaves are decorative.

On the Point, the road, paint and collision surface all follow the same elevation mesh. Brakes can hold a slope and the car coasts downhill when released. Marsh, sand and grass change rolling resistance and traction. Loose objects displace water, moored skiffs react to weight and a deep-water recovery puts the player back on land.

## The map

The game includes roughly 15.7 km of connected roads and access lanes. It uses a local coordinate system in metres with east along +X and south along +Z. The 1994 setting is a visual theme. The streets and terrain use modern public data.

The map is an interpretation made for driving and exploration. Shore edges, lane widths, small access roads, trees and grades have been adjusted. The 796 cottage locations come from building outlines, with procedural facades and basic interiors. The cedar house has a custom model. Room layouts, people, businesses, activities and events are fictional. The map is unsuitable for real-world navigation.

| Source | Use |
| --- | --- |
| U.S. Census Bureau [2024 TIGER/Line Roads](https://www2.census.gov/geo/tiger/TIGER2024/ROADS/tl_2024_09180_roads.zip) and [Area Water](https://www2.census.gov/geo/tiger/TIGER2024/AREAWATER/tl_2024_09180_areawater.zip) | Street centerlines, names, coves and shoreline |
| Connecticut GIS Office [2D building footprints](https://www.arcgis.com/home/item.html?id=9b1f400d896845b482463be3b4530f10) and [impervious surfaces](https://www.arcgis.com/home/item.html?id=47852599266047c69a0a017dd42462cc) | Building positions, orientations, driveways and paving |
| NOAA [C-CAP high-resolution land cover](https://www.arcgis.com/home/item.html?id=d6cbeeb4790e41479e042cce26775a3a), Connecticut 2016, via UConn CLEAR | Locations of woods and brush |
| USGS [3D Elevation Program](https://www.usgs.gov/3d-elevation-program) | Survey heights sampled at 4 m, smoothed onto a 12 m grid with level pier decks and building pads |

The federal data are public domain. Connecticut publishes the two state feature layers under CC0. The game bundles local geometry and generated meshes. It makes no map, geolocation or imagery requests during play.

## Build, test and publish

Use Node.js 22.12 or newer and npm. From this directory run the following commands.

```sh
npm ci
npm run dev
```

Vite serves the development build. In a separate terminal, run the physics tests, then the longer end-to-end drive if desired. It drives the entire loop with live suspension, traffic and collision handling. Use `LAPS=5 npm run test:drive` to check several laps without resetting traffic.

```sh
npm test
npm run test:drive
```

Optional Playwright tests run against the built file.

```sh
npx playwright install chromium webkit
CONTROLS=keys npm run test:browser
BROWSER=webkit CONTROLS=touch npm run test:browser
BROWSER=webkit CONTROLS=pad npm run test:browser
BROWSER=webkit CONTROLS=touch SCENARIO=tour npm run test:browser
BROWSER=webkit CONTROLS=touch TABLET=1 npm run test:browser
BROWSER=webkit CONTROLS=pad TABLET=1 SCENARIO=link npm run test:browser
BROWSER=webkit CONTROLS=touch SCENARIO=routes npm run test:browser
CONTROLS=keys SCENARIO=classic npm run test:browser
```

The gamepad test substitutes the browser input API. Physical controller compatibility depends on the operating system and browser. Use the BROWSER_PATH environment variable to select a local browser executable. Use TEST_URL to test a deployed page.

```sh
npm run format
npm run pages
```

The pages command builds **dist/index.html** and copies it to **index.html** in this folder. Commit that generated file along with source changes. The published version lives at the **/side-streets/** path of this GitHub Pages site. Any static HTTPS host can serve the built HTML. All required art, scripts, fonts, WebAssembly and license texts are embedded. The game needs WebGL 2 and WebAssembly. To play offline on a desktop browser that permits local files, download the [built HTML](https://github.com/ericrayanderson/ericrayanderson.github.io/blob/master/side-streets/index.html) and open it locally.

## Rebuilding the geography

The JSON files are checked in. Playing, building and testing require no Python or map downloads. To regenerate the files, run these commands from this directory with Python 3.12 and network access. The scripts cache downloads under `node_modules/.groton`. Set `GROTON_CACHE` to choose a different cache. Live federal and state services may update over time.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r tools/requirements.txt
.venv/bin/python tools/groton.py
.venv/bin/python tools/terrain.py
npm test
```

## Code and credits

- [game.js](src/game.js) advances the simulation. [vehicle.js](src/vehicle.js), [player.js](src/player.js), [seats.js](src/seats.js) and [objects.js](src/objects.js) implement physical interactions.
- [groton.js](src/groton.js) assembles the Point. [streets.js](src/streets.js) handles routing. [cedar.js](src/cedar.js), [cottages.js](src/cottages.js) and [shore.js](src/shore.js) create the buildings and waterfront. [neighborhood.js](src/neighborhood.js) contains Briar Glen and the shared businesses. [traffic.js](src/traffic.js) and [jobs.js](src/jobs.js) handle neighbors, other drivers, jobs and patrols.
- [render.js](src/render.js), [actor.js](src/actor.js), [coupe.js](src/coupe.js), [furniture.js](src/furniture.js) and [landscape.js](src/landscape.js) create original 3D models and views. [sound.js](src/sound.js) synthesizes sound effects.
- The project’s code and original assets are distributed under the [MIT license](LICENSE). The title artwork was generated for Side Streets with OpenAI image generation. The game uses no assets from commercial games.
- Three.js is MIT-licensed. Rapier is distributed under [Apache 2.0](RAPIER-LICENSE.txt). Anton, Barlow, Barlow Condensed and IBM Plex Mono are distributed through Fontsource under their respective open font licenses. The build embeds third-party notices in the licenses element.
