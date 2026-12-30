# Publishes the version in versao.txt on GitHub; installed programs pick it up by themselves. Usage: publicar.ps1 -Notas "What changed"
param([Parameter(Mandatory)][string]$Notas)
$ErrorActionPreference = 'Stop'; $raiz = Split-Path $PSScriptRoot; $v = (Get-Content "$raiz\versao.txt" -Raw).Trim()
if (git -C $raiz status --porcelain) { throw 'Commit first.' }; git -C $raiz fetch -q; if ((git -C $raiz rev-parse HEAD) -ne (git -C $raiz rev-parse '@{u}')) { throw 'Push first.' }
& "$PSScriptRoot\compilar.ps1" -Versao $v
gh release create "v$v" "$env:LOCALAPPDATA\timeless-jewels-build\Timeless-Jewels-Setup-$v.exe" --repo william-navarro/timeless-jewels --target (git -C $raiz rev-parse HEAD) --title "Timeless Jewels $v" --notes $Notas; if ($LASTEXITCODE) { throw 'gh' }
