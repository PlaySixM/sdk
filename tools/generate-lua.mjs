// Generates lua/sixm.lua, the LuaLS / EmmyLua annotations of the msix.* API, from api/core.json,
// api/gameplay.json and api/namespaces.json.
//
//   node tools/generate-lua.mjs           write lua/sixm.lua
//   node tools/generate-lua.mjs --check   exit 1 when lua/sixm.lua is out of date
//
// The test suite runs the check, so a catalogue change without regenerated annotations fails.
import {readFile, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";

const root = new URL("../", import.meta.url);
const load = async name => JSON.parse(await readFile(new URL(`api/${name}`, root), "utf8"));
const DOCS = "https://github.com/PlaySixM/docs/blob/main/";

// Shapes the API returns, shared by several functions.
const CLASSES = `---@class SixMEventInfo
---@field event string The event name
---@field source string "host" for server events, else the id of the resource that emitted it

---@class SixMInvoker
---@field name string The player's name, or "console"
---@field console boolean true when the console (or the management API) ran the command

---@class SixMResourceInfo
---@field id string The id from resource.toml, also the folder name
---@field name string
---@field version string MAJOR.MINOR.PATCH
---@field folder string

---@class SixMPose
---@field x number
---@field y number
---@field z number
---@field heading number
---@field speed_mps number
---@field moving boolean
---@field entity string
---@field world string
---@field generation string
---@field tick string

---@class SixMVisiblePlayer
---@field session string
---@field player string
---@field entity string
---@field visibility_generation string
---@field x number
---@field y number
---@field z number
---@field heading number
---@field speed_mps number

---@class SixMPlayerStatus
---@field ping_ms integer? The round trip the player's own client reports
---@field role ("owner"|"admin"|"developer"|"moderator"|"viewer")? The operator role; absent for players
---@field voice ("on"|"off"|"talking")? Proximity voice as the server's relay sees it; absent without voice chat (0.2.40)

---@class SixMHttpResponse
---@field id integer The request id msix.http.request returned
---@field ok boolean A 2xx status and no code
---@field status integer The HTTP status; 0 when no response arrived
---@field headers table<string, string> Lower-case names
---@field body string
---@field json any The parsed body of a JSON response (up to 256 KiB)
---@field code ("blocked"|"dns"|"connect"|"tls"|"timeout"|"too_large"|"redirect_blocked"|"protocol"|"cancelled")? Set when no usable response came
---@field error string?
---@field url string
---@field redirects integer
---@field duration_ms integer

---@class SixMUiCall
---@field method string
---@field params table Untrusted: check every field
---@field session string From the connection: trusted
---@field account_id string
---@field character_id string? Present when a character is playing
---@field name string
---@field display_name string
---@field ui string? The page id

---@class SixMStoreKeys
---@field keys string[]
---@field next_cursor string? nil on the last page

---@class SixMSession
---@field session string
---@field account_id string
---@field display_name string
---@field state "authenticated"|"active"|"suspended"
---@field character_id string? nil before a character is chosen
---@field connected_at integer
---@field activated_at integer?

---@class SixMCharacter
---@field character_id string
---@field account_id string
---@field name string
---@field state "active"|"retired"
---@field appearance table
---@field metadata table
---@field created_at integer
---@field last_played_at integer?

---@class SixMAccount
---@field account_id string "" for an account never used
---@field owner {kind: string, id: string}
---@field currency string
---@field kind "cash"|"bank"
---@field balance integer Cents

---@class SixMTransfer
---@field transaction_id string
---@field from_balance integer?
---@field to_balance integer?
---@field replayed boolean true when the same request_key was used before: nothing moved

---@class SixMContainer
---@field container_id string
---@field owner {kind: string, id: string}
---@field kind string
---@field slots integer
---@field max_weight integer

---@class SixMItem
---@field item_id string
---@field container_id string
---@field def_id string
---@field quantity integer
---@field slot integer
---@field equipped string?
---@field metadata table

---@class SixMShop
---@field shop_id string
---@field name string
---@field currency string
---@field listings {def_id: string, price: integer, stock: integer}[] stock -1 is unlimited

---@class SixMPurchase
---@field transaction_id string
---@field total integer
---@field balance integer
---@field items SixMItem[]
---@field replayed boolean

---@class SixMGameWallet
---@field cash integer? The game's pocket cash in whole dollars, as the player's game reported it
---@field bank integer? The game's bank app balance in whole dollars
---@field observed_ms integer When the game reported it (Unix ms)
---@field mode string [economy] game_wallet: "read", "mirror" or "sync"
---@field cap integer [economy] game_wallet_cap
---@field mirror table The mirror's state

---@class SixMMenuPolicy
---@field session string
---@field enabled boolean Whether F8 opens for this player
---@field mode "everyone"|"roles"|"off" [menu] mode
---@field features table<string, boolean> teleport, vehicle_spawn, vehicle_tools, god_mode, never_wanted, weapons, noclip, freecam, sandbox, visuals, player_list, spectate, appearance, pvp_protection
---@field roles string[] The roles the player holds for the menu's rules
---@field overridden boolean A resource's set_policy applies

---@class SixMMenuPolicyChange
---@field enabled boolean? Open or close F8 for this player
---@field roles string[]? Roles held for the [menu] rules (1-32 of a-z 0-9 _ -)
---@field features table<string, boolean>? Single features on or off

---@class SixMNpcSite
---@field name string
---@field instance string
---@field x number
---@field y number
---@field z number
---@field radius number
---@field active boolean A player is within its radius: its NPCs exist
---@field npcs integer[] Entity ids of its NPCs

---@class SixMNpc
---@field entity integer The id every player's game knows
---@field site string
---@field model string 16 hex digits
---@field outfit integer
---@field behaviour string stand, guard, wander, scenario
---@field state "normal"|"hands_up"|"cower"|"flee"|"dead"
---@field x number
---@field y number
---@field z number
---@field heading number Degrees, clockwise from +Y
---@field owner string The session whose game runs it ("0": nobody yet)

---@class SixMNearNpc A pedestrian near a player (msix.npcs.near)
---@field entity integer
---@field model string 16 hex digits
---@field x number
---@field y number
---@field z number
---@field distance number Metres

---@class SixMStreetCar The street car a player drives (msix.npcs.street_car)
---@field entity integer
---@field key string The model key
---@field model string
---@field parked boolean It was a parked car, not traffic
---@field x number
---@field y number
---@field z number
---@field heading number
---@field speed number

---@class SixMProperty
---@field property_id string
---@field kind string
---@field name string
---@field currency string
---@field price integer
---@field state "available"|"owned"|"rented"
---@field owners {character_id: string, role: string}[]
---@field tenant string?
---@field paid_until integer?
---@field entry {x: number, y: number, z: number, heading: number, world: string}
---@field exit {x: number, y: number, z: number, heading: number, world: string}
---@field metadata table
`;

// Return types the catalogue describes in words.
const RETURNS = {
  "msix.world.player_pose": "SixMPose?", "msix.world.visible_players": "SixMVisiblePlayer[]?",
  "msix.players.status": "SixMPlayerStatus?", "msix.players.allowed": "boolean", "msix.players.spectate": "{entity: string}|false",
  "msix.http.result": "SixMHttpResponse?", "msix.http.poll": "SixMHttpResponse[]",
  "msix.ui.call": "SixMUiCall", "msix.ui.error": "table", "msix.ui.emit": "integer", "msix.ui.send": "boolean",
  "msix.store.get": "any", "msix.store.keys": "SixMStoreKeys",
  "msix.session.get": "SixMSession", "msix.session.list": "SixMSession[]", "msix.session.character": "string",
  "msix.session.characters": "SixMCharacter[]",
  "msix.characters.get": "SixMCharacter", "msix.characters.create": "SixMCharacter", "msix.characters.list": "SixMCharacter[]",
  "msix.characters.data.get": "any", "msix.characters.outfits.apply": "table",
  "msix.economy.balance": "SixMAccount", "msix.economy.accounts": "SixMAccount[]",
  "msix.inventory.container": "SixMContainer", "msix.property.storage": "SixMContainer",
  "msix.inventory.items": "SixMItem[]", "msix.inventory.add": "SixMItem[]", "msix.inventory.move": "SixMItem[]",
  "msix.inventory.equip": "SixMItem",
  "msix.shops.get": "SixMShop", "msix.shops.purchase": "SixMPurchase",
  "msix.property.get": "SixMProperty", "msix.property.list": "SixMProperty[]", "msix.property.of_character": "SixMProperty[]",
  "msix.vehicles.spawn_driven": "{vehicle_id: string, generation: string}",
  "msix.vehicles.model_key": "string", "msix.vehicles.seat_of": "table?",
  "msix.players.game_wallet": "SixMGameWallet?", "msix.menu.get_policy": "SixMMenuPolicy?", "msix.menu.set_policy": "SixMMenuPolicy",
  "msix.combat.raise_wanted": "boolean", "msix.npcs.sites": "SixMNpcSite[]", "msix.npcs.list": "SixMNpc[]", "msix.npcs.spawn": "integer",
  "msix.npcs.set_state": "boolean", "msix.npcs.remove": "boolean",
  "msix.npcs.near": "SixMNearNpc[]", "msix.npcs.street_car": "SixMStreetCar?", "msix.npcs.take_car": "boolean",
  "msix.sound.play": "integer", "msix.robbery_world.reset": "integer", "msix.appearance.entitlements": "string[]",
  "msix.appearance.preview.get": "table?", "msix.property.expire_rentals": "string[]", "msix.property.instance_id": "string",
};
for (const n of ["transfer", "deposit", "withdraw", "grant", "take"]) RETURNS[`msix.economy.${n}`] = "SixMTransfer";
for (const n of ["purchase", "sell", "rent"]) RETURNS[`msix.property.${n}`] = "SixMTransfer";
// Argument types the catalogue describes in words.
const ARGS = {"msix.ui.emit to": `string|string[]|"all"`, "msix.http.request headers": "table<string, string>",
              "msix.looks.people models": "string[]", "msix.store.set_many entries": "table<string, any>",
              "msix.store.delete_many keys": "string[]", "msix.shops.define listings": "{def_id: string, price: integer, stock: integer?}[]",
              "msix.menu.set_policy policy": "SixMMenuPolicyChange",
              "msix.npcs.set_state state": `"normal"|"hands_up"|"cower"|"flee"|"dead"`,
              "msix.interact.show options": "{id: string, label: string}[]", "msix.interact.show models": "string[]",
              "msix.interact.show vehicle": `boolean|"only"`, "msix.interact.react kind": `"greet"|"nod"|"refuse"|"handover"|"bye"`,
              "msix.sound.play to": `string|string[]|"all"|"near"`, "msix.robbery_world.state site": "integer|string",
              "msix.robbery_world.reset site": "integer|string", "msix.robbery_world.hold site": "integer|string",
              "msix.appearance.preview.begin base": "string|table"};

const strip = d => d.replace(/\s*\([^()]*\)\s*$/, "").trim();
export const optional = d => /^\S+\?/.test(d) || /\?$/.test(strip(d)) || /\(or [^)]*\)/.test(d);
export function luaType(desc, key) {
  if (ARGS[key]) return ARGS[key];
  const d = desc.trim();
  if (/^string \| number \| boolean \| table/.test(d)) return "any";
  if (/^string \| number \| boolean/.test(d)) return "string|number|boolean";
  if (/^(\{|table)/.test(d)) return "table";
  if (/^(array|list) of/.test(d)) return "table";
  if (/^integer/.test(d)) return "integer";
  if (/^number/.test(d)) return "number";
  if (/^boolean/.test(d)) return "boolean";
  return "string";
}
function returnType(m) {
  if (RETURNS[m.name]) return RETURNS[m.name];
  const r = String(m.returns);
  if (/^true\b/.test(r) || /^boolean/.test(r)) return "boolean";
  if (/^integer/.test(r)) return "integer";
  if (/^array of (character id|string)/.test(r)) return "string[]";
  if (/^array of/.test(r)) return "table[]";
  if (/^(string|"0x")/.test(r)) return "string";
  return "table";
}
const line = s => String(s).replace(/\s+/g, " ").trim();
// A field description without its leading type word, which the annotation already states.
const fieldDoc = d => line(d).replace(/^(string|integer|number|boolean|table)\??(?=\s|$)(?!\s*\|)\s*/, "").replace(/^\((.*)\)$/, "$1").replace(/\?$/, "");
const permissionNote = (p, baseline) => p === "none" || p === "" ? "Permission: none." :
  baseline.includes(p) ? `Permission: \`${p}\` (every resource has it).` : `Permission: \`${p}\` (request it in resource.toml; the owner grants it).`;

export async function generate() {
  const core = await load("core.json"), gameplay = await load("gameplay.json"), ns = await load("namespaces.json");
  const out = [];
  out.push("--- SixM Lua API annotations for LuaLS and EmmyLua editors (completion, hover, type checks).",
    "--- Generated by tools/generate-lua.mjs from api/core.json, api/gameplay.json and api/namespaces.json: do not edit.",
    "--- Point your editor's library at this folder (README: \"Editor setup\"). Never list it in a resource's scripts.",
    "---@meta", "", CLASSES);
  // Namespace tables, parents first.
  const namespaces = new Map(ns.namespaces.map(n => [n.name, n]));
  const tables = new Set(["msix"]);
  const all = [...core.functions.map(f => f.name), ...gameplay.methods.map(m => m.name)];
  for (const name of all) {
    const parts = name.split(".");
    for (let k = 2; k < parts.length; k++) tables.add(parts.slice(0, k).join("."));
  }
  for (const t of [...tables].sort((a, b) => a.split(".").length - b.split(".").length || a.localeCompare(b))) {
    const n = namespaces.get(t);
    if (n) out.push(`---${n.title}: ${line(n.summary)}`, `---[Guide](${DOCS}${n.guide})`);
    out.push(`---@class ${t}`);
    if (t === "msix") for (const f of core.fields) out.push(`---@field ${f.name.split(".").pop()} ${f.type} ${line(f.doc)}`);
    out.push(t === "msix" ? "msix = {}" : `${t} = {}`, "");
  }
  // Core functions: positional parameters with Lua types.
  for (const f of core.functions) {
    if (line(f.returns.doc)) out.push(`---${f.returns.type === "nil" ? "" : "Returns: "}${line(f.returns.doc)}`, `---`);
    out.push(`---${permissionNote(f.permission, core.baseline)}`);
    if (f.errors.length) out.push(`---Raises: ${f.errors.map(line).join("; ")}.`);
    for (const p of f.params) out.push(`---@param ${p.name}${p.optional ? "?" : ""} ${p.type} ${line(p.doc)}`);
    if (f.returns.type !== "nil") out.push(`---@return ${f.returns.type}`);
    out.push(`function ${f.name}(${f.params.map(p => p.name).join(", ")}) end`, "");
  }
  // Gameplay functions: one table of named fields (args absent, or "optional table" when the table may be
// left out), or positional arguments where args = "positional".
  for (const m of gameplay.methods) {
    const fields = Object.entries(m.input);
    out.push(`---Returns: ${line(m.returns)}`, `---`, `---${permissionNote(m.permission, core.baseline)}${m.since ? ` Since SixM ${m.since}.` : ""} Status: ${m.status}.`);
    if (m.errors?.length) out.push(`---Raises: ${m.errors.map(line).join("; ")}.`);
    if (m.args === "positional" || fields.length === 0) {  // no fields: called with no argument, msix.world.state()
      for (const [k, d] of fields) out.push(`---@param ${k}${optional(d) ? "?" : ""} ${luaType(d, `${m.name} ${k}`)}${fieldDoc(d) ? " " + fieldDoc(d) : ""}`);
      out.push(`---@return ${returnType(m)}`, `function ${m.name}(${fields.map(([k]) => k).join(", ")}) end`, "");
    } else {
      const cls = "SixMArgs." + m.name.slice(5);
      out.push(`---@param args${m.args === "optional table" ? "?" : ""} ${cls}`, `---@return ${returnType(m)}`, `function ${m.name}(args) end`, "", `---@class ${cls}`);
      for (const [k, d] of fields) out.push(`---@field ${k}${optional(d) ? "?" : ""} ${luaType(d, `${m.name} ${k}`)}${fieldDoc(d) ? " " + fieldDoc(d) : ""}`);
      out.push("");
    }
  }
  return out.join("\n").replace(/\n+$/, "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const text = await generate();
  const target = new URL("lua/sixm.lua", root);
  if (process.argv.includes("--check")) {
    const current = (await readFile(target, "utf8")).replace(/\r\n/g, "\n");
    if (current !== text) { console.error("lua/sixm.lua is out of date: run node tools/generate-lua.mjs"); process.exit(1); }
    console.log("lua/sixm.lua is up to date");
  } else {
    await writeFile(target, text);
    console.log("wrote lua/sixm.lua");
  }
}
