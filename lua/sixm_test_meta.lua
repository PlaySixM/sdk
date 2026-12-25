--- Editor annotations for a resource's test.lua (the offline test kit, lua/sixm_test.lua).
--- Hand-written to match sixm_test.lua. Never list it in a resource's scripts.
---@meta

---A fresh fake server for one test case. Set it up (stub, dependency, config, deny) before the
---resource starts; the first command, event, timer or page call starts it.
---@class SixMTestServer
---@field logs {level: string, text: string}[] Lines the resource logged
---@field errors {context: string, error: string, expected: boolean?}[] Script errors
---@field emitted {name: string, payload: any}[] Events the resource emitted
local Server = {}

---Stands in for a server function the fake does not provide, such as "world.player_pose".
---@param name string The function's name without "msix.": "session.character"
---@param fn function Receives the same arguments as the real function
---@param permission? string The permission the real function needs
---@return SixMTestServer
function Server:stub(name, fn, permission) end

---Provides a declared dependency and its exports.
---@param id string
---@param spec {exports: table<string, function>}
---@return SixMTestServer
function Server:dependency(id, spec) end

---Overrides keys of the resource's config.toml.
---@param overrides table
---@return SixMTestServer
function Server:config(overrides) end

---A backend for msix.http: requests whose URL starts with `prefix` go to `handler(request)`.
---URLs without a route are refused with "not_allowed:", like a server owner's allow list.
---Responses arrive (as the http.response event) on the next s:advance() or s:http_flush().
---@param prefix string "https://api.example.com/v1/"
---@param handler fun(request: {id: integer, url: string, method: string, headers: table, body: string?, json: any}): {status: integer?, body: string?, json: any, headers: table?, code: string?, error: string?}
---@return SixMTestServer
function Server:http(prefix, handler) end

---Delivers the msix.http responses that are waiting (s:advance does it too).
function Server:http_flush() end

---The msix.http requests the resource made, in order.
---@return {id: integer, url: string, method: string, headers: table, body: string?, json: any}[]
function Server:http_requests() end

---Models a server that did not grant this permission.
---@param permission string
---@return SixMTestServer
function Server:deny(permission) end

---A player who is online. `roles` are the server roles they hold (for msix.menu.*, 0.2.43); `game_wallet` is what
---msix.players.game_wallet returns for them (0.2.43).
---@param p {session: string, name: string?, character_id: string?, account_id: string?, display_name: string?, roles: string[]?, game_wallet: table?}
---@return SixMTestServer
function Server:player(p) end

---The player leaves (their session is gone, with any msix.menu.set_policy word on them).
---@param session string
function Server:leave(session) end

---The server's [menu] table of gameplay.toml, for msix.menu.* (0.2.43):
---`s:menu{mode = "roles", roles = {"admin"}, features = {god_mode = {"admin"}, noclip = false}}`.
---@param cfg {mode: "everyone"|"roles"|"off"?, roles: string[]?, features: table<string, boolean|string|string[]>?}
---@return SixMTestServer
function Server:menu(cfg) end

---msix.menu.get_policy(session) as the resource sees it (0.2.43).
---@param session string
---@return SixMMenuPolicy?
function Server:menu_policy(session) end

---msix.menu.set_policy(session, t) as the resource would call it; raises its errors (0.2.43). What it sent the player's
---game is in `s:messages({kind = "player.menu"})`.
---@param session string
---@param t SixMMenuPolicyChange?
---@return SixMMenuPolicy
function Server:menu_set(session, t) end

---Starts the resource now (it also starts on the first command, event or page call).
---@return SixMTestServer
function Server:start() end

---Runs a command and returns its reply. A failing command fails the test.
---@param name string
---@param args? string[] For a player command, the session first: {"s1", "arg"}
---@param invoker? SixMInvoker Default: the console
---@return any
function Server:command(name, args, invoker) end

---Runs a command and returns ok, reply_or_error.
---@param name string
---@param args? string[]
---@param invoker? SixMInvoker
---@return boolean ok
---@return any reply_or_error
function Server:try_command(name, args, invoker) end

---A server event, delivered with everything the resource emits in response. Any name, session.* included.
---@param event string
---@param payload? table
---@param source? string Another resource's id: the event then comes from it (info.source), as its msix.emit would send it (0.2.46)
function Server:emit(event, payload, source) end

---Moves the clock forward; due timers fire in order.
---@param ms integer
function Server:advance(ms) end

---The time limit, at a place you choose: the nth call from now on of a function ("economy.grant") or of another resource's
---export ("online.activities.finish") does its work, then the script's call ends there. pcall does not stop it. (0.2.47)
---@param name string
---@param nth? integer Default: 1, the next one
---@return SixMTestServer
function Server:cut(name, nth) end

---Calls a page method as that player's page.
---@param method string
---@param params? table
---@param session string A player added with s:player
---@return {ok: boolean, result: any, code: string?, message: string?}
function Server:ui(method, params, session) end

---Calls one of the resource's exports as a dependent resource would.
---@param name string
---@return any
function Server:export(name, ...) end

---Messages sent to players (ui.emit, ui.send, notify), filtered by any of their fields.
---@param filter? {name: string?, to: any, kind: string?}
---@return {kind: string, to: any, name: string?, data: any}[]
function Server:messages(filter) end

---Forgets the messages sent so far.
function Server:clear_messages() end

---A value in the resource's store.
---@param key string
---@return any
function Server:store_get(key) end

---Puts a value in the resource's store.
---@param key string
---@param value any
function Server:store_set(key, value) end

---From here on, script errors in events, timers and page methods do not fail the test.
function Server:expect_errors() end

---@class SixMTest
---@field config table The resource's config.toml
---@field manifest table The resource's resource.toml
---@overload fun(name: string, fn: fun(s: SixMTestServer))
test = {}

---Fails unless the values are equal (tables compared deeply).
---@param actual any
---@param expected any
---@param message? string
function test.eq(actual, expected, message) end

---Fails unless the value is true (anything but false and nil).
---@param value any
---@param message? string
---@return any
function test.ok(value, message) end

---Fails unless fn raises an error containing text.
---@param fn function
---@param text? string
---@param message? string
---@return string error
function test.fails(fn, text, message) end
