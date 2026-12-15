# Creates a SixM resource project from the SDK template: AGENTS.md (with CLAUDE.md, Copilot and
# Cursor rules), .luarc.json for VS Code, a CI workflow and a first resource with tests.
#
#   tools\new-project.ps1 -Path ..\my-resources -Id acme.taxi
#
# Keep the project next to the SDK (dev\sdk and dev\my-resources): the editor settings and
# AGENTS.md refer to ..\sdk.
param([Parameter(Mandatory)][string]$Path, [Parameter(Mandatory)][string]$Id)
$ErrorActionPreference = 'Stop'
$sdk = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if ((Test-Path -LiteralPath $Path) -and (Get-ChildItem -LiteralPath $Path -Force | Select-Object -First 1)) { throw "$Path is not empty" }
New-Item -ItemType Directory -Force -Path (Join-Path $Path 'resources') | Out-Null
$project = (Resolve-Path -LiteralPath $Path).Path
Get-ChildItem -LiteralPath (Join-Path $sdk 'template') -Force | Where-Object Name -ne 'resources' |
    ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $project -Recurse -Force }
& (Join-Path $PSScriptRoot 'new-resource.ps1') -Id $Id -Dir (Join-Path $project 'resources') | Out-Null
$utf8 = New-Object System.Text.UTF8Encoding($false)
$readme = Join-Path $project 'README.md'
[IO.File]::WriteAllText($readme, [IO.File]::ReadAllText($readme).Replace('acme.hello', $Id), $utf8)
if ((Split-Path $project -Parent) -ne (Split-Path $sdk -Parent)) {
    $luarc = Join-Path $project '.luarc.json'
    $lib = (Join-Path $sdk 'lua').Replace('\', '/')
    [IO.File]::WriteAllText($luarc, [IO.File]::ReadAllText($luarc).Replace('"../sdk/lua"', "`"$lib`""), $utf8)
    Write-Output "Note: $project is not next to the SDK, so .luarc.json uses $lib. AGENTS.md assumes ..\sdk."
}
Write-Output "Created $project with resources\$Id."
Write-Output 'Next:'
Write-Output "  cd $project; git init"
Write-Output "  sixm-server --test-resource resources\$Id"
Write-Output '  code .    (VS Code with the Lua extension by sumneko)'
