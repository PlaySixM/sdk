# Resource manifests and permissions

A server resource directory contains a `resource.toml` with a `[resource]` table. Supply `id`, `name`, `version`, an ordered `scripts` array and the permission names the resource uses. A `[dependencies]` table can name other resources and compatible versions. The operator grants capabilities by resource ID in the gameplay configuration. A manifest request alone grants no authority.

A UI resource manifest uses JSON. `id` identifies the resource origin, `title` labels the view, `version` identifies the release, `entry` selects a local HTML file, and `permissions` lists requested bridge operations. The minimal example has an empty permission list. Method permissions use `app.call:<method>`; event subscriptions use `app.events:<event>`, and events a server resource sends with `msix.ui.send` use `script.events:<event>`. `api/ui.json` lists each one with its permission. Unsubscribe when a view closes. An allowed UI method must still authorize the acting player on the server.

`api/events.json` covers server events. For example, the UI host can also receive `session.loading` and `session.spawned` if the runtime supplies them. Subscribe only to the events your server and host advertise. The host's network and content security policies remain in effect.

## Operator permissions

Server operators hold one of five roles: `owner`, `admin`, `developer`, `moderator` or `viewer`. Each role is also a server role (`sixm-<role>`), so an operator's in-game command runs with that role's permissions and the usual rank rule applies: nobody kicks or bans someone who holds permissions they lack. `api/operators.json` lists each role's permissions and in-game command groups. A resource reads a player's role with `msix.players.status`; it cannot grant one.
