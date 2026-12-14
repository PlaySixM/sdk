import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { connect } from "../ui/index.mjs";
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
test("the Lua test harness is plain ASCII and offers test() with its assertions", async () => {
  const text = await readFile(new URL("../lua/sixm_test.lua", import.meta.url), "utf8");
  assert.ok(/^[\x09\x0a\x0d\x20-\x7e]*$/.test(text), "ASCII only: the server compiles this file in");
  for (const name of ["function test.eq", "function test.ok", "function test.fails", "function Server:ui", "function Server:advance"])
    assert.ok(text.includes(name), name);
});
test("0.2.38 Lua functions name their permissions", async () => {
  const api = await load("gameplay.json");
  for (const [name, permission] of [["msix.players.allowed", "sixm.players.permissions"], ["msix.store.incr", "store"],
                                    ["msix.ui.register_method", "ui.methods"], ["msix.ui.emit", "ui.events"]])
    assert.equal(api.methods.find(m => m.name === name)?.permission, permission, name);
});
