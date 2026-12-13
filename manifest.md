# Resource manifests and permissions

A server resource directory contains a `resource.toml` with a `[resource]` table. Supply `id`, `name`, `version`, an ordered `scripts` array and the permission names the resource uses. A `[dependencies]` table can name other resources and compatible versions. The operator grants capabilities by resource ID in the gameplay configuration. A manifest request alone grants no authority.

A UI resource manifest uses JSON. `id` identifies the resource origin, `title` labels the view, `version` identifies the release, `entry` selects a local HTML file, and `permissions` lists requested bridge operations. The minimal example has an empty permission list. Method permissions use `app.call:<method>`; event subscriptions use `app.events:<event>`. Unsubscribe when a view closes. An allowed UI method must still authorize the acting player on the server.

`api/events.json` covers server events. For example, the UI host can also receive `session.loading` and `session.spawned` if the runtime supplies them. Subscribe only to the events your server and host advertise. The host's network and content security policies remain in effect.
