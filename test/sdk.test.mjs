import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { connect } from "../ui/index.mjs";
test("the host bridge keeps its original permission enforcement", async () => {
  const bridge = {hosted:true, async request(){throw new Error("permission denied")}, on(){}, info(){}};
  assert.equal(await connect(async () => ({default:bridge})), bridge);
  await assert.rejects(bridge.request("example.read"), /permission denied/);
  await assert.rejects(connect(async () => ({default:{hosted:false}})), /compatible SixM/);
});
test("all exported Lua methods have distinct names and permission gates", async () => {
  const api=JSON.parse(await readFile(new URL("../api/gameplay.json",import.meta.url)));
  assert.ok(api.methods.length > 10);
  assert.equal(new Set(api.methods.map(m=>m.name)).size, api.methods.length);
  assert.ok(api.methods.every(m=>m.permission && m.input && m.status));
});
