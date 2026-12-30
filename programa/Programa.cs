// Timeless Jewels: a window for the offline page, plus the update check.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

static class Programa {
  public const string NOME = "Timeless Jewels", MUTEX = "TimelessJewelsApp", MUTEX_INSTALA = "TimelessJewelsSetup";
  public static readonly string Dados = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
#if TESTE
    "TimelessJewels-teste");
#else
    "TimelessJewels");
#endif
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr h, int n);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);

  [STAThread] static void Main() {
    EsperaInstalador();
    bool novo;
    using (new Mutex(true, MUTEX, out novo)) {
      if (!novo) { MostraOutra(); return; }
      ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
      Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
      Directory.CreateDirectory(Dados);
      Application.Run(new Janela());
    }
  }
  static void EsperaInstalador() { // opened while an update is being installed
    for (int i = 0; i < 120; i++) { Mutex m; if (!Mutex.TryOpenExisting(MUTEX_INSTALA, out m)) return; m.Dispose(); Thread.Sleep(500); }
  }
  static void MostraOutra() {
    int eu = Process.GetCurrentProcess().Id;
    foreach (Process p in Process.GetProcessesByName(Process.GetCurrentProcess().ProcessName))
      if (p.Id != eu && p.MainWindowHandle != IntPtr.Zero) { if (IsIconic(p.MainWindowHandle)) ShowWindowAsync(p.MainWindowHandle, 9); SetForegroundWindow(p.MainWindowHandle); return; }
  }
}

class Janela : Form {
  const string HOST = "timeless-jewels.example", PAGINA = "https://" + HOST + "/Timeless%20Jewels.html";
  [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int a, ref int v, int n);
  readonly WebView2 web = new WebView2(); readonly string arqJanela = Path.Combine(Programa.Dados, "window.txt");
  readonly System.Windows.Forms.Timer relogio = new System.Windows.Forms.Timer(); string pronto, versaoPronta, hashPronto;

  public Janela() {
    Text = Programa.NOME; BackColor = Color.FromArgb(10, 11, 14); Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
    AutoScaleMode = AutoScaleMode.None; StartPosition = FormStartPosition.Manual; MinimumSize = new Size(480, 480); PoeNoLugar();
    int sim = 1; DwmSetWindowAttribute(Handle, 20, ref sim, 4);
    web.Dock = DockStyle.Fill; web.DefaultBackgroundColor = BackColor; Controls.Add(web);
    Load += async (s, e) => await Abre(); FormClosing += (s, e) => Guarda(); FormClosed += (s, e) => Instala(false);
  }
  void PoeNoLugar() {
    Rectangle t = Screen.PrimaryScreen.WorkingArea; Bounds = new Rectangle(t.X + t.Width / 10, t.Y + t.Height / 12, t.Width * 8 / 10, t.Height * 10 / 12);
    try {
      string[] p = File.ReadAllText(arqJanela).Split(' '); Rectangle r = new Rectangle(int.Parse(p[0]), int.Parse(p[1]), int.Parse(p[2]), int.Parse(p[3])), v = Rectangle.Intersect(r, Screen.FromRectangle(r).WorkingArea);
      if (v.Width > 200 && v.Height > 200) Bounds = r; if (p[4] == "1") WindowState = FormWindowState.Maximized;
    } catch { }
  }
  void Guarda() {
    try { Rectangle r = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds; File.WriteAllText(arqJanela, string.Join(" ", r.X, r.Y, r.Width, r.Height, WindowState == FormWindowState.Maximized ? 1 : 0)); } catch { }
  }
  async Task Abre() {
    try {
      CoreWebView2Environment a = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Programa.Dados, "WebView2"));
      await web.EnsureCoreWebView2Async(a);
    } catch (WebView2RuntimeNotFoundException) {
      if (MessageBox.Show(this, "Timeless Jewels needs Microsoft Edge WebView2, a free Windows component that is missing on this computer.\n\nOpen the Microsoft download page?", Text, MessageBoxButtons.YesNo) == DialogResult.Yes) Process.Start("https://go.microsoft.com/fwlink/p/?LinkId=2124703");
      Close(); return;
    } catch (Exception x) { MessageBox.Show(this, "Could not open the window.\n\n" + x.Message, Text); Close(); return; }
    CoreWebView2 c = web.CoreWebView2; CoreWebView2Settings s = c.Settings;
    s.AreDevToolsEnabled = false; s.IsStatusBarEnabled = false; s.IsPasswordAutosaveEnabled = false; s.IsGeneralAutofillEnabled = false; s.AreHostObjectsAllowed = false; s.IsZoomControlEnabled = false;
    c.SetVirtualHostNameToFolderMapping(HOST, Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "app"), CoreWebView2HostResourceAccessKind.Deny);
    c.NavigationStarting += (o, e) => { if (!e.Uri.StartsWith("https://" + HOST + "/")) e.Cancel = true; };
    c.NewWindowRequested += (o, e) => { e.Handled = true; Uri u; if (Uri.TryCreate(e.Uri, UriKind.Absolute, out u) && u.Scheme == "https" && (u.Host == "www.pathofexile.com" || u.Host == "github.com")) Process.Start(u.AbsoluteUri); };
    c.PermissionRequested += (o, e) => { e.State = e.PermissionKind == CoreWebView2PermissionKind.ClipboardRead && e.Uri.StartsWith("https://" + HOST + "/") ? CoreWebView2PermissionState.Allow : CoreWebView2PermissionState.Deny; };
    c.WebMessageReceived += (o, e) => { string m; try { m = e.TryGetWebMessageAsString(); } catch { return; } if (m == "ready") Conta(); else if (m == "update" && pronto != null) { if (Instala(true)) Close(); } };
    c.Navigate(PAGINA); web.Focus();
    relogio.Interval = 6 * 3600 * 1000; relogio.Tick += async (o, e) => await Procura(); relogio.Start(); await Procura();
  }
  static Version Atual { get { Version v = Assembly.GetExecutingAssembly().GetName().Version; return new Version(v.Major, v.Minor, v.Build); } }
  void Conta() { if (web.CoreWebView2 != null) web.CoreWebView2.PostWebMessageAsJson(new JavaScriptSerializer().Serialize(new { version = Atual.ToString(), ready = versaoPronta })); }

  /* ---------- updates ---------- */
