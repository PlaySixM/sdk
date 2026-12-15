#!/usr/bin/env bash
# Creates a SixM resource project from the SDK template: AGENTS.md (with CLAUDE.md, Copilot and
# Cursor rules), .luarc.json for VS Code, a CI workflow and a first resource with tests.
#
#   tools/new-project.sh <project folder> <resource id>
#
# Keep the project next to the SDK (dev/sdk and dev/my-resources): the editor settings and
# AGENTS.md refer to ../sdk.
set -euo pipefail
die() { echo "new-project: $*" >&2; exit 1; }
[ $# -eq 2 ] || die "usage: new-project.sh <project folder> <resource id>"
project=$1 id=$2
sdk=$(cd "$(dirname "$0")/.." && pwd)
[ -e "$project" ] && [ -n "$(ls -A "$project" 2>/dev/null)" ] && die "$project is not empty"
mkdir -p "$project/resources"
project=$(cd "$project" && pwd)
( cd "$sdk/template" && tar -cf - --exclude=./resources . ) | ( cd "$project" && tar -xf - )
"$sdk/tools/new-resource.sh" "$id" "$project/resources" > /dev/null
sed -i.bak -e "s/acme\.hello/$id/g" "$project/README.md" && rm -f "$project/README.md.bak"
if [ "$(dirname "$project")" != "$(dirname "$sdk")" ]; then
  sed -i.bak -e "s#\"\.\./sdk/lua\"#\"$sdk/lua\"#" "$project/.luarc.json" && rm -f "$project/.luarc.json.bak"
  echo "Note: $project is not next to the SDK, so .luarc.json uses $sdk/lua. AGENTS.md assumes ../sdk."
fi
echo "Created $project with resources/$id."
echo "Next:"
echo "  cd $project && git init"
echo "  lua5.4 $sdk/lua/sixm_test.lua resources/$id    (or: sixm-server --test-resource resources/$id)"
echo "  code .    (VS Code with the Lua extension by sumneko)"
