# AGENTS.md

This project holds SixM server resources: Lua 5.4 scripts that run on a SixM game server, the way
FiveM resources do, but **server side only**. Coding agents (Claude Code, Cursor, Copilot, Codex)
read this file before they work. Humans can read it too.

## Sources of truth

- **The API:** `../sdk/lua/sixm.lua` (every `msix.*` function with its arguments, permission and
  errors) and `../sdk/api/*.json`. Online: https://raw.githubusercontent.com/PlaySixM/docs/main/llms-full.txt
- **The guides:** https://github.com/PlaySixM/docs (scripting manual, reference, cookbook).
- **Working examples with tests:** https://github.com/PlaySixM/resources
- If a function, field, event or permission is not in those files, **it does not exist**. Do not
  invent one. Say what is missing and ask.

## Layout

```text
resources/<id>/          one folder per resource; the folder name is the id
  resource.toml          id, version, scripts, permissions, dependencies
  config.toml            settings, read as msix.config (the owner overrides them in gameplay.toml)
  main.lua               the server script (more files: list them in scripts, they run in order)
  test.lua               offline tests; never listed in scripts
```

A resource id is lower case, dot-separated, and starts with the author's name: `acme.taxi`.

## Commands

```sh
sixm-server --test-resource resources/<id>              # run one resource's tests
lua5.4 ../sdk/lua/sixm_test.lua resources/<id>          # the same without a server package
sixm-server --check-resources resources                 # manifests, dependencies, Lua syntax, grants
```

On Windows the server program is `sixm-server.exe` in the SixM launcher's install folder or the
server package's `bin\`. Run the tests after every change. Work is done only when they pass.

## Rules

### The server decides

1. Everything runs on the server. There are no client scripts, no game natives and no `Wait()`.
   Players act through commands and page methods; the server tells the game what happened.
2. **Identity comes from the connection, never from input.** A player command gets the caller's
   own session as `args[1]` (the server inserts it). A page method reads its caller from
   `msix.ui.call()` (`session`, `character_id`, `name`). Map a session to its character with
   `msix.session.character{session = s}`. Never act on a session, character id, account id or
   player name that a player typed or a page sent.
3. **Do not trust client values.** Check the type, length and range of every argument and page
   param (`math.tointeger`, `tonumber`, `#s <= n`, allow lists for models, items and options).
   Positions come from `msix.world.player_pose`, never from the player. Prices, rewards, damage and
   limits come from `config.toml` or server tables, never from the request.
4. Limit how often a player can do something that writes data or moves value: a cooldown per
   character (`msix.time.now_ms`) or `msix.store.incr` with `ttl_s`.

### Permissions

5. Permissions are default-deny. Put only what the code calls in `resource.toml` `permissions`.
   The server owner grants them in `gameplay.toml [grants]`; a call without its grant fails with
   `<function> requires permission '<name>'`. Every function's permission is in `sixm.lua`.
6. Update the resource's grant and `[player_commands] allowed` lines (comment in `resource.toml`
   and its README) when you add a permission or a player command.

### Money and items

7. Amounts are whole numbers in the currency's smallest unit (cents). Never use floats for money.
8. Move money and items only through the services: `msix.economy.*`, `msix.shops.purchase`,
   `msix.inventory.*`. Never keep balances in the store or in tables.
9. Every call that moves value gets a `request_key` that is unique for that operation and names
   the character: `"acme.taxi:fare:" .. character_id .. ":" .. ride_id`. Reuse the same key when
   you retry the same operation; the service then applies it once.
10. **SixM Online servers (`mode = "online"`): do not pay players yourself.** Rewards go through
    `online.activities`: declare `"online.activities" = "^1.0"` under `[dependencies]`, register an
    activity type, create instances with their `rewards`, and report each finish with
    `msix.resources.call("online.activities", "finish", instance_id, character_id, {time_ms = t})`.
    It pays once per instance and character from its reward ledger (cash through
    `msix.economy.grant`, RP through `online.progression`). The owner lists your resource in
    `[resource_config."online.activities"] type_resources`. An official realm refuses to start when
    any other resource holds `economy.admin` or `economy.transfer`. Details: the docs page
    [SixM Online for resource developers](https://github.com/PlaySixM/docs/blob/main/developers/sixm-online.md).

### Angles

11. Headings in the Lua API, in `online.*` events and in configuration are **degrees**, clockwise
    from +Y (`pose.heading`, spawn points, `msix.online.set_spawn`). Do not convert them in Lua.
    In the current game build the game's own natives (`SET_ENTITY_HEADING`, `GET_ENTITY_HEADING`,
    `SET_CAM_PARAMS` rotation) take **radians**; SixM's game module converts at the native call.
    Only code that calls those natives directly converts, and only there.

### Events, timers, errors

12. Events you emit start with your resource id: `msix.emit("acme.taxi.ride_started", data)`.
    Names starting with `session.`, `resource.`, `player.`, `server.`, `host.` or `gameplay.` come
    only from the server. When you listen to another resource's events, check `info.source`.
13. No busy loops. Use `msix.timer.every` / `after` and cancel timers you no longer need. Each call
    has 5,000,000 instructions and 250 ms; each resource has 16 MiB.
14. Refuse with an error whose message starts with a code: `error("not-found: no such ride", 0)`.
    Page methods return `msix.ui.error("code", "message")` instead.
15. The sandbox has no `io`, `debug`, `package`, `dofile` or `loadfile`; `os` has only `time`,
    `clock`, `date` and `difftime`. `require("lib.util")` loads `lib/util.lua` from the resource's
    own folder, nothing else.

### Pages

16. A page (`[client] ui`) loads its code from a `.js` file (inline `<script>` and `on...=`
    attributes never run: `script-src 'self'`) and lists every method it calls in the page folder's
    `api.json` with the permission `app.call:<method>`. `sixm-server --check-resources` warns about
    both.

### Tests

17. Every change comes with tests in `test.lua`: the normal case, each refusal (no character,
    bad input, `s:deny(permission)`), time (`s:advance(ms)` for timers and cooldowns) and money
    moving once (request keys differ, a retry pays nothing).
18. Stub gameplay services with `s:stub(name, fn, permission)` and make stubs raise the real error
    codes (`error("insufficient-funds: ...", 0)`).

### Never

- Copy `sixm.lua` into a resource or list it in `scripts`: the server provides `msix`.
- Copy names, art, text or files from commercial games.
- Try to get around the sandbox, permissions or rate limits.
- Put secrets, tokens or server addresses in a resource.

## Before you finish

- `--test-resource` passes for every resource you changed.
- `--check-resources resources` reports 0 errors.
- `permissions` lists only what the code calls; the grant comment matches it.
- Every `msix.*` call you wrote exists in `sixm.lua`.
