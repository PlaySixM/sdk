# SixM community SDK

This alpha SDK describes the gameplay resource interface and provides a client for the host-provided UI bridge. It contains the public contract, type hints, a project template and a browser example. It matches SixM 0.2.47; a 0.2.46 server lacks what "New in 0.2.47" below lists, an older one also what "New in 0.2.46" lists, a 0.2.42 server also what "New in 0.2.43" lists, a 0.2.41 server also what "New in 0.2.42" and "New in 0.2.41.7" list (0.2.42 includes the 0.2.41 hotfixes), and a 0.2.40 server what "New in 0.2.41" lists. A running server or game is optional for development.

New here? The [quickstart](https://github.com/PlaySixM/docs/blob/main/developers/quickstart.md) runs your first resource on a local server in about five minutes.

Building a whole server framework (your own ESX- or QBCore-style base)? The [Frameworks](https://github.com/PlaySixM/docs/blob/main/developers/frameworks.md) guide maps the FiveM concepts to SixM, and the [resource template](https://github.com/PlaySixM/resource-template) has a tested framework skeleton (`acme.core` and a resource built on it).

The catalogue is the machine-readable form of the [Lua API specification](https://github.com/PlaySixM/docs/blob/main/developers/lua-api-spec.md): the resource contract and the compatibility policy.

Run `node --test test/*.test.mjs` with Node.js 20 or newer. The [developer guides](https://github.com/PlaySixM/docs/blob/main/developers/README.md) explain how to write, test and share a resource.

| File | Describes |
|---|---|
| `api/core.json` | The core Lua functions every resource has: events, timers, commands, exports, files, logging, time |
| `api/gameplay.json` | The other Lua functions on the server (`msix.*`): sessions, players, world, vehicles, instances, store, outbound HTTP, pages, creator looks, SixM Online, the F8 menu's policy, combat, shared NPCs, characters, economy, inventory, shops, property, appearance, sounds, press-E prompts, superpowers and the hoverbike, with arguments, result shapes, required permissions and errors |
| `api/namespaces.json` | One entry per `msix.*` namespace: a summary, its guide and an example |
| `api/events.json` | Server session, gameplay, HTTP, combat, menu, wallet, press-E, power and hoverbike events |
| `api/ui.json` | Methods and events available to in-game UI pages: lobby chat, the player list, the HUD wallet, PvP protection and the races list |
| `api/operators.json` | Server operator roles, their permissions and the commands that manage them |
| `lua/sixm.lua` | Editor annotations (LuaLS / EmmyLua) for the whole `msix.*` API, generated from `api/*.json` by `tools/generate-lua.mjs` |
| `lua/sixm_test_meta.lua` | Editor annotations for a resource's `test.lua`: `test`, `test.eq` and the fake server `s` |
| `lua/sixm_online.lua` | Editor annotations for the exports of the SixM Online resources that ship with the server (`online.activities`, `online.missions`, `online.pool`, `online.homes`, `online.creator`), called with `msix.resources.call`. Written by hand |
| `editor/.luarc.json` | An example editor configuration for a folder of resources (see [Editor setup](#editor-setup-vs-code)) |
| `lua/sixm_test.lua` | The offline test kit: `lua5.4 lua/sixm_test.lua <resource folder>` runs the resource's `test.lua` against a fake server, without a game, account or database |
| `ui/` | `connect()` for the UI bridge, with type hints |
| `template/` | A resource project: a resource with tests, `AGENTS.md` for coding agents (with `CLAUDE.md`, Copilot and Cursor rules), `.luarc.json` and a CI workflow |
| `tools/new-project.sh`, `tools/new-project.ps1` | Create a project from the template, with a first resource |
| `tools/new-resource.sh`, `tools/new-resource.ps1` | Add a resource to a project |
| `AGENTS.md` | The rules coding agents follow here and in resource projects |

A Lua resource runs in the server's embedded Lua environment. The server operator must grant its requested permissions. Server-authoritative vehicle records and seat leases have automated integration coverage. In-game vehicle creation, animation, passenger presentation and custom asset registration remain experimental or unavailable on some hosts.

## Start a project

Clone the SDK and create a project next to it:

```sh
git clone https://github.com/PlaySixM/sdk
sdk/tools/new-project.sh my-resources acme.hello       # Linux, macOS, Git Bash
```

```powershell
git clone https://github.com/PlaySixM/sdk
.\sdk\tools\new-project.ps1 -Path my-resources -Id acme.hello   # Windows PowerShell
```

`my-resources/` then holds `resources/acme.hello` (a command, the store, a cooldown, an export and
six tests), `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/sixm.mdc`,
`.luarc.json` and `.github/workflows/test.yml`. Add more resources with `tools/new-resource.sh <id>`
or `tools\new-resource.ps1 -Id <id>` from the project folder (`../sdk/tools/...`).
`sixm-server --new-resource <id>` in a server package makes a similar resource, with a page if you
add `--ui`.

## Coding agents

`AGENTS.md` has the rules an agent needs to write a resource that a server accepts: identity from
the connection, no trusted client values, the fewest permissions, money through the services with
request keys (and through `online.activities` on SixM Online servers), headings in degrees, and
tests for every change. Claude Code reads it through `CLAUDE.md`, GitHub Copilot through
`.github/copilot-instructions.md` and Cursor through `.cursor/rules/sixm.mdc`. The whole API on one
page for an agent: [llms-full.txt](https://raw.githubusercontent.com/PlaySixM/docs/main/llms-full.txt).
Ready prompts: [Using a coding agent](https://github.com/PlaySixM/docs/blob/main/developers/coding-agents.md).

## Editor setup (VS Code)

With the annotations, VS Code completes every `msix.*` function, shows its arguments, permission and errors on hover, and warns about wrong field names and types.

1. Install the **Lua** extension by sumneko (LuaLS) in VS Code. Any editor that runs the Lua language server works the same way.
2. Clone this repository next to the folder that holds your resources:

   ```text
   dev/
     sdk/                  git clone https://github.com/PlaySixM/sdk
     my-resources/         the folder you open in VS Code
       .luarc.json
       acme.taxi/
         resource.toml
         main.lua
         test.lua
   ```

3. Copy [`editor/.luarc.json`](editor/.luarc.json) into `my-resources/`. It sets Lua 5.4, points the language server at `../sdk/lua`, and marks `io`, `debug` and `package` as unavailable, as they are on a SixM server:

   ```json
   {
     "$schema": "https://raw.githubusercontent.com/LuaLS/vscode-lua/master/setting/schema.json",
     "runtime.version": "Lua 5.4",
     "runtime.builtin": {"io": "disable", "debug": "disable", "package": "disable"},
     "workspace.library": ["../sdk/lua"],
     "workspace.checkThirdParty": false
   }
   ```

   If the SDK is somewhere else, change `workspace.library` to its `lua` folder (an absolute path works too).
4. Open `my-resources/` in VS Code and reload the window. Hover `msix.economy.transfer` in a script to check that it works.

The annotations are for the editor only. Never copy `sixm.lua` into a resource or list it in `scripts`: the server provides the real `msix` table. When you update the SDK (`git pull`), the editor picks up the new functions.

`lua/sixm.lua` is generated: change `api/*.json`, then run `node tools/generate-lua.mjs`. The tests fail when the two disagree.

### New in 0.2.49

The server side of all of this is tested; none of it has been seen in the game yet.

- **Weapons:** `msix.weapons.give`, `remove`, `set`, `release` and `list` (permission `sixm.weapons`). Guide: [Weapons, handcuffs and areas](https://github.com/PlaySixM/docs/blob/main/developers/weapons-and-control.md).
- **Hold a player:** `msix.players.control` (hands up, handcuffs, no walking, no weapons, no driving), `controlled` and `engine` (permission `sixm.players.control`). Same guide.
- **Radio channels and calls:** `msix.voice.*` (permission `sixm.voice`) and the events `voice.talk_start`, `voice.talk_stop` and `voice.call_ended`. Guide: [Radio channels and calls](https://github.com/PlaySixM/docs/blob/main/developers/voice-channels.md).
- **People who drive:** `msix.npcs.spawn` with a `vehicle`, `msix.npcs.drive`, `msix.npcs.drivers` and the event `npcs.driver`. Guide: [People who drive](https://github.com/PlaySixM/docs/blob/main/developers/npc-drivers.md).
- **Six new powers** for `msix.powers.grant`: `bolt`, `ward`, `cage`, `gate`, `storm` and `banish`, with a `glow` colour. Guide: [Superpowers](https://github.com/PlaySixM/docs/blob/main/developers/powers.md).
- `msix.players.identity` (the account id for a list the owner fills in) and `msix.characters.check_name`.
- The catalogue now lists the events for money, items, shops, homes and characters (`gameplay.economy.transaction`, `gameplay.inventory.changed` and others). They were always sent; they were missing here.
- **Upgrading:** [Upgrading to 0.2.49](https://github.com/PlaySixM/docs/blob/main/developers/upgrading.md).

### New in 0.2.48

- **The mod menu is for staff** unless the server says `mode = "everyone"` under `[menu]`. So `msix.menu.get_policy` now says `false` for most features of a normal player on a server without a `mode`. No function changed. Guide: [F8 menu policy](https://github.com/PlaySixM/docs/blob/main/developers/menu-policy.md).
- **Arenas** (in development, never played in the game): `msix.arena.*` (permission `sixm.arena`) and the `arena.*` events, for minigames on a stage of their own. Off unless the server has `[arena] enabled = true`. The test kit does not emulate them. Guide: [SixM Arcade](https://github.com/PlaySixM/docs/blob/main/developers/arcade.md).
- **Upgrading:** [Upgrading to 0.2.48](https://github.com/PlaySixM/docs/blob/main/developers/upgrading.md).

### New in 0.2.47

- **Superpowers:** `msix.powers.grant`, `revoke`, `get`, `supported` and `enabled` (permission `sixm.powers`) and the events `powers.changed` and `powers.hit`. Off unless the server has `[powers] enabled = true`. Guide: [Superpowers](https://github.com/PlaySixM/docs/blob/main/developers/powers.md).
- **Hoverbike:** `msix.hoverbike.enabled`, `spawn`, `status` and `refill` (permission `sixm.hoverbike`) and the events `hoverbike.fired` and `hoverbike.hit`. Off unless the server has `[hoverbike] enabled = true`. Guide: [Hoverbike](https://github.com/PlaySixM/docs/blob/main/developers/hoverbike.md).
- **One finish for everybody:** `online.activities` 1.5 has `finish_all`: it writes down what everyone gets, then pays one player at a time.
- **Time limit of a call:** 250 ms of processor time now, not of real time. Waiting for the disk hardly counts.
- **Test kit:** `s:cut(name, nth)` ends a call at its time limit right after the call you name, so you can test that nobody is paid twice or not at all. `msix.powers.*` and `msix.hoverbike.*` are not emulated: stub them with `s:stub`.
- **Upgrading:** [Upgrading to 0.2.47](https://github.com/PlaySixM/docs/blob/main/developers/upgrading.md#from-0246-to-0247).

### New in 0.2.46

- **Press E:** `msix.interact.show`, `hide`, `supported` and `react` (permission `sixm.interact`) and the event `interact.used`: a prompt with one to four choices at a person, another player, a place or an object. `show` answers `false` for a player with an older launcher, so keep a command too. `msix.interact.page_key` tells which key opens your page on a player's PC. Guide: [Press E](https://github.com/PlaySixM/docs/blob/main/developers/press-e.md).
- **People and cars on the street:** `msix.npcs.near{session, radius}`, `msix.npcs.street_car{session}` and `msix.npcs.take_car{session, entity}` (permission `sixm.npcs`).
- **Client options for one player:** `msix.players.set_client_options(session, options | nil)` (permission `sixm.players.client`).
- **Texts and animations** by event, without a permission: `online.messages.send`, `online.social.play`. Guide: [Reach your players](https://github.com/PlaySixM/docs/blob/main/developers/reach-players.md).
- **Test kit:** `s:emit(event, payload, source)` sends an event as another resource would, so you can test your `info.source` check. `msix.interact.*` and the new `msix.npcs.*` are not emulated: stub them with `s:stub("interact.show", fn, "sixm.interact")`.
- **Catalogue:** functions that servers already had but this list did not are in it now: `msix.appearance.*`, `msix.accounts.get`, `msix.sound.*`, `msix.robbery_world.*`, co-owners and sales between players in `msix.property.*`, and a few more.
- **Upgrading:** [From 0.2.44 to 0.2.46](https://github.com/PlaySixM/docs/blob/main/developers/upgrading.md#from-0244-to-0246).

### New in 0.2.43

- **Lua:** `msix.menu.get_policy(session)` and `msix.menu.set_policy(session, policy | nil)` (permissions `sixm.menu.read`, `sixm.menu.manage`): the F8 menu (SixM Menu) for one player, open or closed, extra roles, single features on or off, on top of the server's `gameplay.toml [menu]`. `msix.players.game_wallet(session)` (permission `sixm.players.wallet`): the game's own pocket cash and bank app balance as the player's game reports them, with `[economy] game_wallet` (advisory: never pay out from it). `msix.combat.raise_wanted{session, level, label?}` (permission `sixm.wanted`): a shared wanted level a resource gives, for example a robbery alarm. `msix.combat.claim_cash{session, ms}` (permission `sixm.cash.claim`): for `ms` (at most 60000) the player's game-wallet rises come to resources as `sixm.wallet.rise` with outcome `claimed`, never as NPC loot (a robbery's take).
- **Lua, experimental:** `msix.npcs.sites`, `list`, `set_state`, `spawn` and `remove` (permission `sixm.npcs`): the NPCs of `[[population.sites]]` places (bank staff, guards, soldiers) that every player sees the same. They need `[population] enabled = true` and have not been played in game yet; on a server without it every call raises `population is off`. Guide: [Shared world](https://github.com/PlaySixM/docs/blob/main/developers/shared-world.md).
- **Events:** `sixm.menu.blocked {session, character_id?, feature, method, source}` when a player tries a blocked menu feature; `sixm.wallet.rise {session, character_id, rise, outcome}` for a game-wallet rise the NPC-loot rules did not credit.
- **Pages:** `online.freeroam.pvp_protection {enabled}` (F8 > Online > PvP Protection) and `online.races.list`, `join {race_id}`, `leave`, `route {race_id}` (F8 > Online > Races) in `api/ui.json`.
- **SixM Online exports:** `online.activities` 1.4 escrow (`stake`, `settle_pot`, `settle_split`, `refund`, `forfeit_stake`, for `stake_resources` only) and the `online.homes` ownership exports (`catalogue`, `holdings`, `grant`, `revoke`, `pin`, `route`, `settings`, `room_of`, `enter_from_garage`, for `property_resources` / `furniture_resources` only) are annotated in `lua/sixm_online.lua`.
- **Test kit:** `s:menu{...}` sets the server's `[menu]` table, `s:player{roles = {...}, game_wallet = {...}}` gives a player roles and a game wallet, `s:menu_policy(session)` and `s:menu_set(session, t)` call `msix.menu.*` as the resource would; what `set_policy` sent the game is in `s:messages({kind = "player.menu"})`. `msix.npcs.*`, `msix.combat.raise_wanted` and `msix.combat.claim_cash` are not emulated: stub them with `s:stub("npcs.list", fn, "sixm.npcs")`.
- **Upgrading:** [Upgrading to 0.2.43](https://github.com/PlaySixM/docs/blob/main/developers/upgrading.md) lists the new configuration (`[population]`, `[economy] game_wallet = "sync"` and `game_wallet_cap`, `[menu]`, `[combat] pvp_protection`, `players_takedowns` and `players_push`, `[vitals] max_health`, `[spawn] starter_weapons`, `[weapons]`), grants and the changed race joining.
- **Health:** a character's `health` attribute is bounded by `[vitals] max_health`, 200 in every built-in mode since 0.2.43 (100 before). Read it; don't assume 100.

### New in 0.2.42

- **SixM Online exports:** `online.activities` 1.3.0 has `activity_of(character_id)`, the instance id of the activity a character is in or `nil`; a type resource asks it before offering its own activity (like the other exports it answers `type_resources` only). `lua/sixm_online.lua` annotates it and the other SixM Online exports for the editor.
- **Events to the game:** `online.pool.near {table, name, state, waiting?, auto?}`, `online.pool_door`, `online.race.grid {race_id, slot, x, y, z, heading}`; `online.race.lobby` also carries `start`, `start_aim`, `first`, `description` and `length_m`. The page method `online.pool.decline` declines a pool auto-start.
- **Economy:** NPC loot is an economy grant by the server (actor `server:npc-loot`, reason "cash picked up from an NPC") within `gameplay.toml [combat.loot]` limits. Resources need no change; the character's ledger shows it.
- **Grants:** the modes grant `online.homes` `store` (points recorded with `/home survey` survive a restart).
- **Movement:** a 0.2.42 client the game moves faster than 10 m/s is followed up to `--fast-motion-mps` (default 60 m/s). Positions a resource reads from such a player move smoothly instead of in 30-85 m jumps.

### New in 0.2.41.7

- **Lua:** `msix.vehicles.spawn_driven` takes `bound = false`: the car is not removed when its character stops playing (another player may be driving it); it still goes once it stood empty for `idle_despawn_s`. Older servers ignore the field and bind the car as before.
- **Vehicle catalogue:** `metadata.air = true` on a model streams it as an aircraft (seen within `[vehicles] air_stream_radius_m`, sent every tick it moves) whatever its category; the server package's catalogue sets it on `lazer`. `msix.vehicles.models` returns the metadata as before.
- **Vehicles:** the server no longer refuses a driver's samples for speed, in the open world or in a race or mission. A jump no driving explains (a teleport, a respawn) moves the car there as a relocation instead of being refused; a resource that relied on the old refusals (for example a race that expected a car's long jump to be refused) must check positions itself.
- **Players:** a player whose game puts them more than 30 m from where the server has them (a teleport, an apartment door) is moved there by the server (the client must be 0.2.41.4 or newer; older clients are unchanged).

### New in 0.2.41

- **Lua:** `msix.players.spectate{session, target?}` (permission `sixm.players.spectate`): what one player's game streams follows another player of the same instance at any distance; omit `target` to end it. Returns `{entity}` or `false`.
- **Pages:** the player actions of `online.chat` (F8 > Online > Players > a player) are UI methods: `online.players.waypoint`, `locate`, `teleport`, `spectate`, `spectate_stop` and `block` (`api/ui.json`). `online.players.list` rows carry each player's `session` and `blocked`; the `online.chat` event carries `earlier` for the recent lines a joining player is sent.
- **Grants:** the built-in modes grant more to `online.chat` (`world.read`, `instances.read`, `vehicles.read`, `sixm.players.spectate`, `timers`, `characters.data`), `online.social` (`instances.read`) and `online.homes` (`ui.methods`, `instances.read`, `instances.manage`). A server with its own `[grants]` for them must add these. See [Upgrading to 0.2.41](https://github.com/PlaySixM/docs/blob/main/developers/upgrading.md).
- **Server tools:** `sixm-server --new-resource <id> --ui` also writes `ui/<page>/api.json` and lists the page under `[client] ui` in `resource.toml`, so the page is sent to players as generated.

### New in 0.2.40

- **Server pages in the game.** Pages a resource lists under `[client] ui` now open over the game for every player on the server, and their buttons call the resource's Lua. Every page needs an `api.json` that lists each method it calls with the permission `app.call:<method>`, and its code in a `.js` file: inline `<script>` is blocked (`script-src 'self'`). `sixm-server --check-resources` warns about a missing `api.json` or an inline script. See [manifest.md](manifest.md).
- **Outbound HTTP** (`msix.http`, permission `http.request`): call your own backend over HTTPS from a resource. Requests run off the server tick; the response comes back as the `http.response` event and `msix.http.result(id)`. The server owner lists every reachable URL in `gameplay.toml [http]` and can add secret headers the script never sees. Test offline with `s:http(prefix, handler)`, `s:http_flush()` and `s:http_requests()`. Guide: [Outbound HTTP](https://github.com/PlaySixM/docs/blob/main/developers/http.md).
- **Lua:** `msix.looks.people` and `msix.looks.expect` (permission `sixm.looks`): the character creator's people and the look a session saved. `msix.players.status` also returns `voice` (`on`, `off` or `talking`) on a server with proximity voice.
- **Events:** `sixm.combat.hit` after each accepted hit between players and `sixm.wanted.changed` for the shared wanted level (`gameplay.toml [combat]`); `http.response` for `msix.http`. The player's own game is told who killed them and how long their spawn protection lasts.
- **Activities:** `online.activities` `finish` takes a per-player `cash` and `rp` share (the per-instance caps still apply), a new `start(instance_id)` export sends a lobby with at least `min_players` to its countdown now, and `create` takes `start_when_full = false` for a type's own ready step.
- **Resources:** the `online` mode adds `online.missions` (co-op missions), `online.social` (emotes and name tags), `online.minigolf` and `online.pool`; the creator's look has a body shape, body type, body parts, face shape and outfit. See [SixM Online for resource developers](https://github.com/PlaySixM/docs/blob/main/developers/sixm-online.md).
- **Agent rules:** a rule for pages (a `.js` file and `api.json`) in `AGENTS.md` and the template.

### New in 0.2.39 (never published; these changes ship in 0.2.40)

- **Lua:** the `msix.online` namespace is catalogued: `msix.online.realm()` (no permission), `msix.online.resources()` (`sixm.online.policy`), `msix.online.set_spawn` and `msix.online.clear_spawn` (`sixm.online.spawn`). Functions that take no fields are annotated without an argument (`msix.world.state()`).
- **Template:** `template/` and `tools/new-project.*`, `tools/new-resource.*`; `AGENTS.md` and its Claude Code, Copilot and Cursor pointers.
- **Server:** the `online` mode adds `online.garage` (a personal vehicle) and `online.creator` (the character creator). See the [server modes](https://github.com/PlaySixM/docs/blob/main/developers/server-modes.md).

### New in 0.2.38

- **Lua:** the per-resource key-value store (`msix.store.get`, `set`, `delete`, `incr`, `set_many`, `delete_many`, `keys`; permission `store`), page methods and events for a resource's own pages (`msix.ui.register_method`, `unregister_method`, `call`, `error`, `emit`; permissions `ui.methods` and `ui.events`) and `msix.players.allowed` (permission `sixm.players.permissions`).
- **Test kit:** `lua/sixm_test.lua`, the same harness as `sixm-server --test-resource`, for continuous integration with a plain Lua 5.4.
- **Manifests:** `[dependencies]` with version ranges. See [manifest.md](manifest.md). (`[client] ui`, pages the server sends to players, came after 0.2.38: the 0.2.38 server ignores it.)
- **Server tools:** `sixm-server --new-resource`, `--test-resource` and `--check-resources`, `resource watch on` (hot reload) and `resource info <id>`. Server modes (`mode = "roleplay"`) are described in the [developer guides](https://github.com/PlaySixM/docs/blob/main/developers/server-modes.md).

### New in 0.2.37

- **Lua:** `msix.players.status` (a player's own reported ping and operator role, permission `sixm.players.status`), `msix.ui.send` (an `online.*` UI event to one player, permission `sixm.ui.send`), `msix.world.visible_players` and `msix.vehicles.spawn_driven`.
- **UI:** `online.chat.send`, `online.players`, `online.players.list` and `online.wallet`, and the `online.chat` event with the sender's operator `role` and the `kind` of a server notice or a command reply.
- **Resource commands** in the `online.chat` example: `chat`, `players`, `player-list` and `voice-state`. See the [resources repository](https://github.com/PlaySixM/resources).
- **Operators:** five roles (`owner`, `admin`, `developer`, `moderator`, `viewer`). `operator set` and `operator remove` need `sixm.operators.manage`; `operator list` needs `sixm.operators.read`.

### A first UI page

Serve a resource with a manifest like `examples/status/manifest.json`. A SixM host serves the UI bridge under `/_msix/` on the resource's own origin. Load it with the exported `connect()` function. When run as a plain web page the example displays an unavailable state. The host dependency has its own distribution terms. No native library or browser engine is bundled.

### API maturity

The JSON field `status` describes the evidence for each contract. “Server tested” describes server behavior. Resource APIs, permissions and the bridge remain versioned alpha contracts. No stable ABI is promised. Register a new capability only after verifying its permission, error behavior and lifecycle.

## Licence

Published under the [SixM Community License](LICENSE): free to use, change and share for SixM, not for other platforms. The SixM name and logo are for the official project ([TRADEMARK.md](TRADEMARK.md)); contributions follow [CONTRIBUTING.md](CONTRIBUTING.md) and the [CLA](CLA.md).
