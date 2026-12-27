# III Run

A browser platformer prototype. Cross the Relay District rooftops, collect ten optional shards and reach the green flag. Falling restarts the run.

## Play locally

From the project root, use a static server such as

    python3 -m http.server 8374 --bind 127.0.0.1

Open http://127.0.0.1:8374/ and refresh after edits. Stop the server with Ctrl+C. No LAN discovery, package install or build step is needed.

Move with A/D or the arrow keys. Jump with Space, W or Up. P pauses and R restarts. Touch controls appear on small screens and touch devices.

## Tinker

- Adjust speed, gravity, jump impulse and input timing in [config](src/config.js).
- Edit [Relay District](levels/relay.js) to place platforms and shards. Coordinates start at the top left. Y increases downwards. Keep the finish on the last roof.
- [World](src/world.js) runs at 120 simulation steps per second. Player coordinates mark the feet. Roofs allow jumps through their undersides.
- [Renderer](src/render.js) draws the skyline and runner on a 480 × 270 canvas. [Main](src/main.js) connects input, simulation, HUD and animation.
- Run `node --test` with Node 22+ to verify the default route and fall reset. Changing jump physics may require adjusting the test route.

## Website integration

Copy index.html, style.css, src/, levels/ and assets/ together into a static subdirectory. Relative imports support hosting below the domain root. Use an iframe for a game embedded in an existing page so the controls and CSS stay isolated.

This first build uses original placeholder graphics. Audio, combat, saving and additional levels are future work. See [asset notes](assets/README.md).
