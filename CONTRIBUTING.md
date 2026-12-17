# Contributing to the SixM SDK

Thank you for helping. We welcome pull requests that make SixM better for players, server owners
and developers. Everything here exists to build on SixM, so every change must keep working with
SixM. The [general guidelines](https://github.com/PlaySixM/.github/blob/main/CONTRIBUTING.md)
apply too.

## What we accept

- Reports and fixes where the SDK and a real server disagree: a function whose arguments, result, permission or errors differ from `api/*.json`, a missing event, a test kit that accepts what a server refuses.
- Better types, descriptions and examples in `api/*.json` and the editor annotations.
- Test kit (`lua/sixm_test.lua`) fixes that bring it closer to the server, with a test.
- UI bridge client (`ui/`) fixes and examples.

## What we do not accept

- Changes that make this work without SixM, port it to another multiplayer platform, or support a
  different or competing platform or network.
- Changes that remove, disable or get around SixM account sign-in, licensing, entitlement or
  update-signature checks.
- Game files, extracted game assets, leaked material, binaries or code you do not have the right to
  share, including code under a licence that does not allow it.
- Keys, tokens, passwords, `sixm-data/state`, logs with account ids, or anything from a real player.
- Large rewrites, renames or new dependencies nobody asked for. Open an issue first.
- Security problems as public issues or pull requests. See [Security](#security).

## How the SDK fits together

- `api/*.json` is the catalogue. Everything else follows from it.
- `lua/sixm.lua` (the editor annotations) is generated from the catalogue by
  `tools/generate-lua.mjs`. Change `api/*.json`, then run `node tools/generate-lua.mjs`. Do not
  edit `lua/sixm.lua` by hand.
- `lua/sixm_test.lua` is the offline test kit. It follows the server's rules, so a change here
  should come with a test and, where possible, a note of what a real server did.
- The [docs](https://github.com/PlaySixM/docs) reference pages are generated from this catalogue
  too.

A new `msix.*` function in the catalogue is only accepted once the server has it. Propose new API
in an issue; the server is not public, so we implement it there first.

## How to contribute

1. For anything bigger than a small fix, open an issue (or a
   [discussion](https://github.com/PlaySixM/docs/discussions)) first, so nobody does the same work
   twice and we can agree it fits.
2. Fork this repository and create a branch from `main` with a short name, for example
   `fix/timer-cancel`.
3. Make one change per pull request, with a test where the repository has tests.
4. Run the checks below. They must pass.
5. Open a pull request against `main` and fill in the template: what changed, how you checked it,
   and what you verified on a real server or in game.
6. Sign the [Contributor License Agreement](CLA.md) when the CLA check asks you to, by replying with
   the comment it shows. You do this once per repository.

## Check your change

With Node.js 20 or newer, and Lua 5.4 for the template test:

```sh
node --test test/*.test.mjs
node tools/generate-lua.mjs --check     # fails if lua/sixm.lua is out of date
lua5.4 lua/sixm_test.lua template/resources/acme.hello
```

## Style

Plain JavaScript modules (ESM) with no dependencies, two-space indent. Lua 5.4 for the test kit. Keep descriptions in `api/*.json` short and in the present tense.

Write short imperative commit subjects ("Fix the timer cancel test"), with a body when the reason
is not obvious. Use made-up identifiers in examples (`acme.taxi`, `s1`, `Ada`) and documentation
addresses (`203.0.113.x`, `192.0.2.x`).

## Review

- GitHub runs the checks on every pull request. A pull request from a fork runs with read-only
  access and no secrets. A maintainer approves the first run for a new contributor.
- The CLA check must pass, so every author must have signed.
- A maintainer (see `.github/CODEOWNERS`) reviews every pull request, may ask for changes, and
  decides whether it fits SixM. We try to reply within a week.
- Only maintainers merge, by squash or rebase. You do not need to tidy your history.
- A merged change ships with the next release that includes this repository.

## Licence, CLA and the SixM name

This repository is published under the [SixM Community License](LICENSE): you may use, change and
share it for anything to do with SixM, but not for a different or competing platform.

Contributions are accepted under the [SixM Contributor License Agreement](CLA.md). You keep the
copyright in your work and give SixM a broad licence to use it, including the right to change the
licence later. The SixM name and logos are for the official project only; see
[TRADEMARK.md](TRADEMARK.md).

## Security

Do not report security problems in public. Use
[private vulnerability reporting](https://github.com/PlaySixM/sdk/security/advisories/new) or
email sixmsupport@gmail.com. See [SECURITY.md](SECURITY.md).

By taking part you agree to the
[code of conduct](https://github.com/PlaySixM/.github/blob/main/CODE_OF_CONDUCT.md).
