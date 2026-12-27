# III Run — Channel 37

A browser platformer with eight main stages and an optional train mission inspired by Daniel Remar’s *Iji*. A child on a distress channel keeps counting to thirty-six. Track the call through a military complex and choose how to silence the machine following it.

Double-click **index.html**. Refresh with Command+R after edits. No server, build step or network is needed. Choose New game for the story, or Stage select to test a specific area.

## Playing

| Default | Action |
|---|---|
| A / D or arrows | Move |
| Space or ↑ | Tap for a hop, hold for a full jump, land on a drone to stomp |
| Z | Dash in the facing direction. Cross a hostile round to reflect it and refill the dash. |
| X | Hold to shoot |
| Q | Cycle recovered weapons |
| C or ↓ | Read a log, start a lift immediately, open a shelter, use a station or connect to a terminal |
| F | Toggle the secret automatic weapon after unlocking it |
| P / Esc | Pause, close a menu or skip dialogue |
| M | Toggle sound |
| R | Restart with the gear, lives and score from sector entry |
| G | Stage select and god mode |

Use Configure controls on the title or pause menu to change the eight gameplay bindings. The arrows remain available. Buttons on the playfield also activate nearby objects. At a terminal, move the green dot with the arrow keys or tap adjacent cells. Collect every gold diamond before entering the cyan ring. Numbered cells open at the indicated Crack rank. Both circuits can be completed without upgrades.

- Enemy contact breaks a shield first. Projectiles and hot vents cost 50 armor, contact costs 100. When armor runs out it refills and you lose a heart. One heart means a smaller runner. Zero lives is the last attempt.
- Collect blue Nano in pairs. Spend each point at a green Cyborg terminal. Health raises your maximum HP, Attack boosts weapon damage, Assimilate increases pickup range and armor recovery, Strength increases shot speed and range, and Crack opens circuit shortcuts.
- Red crosses heal, green crosses repair armor, and green diamonds give points. Gold blocks contain a shield or ten seconds of rapid fire. Jump into them from underneath.
- The pistol fires straight, the scattergun fires three rounds in a fan, and the pulse cannon fires slower heavy rounds. Walk left from spawn in Sector 01 for the blue Tommy gun block.
- Normal sector clears save the next stage with inventory and stats when browser storage is available. Admin and god-mode runs are practice only. They leave campaign progress and personal best times untouched. Normal runs record the fastest time per sector, visible in Stage select. Continue uses the last saved sector in the same browser and file location. Storage may be unavailable for local files or in private windows.

When you enter range of a station, terminal or shelter, a blue prompt shows the current Use key above it. The prompt also works as a button.

Five green shards grant a shield or ten seconds of rapid fire if shielded. Sweep a sector for an extra life. Sector exits restore one heart and all armor.

Stand on a striped blue deck to ride it. C starts it immediately. You can turn, fire, jump and land back on the platform during the ride. When the edge turns green, walk right onto the landing. An empty deck waits briefly before returning. The optional routes lead to posters worth 750 points and a star in Stage select on normal runs when storage is available.

Open **Sound test** from the title screen to listen to all 20 tracks in the supplied Iji soundtrack. Press P to balance music and effects separately. Select Test sound effects for a jump, shot and explosion with the music paused. The local WAV clips in assets/sfx/ and assets/continuous/ can be rebuilt using `node tools/render-sfx.mjs`.

## Campaign guide — spoilers

