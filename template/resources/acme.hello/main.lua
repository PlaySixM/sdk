-- acme.hello: greets a player by character name and counts their visits.
-- API: the SDK's lua/sixm.lua (hover any msix.* call in VS Code) or https://github.com/PlaySixM/docs
--   tests:      sixm-server --test-resource resources/acme.hello   (or: lua5.4 <sdk>/lua/sixm_test.lua resources/acme.hello)
--   hot reload: resource watch on (server console), then save a file

local cfg = msix.config or {}
local greeting = type(cfg.greeting) == "string" and cfg.greeting:sub(1, 40) or "Hello"
local cooldown_ms = math.max(0, math.min(60, tonumber(cfg.cooldown_s) or 2)) * 1000

-- The caller's character. A player command gets the caller's own session as args[1]: never take a
-- session, character id or name the player typed as the one who acts.
local function character_of(session)
  local ok, id = pcall(msix.session.character, {session = session})
  if not ok or not id then error("no-character: choose a character first", 0) end
  return id
end

local last_use = {}   -- character id -> time of the last use (msix.time.now_ms)

-- /acme-hello: players run it once gameplay.toml lists "acme-hello" in [player_commands] allowed.
-- From the console: script acme-hello <session>.
msix.commands.register("acme-hello", "acme-hello: greets you and counts your visits", function(args, invoker)
  local id = character_of(args[1])
  local now = msix.time.now_ms()
  if last_use[id] and now - last_use[id] < cooldown_ms then
    error("too-fast: wait a moment", 0)
  end
  last_use[id] = now
  local visits = msix.store.incr("visits:" .. id)   -- kept across restarts, one counter per character
  return string.format("%s, %s! Visit %d.", greeting, invoker.name or "friend", visits)
end)

-- Other resources call this when they list acme.hello under [dependencies]:
--   msix.resources.call("acme.hello", "visits", character_id)
msix.exports.define("visits", function(character_id)
  if type(character_id) ~= "string" then error("invalid: character_id must be a string", 0) end
  return msix.store.get("visits:" .. character_id) or 0
end)

msix.on("session.character_deactivated", function(e)
  if e.character_id then last_use[e.character_id] = nil end
end)
