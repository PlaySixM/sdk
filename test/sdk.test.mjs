import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { connect } from "../ui/index.mjs";
import { generate } from "../tools/generate-lua.mjs";
const load = async name => JSON.parse(await readFile(new URL(`../api/${name}`, import.meta.url)));
test("the host bridge keeps its original permission enforcement", async () => {
  const bridge = {hosted:true, async request(){throw new Error("permission denied")}, on(){}, info(){}};
  assert.equal(await connect(async () => ({default:bridge})), bridge);
  await assert.rejects(bridge.request("example.read"), /permission denied/);
  await assert.rejects(connect(async () => ({default:{hosted:false}})), /compatible SixM/);
});
test("all exported Lua methods have distinct names and permission gates", async () => {
  const api = await load("gameplay.json");
  assert.ok(api.methods.length > 10);
  assert.equal(new Set(api.methods.map(m=>m.name)).size, api.methods.length);
  assert.ok(api.methods.every(m=>m.permission && m.input && m.status));
  for (const name of ["msix.players.status", "msix.ui.send", "msix.world.visible_players", "msix.vehicles.spawn_driven"])
    assert.ok(api.methods.some(m=>m.name===name), name);
});
test("0.2.38 store, page and permission methods are catalogued and annotated", async () => {
  const api = await load("gameplay.json");
  const lua = await readFile(new URL("../lua/sixm.lua", import.meta.url), "utf8");
  const expected = {
    "msix.players.allowed": "sixm.players.permissions",
    "msix.store.get": "store", "msix.store.set": "store", "msix.store.delete": "store", "msix.store.incr": "store",
    "msix.store.set_many": "store", "msix.store.delete_many": "store", "msix.store.keys": "store",
    "msix.ui.register_method": "ui.methods", "msix.ui.unregister_method": "ui.methods", "msix.ui.call": "ui.methods",
    "msix.ui.error": "none", "msix.ui.emit": "ui.events",
  };
  for (const [name, permission] of Object.entries(expected)) {
    const m = api.methods.find(m=>m.name===name);
    assert.ok(m, name); assert.equal(m.permission, permission, name); assert.equal(m.since, "0.2.38", name);
    assert.ok(lua.includes(`\nfunction ${name}(`), name);
  }
});
test("0.2.40 HTTP and creator-look methods and events are catalogued and annotated", async () => {
  const api = await load("gameplay.json"), events = await load("events.json"), ns = await load("namespaces.json");
  const lua = await readFile(new URL("../lua/sixm.lua", import.meta.url), "utf8");
  const expected = {
    "msix.http.request": "http.request", "msix.http.result": "http.request", "msix.http.poll": "http.request",
    "msix.http.cancel": "http.request", "msix.http.allowed": "http.request",
    "msix.looks.people": "sixm.looks", "msix.looks.expect": "sixm.looks",
  };
  for (const [name, permission] of Object.entries(expected)) {
    const m = api.methods.find(m=>m.name===name);
    assert.ok(m, name); assert.equal(m.permission, permission, name); assert.equal(m.since, "0.2.40", name);
    assert.ok(lua.includes(`\nfunction ${name}(`), name);
  }
  for (const name of ["http.response", "sixm.combat.hit", "sixm.wanted.changed"])
    assert.ok(events.events.some(e=>e.name===name), name);
  for (const name of ["msix.http", "msix.looks"]) assert.ok(ns.namespaces.some(n=>n.name===name), name);
  const kit = await readFile(new URL("../lua/sixm_test.lua", import.meta.url), "utf8");
  for (const fn of ["function Server:http(", "function Server:http_flush(", "function Server:http_requests("])
    assert.ok(kit.includes(fn), fn);
});
test("0.2.41 spectate and the player actions are catalogued and annotated", async () => {
  const api = await load("gameplay.json"), ui = await load("ui.json");
  const lua = await readFile(new URL("../lua/sixm.lua", import.meta.url), "utf8");
  const m = api.methods.find(m=>m.name==="msix.players.spectate");
  assert.ok(m); assert.equal(m.permission, "sixm.players.spectate"); assert.equal(m.since, "0.2.41");
  assert.ok(lua.includes("\nfunction msix.players.spectate("));
  for (const name of ["online.players.waypoint", "online.players.locate", "online.players.teleport", "online.players.spectate",
                      "online.players.spectate_stop", "online.players.block"])
    assert.ok(ui.methods.some(m=>m.name===name), name);
  const row = ui.methods.find(m=>m.name==="online.players.list").result.properties.players.items.properties;
  assert.ok(row.session && row.blocked);
});
test("0.2.41.7 spawn_driven bound and the catalogue's air metadata are catalogued and annotated", async () => {
  const api = await load("gameplay.json");
  const lua = await readFile(new URL("../lua/sixm.lua", import.meta.url), "utf8");
  const m = api.methods.find(m=>m.name==="msix.vehicles.spawn_driven");
  assert.ok(m && m.input.bound && m.input.bound.startsWith("boolean?"));
  assert.ok(lua.includes("---@field bound? boolean"));
  assert.match(api.methods.find(m=>m.name==="msix.vehicles.models").returns, /metadata\.air = true/);
});
test("0.2.42 SixM Online exports are annotated, activity_of included", async () => {
  const lua = (await readFile(new URL("../lua/sixm_online.lua", import.meta.url), "utf8")).replace(/\r\n/g, "\n");
  assert.ok(lua.startsWith("---@meta\n"), "annotations only: never loaded by a server");
  for (const cls of ["SixMOnline.activities", "SixMOnline.missions", "SixMOnline.pool", "SixMOnline.homes", "SixMOnline.creator"])
    assert.ok(lua.includes(`---@class ${cls}\n`), cls);
  for (const fn of ["register_type", "create", "finish", "start", "complete", "instance", "activity_of", "list"])
    assert.match(lua, new RegExp(`---@field ${fn} fun\\(`), fn);
  assert.match(lua, /---@field activity_of fun\(character_id: string\): string\? 0\.2\.42/);
  assert.ok(!/^\s*(local|function|msix\.)/m.test(lua), "no code, only annotations");
});
test("0.2.43 menu policy, game wallet, wanted level and shared NPCs are catalogued and annotated", async () => {
  const api = await load("gameplay.json"), events = await load("events.json"), ui = await load("ui.json");
  const lua = await readFile(new URL("../lua/sixm.lua", import.meta.url), "utf8");
  const expected = {"msix.players.game_wallet": "sixm.players.wallet", "msix.menu.get_policy": "sixm.menu.read",
                    "msix.menu.set_policy": "sixm.menu.manage", "msix.combat.raise_wanted": "sixm.wanted",
                    "msix.combat.claim_cash": "sixm.cash.claim",
                    "msix.npcs.sites": "sixm.npcs", "msix.npcs.list": "sixm.npcs", "msix.npcs.set_state": "sixm.npcs",
                    "msix.npcs.spawn": "sixm.npcs", "msix.npcs.remove": "sixm.npcs"};
  for (const [name, permission] of Object.entries(expected)) {
    const m = api.methods.find(x=>x.name===name);
    assert.ok(m, name); assert.equal(m.permission, permission, name); assert.equal(m.since, "0.2.43", name);
    assert.ok(lua.includes(`\nfunction ${name}(`), name);
  }
  for (const name of ["msix.npcs.sites", "msix.npcs.list", "msix.npcs.set_state", "msix.npcs.spawn", "msix.npcs.remove"])
    assert.match(api.methods.find(x=>x.name===name).status, /^experimental/, name + " is experimental until played in game");
  assert.ok(lua.includes("\nfunction msix.menu.set_policy(session, policy) end"));
  for (const e of ["sixm.menu.blocked", "sixm.wallet.rise"]) assert.ok(events.events.some(x=>x.name===e), e);
  for (const m of ["online.freeroam.pvp_protection", "online.races.list", "online.races.join", "online.races.leave", "online.races.route"])
    assert.ok(ui.methods.some(x=>x.name===m), m);
  const kit = await readFile(new URL("../lua/sixm_test.lua", import.meta.url), "utf8");
  for (const fn of ["menu", "menu_policy", "menu_set"]) assert.match(kit, new RegExp(`^function Server:${fn}\\(`, "m"), fn);
});
test("0.2.46 prompts, street people and client options are catalogued and annotated", async () => {
  const api = await load("gameplay.json"), events = await load("events.json");
  const lua = await readFile(new URL("../lua/sixm.lua", import.meta.url), "utf8");
  const expected = {"msix.interact.show": "sixm.interact", "msix.interact.hide": "sixm.interact", "msix.interact.supported": "sixm.interact",
                    "msix.interact.react": "sixm.interact", "msix.npcs.near": "sixm.npcs", "msix.npcs.street_car": "sixm.npcs",
                    "msix.npcs.take_car": "sixm.npcs", "msix.players.set_client_options": "sixm.players.client"};
  for (const [name, permission] of Object.entries(expected)) {
    const m = api.methods.find(x=>x.name===name);
    assert.ok(m, name); assert.equal(m.permission, permission, name); assert.equal(m.since, "0.2.46", name);
    assert.ok(lua.includes(`\nfunction ${name}(`), name);
  }
  assert.ok(lua.includes("\nfunction msix.players.set_client_options(session, options) end"));
  assert.ok(events.events.some(e=>e.name==="interact.used"));
  const kit = await readFile(new URL("../lua/sixm_test.lua", import.meta.url), "utf8");
  assert.ok(kit.includes("function Server:emit(event, payload, source)"));
});
test("0.2.47 powers and the hoverbike are catalogued and annotated", async () => {
  const api = await load("gameplay.json"), events = await load("events.json");
  const lua = await readFile(new URL("../lua/sixm.lua", import.meta.url), "utf8");
  for (const [space, names] of Object.entries({powers: ["grant", "revoke", "get", "supported", "enabled"], hoverbike: ["enabled", "spawn", "status", "refill"]}))
    for (const n of names) {
      const m = api.methods.find(x=>x.name===`msix.${space}.${n}`);
      assert.ok(m, `${space}.${n}`); assert.equal(m.permission, `sixm.${space}`); assert.equal(m.since, "0.2.47");
      assert.ok(lua.includes(`\nfunction msix.${space}.${n}(`), `${space}.${n}`);
    }
  for (const e of ["powers.changed", "powers.hit", "hoverbike.fired", "hoverbike.hit"]) assert.ok(events.events.some(x=>x.name===e), e);
  const kit = await readFile(new URL("../lua/sixm_test.lua", import.meta.url), "utf8");
  assert.ok(kit.includes("function Server:cut(name, nth)"));
});
test("the offline test kit ships with the SDK and runs outside the server", async () => {
  const kit = await readFile(new URL("../lua/sixm_test.lua", import.meta.url), "utf8");
  assert.match(kit, /lua5\.4 sixm_test\.lua/);
  for (const fn of ["stub", "player", "command", "advance", "messages", "store_get", "ui"])
    assert.ok(kit.includes(fn), fn);
});
test("UI methods and events name their bridge permission", async () => {
  const ui = await load("ui.json");
  const names = [...ui.methods, ...ui.events].map(m=>m.name);
  assert.equal(new Set(names).size, names.length);
  assert.ok(ui.methods.every(m=>m.permission===`app.call:${m.name}` && m.params && m.result && m.status));
  assert.ok(ui.events.every(e=>e.permission===`script.events:${e.name}` && e.schema && e.status));
  for (const name of ["online.chat.send", "online.players", "online.players.list", "online.wallet", "online.chat"])
    assert.ok(names.includes(name), name);
});
test("operator roles inherit from a defined role and each in-game command has one role group", async () => {
  const ops = await load("operators.json");
  const roles = new Map(ops.roles.map(r=>[r.name, r]));
  assert.deepEqual([...roles.keys()].sort(), ["admin", "developer", "moderator", "owner", "viewer"]);
  for (const r of ops.roles) assert.ok(r.inherits === null || roles.has(r.inherits), r.name);
  const all = Object.values(ops.in_game_commands).flat();
  assert.equal(new Set(all).size, all.length);
  assert.ok(ops.commands.every(c=>c.permission.startsWith("sixm.operators.")));
});
test("lua/sixm.lua is generated from the current catalogue", async () => {
  const lua = (await readFile(new URL("../lua/sixm.lua", import.meta.url), "utf8")).replace(/\r\n/g, "\n");
  assert.equal(lua, await generate(), "run node tools/generate-lua.mjs");
});
test("every catalogued function is annotated and belongs to a documented namespace", async () => {
  const core = await load("core.json"), gameplay = await load("gameplay.json"), ns = await load("namespaces.json");
  const lua = await readFile(new URL("../lua/sixm.lua", import.meta.url), "utf8");
  const names = [...core.functions.map(f=>f.name), ...gameplay.methods.map(m=>m.name)];
  assert.equal(new Set(names).size, names.length, "a function is catalogued twice");
  const spaces = new Map(ns.namespaces.map(n=>[n.name, n]));
  for (const name of names) {
    assert.ok(lua.includes(`\nfunction ${name}(`), name);
    const parts = name.split(".");
    const space = parts.length === 2 ? "msix" : parts.slice(0, 2).join(".");
    assert.ok(spaces.has(space), `${name}: no namespace ${space} in namespaces.json`);
  }
  for (const n of ns.namespaces) {
    assert.ok(n.title && n.summary && n.example.includes("msix"), n.name);
    assert.match(n.guide, /^(developers|cookbook|hosting)\/[A-Za-z0-9-]+\.md$/, n.name);
  }
  for (const f of core.fields) assert.match(lua, new RegExp(`---@field ${f.name.split(".").pop()} `), f.name);
});
test("the core catalogue states each function's permission, parameters and errors", async () => {
  const core = await load("core.json");
  for (const f of core.functions) {
    assert.ok(f.permission === "none" || core.baseline.includes(f.permission) || f.permission === "commands.register", f.name);
    assert.ok(Array.isArray(f.params) && f.params.every(p=>p.name && p.type), f.name);
    assert.ok(f.returns && f.returns.type && Array.isArray(f.errors) && f.status, f.name);
  }
  for (const name of ["msix.on", "msix.emit", "msix.timer.every", "msix.commands.register", "msix.exports.define", "msix.resources.call", "msix.time.now_ms"])
    assert.ok(core.functions.some(f=>f.name===name), name);
});
test("gameplay services, sessions and positional functions are catalogued with their errors", async () => {
  const api = await load("gameplay.json");
  const get = name => api.methods.find(m=>m.name===name);
  for (const [name, permission] of Object.entries({
    "msix.session.character": "sessions.read", "msix.players.notify": "players.notify", "msix.characters.data.set": "characters.data",
    "msix.economy.transfer": "economy.transfer", "msix.economy.grant": "economy.admin", "msix.inventory.add": "inventory.admin",
    "msix.shops.purchase": "shops.buy", "msix.property.purchase": "property.manage"})) {
    assert.equal(get(name)?.permission, permission, name);
    assert.ok(get(name).errors.length > 0, name);
  }
  assert.ok(get("msix.economy.transfer").errors.some(e=>e.startsWith("insufficient-funds")));
  for (const m of api.methods) if (m.errors !== undefined) assert.ok(m.errors.every(e=>typeof e === "string"), m.name);
  for (const name of ["msix.store.get", "msix.store.set", "msix.ui.error", "msix.ui.call"]) assert.equal(get(name).args, "positional", name);
  assert.equal(get("msix.ui.register_method").args, undefined, "register_method takes a table");
  assert.equal(get("msix.store.keys").args, "optional table", "store.keys takes an optional table");
  for (const m of api.methods) assert.ok([undefined, "positional", "optional table"].includes(m.args), m.name);
});
test("the test kit annotations cover every public method of the fake server", async () => {
  const kit = await readFile(new URL("../lua/sixm_test.lua", import.meta.url), "utf8");
  const meta = await readFile(new URL("../lua/sixm_test_meta.lua", import.meta.url), "utf8");
  const methods = [...kit.matchAll(/^function Server:([a-z]\w*)\(/gm)].map(m=>m[1]);
  assert.ok(methods.length >= 15);
  for (const m of methods) assert.ok(meta.includes(`function Server:${m}(`), m);
  for (const fn of ["eq", "ok", "fails"]) assert.ok(meta.includes(`function test.${fn}(`), fn);
  const luarc = JSON.parse(await readFile(new URL("../editor/.luarc.json", import.meta.url), "utf8"));
  assert.equal(luarc["runtime.version"], "Lua 5.4");
  assert.ok(luarc["workspace.library"].some(p=>p.endsWith("sdk/lua")));
});
test("SixM Online functions are catalogued with their permissions and annotated", async () => {
  const api = await load("gameplay.json");
  const lua = await readFile(new URL("../lua/sixm.lua", import.meta.url), "utf8");
  const expected = {"msix.online.realm": "none", "msix.online.resources": "sixm.online.policy",
                    "msix.online.set_spawn": "sixm.online.spawn", "msix.online.clear_spawn": "sixm.online.spawn"};
  for (const [name, permission] of Object.entries(expected)) {
    assert.equal(api.methods.find(m=>m.name===name)?.permission, permission, name);
    assert.ok(lua.includes(`\nfunction ${name}(`), name);
  }
  assert.ok(lua.includes("\nfunction msix.online.realm() end"), "a function without fields takes no argument");
});
test("the project template has its resource, agent rules and editor settings", async () => {
  const read = p => readFile(new URL(`../template/${p}`, import.meta.url), "utf8");
  for (const f of ["resource.toml", "config.toml", "main.lua", "test.lua"]) assert.ok((await read(`resources/acme.hello/${f}`)).length > 0, f);
  const rules = text => text.slice(text.indexOf("## Rules"));
  const sdkRules = rules(await readFile(new URL("../AGENTS.md", import.meta.url), "utf8"));
  assert.equal(rules(await read("AGENTS.md")).replace(/\r\n/g, "\n"), sdkRules.replace(/\r\n/g, "\n"), "AGENTS.md rules match template/AGENTS.md");
  for (const f of ["CLAUDE.md", ".github/copilot-instructions.md", ".cursor/rules/sixm.mdc"]) assert.match(await read(f), /AGENTS\.md/, f);
  assert.deepEqual(JSON.parse(await read(".luarc.json"))["workspace.library"], ["../sdk/lua"]);
  const manifest = await read("resources/acme.hello/resource.toml");
  assert.match(manifest, /^id = "acme\.hello"/m);
  assert.ok(!/^scripts = \[[^\]]*test\.lua/m.test(manifest), "test.lua is never a script");
});
