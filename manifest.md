# Resource manifests and permissions

A server resource directory contains a `resource.toml` with a `[resource]` table. Supply `id`, `name`, `version` (`MAJOR.MINOR.PATCH`), an ordered `scripts` array and the permission names the resource uses. The folder name is the id. A `[dependencies]` table names other resources with version ranges (`"acme.core" = "^1.2"`): the server starts dependencies first, stops dependents first, and refuses a missing dependency, an unsuitable version or a cycle. A resource can call the exports of its declared dependencies only. The operator grants capabilities by resource ID in the gameplay configuration (`gameplay.toml [grants]`). A manifest request alone grants no authority: a resource holds the permissions it requested **and** was granted.

```toml
[resource]
id = "acme.shop"
version = "1.0.0"
scripts = ["main.lua"]
config = "config.toml"
permissions = ["commands.register", "store", "ui.methods", "ui.events"]

[dependencies]
"gameplay.characters" = "^2.0"

[client]
ui = ["ui/shop"]          # page folders the server sends to players (up to 4)
```

Offline tests live in `test.lua` next to `resource.toml`, outside the `scripts` list. `sixm-server --test-resource <folder>` runs them, and so does `lua5.4 lua/sixm_test.lua <folder>` from this SDK without a server. `sixm-server --check-resources <folder>` checks manifests, dependencies, Lua syntax and grants.

A UI resource manifest uses JSON. `id` identifies the page, `title` labels the view, `version` identifies the release, `entry` selects a local HTML file, and `permissions` lists requested bridge operations. The minimal example has an empty permission list. Method permissions use `app.call:<method>`; event subscriptions use `app.events:<event>`, and events a server resource sends with `msix.ui.send` use `script.events:<event>`. `api/ui.json` lists the server's own methods and events with their permissions. A page that talks to its own resource requests `app.call:<resource id>.*` and `app.events:<resource id>.*`; the resource serves the methods with `msix.ui.register_method` and sends the events with `msix.ui.emit`. The optional `sixm` object sets `kind` (`panel`, `fullscreen` or `hud`), `width`, `height` and a `hotkey` (F2 to F12). Unsubscribe when a view closes. An allowed UI method must still authorize the acting player on the server: the handler reads the caller from `msix.ui.call()`, never from the page's params.

A page the server sends to players (`[client] ui`) may request only `app.call:<its resource id>.*`, `app.events:<its resource id>.*` and `ui.focus` in its `manifest.json`. Its files are checked by SHA-256. From SixM 0.2.40 players' games show these pages over the game, and two more rules decide whether a page works:

- **`api.json` in the page folder lists every method the page calls**, each with the permission `app.call:<method>` (the method itself, no `*`). The page's UI host lets `msix.request` call only those methods; any other call fails inside the page before it reaches the server. Register the same names with `msix.ui.register_method`.

  ```json
  {"methods": {"acme.shop.buy": {"permission": "app.call:acme.shop.buy"}}}
  ```

- **No inline code.** Pages run under the Content-Security-Policy `script-src 'self'`: a `<script>` without `src` and `onclick="..."`-style attributes never run. Load your code from a `.js` file in the page folder (`<script src="shop.js"></script>`). Inline `<style>` is fine.

A page that breaks either rule is still sent, but it draws and does nothing. The server prints a `content_warning` line at start and `sixm-server --check-resources` lists it as a warning. `sixm-server --new-resource <id> --ui` writes a page that calls one method, with its `api.json` and the `[client] ui` line (0.2.41; in 0.2.40 it wrote neither: add both to send such a page to players).

`api/events.json` covers server events. For example, the UI host can also receive `session.loading` and `session.spawned` if the runtime supplies them. Subscribe only to the events your server and host advertise. The host's network and content security policies remain in effect.

## Operator permissions

Server operators hold one of five roles: `owner`, `admin`, `developer`, `moderator` or `viewer`. Each role is also a server role (`sixm-<role>`), so an operator's in-game command runs with that role's permissions and the usual rank rule applies: nobody kicks or bans someone who holds permissions they lack. `api/operators.json` lists each role's permissions and in-game command groups. A resource reads a player's role with `msix.players.status`; it cannot grant one. From 0.2.38 `msix.players.allowed{session, permission}` (grant `sixm.players.permissions`) checks a permission against the player's roles, including custom roles from `server.toml [[roles]]`.
