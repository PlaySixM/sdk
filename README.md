# SixM community SDK

This alpha SDK describes the gameplay resource interface and provides a client for the host-provided UI bridge. It contains the public contract, type hints and a browser example. It matches SixM 0.2.37. A running server or game is optional for development.

Run `node --test test/*.test.mjs` with Node.js 20 or newer.

| File | Describes |
|---|---|
| `api/gameplay.json` | Lua functions on the server (`msix.*`): arguments, result shapes and required permissions |
| `api/events.json` | Server session and gameplay events |
| `api/ui.json` | Methods and events available to in-game UI pages: lobby chat, the player list and the HUD wallet |
| `api/operators.json` | Server operator roles, their permissions and the commands that manage them |
| `lua/sixm.lua` | Editor annotations for the Lua API |
| `lua/sixm_test.lua` | The offline test harness for resources (SixM 0.2.38): `lua5.4 lua/sixm_test.lua <resource folder>` runs its `test.lua` |
| `ui/` | `connect()` for the UI bridge, with type hints |

A Lua resource runs in the server's embedded Lua environment. The server operator must grant its requested permissions. Server-authoritative vehicle records and seat leases have automated integration coverage. In-game vehicle creation, animation, passenger presentation and custom asset registration remain experimental or unavailable on some hosts.

### New in 0.2.38

- **Developer tools in the server:** `sixm-server --new-resource <id> [--ui]` creates a resource with tests (and a page), `--test-resource <folder>` runs its `test.lua`, `--check-resources <folder>` checks manifests, dependencies, Lua syntax and grants. Console: `resource info <id>` and `resource watch on` (hot reload).
- **Test harness:** `lua/sixm_test.lua`, the same file the server runs. Each test case gets a fresh fake server with a clock, players, the store, page calls and captured messages. See the [API reference](https://github.com/PlaySixM/docs/blob/main/developers/api-reference.md#testing).
- **Lua:** `msix.store.*` (a key-value store per resource, permission `store`), `msix.ui.register_method`, `msix.ui.call`, `msix.ui.error` and `msix.ui.emit` (pages that call your resource and receive its events, permissions `ui.methods` and `ui.events`), `msix.players.allowed` (a player's server permissions, permission `sixm.players.permissions`).
- **Player commands from the chat:** a command listed in `[player_commands] allowed` runs when a player types `/name`.
- Guides: [developers](https://github.com/PlaySixM/docs/blob/main/developers/README.md) in the docs repository.

### New in 0.2.37

- **Lua:** `msix.players.status` (a player's own reported ping and operator role, permission `sixm.players.status`), `msix.ui.send` (an `online.*` UI event to one player, permission `sixm.ui.send`), `msix.world.visible_players` and `msix.vehicles.spawn_driven`.
- **UI:** `online.chat.send`, `online.players`, `online.players.list` and `online.wallet`, and the `online.chat` event with the sender's operator `role` and the `kind` of a server notice or a command reply.
- **Resource commands** in the `online.chat` example: `chat`, `players`, `player-list` and `voice-state`. See the [resources repository](https://github.com/PlaySixM/resources).
- **Operators:** five roles (`owner`, `admin`, `developer`, `moderator`, `viewer`). `operator set` and `operator remove` need `sixm.operators.manage`; `operator list` needs `sixm.operators.read`.

### A first UI page

Serve a resource with a manifest like `examples/status/manifest.json`. A SixM host serves the UI bridge under `/_msix/` on the resource's own origin. Load it with the exported `connect()` function. When run as a plain web page the example displays an unavailable state. The host dependency has its own distribution terms. No native library or browser engine is bundled.

### API maturity

The JSON field `status` describes the evidence for each contract. “Server tested” describes server behavior. Resource APIs, permissions and the bridge remain versioned alpha contracts. No stable ABI is promised. Register a new capability only after verifying its permission, error behavior and lifecycle.
