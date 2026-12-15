#!/usr/bin/env bash
# Creates a SixM resource from the SDK template (template/resources/acme.hello), with tests.
#
#   tools/new-resource.sh <id> [resources folder]      default folder: ./resources
#
# <id> is lower case, dot-separated, each part starting with a letter, 3-64 characters: acme.taxi.
# The resource's player command is the id with dashes: acme-taxi.
set -euo pipefail
die() { echo "new-resource: $*" >&2; exit 1; }
[ $# -ge 1 ] && [ $# -le 2 ] || die "usage: new-resource.sh <id> [resources folder]"
id=$1 dir=${2:-resources}
[[ ${#id} -ge 3 && ${#id} -le 64 && $id =~ ^[a-z][a-z0-9_-]*(\.[a-z][a-z0-9_-]*)*$ ]] ||
  die "'$id' is not a resource id: 3-64 of a-z 0-9 _ -, dot-separated parts that start with a letter (acme.taxi)"
sdk=$(cd "$(dirname "$0")/.." && pwd)
src=$sdk/template/resources/acme.hello
dest=$dir/$id
[ -e "$dest" ] && die "$dest already exists"
mkdir -p "$dest"
cmd=${id//./-}
for f in resource.toml config.toml main.lua test.lua; do
  sed -e "s/acme\.hello/$id/g" -e "s/acme-hello/$cmd/g" -e "s/^name = \"Hello\"/name = \"$id\"/" "$src/$f" > "$dest/$f"
done
echo "Created $dest (resource.toml, config.toml, main.lua, test.lua)."
echo "Next:"
echo "  sixm-server --test-resource $dest         (or: lua5.4 $sdk/lua/sixm_test.lua $dest)"
echo "  gameplay.toml: [grants] \"$id\" = [\"commands.register\", \"sessions.read\", \"store\"]"
echo "                 [player_commands] allowed = [..., \"$cmd\"]"
echo "  server console: resource refresh, resource ensure $id"
