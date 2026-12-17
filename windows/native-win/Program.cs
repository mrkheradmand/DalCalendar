using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;

namespace DalCalendarWin
{
    public class PlacedWidgetInstance
    {
        public string instanceId { get; set; }
        public string kind { get; set; }
        public int x { get; set; }
        public int y { get; set; }
        public double scale { get; set; }
        public bool locked { get; set; }
        public bool alwaysOnTop { get; set; }
        public string dualTimeCityId { get; set; }
        public string[] worldClockCityIds { get; set; }
        public string analogClockCityId { get; set; }
    }

    internal static class NativeWin32
    {
        public const int WM_NCLBUTTONDOWN = 0xA1;
        public const int HTCAPTION = 0x2;
        public const int HTLEFT = 10;
        public const int HTRIGHT = 11;
        public const int HTTOP = 12;
        public const int HTTOPLEFT = 13;
        public const int HTTOPRIGHT = 14;
        public const int HTBOTTOM = 15;
        public const int HTBOTTOMLEFT = 16;
        public const int HTBOTTOMRIGHT = 17;
        public const int WM_SIZING = 0x0214;
        public const int WMSZ_LEFT = 1;
        public const int WMSZ_RIGHT = 2;
        public const int WMSZ_TOP = 3;
        public const int WMSZ_TOPLEFT = 4;
        public const int WMSZ_TOPRIGHT = 5;
        public const int WMSZ_BOTTOM = 6;
        public const int WMSZ_BOTTOMLEFT = 7;
        public const int WMSZ_BOTTOMRIGHT = 8;
        public const int DWMWA_WINDOW_CORNER_PREFERENCE = 33;
        public const int DWMWCP_ROUND = 2;
        public const int DWMWA_SYSTEMBACKDROP_TYPE = 38;
        public const int DWMSBT_TRANSIENTWINDOW = 3;

        [StructLayout(LayoutKind.Sequential)]
        public struct RECT
        {
            public int Left;
            public int Top;
            public int Right;
            public int Bottom;
        }

        [StructLayout(LayoutKind.Sequential)]
        public struct MARGINS
        {
            public int cxLeftWidth;
            public int cxRightWidth;
            public int cyTopHeight;
            public int cyBottomHeight;
        }

        [DllImport("user32.dll")]
        public static extern bool ReleaseCapture();

        [DllImport("user32.dll")]
        public static extern IntPtr SendMessage(IntPtr hWnd, int Msg, int wParam, int lParam);

        [DllImport("dwmapi.dll")]
        public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

        [DllImport("dwmapi.dll")]
        public static extern int DwmExtendFrameIntoClientArea(IntPtr hWnd, ref MARGINS pMarInset);

        [DllImport("user32.dll")]
        public static extern bool SetProcessDPIAware();

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        public static extern bool SetDllDirectory(string lpPathName);

        public static void ApplyGlassAndRoundCorners(IntPtr handle)
        {
            try
            {
                int round = DWMWCP_ROUND;
                DwmSetWindowAttribute(handle, DWMWA_WINDOW_CORNER_PREFERENCE, ref round, sizeof(int));
                MARGINS margins = new MARGINS { cxLeftWidth = -1, cxRightWidth = -1, cyTopHeight = -1, cyBottomHeight = -1 };
                DwmExtendFrameIntoClientArea(handle, ref margins);
                int backdrop = DWMSBT_TRANSIENTWINDOW;
                DwmSetWindowAttribute(handle, DWMWA_SYSTEMBACKDROP_TYPE, ref backdrop, sizeof(int));
            }
            catch { }
        }
    }

    internal sealed class HostForm : Form
    {
        public WebView2 WebView { get; private set; }
        public string Route { get; private set; }
        public string InstanceId { get; set; }
        public bool HideInsteadOfClose { get; set; }
        public bool KeepOpenOnDeactivate { get; set; }
        public int BaseWidth { get; set; }
        public int BaseHeight { get; set; }
        public bool ProportionalResize { get; set; }
        private readonly string _initialUrl;
        private readonly CoreWebView2Environment _env;
        private readonly string _distDir;
        private readonly Action<HostForm, string> _onMessage;

        public HostForm(
            CoreWebView2Environment env,
            string distDir,
            string route,
            string initialUrl,
            int width,
            int height,
            Action<HostForm, string> onMessage)
        {
            _env = env;
            _distDir = distDir;
            Route = route;
            _initialUrl = initialUrl;
            _onMessage = onMessage;

            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.Manual;
            Size = new Size(width, height);
            BackColor = Color.FromArgb(26, 28, 36);
            AllowTransparency = false;

            WebView = new WebView2
            {
                Dock = DockStyle.Fill,
                DefaultBackgroundColor = Color.Transparent
            };
            Controls.Add(WebView);

            Load += HostForm_Load;
            Deactivate += HostForm_Deactivate;
            FormClosing += HostForm_FormClosing;
        }

        private void HostForm_Deactivate(object sender, EventArgs e)
        {
            if (HideInsteadOfClose && !KeepOpenOnDeactivate && Visible)
            {
                Hide();
            }
        }

