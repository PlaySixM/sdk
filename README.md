# SixM community SDK

This alpha SDK describes the gameplay resource interface and provides a client for the host-provided UI bridge. It contains the public contract, type hints, a project template and a browser example. It matches SixM 0.2.39, which is being tested; the published release is 0.2.38. A running server or game is optional for development.

New here? The [quickstart](https://github.com/PlaySixM/docs/blob/main/developers/quickstart.md) runs your first resource on a local server in about five minutes.

Run `node --test test/*.test.mjs` with Node.js 20 or newer. The [developer guides](https://github.com/PlaySixM/docs/blob/main/developers/README.md) explain how to write, test and share a resource.

| File | Describes |
|---|---|
| `api/core.json` | The core Lua functions every resource has: events, timers, commands, exports, files, logging, time |
| `api/gameplay.json` | The other Lua functions on the server (`msix.*`): sessions, players, world, vehicles, instances, store, pages, characters, economy, inventory, shops and property, with arguments, result shapes, required permissions and errors |
| `api/namespaces.json` | One entry per `msix.*` namespace: a summary, its guide and an example |
| `api/events.json` | Server session and gameplay events |
| `api/ui.json` | Methods and events available to in-game UI pages: lobby chat, the player list and the HUD wallet |
| `api/operators.json` | Server operator roles, their permissions and the commands that manage them |
| `lua/sixm.lua` | Editor annotations (LuaLS / EmmyLua) for the whole `msix.*` API, generated from `api/*.json` by `tools/generate-lua.mjs` |
| `lua/sixm_test_meta.lua` | Editor annotations for a resource's `test.lua`: `test`, `test.eq` and the fake server `s` |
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

### Coming in 0.2.40

Not released yet. Planned for SixM 0.2.40; not in the catalogue until it ships:

- **Lua:** `msix.looks.people` and `msix.looks.expect` (permission `sixm.looks`): the character creator's people and the look a session saved.
- **Events:** `sixm.combat.hit` after each accepted hit between players and `sixm.wanted.changed` for the shared wanted level; `player.died` names the `killer`, `player.respawned` carries `protected_ms`.
- **Activities:** `online.activities` `finish` takes a per-player `cash` and `rp` share (still capped), a new `start(instance_id)` export, and `create` takes `start_when_full`.
- **Resources:** `online.missions` (co-op missions), `online.social` (emotes and name tags), `online.minigolf`, `online.pool`, and body shape in the creator's look.

### New in 0.2.39

- **Lua:** the `msix.online` namespace is catalogued: `msix.online.realm()` (no permission), `msix.online.resources()` (`sixm.online.policy`), `msix.online.set_spawn` and `msix.online.clear_spawn` (`sixm.online.spawn`). Functions that take no fields are annotated without an argument (`msix.world.state()`).
- **Template:** `template/` and `tools/new-project.*`, `tools/new-resource.*`; `AGENTS.md` and its Claude Code, Copilot and Cursor pointers.
- **Server:** the `online` mode adds `online.garage` (a personal vehicle) and `online.creator` (the character creator). See the [server modes](https://github.com/PlaySixM/docs/blob/main/developers/server-modes.md).

### New in 0.2.38

- **Lua:** the per-resource key-value store (`msix.store.get`, `set`, `delete`, `incr`, `set_many`, `delete_many`, `keys`; permission `store`), page methods and events for a resource's own pages (`msix.ui.register_method`, `unregister_method`, `call`, `error`, `emit`; permissions `ui.methods` and `ui.events`) and `msix.players.allowed` (permission `sixm.players.permissions`).
- **Test kit:** `lua/sixm_test.lua`, the same harness as `sixm-server --test-resource`, for continuous integration with a plain Lua 5.4.
- **Manifests:** `[dependencies]` with version ranges. See [manifest.md](manifest.md). (`[client] ui`, pages the server sends to players, came in 0.2.39: the 0.2.38 server ignores it.)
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
