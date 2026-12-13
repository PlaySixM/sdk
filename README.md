# SixM community SDK

This alpha SDK describes the gameplay resource interface and provides a client for the host-provided UI bridge. It contains the public contract, type hints and a browser example. A running server or game is optional for development.

Run `node --test test/*.test.mjs` with Node.js 20 or newer. Inspect `api/gameplay.json` for Lua functions, arguments, result shapes and required permissions. A Lua resource runs in the server's embedded Lua environment. The server operator must grant its requested permissions. Server-authoritative vehicle records and seat leases have automated integration coverage. In-game vehicle creation, animation, passenger presentation and custom asset registration remain experimental or unavailable on some hosts.

### A first UI page

Serve a resource with a manifest like `examples/status/manifest.json`. A SixM host serves the UI bridge under `/_msix/` on the resource's own origin. Load it with the exported `connect()` function. When run as a plain web page the example displays an unavailable state. The host dependency has its own distribution terms. No native library or browser engine is bundled.

### API maturity

The JSON field `status` describes the evidence for each contract. “Server tested” describes server behavior. Resource APIs, permissions and the bridge remain versioned alpha contracts. No stable ABI is promised. See `api/events.json` for server and UI notifications. Register a new capability only after verifying its permission, error behavior and lifecycle.