#if TESTE
  static readonly string API = Environment.GetEnvironmentVariable("TJ_TESTE") + "/latest", BAIXA = Environment.GetEnvironmentVariable("TJ_TESTE") + "/";
#else
  const string API = "https://api.github.com/repos/william-navarro/timeless-jewels/releases/latest", BAIXA = "https://github.com/william-navarro/timeless-jewels/releases/download/";
#endif
  static WebClient Rede() { WebClient w = new WebClient(); w.Headers[HttpRequestHeader.UserAgent] = "TimelessJewels/" + Atual; return w; }
  static string Hash(string f) { using (SHA256 h = SHA256.Create()) using (FileStream s = File.OpenRead(f)) return "sha256:" + BitConverter.ToString(h.ComputeHash(s)).Replace("-", "").ToLowerInvariant(); }
  bool procurando;
  async Task Procura() { // any failure is silent: no internet, the program just keeps working
    if (procurando) return; procurando = true; string pasta = Path.Combine(Programa.Dados, "update");
    try {
      string t; using (WebClient w = Rede()) t = await w.DownloadStringTaskAsync(API);
      Dictionary<string, object> r = (Dictionary<string, object>)new JavaScriptSerializer { MaxJsonLength = 4000000 }.DeserializeObject(t);
      Version v = new Version(((string)r["tag_name"]).TrimStart('v')); if (v <= Atual || v.ToString() == versaoPronta) { if (v <= Atual && Directory.Exists(pasta)) Directory.Delete(pasta, true); return; }
      string nome = "Timeless-Jewels-Setup-" + v + ".exe";
      foreach (Dictionary<string, object> a in (object[])r["assets"]) {
        if ((string)a["name"] != nome) continue; string url = (string)a["browser_download_url"], hash = a["digest"] as string;
        if (!url.StartsWith(BAIXA) || hash == null || !hash.StartsWith("sha256:")) return;
        Directory.CreateDirectory(pasta); string f = Path.Combine(pasta, nome);
        if (!File.Exists(f) || Hash(f) != hash) { using (WebClient w = Rede()) await w.DownloadFileTaskAsync(url, f + ".part"); if (Hash(f + ".part") != hash) { File.Delete(f + ".part"); return; } File.Delete(f); File.Move(f + ".part", f); }
        pronto = f; hashPronto = hash; versaoPronta = v.ToString(); Conta(); return;
      }
    } catch { } finally { procurando = false; }
  }
  // installs on "Restart and update", or by itself when the window is closed
  bool Instala(bool reabre) {
    if (pronto == null) return false; string f = pronto; pronto = null;
    try { if (Hash(f) != hashPronto) return false; Process.Start(new ProcessStartInfo(f, "/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /SP-" + (reabre ? " /RELAUNCH=1" : "")) { UseShellExecute = false }); return true; } catch { return false; }
  }
}
