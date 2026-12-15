# Contributing to the SixM SDK

Reports that the SDK and a real server disagree are the most useful contribution: a function whose
arguments, result, permission or errors differ from `api/*.json`, a missing event, a test kit that
accepts what a server refuses. Open an issue with the server version and the smallest resource
that shows it. The [general guidelines](https://github.com/PlaySixM/.github/blob/main/CONTRIBUTING.md)
apply.

## How the SDK fits together

- `api/*.json` is the catalogue. Everything else follows from it.
- `lua/sixm.lua` (the editor annotations) is generated from the catalogue by
  `tools/generate-lua.mjs`. Change `api/*.json`, then run `node tools/generate-lua.mjs`. Do not
  edit `lua/sixm.lua` by hand.
- `lua/sixm_test.lua` is the offline test kit. It follows the server's rules, so a change here
  should come with a test and, where possible, a note of what a real server did.
- The [docs](https://github.com/PlaySixM/docs) reference pages are generated from this catalogue
  too.

## Check your change

With Node.js 20 or newer:

```sh
node --test test/*.test.mjs
node tools/generate-lua.mjs --check     # fails if lua/sixm.lua is out of date
```

The SDK does not have a licence yet (see [LICENSE](LICENSE)). Until it does, pull requests are
reviewed as proposals.
