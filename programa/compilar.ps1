# Builds the program and the installer. Usage: compilar.ps1 [-Versao 1.0.1] [-Saida folder] [-Teste]
# Needs Python 3, Inno Setup 6 and Windows (the C# compiler that comes with .NET Framework 4.8).
param([string]$Versao = '', [string]$Saida = "$env:LOCALAPPDATA\timeless-jewels-build", [switch]$Teste)
$ErrorActionPreference = 'Stop'; $raiz = Split-Path $PSScriptRoot
if (-not $Versao) { $Versao = (Get-Content "$raiz\versao.txt" -Raw).Trim() }; if ($Versao -notmatch '^\d+\.\d+\.\d+$') { throw "Invalid version: $Versao" }
$WV = '1.0.4443.33'; $wvHash = 'A570CB0767DB31C525040C4F889AA32CEDBD71FF92D5FC2E0E98B85F9530D44B'
$cache = "$env:LOCALAPPDATA\timeless-jewels-build\webview2-$WV"; $nup = "$cache.zip"; New-Item -ItemType Directory -Force $Saida, (Split-Path $cache) | Out-Null
if (-not (Test-Path $nup)) { [Net.ServicePointManager]::SecurityProtocol = 'Tls12'; Invoke-WebRequest -UseBasicParsing "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$WV/microsoft.web.webview2.$WV.nupkg" -OutFile $nup }
if ((Get-FileHash $nup -Algorithm SHA256).Hash -ne $wvHash) { throw 'The WebView2 package is not the expected one.' }
if (-not (Test-Path "$cache\lib")) { Expand-Archive $nup $cache }
$o = "$Saida\origem"; if (Test-Path "$o\programa") { Remove-Item "$o\programa" -Recurse -Force }; New-Item -ItemType Directory -Force "$o\programa\app" | Out-Null
python -X utf8 "$raiz\fonte\montar.py" "$o\programa\app\Timeless Jewels.html"; if ($LASTEXITCODE) { throw 'montar.py' }
Copy-Item "$raiz\programa\icone.ico" $o; $p = "$o\programa"
Copy-Item "$cache\lib\net462\Microsoft.Web.WebView2.Core.dll", "$cache\lib\net462\Microsoft.Web.WebView2.WinForms.dll", "$cache\runtimes\win-x64\native\WebView2Loader.dll" $p
Copy-Item "$raiz\fonte\licencas.txt" "$p\licenses.txt"; Copy-Item "$raiz\LICENSE" "$p\license.txt"; Copy-Item "$cache\LICENSE.txt" "$p\license-webview2.txt"
$v = "$o\versao.cs"; [IO.File]::WriteAllText($v, "[assembly: System.Reflection.AssemblyVersion(`"$Versao.0`")]`n[assembly: System.Reflection.AssemblyFileVersion(`"$Versao.0`")]`n[assembly: System.Reflection.AssemblyInformationalVersion(`"$Versao`")]`n[assembly: System.Reflection.AssemblyTitle(`"Timeless Jewels`")]`n[assembly: System.Reflection.AssemblyProduct(`"Timeless Jewels`")]`n")
$csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$arg = '/nologo', '/target:winexe', '/platform:x64', '/optimize+', "/out:$p\Timeless Jewels.exe", "/win32icon:$o\icone.ico", "/win32manifest:$PSScriptRoot\programa.manifest", '/r:System.Web.Extensions.dll', "/r:$p\Microsoft.Web.WebView2.Core.dll", "/r:$p\Microsoft.Web.WebView2.WinForms.dll"
if ($Teste) { $arg += '/define:TESTE' }
& $csc $arg "$PSScriptRoot\Programa.cs" $v; if ($LASTEXITCODE) { throw 'csc' }
$iscc = @("$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe", "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1; if (-not $iscc) { throw 'Inno Setup 6 not found' }
$d = "/DVersao=$Versao", "/DOrigem=$o", "/DSaida=$Saida"; if ($Teste) { $d += '/DNome=Timeless Jewels Teste', '/DId=TimelessJewelsTeste' }
& $iscc /Q $d "$PSScriptRoot\instalador.iss"; if ($LASTEXITCODE) { throw 'ISCC' }
Get-Item "$Saida\Timeless-Jewels-Setup-$Versao.exe" | Select-Object FullName, Length
