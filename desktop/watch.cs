// The one part of the PC app that talks to Windows directly: which window is in front, which website a browser's
// address bar shows, and bringing a window forward or putting one away. It keeps nothing and connects to nothing.
// The app starts it for a deep focus block and it stops when the block does, or if the app goes away.
// Written for the C# 5 compiler that comes with Windows, so there's nothing to install to build it.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Automation;

static class Program {
  delegate bool EachWindow(IntPtr h, IntPtr p);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool BringWindowToTop(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr h, int how);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr h);
  [DllImport("user32.dll")] static extern bool EnumWindows(EachWindow f, IntPtr p);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool on);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string cls, string name);
  [DllImport("user32.dll")] static extern uint SendInput(uint n, Input[] all, int size);
  [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, uint flags, StringBuilder name, ref uint size);
  [StructLayout(LayoutKind.Sequential)] struct MouseInput { public int x, y; public uint data, flags, time; public IntPtr extra; }
  [StructLayout(LayoutKind.Sequential)] struct Input { public uint type; public MouseInput mouse; }

  static readonly object Out = new object();
  static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
  static StreamWriter screen;
  static uint owner;
  static volatile bool watching;
  static readonly AutoResetEvent Wake = new AutoResetEvent(false);

  static void Say(object o) { lock (Out) { screen.WriteLine(Json.Serialize(o)); screen.Flush(); } }

  static int Main(string[] args) {
    screen = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false));
    if (args.Length < 1 || !uint.TryParse(args[0], out owner)) return 2;
    var t = new Thread(Watching) { IsBackground = true }; t.SetApartmentState(ApartmentState.MTA); t.Start();
    var input = new StreamReader(Console.OpenStandardInput(), Encoding.UTF8);
    string line;
    while ((line = input.ReadLine()) != null) { // ends when the app closes, or goes away
      var w = line.Split(' ');
      long n; var h = w.Length > 1 && long.TryParse(w[1], out n) ? new IntPtr(n) : IntPtr.Zero;
      try {
        if (w[0] == "watch") { watching = true; Wake.Set(); }
        else if (w[0] == "idle") watching = false;
        else if (w[0] == "min") ShowWindowAsync(h, 6);
        else if (w[0] == "front") Forward(h);
        else if (w[0] == "restore") { if (IsWindow(h)) { if (IsIconic(h)) ShowWindowAsync(h, 9); Forward(h); } }
        else if (w[0] == "apps") { var a = new Thread(Apps) { IsBackground = true }; a.SetApartmentState(ApartmentState.STA); a.Start(); }
      } catch (Exception) { /* a window that has just closed */ }
    }
    return 0;
  }

  /// Windows only lets a program come forward if it had the last input, so this gives it an empty one first.
  static void Forward(IntPtr h) {
    if (h == IntPtr.Zero || GetForegroundWindow() == h) return;
    var nothing = new[] { new Input { type = 0 } };
    SendInput(1, nothing, Marshal.SizeOf(typeof(Input)));
    if (SetForegroundWindow(h) && GetForegroundWindow() == h) return;
    uint pid; uint theirs = GetWindowThreadProcessId(GetForegroundWindow(), out pid), mine = GetCurrentThreadId();
    AttachThreadInput(mine, theirs, true);
    try { BringWindowToTop(h); SetForegroundWindow(h); } finally { AttachThreadInput(mine, theirs, false); }
  }

  static void Watching() {
    while (true) {
      if (!watching) { Wake.WaitOne(); continue; }
      try { Look(); } catch (Exception) { /* windows come and go */ }
      Wake.WaitOne(1000);
    }
  }
  static void Look() {
    var h = GetForegroundWindow();
    if (h == IntPtr.Zero) return; // the lock screen, or between windows
    uint pid; GetWindowThreadProcessId(h, out pid);
    var path = PathOf(pid);
    // Store apps sit inside a frame that belongs to Windows, so look at who's inside it.
    if (path != null && path.EndsWith("\\ApplicationFrameHost.exe", StringComparison.OrdinalIgnoreCase)) {
      var inner = FindWindowEx(h, IntPtr.Zero, "Windows.UI.Core.CoreWindow", null);
      if (inner != IntPtr.Zero) { GetWindowThreadProcessId(inner, out pid); path = PathOf(pid); }
    }
    var exe = path == null ? "" : Path.GetFileName(path);
    Say(new { front = new { hwnd = h.ToInt64().ToString(), exe = exe, path = path ?? "", name = path == null ? "" : NameOf(path), ours = pid == owner, address = path == null || pid == owner ? "" : Address(h) } });
  }
  static string PathOf(uint pid) {
    var p = OpenProcess(0x1000, false, pid);
    if (p == IntPtr.Zero) return null;
    try { var b = new StringBuilder(2048); uint n = 2048; return QueryFullProcessImageName(p, 0, b, ref n) ? b.ToString() : null; } finally { CloseHandle(p); }
  }
  static readonly Dictionary<string, string> names = new Dictionary<string, string>();
  static string NameOf(string path) {
    lock (names) {
      string n; if (names.TryGetValue(path, out n)) return n;
      try { n = (FileVersionInfo.GetVersionInfo(path).FileDescription ?? "").Trim(); } catch (Exception) { n = ""; }
      if (n.Length == 0) n = Path.GetFileNameWithoutExtension(path);
      return names[path] = n;
    }
  }

  // ── Browsers. The address bar is read the way a screen reader would. The page itself is never looked at.
  static readonly HashSet<string> Browsers = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "chrome.exe", "msedge.exe", "firefox.exe", "brave.exe", "opera.exe", "vivaldi.exe", "arc.exe", "zen.exe", "librewolf.exe", "waterfox.exe", "chromium.exe" };
  static readonly Dictionary<IntPtr, AutomationElement> bars = new Dictionary<IntPtr, AutomationElement>();
  static readonly Dictionary<IntPtr, string> seen = new Dictionary<IntPtr, string>();
  static readonly Dictionary<IntPtr, int> misses = new Dictionary<IntPtr, int>();
  static string Address(IntPtr h) {
    uint pid; GetWindowThreadProcessId(h, out pid);
    if (!Browsers.Contains(Path.GetFileName(PathOf(pid) ?? ""))) return "";
    string last; seen.TryGetValue(h, out last);
    AutomationElement bar;
    for (var again = 0; again < 2; again++) {
      if (!bars.TryGetValue(h, out bar)) {
        // Browsers take a moment to describe themselves the first time. If one never does, stop asking so often.
        int m; misses.TryGetValue(h, out m); misses[h] = m + 1;
        if (m > 5 && m % 15 != 0) return last ?? "";
        bar = Find(AutomationElement.FromHandle(h)); if (bar == null) return last ?? "";
        bars[h] = bar; misses.Remove(h);
      }
      try {
        // Half-typed addresses don't count: what was there before does.
        if (bar.Current.HasKeyboardFocus) return last ?? "";
        return seen[h] = ((ValuePattern)bar.GetCurrentPattern(ValuePattern.Pattern)).Current.Value ?? "";
      } catch (ElementNotAvailableException) { bars.Remove(h); } catch (InvalidOperationException) { bars.Remove(h); }
    }
    return last ?? "";
  }
  /// Nearest first, and never into the page, which can be enormous.
  static AutomationElement Find(AutomationElement root) {
    var walk = TreeWalker.ControlViewWalker; var next = new Queue<AutomationElement>(); next.Enqueue(root);
    for (var n = 0; next.Count > 0 && n < 1500; n++) {
      var e = next.Dequeue();
      for (var c = walk.GetFirstChild(e); c != null; c = walk.GetNextSibling(c)) {
        try {
          var i = c.Current; var type = i.ControlType;
          if (type == ControlType.Document || type == ControlType.Menu || type == ControlType.TitleBar) continue;
          object p;
          if ((type == ControlType.Edit || type == ControlType.ComboBox) && (i.ClassName.EndsWith("OmniboxViewViews") || i.AutomationId == "urlbar-input") && c.TryGetCurrentPattern(ValuePattern.Pattern, out p)) return c;
          next.Enqueue(c);
        } catch (ElementNotAvailableException) { }
      }
    }
    return null;
  }

  // ── Programs to choose from: what's open now, and what's in the Start menu.
  static void Apps() {
    var all = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
    var windows = (Environment.GetFolderPath(Environment.SpecialFolder.Windows) + "\\").ToLowerInvariant();
    var me = Path.GetFileName(PathOf(owner) ?? "");
    Action<string, string> add = (path, name) => {
      var exe = Path.GetFileName(path).ToLowerInvariant();
      if (!exe.EndsWith(".exe") || path.ToLowerInvariant().StartsWith(windows) || Browsers.Contains(exe) || exe == "private_browsing.exe" || exe.Equals(me, StringComparison.OrdinalIgnoreCase) || all.ContainsKey(exe)) return;
      if (string.IsNullOrWhiteSpace(name)) name = NameOf(path);
      if (System.Text.RegularExpressions.Regex.IsMatch(name + " " + exe, "uninstall|unins\\d|readme|setup|help and support", System.Text.RegularExpressions.RegexOptions.IgnoreCase)) return;
      all[exe] = name;
    };
    try {
      dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
      foreach (var root in new[] { Environment.SpecialFolder.CommonPrograms, Environment.SpecialFolder.Programs, Environment.SpecialFolder.DesktopDirectory, Environment.SpecialFolder.CommonDesktopDirectory })
        foreach (var f in Links(Environment.GetFolderPath(root)))
          try {
            dynamic s = shell.CreateShortcut(f); string to = s.TargetPath, args = s.Arguments ?? "";
            if (string.IsNullOrEmpty(to)) continue;
            // Discord, Slack and friends start through an updater that names the real program.
            var m = System.Text.RegularExpressions.Regex.Match(args, "--processStart[ =]\"?([^\" ]+\\.exe)", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
            add(m.Success ? Path.Combine(Path.GetDirectoryName(to), m.Groups[1].Value) : to, Path.GetFileNameWithoutExtension(f));
          } catch (Exception) { /* a broken shortcut */ }
    } catch (Exception) { /* no shortcuts, then */ }
    try {
      EnumWindows((h, _) => {
        if (!IsWindowVisible(h) || GetWindowTextLength(h) == 0) return true;
        uint pid; GetWindowThreadProcessId(h, out pid); var path = PathOf(pid);
        if (path != null && path.EndsWith("\\ApplicationFrameHost.exe", StringComparison.OrdinalIgnoreCase)) { var inner = FindWindowEx(h, IntPtr.Zero, "Windows.UI.Core.CoreWindow", null); if (inner == IntPtr.Zero) return true; GetWindowThreadProcessId(inner, out pid); path = PathOf(pid); }
        if (path != null && pid != owner) add(path, null);
        return true;
      }, IntPtr.Zero);
    } catch (Exception) { }
    Say(new { apps = all.OrderBy(a => a.Value, StringComparer.CurrentCultureIgnoreCase).Select(a => new { id = a.Key, label = a.Value }).ToArray() });
  }
  static IEnumerable<string> Links(string dir) {
    var found = new List<string>(); if (string.IsNullOrEmpty(dir) || !Directory.Exists(dir)) return found;
    try { found.AddRange(Directory.GetFiles(dir, "*.lnk")); foreach (var d in Directory.GetDirectories(dir)) found.AddRange(Links(d)); } catch (Exception) { }
    return found;
  }
}
