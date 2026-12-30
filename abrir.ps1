# Abre o Timeless Jewels em janela propria e devolve o "maximizada" da ultima vez.
# O Chrome guarda esse estado nas Preferences, mas nao aplica quando ja esta rodando.
param(
  [string]$Pagina = (Join-Path $PSScriptRoot 'Timeless Jewels.html'),
  [string]$Titulo = 'Timeless Jewels',
  [string]$Dados = ''   # so para teste: outra pasta de perfil do Chrome
)
# instalado: usa o programa de verdade
$exe = "$env:LOCALAPPDATA\Programs\Timeless Jewels\Timeless Jewels.exe"
if (-not $Dados -and (Test-Path $exe)) { Start-Process $exe; return }

$pasta = if ($Dados) { $Dados } else { "$env:LOCALAPPDATA\Google\Chrome\User Data" }
$url = ([Uri]$Pagina).AbsoluteUri

# chave no Chrome: caminho com o ultimo ponto separando "html"
$chave = [regex]::Escape(($url -replace '^file:///', '/' -replace '\.html$', ''))
$max = $false
try {
  $p = [IO.File]::ReadAllText("$pasta\Default\Preferences")
  $max = $p -match ('"_' + $chave + '":\{"html":\{[^}]*"maximized":true')
} catch {}

if ($max) {
  Add-Type @'
using System; using System.Text; using System.Collections.Generic; using System.Runtime.InteropServices;
public class Janela {
  delegate bool P(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(P p, IntPtr l);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr h, int n);
  public static List<IntPtr> Acha(string t) {
    var o = new List<IntPtr>();
    EnumWindows((h, l) => {
      var s = new StringBuilder(300); var c = new StringBuilder(100);
      GetWindowText(h, s, 300); GetClassName(h, c, 100);
      if (IsWindowVisible(h) && c.ToString() == "Chrome_WidgetWin_1" && s.ToString().StartsWith(t)) o.Add(h);
      return true;
    }, IntPtr.Zero);
    return o;
  }
}
'@
  $antes = [Janela]::Acha($Titulo)
}

$arg = @("--app=`"$url`"")
if ($Dados) { $arg += "--user-data-dir=`"$Dados`"", '--no-first-run', '--no-default-browser-check' }
Start-Process chrome.exe $arg

if ($max) {
  $fim = (Get-Date).AddSeconds(8)
  do {
    Start-Sleep -Milliseconds 40
    $nova = [Janela]::Acha($Titulo) | Where-Object { $antes -notcontains $_ } | Select-Object -First 1
  } until ($nova -or (Get-Date) -gt $fim)
  if ($nova) { [void][Janela]::ShowWindowAsync($nova, 3) }
}
