-- Tests of acme.hello. Each test gets a fresh fake server `s` and a fresh copy of the resource.
--   sixm-server --test-resource resources/acme.hello
--   lua5.4 <sdk>/lua/sixm_test.lua resources/acme.hello

-- One player, Ada, in session s1 with character c1. Session s2 has no character yet.
local function world(s)
  s:player({session = "s1", name = "Ada", character_id = "c1"})
  s:stub("session.character", function(q)
    if q.session == "s1" then return "c1" end
    error("no-character: still choosing", 0)
  end, "sessions.read")
end

local ada = {name = "Ada", console = false}

test("greets the caller and counts visits per character", function(s)
  world(s)
  test.eq(s:command("acme-hello", {"s1"}, ada), "Hello, Ada! Visit 1.")
  s:advance(2000)
  test.eq(s:command("acme-hello", {"s1"}, ada), "Hello, Ada! Visit 2.")
  test.eq(s:store_get("visits:c1"), 2)
  test.eq(s:export("visits", "c1"), 2)
end)

test("a player without a character is refused", function(s)
  world(s)
  local ok, err = s:try_command("acme-hello", {"s2"}, {name = "Bo", console = false})
  test.ok(not ok)
  test.ok(tostring(err):find("no-character", 1, true), err)
end)

test("a second use within the cooldown is refused", function(s)
  world(s)
  s:command("acme-hello", {"s1"}, ada)
  local ok, err = s:try_command("acme-hello", {"s1"}, ada)
  test.ok(not ok)
  test.ok(tostring(err):find("too-fast", 1, true), err)
  test.eq(s:store_get("visits:c1"), 1, "a refused use counts nothing")
end)

test("the greeting comes from the configuration", function(s)
  world(s)
  s:config({greeting = "Welcome"})
  test.eq(s:command("acme-hello", {"s1"}, ada), "Welcome, Ada! Visit 1.")
end)

test("without the store permission the command fails", function(s)
  world(s)
  s:deny("store")
  local ok, err = s:try_command("acme-hello", {"s1"}, ada)
  test.ok(not ok)
  test.ok(tostring(err):find("requires permission 'store'", 1, true), err)
end)

test("the export refuses a value that is not an id", function(s)
  test.fails(function() s:export("visits", 42) end, "invalid")
end)