        private void HostForm_FormClosing(object sender, FormClosingEventArgs e)
        {
            if (HideInsteadOfClose && e.CloseReason == CloseReason.UserClosing)
            {
                e.Cancel = true;
                Hide();
            }
        }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            NativeWin32.ApplyGlassAndRoundCorners(Handle);
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == NativeWin32.WM_SIZING && ProportionalResize && BaseWidth > 0 && BaseHeight > 0)
            {
                var r = (NativeWin32.RECT)Marshal.PtrToStructure(m.LParam, typeof(NativeWin32.RECT));
                int edge = m.WParam.ToInt32();
                double rw = Math.Max(1, r.Right - r.Left);
                double rh = Math.Max(1, r.Bottom - r.Top);
                double rawScale;
                if (edge == NativeWin32.WMSZ_TOP || edge == NativeWin32.WMSZ_BOTTOM)
                {
                    rawScale = rh / BaseHeight;
                }
                else if (edge == NativeWin32.WMSZ_LEFT || edge == NativeWin32.WMSZ_RIGHT)
                {
                    rawScale = rw / BaseWidth;
                }
                else
                {
                    rawScale = Math.Max(rw / BaseWidth, rh / BaseHeight);
                }

                double s = Math.Max(0.65, Math.Min(2.5, rawScale));
                int newW = (int)Math.Round(BaseWidth * s);
                int newH = (int)Math.Round(BaseHeight * s);
                bool anchorRight = edge == NativeWin32.WMSZ_LEFT || edge == NativeWin32.WMSZ_TOPLEFT || edge == NativeWin32.WMSZ_BOTTOMLEFT;
                bool anchorBottom = edge == NativeWin32.WMSZ_TOP || edge == NativeWin32.WMSZ_TOPLEFT || edge == NativeWin32.WMSZ_TOPRIGHT;

                if (anchorRight) r.Left = r.Right - newW;
                else r.Right = r.Left + newW;

                if (anchorBottom) r.Top = r.Bottom - newH;
                else r.Bottom = r.Top + newH;

                Marshal.StructureToPtr(r, m.LParam, false);
                m.Result = (IntPtr)1;
                return;
            }
            base.WndProc(ref m);
        }

        private async void HostForm_Load(object sender, EventArgs e)
        {
            try
            {
                await WebView.EnsureCoreWebView2Async(_env);
                var core = WebView.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.AreDevToolsEnabled = false;
                core.SetVirtualHostNameToFolderMapping(
                    "dalcalendar.app",
                    _distDir,
                    CoreWebView2HostResourceAccessKind.Allow);
                core.WebMessageReceived += (s, args) =>
                {
                    _onMessage(this, args.WebMessageAsJson);
                };
                WebView.Source = new Uri(_initialUrl);
            }
            catch (Exception ex)
            {
                MessageBox.Show("Failed to initialize WebView2: " + ex.Message, "DalCalendar");
            }
        }

        public void NavigateTo(string url)
        {
            if (WebView.CoreWebView2 != null)
            {
                WebView.CoreWebView2.Navigate(url);
            }
        }

        public void PostJson(object payload)
        {
            if (IsDisposed || WebView.IsDisposed || WebView.CoreWebView2 == null) return;
            try
            {
                var json = new JavaScriptSerializer { MaxJsonLength = 16 * 1024 * 1024 }.Serialize(payload);
                WebView.CoreWebView2.PostWebMessageAsJson(json);
            }
            catch { }
        }
    }

    internal sealed class DalTrayContext : ApplicationContext
    {
        private static readonly string AppVersion = Assembly.GetExecutingAssembly().GetName().Version.ToString(3);
        private static readonly Dictionary<string, string> WidgetFamilies = new Dictionary<string, string>
        {
            { "DalCalendarWidget01_TodayGlass", "small" },
            { "DalCalendarWidget02_NowruzRing", "small" },
            { "DalCalendarWidget03_DualDateFlip", "small" },
            { "DalCalendarWidget11_TearOffPoster", "small" },
            { "DalCalendarWidget12_FocusedChecklist", "small" },
            { "DalCalendarWidget13_WeatherDualTime", "small" },
            { "DalCalendarWidget21_MiniMonthGrid", "small" },
            { "DalCalendarWidget22_NextEventSpotlight", "small" },
            { "DalCalendarWidget23_HolidayCountdown", "small" },
            { "DalCalendarWidget24_AnalogClock", "small" },
            { "DalCalendarWidget25_QuickLaunchpad", "small" },
            { "DalCalendarWidget26_SeasonsWheel", "small" },
            { "DalCalendarWidget27_TriCalendar", "small" },
            { "DalCalendarWidget28_OverdueRadar", "small" },
            { "DalCalendarWidget29_YearMatrix", "small" },
            { "DalCalendarWidget30_WeatherDay", "small" },
            { "DalCalendarWidget04_TodayAgendaSplit", "medium" },
            { "DalCalendarWidget05_CompactMonthGrid", "medium" },
            { "DalCalendarWidget06_UpNextNowruz", "medium" },
            { "DalCalendarWidget07_HolidaysHorizon", "medium" },
            { "DalCalendarWidget14_WeekStripAgenda", "medium" },
            { "DalCalendarWidget15_WorldClocksBar", "medium" },
            { "DalCalendarWidget16_PersianSeasons", "medium" },
            { "DalCalendarWidget17_QuickActionsOverdue", "medium" },
            { "DalCalendarWidget08_FullMonthlyGlass", "large" },
            { "DalCalendarWidget31_FullMonthlyCrossed", "large" },
            { "DalCalendarWidget18_DualMonthPlanner", "large" },
            { "DalCalendarWidget09_AgendaCommandCenter", "large" },
            { "DalCalendarWidget19_TimeBlocking", "large" },
            { "DalCalendarWidget10_PanoramicBoard", "extraLarge" },
            { "DalCalendarWidget20_YearGlanceBoard", "extraLarge" }
        };

        private readonly string _appDir;
        private readonly string _distDir;
        private readonly string _dataDir;
        private readonly string _layoutPath;
        private readonly JavaScriptSerializer _json = new JavaScriptSerializer { MaxJsonLength = 16 * 1024 * 1024 };

        private CoreWebView2Environment _env;
        private NotifyIcon _tray;
        private Icon _appIcon;
        private HostForm _popupForm;
        private HostForm _galleryForm;
        private HostForm _settingsForm;
        private HostForm _converterForm;
        private HostForm _editorForm;
        private readonly Dictionary<string, HostForm> _widgetForms = new Dictionary<string, HostForm>();
        private List<PlacedWidgetInstance> _layout = new List<PlacedWidgetInstance>();
        private string _lastNotifDayIso;
        private readonly bool _smokeTest;
        private int _smokeRpcCount;

        public DalTrayContext(string runtimeDir, bool openPopup, bool smokeTest, string deepLinkArg)
        {
            _smokeTest = smokeTest;
            _appDir = runtimeDir;
            _distDir = Path.Combine(_appDir, "dist");
            _dataDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "DalCalendar");
            Directory.CreateDirectory(_dataDir);
            _layoutPath = Path.Combine(_dataDir, "widgets-layout.json");

            string icoPath = Path.Combine(_appDir, "icon.ico");
            _appIcon = File.Exists(icoPath) ? new Icon(icoPath) : SystemIcons.Application;

            InitAsync(openPopup, smokeTest, deepLinkArg);
        }

        private async void InitAsync(bool openPopup, bool smokeTest, string deepLinkArg)
        {
            string userDataFolder = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "DalCalendar",
                "WebView2");
            Directory.CreateDirectory(userDataFolder);
            _env = await CoreWebView2Environment.CreateAsync(null, userDataFolder);

            CreateTray();
            LoadOrCreateInitialLayout();
            foreach (var inst in _layout)
            {
                SpawnWidgetForm(inst);
            }

            if (openPopup)
            {
                TogglePopup(null);
            }
            if (!string.IsNullOrEmpty(deepLinkArg))
            {
                HandleDeepLink(deepLinkArg);
            }

            SystemEvents.UserPreferenceChanged += (s, e) => BroadcastEvent("dal:files-changed", null);

            if (smokeTest)
            {
                var t = new System.Windows.Forms.Timer { Interval = 5000 };
                t.Tick += (s, e) =>
                {
                    t.Stop();
                    File.WriteAllText(Path.Combine(Path.GetTempPath(), "dal-smoke.txt"), "RPC_COUNT=" + _smokeRpcCount);
                    ExitApp();
                };
                t.Start();
            }
        }

        private static Size FamilyDimensions(string family)
        {
            switch (family)
            {
                case "medium": return new Size(382, 184);
                case "large": return new Size(382, 382);
                case "extraLarge": return new Size(780, 382);
                default: return new Size(184, 184);
            }
        }

        private static double ClampWidgetScale(double scale)
        {
            if (scale <= 0 || double.IsNaN(scale) || double.IsInfinity(scale)) return 1.0;
            return Math.Round(Math.Max(0.65, Math.Min(2.5, scale)), 3);
        }

        private static int ResizeHitTestForEdge(string edge)
        {
            switch (edge)
            {
                case "left": return NativeWin32.HTLEFT;
                case "right": return NativeWin32.HTRIGHT;
                case "top": return NativeWin32.HTTOP;
                case "topLeft": return NativeWin32.HTTOPLEFT;
                case "topRight": return NativeWin32.HTTOPRIGHT;
                case "bottom": return NativeWin32.HTBOTTOM;
                case "bottomLeft": return NativeWin32.HTBOTTOMLEFT;
                default: return NativeWin32.HTBOTTOMRIGHT;
            }
        }

        private static string BuildRouteUrl(string route, Dictionary<string, string> query)
        {
            var sb = new StringBuilder("https://dalcalendar.app/index.html#/?route=");
            sb.Append(Uri.EscapeDataString(route));
            if (query != null)
            {
                foreach (var kv in query)
                {
                    sb.Append('&').Append(Uri.EscapeDataString(kv.Key)).Append('=').Append(Uri.EscapeDataString(kv.Value ?? ""));
                }
            }
            return sb.ToString();
        }

        private bool IsSystemDark()
        {
            try
            {
                using (var key = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize"))
                {
                    object val = key != null ? key.GetValue("AppsUseLightTheme") : null;
                    if (val is int) return (int)val == 0;
                }
            }
            catch { }
            return false;
        }

        private bool IsPersianSetting()
        {
            try
            {
                string optPath = Path.Combine(_dataDir, "options.json");
                if (File.Exists(optPath))
                {
                    var dict = _json.Deserialize<Dictionary<string, object>>(File.ReadAllText(optPath, Encoding.UTF8));
                    if (dict != null && dict.ContainsKey("language"))
                    {
                        string lang = Convert.ToString(dict["language"]);
                        if (lang == "fa") return true;
                        if (lang == "en") return false;
                    }
                }
            }
            catch { }
            return CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "fa";
        }

        private void CreateTray()
        {
            _tray = new NotifyIcon
            {
                Icon = _appIcon,
                Text = "DalCalendar",
                Visible = true
            };
            _tray.MouseClick += (s, e) =>
            {
                if (e.Button == MouseButtons.Left) TogglePopup(null);
                else if (e.Button == MouseButtons.Right) ShowTrayMenu();
            };
            _tray.BalloonTipClicked += (s, e) =>
            {
                TogglePopup(_lastNotifDayIso);
            };
        }

        private void ShowTrayMenu()
        {
            bool fa = IsPersianSetting();
            var menu = new ContextMenuStrip();
            menu.Items.Add(fa ? "باز کردن تقویم" : "Open Calendar", null, (s, e) => TogglePopup(null));
            menu.Items.Add(fa ? "کار جدید..." : "New Task...", null, (s, e) => OpenUtility("editor", new Dictionary<string, string> { { "kind", "task" } }));
            menu.Items.Add(fa ? "رویداد جدید..." : "New Event...", null, (s, e) => OpenUtility("editor", new Dictionary<string, string> { { "kind", "event" } }));
            menu.Items.Add(fa ? "تبدیل تاریخ" : "Convert Date", null, (s, e) => OpenUtility("converter", null));
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add(fa ? "گالری ویجت‌های دسکتاپ (۳۱)" : "Desktop Widget Gallery (31)", null, (s, e) => OpenUtility("gallery", null));
            menu.Items.Add(fa ? "تنظیمات" : "Settings...", null, (s, e) => OpenUtility("settings", null));
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add(fa ? "خروج از دال" : "Quit DalCalendar", null, (s, e) => ExitApp());
            menu.Show(Cursor.Position);
        }

        private void LoadOrCreateInitialLayout()
        {
            if (File.Exists(_layoutPath))
            {
                try
                {
                    var loaded = _json.Deserialize<List<PlacedWidgetInstance>>(File.ReadAllText(_layoutPath, Encoding.UTF8));
                    if (loaded != null) { _layout = loaded; return; }
                }
                catch { }
            }

            Rectangle work = Screen.PrimaryScreen.WorkingArea;
            _layout = new List<PlacedWidgetInstance>
            {
                new PlacedWidgetInstance
                {
                    instanceId = Guid.NewGuid().ToString(),
                    kind = "DalCalendarWidget01_TodayGlass",
                    x = work.Right - 184 - 20,
                    y = work.Top + 20,
                    locked = false,
                    alwaysOnTop = false,
                    dualTimeCityId = "tehran-ir",
                    worldClockCityIds = new[] { "tehran-ir", "london-gb", "toronto-ca" },
                    analogClockCityId = "tehran-ir"
                },
                new PlacedWidgetInstance
                {
                    instanceId = Guid.NewGuid().ToString(),
                    kind = "DalCalendarWidget04_TodayAgendaSplit",
                    x = work.Right - 382 - 20,
                    y = work.Top + 20 + 184 + 14,
                    locked = false,
                    alwaysOnTop = false,
                    dualTimeCityId = "tehran-ir",
                    worldClockCityIds = new[] { "tehran-ir", "london-gb", "toronto-ca" },
                    analogClockCityId = "tehran-ir"
                }
            };
            SaveLayout();
        }

        private void SaveLayout()
        {
            WriteAtomic(_layoutPath, _json.Serialize(_layout));
        }

        private void SpawnWidgetForm(PlacedWidgetInstance inst)
        {
            string family = WidgetFamilies.ContainsKey(inst.kind) ? WidgetFamilies[inst.kind] : "small";
            Size baseDim = FamilyDimensions(family);
            double scale = ClampWidgetScale(inst.scale);
            inst.scale = scale;
            int w = (int)Math.Round(baseDim.Width * scale);
            int h = (int)Math.Round(baseDim.Height * scale);
            string url = BuildRouteUrl("widget", new Dictionary<string, string>
            {
                { "instanceId", inst.instanceId },
                { "kind", inst.kind }
            });

            var form = new HostForm(_env, _distDir, "widget", url, w, h, HandleWebMessage)
            {
                InstanceId = inst.instanceId,
                ShowInTaskbar = false,
                TopMost = inst.alwaysOnTop,
                Location = new Point(inst.x, inst.y),
                BaseWidth = baseDim.Width,
                BaseHeight = baseDim.Height,
                ProportionalResize = true
            };
            form.Move += (s, e) =>
            {
                inst.x = form.Location.X;
                inst.y = form.Location.Y;
                SaveLayout();
            };
            form.ResizeEnd += (s, e) =>
            {
                inst.scale = ClampWidgetScale((double)form.Width / baseDim.Width);
                inst.x = form.Location.X;
                inst.y = form.Location.Y;
                SaveLayout();
                BroadcastEvent("dal:files-changed", null);
            };
            form.FormClosed += (s, e) => _widgetForms.Remove(inst.instanceId);
            _widgetForms[inst.instanceId] = form;
            form.Show();
        }

        private void TogglePopup(string dayIso)
        {
            bool keepOpen = true;
            try
            {
                string optPath = Path.Combine(_dataDir, "options.json");
                if (File.Exists(optPath))
                {
                    var dict = _json.Deserialize<Dictionary<string, object>>(File.ReadAllText(optPath, Encoding.UTF8));
                    if (dict != null && dict.ContainsKey("keepPopupOpen")) keepOpen = Convert.ToBoolean(dict["keepPopupOpen"]);
                }
            }
            catch { }

            var q = string.IsNullOrEmpty(dayIso) ? null : new Dictionary<string, string> { { "day", dayIso } };
            string url = BuildRouteUrl("popup", q);

            if (_popupForm != null && !_popupForm.IsDisposed)
            {
                _popupForm.KeepOpenOnDeactivate = keepOpen;
                if (_popupForm.Visible && string.IsNullOrEmpty(dayIso))
                {
                    _popupForm.Hide();
                    return;
                }
                if (!string.IsNullOrEmpty(dayIso)) _popupForm.NavigateTo(url);
                PositionPopup(_popupForm);
                _popupForm.Show();
                _popupForm.Activate();
                return;
            }

            _popupForm = new HostForm(_env, _distDir, "popup", url, 374, 620, HandleWebMessage)
            {
                ShowInTaskbar = false,
                TopMost = true,
                HideInsteadOfClose = true,
                KeepOpenOnDeactivate = keepOpen
            };
            PositionPopup(_popupForm);
            _popupForm.Show();
            _popupForm.Activate();
        }

        private static void PositionPopup(Form f)
        {
            Rectangle work = Screen.PrimaryScreen.WorkingArea;
            f.Location = new Point(work.Right - f.Width - 12, work.Bottom - f.Height - 12);
        }

        private void OpenUtility(string route, Dictionary<string, string> query)
        {
            HostForm existing = null;
            int w = 490, h = 520;
            if (route == "gallery") { existing = _galleryForm; w = 920; h = 680; }
            else if (route == "settings") { existing = _settingsForm; w = 660; h = 620; }
            else if (route == "converter") { existing = _converterForm; w = 440; h = 390; }
            else if (route == "editor") { existing = _editorForm; w = 490; h = 520; }

            string url = BuildRouteUrl(route, query);
            if (existing != null && !existing.IsDisposed)
            {
                if (query != null && query.Count > 0) existing.NavigateTo(url);
                existing.Show();
                existing.Activate();
                return;
            }

            Rectangle work = Screen.PrimaryScreen.WorkingArea;
            var form = new HostForm(_env, _distDir, route, url, w, h, HandleWebMessage)
            {
                Icon = _appIcon,
                Text = "DalCalendar",
                ShowInTaskbar = true,
                Location = new Point(work.Left + (work.Width - w) / 2, work.Top + (work.Height - h) / 2)
            };
            form.FormClosed += (s, e) =>
            {
                if (route == "gallery") _galleryForm = null;
                else if (route == "settings") _settingsForm = null;
                else if (route == "converter") _converterForm = null;
                else if (route == "editor") _editorForm = null;
            };
            if (route == "gallery") _galleryForm = form;
            else if (route == "settings") _settingsForm = form;
            else if (route == "converter") _converterForm = form;
            else if (route == "editor") _editorForm = form;
            form.Show();
            form.Activate();
        }

        private void HandleDeepLink(string rawUrl)
        {
            try
            {
                var uri = new Uri(rawUrl);
                if (!uri.Scheme.Equals("dalcalendar", StringComparison.OrdinalIgnoreCase)) return;
                string host = uri.Host.ToLowerInvariant();
                if (host == "today") TogglePopup(null);
                else if (host == "day") TogglePopup(uri.AbsolutePath.Trim('/'));
                else if (host == "new")
                {
                    var q = ParseQuery(uri.Query);
                    OpenUtility("editor", q);
                }
                else if (host == "convert")
                {
                    var q = ParseQuery(uri.Query);
                    OpenUtility("converter", q);
                }
            }
            catch { }
        }

        private static Dictionary<string, string> ParseQuery(string query)
        {
            var dict = new Dictionary<string, string>();
            if (string.IsNullOrEmpty(query)) return dict;
            foreach (string part in query.TrimStart('?').Split('&'))
            {
                var kv = part.Split(new[] { '=' }, 2);
                if (kv.Length == 2) dict[Uri.UnescapeDataString(kv[0])] = Uri.UnescapeDataString(kv[1]);
            }
            return dict;
        }

        private void ShowWidgetContextMenu(HostForm sender, string instanceId)
        {
            var inst = _layout.Find(w => w.instanceId == instanceId);
            if (inst == null) return;
            bool fa = IsPersianSetting();

            var menu = new ContextMenuStrip();
            var lockItem = new ToolStripMenuItem(fa ? "قفل‌کردن جایگاه" : "Lock Position") { Checked = inst.locked };
            lockItem.Click += (s, e) =>
            {
                inst.locked = !inst.locked;
                SaveLayout();
                BroadcastEvent("dal:files-changed", null);
            };
            var topItem = new ToolStripMenuItem(fa ? "نمایش روی همه پنجره‌ها" : "Always on Top") { Checked = inst.alwaysOnTop };
            topItem.Click += (s, e) =>
            {
                inst.alwaysOnTop = !inst.alwaysOnTop;
                sender.TopMost = inst.alwaysOnTop;
                SaveLayout();
                BroadcastEvent("dal:files-changed", null);
            };
            var resetSizeItem = new ToolStripMenuItem(fa ? "بازنشانی اندازه" : "Reset Size")
            {
                Enabled = Math.Abs(ClampWidgetScale(inst.scale) - 1.0) > 0.01
            };
            resetSizeItem.Click += (s, e) =>
            {
                string fam = WidgetFamilies.ContainsKey(inst.kind) ? WidgetFamilies[inst.kind] : "small";
                Size baseDim = FamilyDimensions(fam);
                inst.scale = 1.0;
                sender.Size = baseDim;
                SaveLayout();
                BroadcastEvent("dal:files-changed", null);
            };
            menu.Items.Add(lockItem);
            menu.Items.Add(topItem);
            menu.Items.Add(resetSizeItem);
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add(fa ? "افزودن ویجت دیگر..." : "Add Another Widget...", null, (s, e) => OpenUtility("gallery", null));
            menu.Items.Add(fa ? "تنظیمات ظاهر ویجت‌ها..." : "Customize Widget Style...", null, (s, e) => OpenUtility("settings", new Dictionary<string, string> { { "tab", "widgets" } }));
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add(fa ? "حذف این ویجت" : "Remove Widget", null, (s, e) =>
            {
                _layout.RemoveAll(w => w.instanceId == instanceId);
                SaveLayout();
                sender.Close();
                BroadcastEvent("dal:files-changed", null);
            });
            menu.Show(Cursor.Position);
        }

        private void BroadcastEvent(string eventName, object data)
        {
            var payload = new Dictionary<string, object> { { "event", eventName }, { "data", data } };
            foreach (var form in new[] { _popupForm, _galleryForm, _settingsForm, _converterForm, _editorForm })
            {
                if (form != null && !form.IsDisposed) form.PostJson(payload);
            }
            foreach (var form in _widgetForms.Values)
            {
                if (form != null && !form.IsDisposed) form.PostJson(payload);
            }
        }

        private static void WriteAtomic(string filePath, string content)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(filePath));
            string tmp = filePath + ".tmp-" + Process.GetCurrentProcess().Id + "-" + DateTime.UtcNow.Ticks;
            File.WriteAllText(tmp, content, new UTF8Encoding(false));
            if (File.Exists(filePath)) File.Delete(filePath);
            File.Move(tmp, filePath);
        }

        private string SafeDataPath(string fileName)
        {
            string clean = Path.GetFileName(fileName ?? "");
            return Path.Combine(_dataDir, clean);
        }

        private void HandleWebMessage(HostForm sender, string rawJson)
        {
            Dictionary<string, object> msg;
            try { msg = _json.Deserialize<Dictionary<string, object>>(rawJson); }
            catch { return; }
            if (msg == null || !msg.ContainsKey("type")) return;

            string type = Convert.ToString(msg["type"]);
            object id = msg.ContainsKey("id") ? msg["id"] : null;
            var args = msg.ContainsKey("args") ? msg["args"] as Dictionary<string, object> : null;
            object result = null;

            try
            {
                switch (type)
                {
                    case "getHostInfo":
                        _smokeRpcCount++;
                        if (_smokeTest && _smokeRpcCount >= 2)
                        {
                            File.WriteAllText(Path.Combine(Path.GetTempPath(), "dal-smoke.txt"), "RPC_COUNT=" + _smokeRpcCount);
                            var doneTimer = new System.Windows.Forms.Timer { Interval = 300 };
                            doneTimer.Tick += (s, e) => { doneTimer.Stop(); ExitApp(); };
                            doneTimer.Start();
                        }
                        var inst = !string.IsNullOrEmpty(sender.InstanceId) ? _layout.Find(w => w.instanceId == sender.InstanceId) : null;
                        result = new Dictionary<string, object>
                        {
                            { "systemDark", IsSystemDark() },
                            { "appVersion", AppVersion },
                            { "systemPersian", CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "fa" },
                            { "layout", _layout },
                            { "instance", inst }
                        };
                        break;

                    case "readFile":
                    {
                        string p = SafeDataPath(Convert.ToString(args["name"]));
                        result = File.Exists(p) ? File.ReadAllText(p, Encoding.UTF8) : null;
                        break;
                    }

                    case "writeFile":
                    {
                        string p = SafeDataPath(Convert.ToString(args["name"]));
                        WriteAtomic(p, Convert.ToString(args["content"]) ?? "");
                        if (args.ContainsKey("broadcast") && Convert.ToBoolean(args["broadcast"]))
                        {
                            BroadcastEvent("dal:files-changed", null);
                        }
                        result = true;
                        break;
                    }

                    case "deleteFile":
                    {
                        string p = SafeDataPath(Convert.ToString(args["name"]));
                        if (File.Exists(p)) File.Delete(p);
                        result = true;
                        break;
                    }

                    case "broadcastRefresh":
                        BroadcastEvent("dal:files-changed", null);
                        result = true;
                        break;

                    case "startDrag":
                    {
                        var dragged = _layout.Find(w => w.instanceId == sender.InstanceId);
                        if (dragged != null && dragged.locked) break;
                        NativeWin32.ReleaseCapture();
                        NativeWin32.SendMessage(sender.Handle, NativeWin32.WM_NCLBUTTONDOWN, NativeWin32.HTCAPTION, 0);
                        break;
                    }

                    case "startResize":
                    {
                        string instId = args != null && args.ContainsKey("instanceId") ? Convert.ToString(args["instanceId"]) : sender.InstanceId;
                        var resized = _layout.Find(w => w.instanceId == instId);
                        if (resized != null && resized.locked) break;
                        string edge = args != null && args.ContainsKey("edge") ? Convert.ToString(args["edge"]) : "bottomRight";
                        int ht = ResizeHitTestForEdge(edge);
                        Point pt = Cursor.Position;
                        int lParam = (pt.Y << 16) | (pt.X & 0xFFFF);
                        NativeWin32.ReleaseCapture();
                        NativeWin32.SendMessage(sender.Handle, NativeWin32.WM_NCLBUTTONDOWN, ht, lParam);
                        result = true;
                        break;
                    }

                    case "openWindow":
                    {
                        string route = Convert.ToString(args["route"]);
                        var q = new Dictionary<string, string>();
                        if (args.ContainsKey("params") && args["params"] is Dictionary<string, object>)
                        {
                            var pDict = (Dictionary<string, object>)args["params"];
                            foreach (var kv in pDict) q[kv.Key] = Convert.ToString(kv.Value);
                        }
                        OpenUtility(route, q);
                        result = true;
                        break;
                    }

                    case "openDeepLink":
                        HandleDeepLink(Convert.ToString(args["url"]));
                        result = true;
                        break;

                    case "closeSelf":
                        if (sender == _popupForm) sender.Hide();
                        else sender.Close();
                        result = true;
                        break;

                    case "pinWidget":
                    {
                        string kind = Convert.ToString(args["kind"]);
                        string fam = WidgetFamilies.ContainsKey(kind) ? WidgetFamilies[kind] : "small";
                        Size dim = FamilyDimensions(fam);
                        Rectangle work = Screen.PrimaryScreen.WorkingArea;
                        int offset = (_layout.Count % 6) * 26;
                        var created = new PlacedWidgetInstance
                        {
                            instanceId = Guid.NewGuid().ToString(),
                            kind = kind,
                            x = Math.Max(work.Left + 16, work.Left + (work.Width - dim.Width) / 2 + offset),
                            y = Math.Max(work.Top + 16, work.Top + (work.Height - dim.Height) / 2 + offset),
                            scale = 1.0,
                            locked = false,
                            alwaysOnTop = false,
                            dualTimeCityId = "tehran-ir",
                            worldClockCityIds = new[] { "tehran-ir", "london-gb", "toronto-ca" },
                            analogClockCityId = "tehran-ir"
                        };
                        _layout.Add(created);
                        SaveLayout();
                        SpawnWidgetForm(created);
                        BroadcastEvent("dal:files-changed", null);
                        result = created;
                        break;
                    }

                    case "removeWidget":
                    {
                        string instId = Convert.ToString(args["instanceId"]);
                        _layout.RemoveAll(w => w.instanceId == instId);
                        SaveLayout();
                        HostForm f;
                        if (_widgetForms.TryGetValue(instId, out f)) f.Close();
                        BroadcastEvent("dal:files-changed", null);
                        result = true;
                        break;
                    }

                    case "updateWidgetInstance":
                    {
                        string instId = Convert.ToString(args["instanceId"]);
                        var patch = args["patch"] as Dictionary<string, object>;
                        var target = _layout.Find(w => w.instanceId == instId);
                        if (target != null && patch != null)
                        {
                            if (patch.ContainsKey("locked")) target.locked = Convert.ToBoolean(patch["locked"]);
                            if (patch.ContainsKey("alwaysOnTop"))
                            {
                                target.alwaysOnTop = Convert.ToBoolean(patch["alwaysOnTop"]);
                                HostForm f;
                                if (_widgetForms.TryGetValue(instId, out f)) f.TopMost = target.alwaysOnTop;
                            }
                            if (patch.ContainsKey("scale"))
                            {
                                target.scale = ClampWidgetScale(Convert.ToDouble(patch["scale"], CultureInfo.InvariantCulture));
                                HostForm f;
                                if (_widgetForms.TryGetValue(instId, out f) && f.BaseWidth > 0 && f.BaseHeight > 0)
                                {
                                    f.Size = new Size(
                                        (int)Math.Round(f.BaseWidth * target.scale),
                                        (int)Math.Round(f.BaseHeight * target.scale));
                                }
                            }
                            if (patch.ContainsKey("dualTimeCityId")) target.dualTimeCityId = Convert.ToString(patch["dualTimeCityId"]);
                            if (patch.ContainsKey("analogClockCityId")) target.analogClockCityId = Convert.ToString(patch["analogClockCityId"]);
                            if (patch.ContainsKey("worldClockCityIds") && patch["worldClockCityIds"] is System.Collections.ArrayList)
                            {
                                var arr = (System.Collections.ArrayList)patch["worldClockCityIds"];
                                var list = new List<string>();
                                foreach (var item in arr) list.Add(Convert.ToString(item));
                                target.worldClockCityIds = list.ToArray();
                            }
                            SaveLayout();
                            BroadcastEvent("dal:files-changed", null);
                        }
                        result = target;
                        break;
                    }

                    case "showWidgetContextMenu":
                        ShowWidgetContextMenu(sender, Convert.ToString(args["instanceId"]));
                        result = true;
                        break;

                    case "showSaveDialog":
                    {
                        using (var dlg = new SaveFileDialog
                        {
                            FileName = Convert.ToString(args["defaultName"]),
                            Filter = Convert.ToString(args["filterName"]) + "|*." + Convert.ToString(args["ext"])
                        })
                        {
                            if (dlg.ShowDialog(sender) == DialogResult.OK)
                            {
                                string text = Convert.ToString(args["content"]) ?? "";
                                bool bom = args.ContainsKey("bom") && Convert.ToBoolean(args["bom"]);
                                File.WriteAllText(dlg.FileName, text, new UTF8Encoding(bom));
                                result = true;
                            }
                            else result = false;
                        }
                        break;
                    }

                    case "showOpenDialog":
                    {
                        using (var dlg = new OpenFileDialog
                        {
                            Filter = Convert.ToString(args["filterName"]) + "|*." + Convert.ToString(args["ext"])
                        })
                        {
                            if (dlg.ShowDialog(sender) == DialogResult.OK)
                            {
                                result = File.ReadAllText(dlg.FileName, Encoding.UTF8);
                            }
                        }
                        break;
                    }

                    case "copyText":
                        Clipboard.SetText(Convert.ToString(args["text"]) ?? "");
                        result = true;
                        break;

                    case "getAutoLaunch":
                        using (var rk = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run", false))
                        {
                            result = rk != null && rk.GetValue("DalCalendar") != null;
                        }
                        break;

                    case "setAutoLaunch":
                    {
                        bool en = Convert.ToBoolean(args["enabled"]);
                        using (var rk = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run", true))
                        {
                            if (rk != null)
                            {
                                if (en) rk.SetValue("DalCalendar", "\"" + Application.ExecutablePath + "\"");
                                else rk.DeleteValue("DalCalendar", false);
                            }
                        }
                        result = en;
                        break;
                    }

                    case "setTrayTooltip":
                    {
                        if (_tray != null)
                        {
                            string tip = Convert.ToString(args["text"]) ?? "DalCalendar";
                            _tray.Text = tip.Length > 63 ? tip.Substring(0, 63) : tip;
                        }
                        result = true;
                        break;
                    }

                    case "notify":
                    {
                        _lastNotifDayIso = Convert.ToString(args["dayIso"]);
                        _tray.ShowBalloonTip(4000, Convert.ToString(args["title"]), Convert.ToString(args["body"]), ToolTipIcon.Info);
                        result = true;
                        break;
                    }

                    case "openExternal":
                        Process.Start(new ProcessStartInfo(Convert.ToString(args["url"])) { UseShellExecute = true });
                        result = true;
                        break;

                    case "quit":
                        ExitApp();
                        break;
                }
            }
            catch (Exception ex)
            {
                if (id != null)
                {
                    sender.PostJson(new Dictionary<string, object> { { "replyTo", id }, { "error", ex.Message } });
                }
                return;
            }

            if (id != null)
            {
                sender.PostJson(new Dictionary<string, object> { { "replyTo", id }, { "result", result } });
            }
        }

        private void ExitApp()
        {
            if (_tray != null)
            {
                _tray.Visible = false;
                _tray.Dispose();
            }
            Application.Exit();
        }
    }

    internal static class AppRunner
    {
        [MethodImpl(MethodImplOptions.NoInlining)]
        public static void Run(string runtimeDir, bool openPopup, bool smokeTest, string deepLink)
        {
            Application.Run(new DalTrayContext(runtimeDir, openPopup, smokeTest, deepLink));
        }
    }

    internal static class Program
    {
        private static string _resolvedRuntimeDir;

        private static string EnsureRuntimeExtracted()
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            if (File.Exists(Path.Combine(baseDir, "WebView2Loader.dll")) &&
                File.Exists(Path.Combine(baseDir, "dist", "index.html")))
            {
                return baseDir;
            }

            var asm = Assembly.GetExecutingAssembly();
            using (Stream res = asm.GetManifestResourceStream("DalCalendar.payload.zip"))
            {
                if (res == null) return baseDir;
                byte[] bytes;
                using (var ms = new MemoryStream())
                {
                    res.CopyTo(ms);
                    bytes = ms.ToArray();
                }

                string hash;
                using (var sha = SHA256.Create())
                {
                    byte[] digest = sha.ComputeHash(bytes);
                    hash = BitConverter.ToString(digest).Replace("-", "").Substring(0, 12).ToLowerInvariant();
                }

                string runtimeDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "DalCalendar",
                    "runtime",
                    hash);
                string marker = Path.Combine(runtimeDir, ".ready");

                if (!File.Exists(marker))
                {
                    string staging = runtimeDir + ".tmp-" + Process.GetCurrentProcess().Id;
                    if (Directory.Exists(staging)) Directory.Delete(staging, true);
                    Directory.CreateDirectory(staging);

                    using (var ms = new MemoryStream(bytes))
                    using (var zip = new ZipArchive(ms, ZipArchiveMode.Read))
                    {
                        foreach (var entry in zip.Entries)
                        {
                            string dest = Path.GetFullPath(Path.Combine(staging, entry.FullName));
                            if (string.IsNullOrEmpty(entry.Name))
                            {
                                Directory.CreateDirectory(dest);
                                continue;
                            }
                            Directory.CreateDirectory(Path.GetDirectoryName(dest));
                            using (var inStream = entry.Open())
                            using (var outStream = File.Create(dest))
                            {
                                inStream.CopyTo(outStream);
                            }
                        }
                    }

                    if (!Directory.Exists(runtimeDir))
                    {
                        Directory.CreateDirectory(Path.GetDirectoryName(runtimeDir));
                        Directory.Move(staging, runtimeDir);
                    }
                    else
                    {
                        try { Directory.Delete(staging, true); } catch { }
                    }
                    File.WriteAllText(marker, hash);
                }

                return runtimeDir;
            }
        }

        [STAThread]
        private static void Main(string[] args)
        {
            NativeWin32.SetProcessDPIAware();
            bool createdNew;
            using (var mutex = new Mutex(true, @"Local\DalCalendarWindowsMutex", out createdNew))
            {
                if (!createdNew) return;
                _resolvedRuntimeDir = EnsureRuntimeExtracted();
                NativeWin32.SetDllDirectory(_resolvedRuntimeDir);
                AppDomain.CurrentDomain.AssemblyResolve += (sender, eventArgs) =>
                {
                    string simpleName = new AssemblyName(eventArgs.Name).Name + ".dll";
                    string candidate = Path.Combine(_resolvedRuntimeDir, simpleName);
                    return File.Exists(candidate) ? Assembly.LoadFrom(candidate) : null;
                };

                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);

                bool openPopup = Array.Exists(args, a => a == "--open");
                bool smokeTest = Array.Exists(args, a => a == "--smoke-test");
                string deepLink = Array.Find(args, a => a.StartsWith("dalcalendar://", StringComparison.OrdinalIgnoreCase));

                AppRunner.Run(_resolvedRuntimeDir, openPopup, smokeTest, deepLink);
            }
        }
    }
}