| Stage | Route |
|---|---|
| Sector 01 Relay District | Follow the five green shards to earn a shield. The first two gaps have nets. Take off from the stripes at the third gap to reach the poster lift. The high brick path activates a bridge to the same balcony. |
| Sector 02 Tasen Conduits | Descend to the shutter. The hidden blue grate right of the checkpoint offers a shortcut to Sector 04, Sector 05, Sector 06 or Sector 08. |
| Sector 03 Nanofield Lab | Stand on the first lift to reach the pulse cannon. Dash into a blue test shot for a shield. Ride the second lift up to armor. |
| Sector 04 Tasen Refuge | Open the three shelters on the west balcony, concourse and high east balcony. Each lights a carriage. Reach the doors to send the train out. Backtrack on the ground if needed. |
| Bonus Night Express | Choose the bonus route after Sector 04. Hold still on each orange tracker until the sights lock. Leave the red zone before the shot lands. Three disabled trackers award 1,500 points plus a 1,000-point bonus and a shield. Reach the engine to continue to the foundry. |
| Sector 05 Komato Foundry | Watch for yellow warnings. Turrets lock onto a dotted line before firing. Jump away or dash through the shot. Take the overhead catwalks or time your jumps between pours. |
| Sector 06 Signal Underworks | Power the floor relay. Take the lift or climb the catwalks to the upper relay. Hunters mark where they will blink after firing. |
| Sector 07 Orbital Interception | Use the high catwalks to bypass the bulwarks. Shoot during their windup or reflect a shot through their closed armor. Activate the optional weapons test from the first high catwalk and return the marked shot for a shield and 750 points. |
| Sector 08 Tor’s Command Deck | Break the three rings in combat or reach the three breakers in order without firing. Move out of the final sweep. The guardian stays on the deck in standby. |

Boarding the train updates Continue to the start of Night Express. To skip the bonus after boarding, pause and choose Leave train. This restores your gear and score from before the attempt.

## Editing

- [Physics](src/config.js), [world simulation](src/world.js), [equipment and encounters](src/systems.js)
- [Starting level](levels/relay.js) and [campaign](levels/campaign.js). Positions are in 480 × 270 canvas units. Y increases downward. Most objects are anchored at their feet.
- [Scenery](src/render.js), [runner animation](src/runner.js), [guardian](src/guardian.js), [terminal circuits](src/circuit.js), [interactive objects](src/props.js), [train and gunship](src/express.js), [audio](src/audio.js)
- [Story, settings and saves](src/story.js), [menus and input](src/main.js)

Run `node --test` with Node 22+ for simulated playthroughs, combat, controls, audio events and progression checks. The game itself does not require Node.

## Credits and hosting

The story, artwork, layouts and gameplay implementation are new. The supplied *Iji* manual informed the mechanics. See [asset notes](assets/README.md) for music credits. Keep the local soundtrack out of public deployments pending licensing and credit review. For a static build use index.html, style.css, src/, levels/ and assets/signal-v2.png, assets/sfx/ and assets/continuous/ together. Without the MP3s the game uses a synthesized loop.

## Design and playtesting

The supplied Iji manual describes sectors, posters and sector saves. The public labels follow that structure. Old stage IDs still identify saves and radio triggers internally.

- Give players a chance to correct a mistake. The first pit has a catch ledge. Jumps allow 85 ms after leaving an edge, 120 ms of input buffering before landing and up to three pixels of clearance on a glancing brick hit. See [Maddy Thorson on Celeste](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html).
- Give each route a purpose. The first optional ride teaches dismounting, the second leads toward a shelter and the third lets the player avoid a hot vent. The poster is optional every time. See [Yacht Club Games on building a level](https://www.yachtclubgames.com/blog/specter-of-torment-level-design-deep-dive-1-5/) and [Nintendo on exploration in Yoshi’s Crafted World](https://yoshiscraftedworld.nintendo.com/explore/).
- For a first playtest, let a new player try the rooftops without explaining the lifts. Watch whether they know where to land, can recover after a miss and notice the poster. Then listen for a stomp, a shield break and a jump over continuous firing with music playing. Test sound effects in Pause isolates the three sample cues from the music.
- The keyboard campaign tests simulate 60 frames per second with canvas and audio stand-ins. They check progression, timing and requested sounds. They cannot judge visual clarity, actual browser playback or enjoyment.

See the [design review](DESIGN-REVIEW.md) for the rooftop relay, dash training, foundry cooling and first-time playtest questions.
