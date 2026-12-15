# Creates a SixM resource from the SDK template (template\resources\acme.hello), with tests.
#
#   tools\new-resource.ps1 -Id acme.taxi [-Dir resources]
#
# -Id is lower case, dot-separated, each part starting with a letter, 3-64 characters: acme.taxi.
# The resource's player command is the id with dashes: acme-taxi.
param([Parameter(Mandatory)][string]$Id, [string]$Dir = 'resources')
$ErrorActionPreference = 'Stop'
if ($Id.Length -lt 3 -or $Id.Length -gt 64 -or $Id -cnotmatch '^[a-z][a-z0-9_-]*(\.[a-z][a-z0-9_-]*)*$') {
    throw "'$Id' is not a resource id: 3-64 of a-z 0-9 _ -, dot-separated parts that start with a letter (acme.taxi)"
}
$sdk = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$src = Join-Path $sdk 'template\resources\acme.hello'
$dest = Join-Path $Dir $Id
if (Test-Path -LiteralPath $dest) { throw "$dest already exists" }
New-Item -ItemType Directory -Force -Path $dest | Out-Null
$cmd = $Id.Replace('.', '-')
$utf8 = New-Object System.Text.UTF8Encoding($false)
foreach ($f in 'resource.toml', 'config.toml', 'main.lua', 'test.lua') {
    $text = [IO.File]::ReadAllText((Join-Path $src $f))
    $text = $text.Replace('acme.hello', $Id).Replace('acme-hello', $cmd).Replace('name = "Hello"', "name = `"$Id`"")
    [IO.File]::WriteAllText((Join-Path (Resolve-Path -LiteralPath $dest).Path $f), $text, $utf8)
}
Write-Output "Created $dest (resource.toml, config.toml, main.lua, test.lua)."
Write-Output 'Next:'
Write-Output "  sixm-server --test-resource $dest"
Write-Output "  gameplay.toml: [grants] `"$Id`" = [`"commands.register`", `"sessions.read`", `"store`"]"
Write-Output "                 [player_commands] allowed = [..., `"$cmd`"]"
Write-Output "  server console: resource refresh, resource ensure $Id"
