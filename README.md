# Mile Zero
Atish Raj’s 3D driving portfolio prototype. The game is a static Three.js application with its dependency included.

## Run on your Mac
Open the folder in VS Code. Run this in the terminal:

    python3 -m http.server 8000 --directory dist

Then open http://localhost:8000. Use WASD or arrow keys to drive, E to open a nearby stop, and R to reset. Phones have on-screen driving controls. Quick View skips the drive.

## Make it yours
- Edit the stops array at the top of dist/game.js with your real bio, projects, and contact details.
- Change the look in dist/style.css. The map, car and camera are in dist/game.js.
- For static hosting, publish the contents of dist/. Keep vendor/ intact.
- Three.js is MIT-licensed; see dist/vendor/LICENSE.txt.

## Handling
Use W / Up to accelerate and S / Down to brake. Keep holding S / Down after the car stops to reverse. A and D steer, and steering sensitivity automatically decreases at speed. The movement model lives in dist/handling.mjs. Run the handling checks with `node --test tests/handling.test.mjs`.

## Cameras
Driving starts in first-person cockpit view. Press C or use the Camera button to switch to the chase camera. Reset returns the car to the start without changing your view.

## Vehicle
The orange Gallardo LP560-4 is an original procedural recreation inspired by [Birju Raikwar’s turntable](https://dribbble.com/shots/8207564-A-little-Lamborghini-for-Spin), not the artist’s original model. The reference pass compares the front, both sides and rear of the 101-frame turntable. It reproduces the orange intake surrounds, blue glazing and wipers, sculpted side scoop, split rear bumper and silver mesh wheels with no embedded artwork. The body uses Lamborghini’s [LP560-4 package dimensions](https://www.lamborghiniclubwest.com/Gallardo_LP560-4.pdf#page=13): 4.345 × 1.900 × 1.165 m with a 2.560 m wheelbase. The body, trim, and articulated wheels are in dist/gallardo.mjs; the existing game handling is unchanged. Run all tests with `node --test`.

## City route
The city is now a free-roam map: the southwest circuit and its guided line are gone. West Quarter retains its main street and crosswalk; Market Link and a short Terrace Lane preserve access to the homes and Market Street. Two connected streets add Eastbank beyond the former eastern edge, with studios, a courtyard block and a pavilion. The playable footprint is 288 × 228 m. Downtown, the northwest airfield, Juniper Park, both shops and the Quick View portfolio remain. Map lines show streets rather than a route to follow.

## Playable driver
Play starts on foot. WASD or arrows move in the walk camera's direction, Shift runs, and F (or the on-screen action) enters the car when you are near a door. Slow down to get out; F exits onto the first unobstructed side. C changes the camera while driving. E works near the original portfolio stops whether walking or driving. R resets the character and car to their starting positions. The independent locomotion and transition model is in dist/avatar-control.mjs and the original articulated 3D character is in dist/street-driver.mjs. No uploaded reference textures are included.

## Helicopter
Follow the gold H on the minimap. An access road from the city belt leads to the airfield. Walk to either door and press F to board. Hold Space to climb, W/S to fly forward/back and A/D to turn. Hold Shift to descend. Once you lift off, fly directly out of the circle. The helicopter climbs automatically as needed near the edge to keep clear of the neighborhood. Return over the H to touch down, or press L within 28 m of the pad to use landing assist. Space cancels the assist at any point. After touchdown, F lets the driver step out. On phones use the directional buttons and on-screen Ascend, Descend, Land assist and Exit controls. Flight and landing logic live in dist/flight.mjs; the helicopter and helipad are original procedural models in dist/helicopter.mjs.

## Clouds and walk cycle
The sky has 36 softly shaded procedural cloud banks at three elevations, with varied puffy and wispy shapes. They fade near the camera for visibility and are visual only; flight paths and landing are unchanged. The low-poly driver’s steps follow actual movement distance. The legs swing only forward and back relative to the body, even when turning, with low foot lift and gentle knee bend when walking. Sprinting retains a longer stride. See dist/clouds.mjs and dist/leg-gait.mjs.

## City traffic
Thirteen CPU-controlled vehicles circulate left-hand traffic lanes through the outer ring, Market Street, Downtown, and past the Airfield. They slow into turns, yield at the Civic junction, brake for others and for the player, and resume when clear. Fourteen parked vehicles occupy marked curbside bays near offices, homes, the Market, and the Airfield. The player’s Gallardo starts in an off-lane pull-out so it doesn't block traffic. Vehicle models are original, reference-inspired geometry shared by the WebGL and Canvas renderers. The traffic simulation uses a fixed 40 Hz update independently of rendering.

## City sound
Sound starts after a play gesture. Use the header toggle or **M** to mute or unmute; the preference is remembered. Listen for nearest cars passing in stereo, the changing engine under acceleration and shifts, quieter surroundings in the cockpit, paved or grassy footsteps, and the helicopter spooling up. Sound is quiet while Quick View is open and mutes when the tab is hidden. A Web Audio mixer in `dist/city-audio.mjs` uses locally served WAVs with no runtime external fetches. Sound credits are in the Quick View and `dist/audio/credits.html`; the optional `tools/build-audio.py` regenerates the bank from the four credited recordings.

## Pedestrians
Twenty pedestrians with distinct outfits, bags and haircuts walk the West Quarter sidewalks, Meridian and Civic streets, the Market promenade, Bend Park and the Airfield overlook. They walk at different speeds and briefly turn or pause at the ends of routes. The marked West Quarter crossing has one pedestrian who waits for a gap, then traffic yields while they cross. You can hear nearby footsteps in stereo. This is a lightweight animation and simulation that runs with both renderers.

## Juniper Park district
Garden Avenue and Station Lane connect Downtown to West Quarter through five new buildings and planted blocks. **P** marks Juniper Park, with paved paths, a fountain, and four usable benches. You can also use **Start at Juniper Park** from the welcome screen. Walk to the front of any bench and press **F** or **Sit on bench**. Press **F** again or select **Stand up** to return to walking. The park can be visited without moving the car from its normal starting spot.

## Mile Zero Burger
Find the **B** marker at Market Street, or choose **Start at Burger Shop**. Press **F** at the front door to enter. Walk to the counter to order a $14 in-game cheeseburger. Eat there, or carry it over to either booth, sit, and press **F** to eat. The same button stands you up after the last bite. Return to the door to step back into the city. No real payment, external service, or inventory grinding is involved.

## Threadline clothing and wallet
Find **C** at Market Street, or choose **Start at Clothing Shop**. Enter with **F**, then choose **Browse & buy clothes** (or press **F** again) from anywhere inside. Try on and rotate six purchasable outfits. **Buy & wear** deducts the posted price and equips the outfit; owned outfits can be worn again for free. The game starts at **$1,000,000** in fictional cash. Cash, purchases, and the equipped outfit are saved in the current browser; restarting your walk or resetting the car does not reset them. Burgers cost $14 from the same wallet. There are no real purchases.

## On-screen map
The larger minimap stays visible during play. Click or tap it, or press **G**, to open the detailed city map with neighborhood names, a landmark legend, and your current position. The full-size view pauses the game until closed. **G** or **Esc** closes it. The underlying city map and roads are unchanged.

## Fernwater Reserve
Take the scenic drive south from Market Street, or choose **Start at Fernwater Lake** to begin at the trailhead with the Gallardo nearby. Walk the shoreline loop, the Cedarwood Forest trail or the timber dock, where a small workboat is moored. Follow the dock to the gold stripes and press **F** (or tap **Board workboat**) to step onto the aft deck. Press **W** or tap **Cast off**. Use **W/S** for throttle and reverse and **A/D** to steer. Press **F** or **L** (or tap **Dock assist**) to return to the pier, then press **F** to step back onto the dock. The **D** marker shows the dock. Cars and walkers still cannot enter open water. **G** opens the whole map; look for **L** at the lake and **T** for the forest.

## Flux Blasters
Visit **X** on Market Street or choose **Start at Gun Shop**. Enter with **F**, then press **F** again to browse. Buy and equip one of three fictional arcade blasters using the shared game wallet. Use **Equip** to switch without paying again or **Stow** to put it away. In the **Practice lane**, click or tap the lit board, or press **1–4**. Blasters only work on the practice boards. Your collection and equipped blaster are saved in this browser.
