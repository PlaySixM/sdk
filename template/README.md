# My SixM resources

SixM server resources, made from the [SixM SDK](https://github.com/PlaySixM/sdk) template.

```text
resources/acme.hello/   a resource: resource.toml, config.toml, main.lua, test.lua
AGENTS.md               rules for coding agents (CLAUDE.md, Copilot and Cursor files point to it)
.luarc.json             VS Code (Lua extension by sumneko): completion and checks for msix.*
.github/workflows/      runs every test.lua on push
```

The SDK must be next to this folder (`../sdk`) for the editor and the offline tests.

## Test

```sh
sixm-server --test-resource resources/acme.hello        # with a SixM server package
lua5.4 ../sdk/lua/sixm_test.lua resources/acme.hello    # with plain Lua 5.4
```

## Run on a local server

Copy `resources/acme.hello` into your server data's `resources/` folder, add its grant and player
command to `gameplay.toml` (they are in a comment in its `resource.toml`), then in the server
console: `resource refresh`, `resource ensure acme.hello`, `resource watch on`. The
[quickstart](https://github.com/PlaySixM/docs/blob/main/developers/quickstart.md) sets up a local
server with test logins in about five minutes.

## Add a resource

```sh
../sdk/tools/new-resource.sh acme.taxi             # Linux, macOS, Git Bash
..\sdk\tools\new-resource.ps1 -Id acme.taxi        # Windows PowerShell
```
