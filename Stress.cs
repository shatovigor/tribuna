using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Reflection;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

class Bootstrap {
    static string sdk;
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr v);
    [STAThread] static int Main(string[] args) {
        try {
            try { SetProcessDpiAwarenessContext(new IntPtr(-4)); } catch(EntryPointNotFoundException){}
            string office=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),@"Microsoft Office\root\Office16\ADDINS\Microsoft Power Query for Excel Integrated\bin");
            string cache=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),@".nuget\packages\microsoft.web.webview2\1.0.2365.46");
            sdk=File.Exists(Path.Combine(office,"Microsoft.Web.WebView2.WinForms.dll"))?office:Path.Combine(cache,@"lib\net462");
            if(!File.Exists(Path.Combine(sdk,"Microsoft.Web.WebView2.WinForms.dll")))throw new Exception("Нет библиотеки WebView2 WinForms. См. START-RU.txt.");
            AppDomain.CurrentDomain.AssemblyResolve+=(o,e)=>{
                string name=new AssemblyName(e.Name).Name;
                if(name!="Microsoft.Web.WebView2.Core" && name!="Microsoft.Web.WebView2.WinForms")return null;
                return Assembly.LoadFrom(Path.Combine(sdk,name+".dll"));
            };
            return Run(args,sdk==office?office:Path.Combine(cache,@"runtimes\win-x64\native"));
        } catch(Exception e) {
            if(args.Length>0 && args[0]=="--check"){File.WriteAllText("window-check.log",e.ToString());return 1;}
            MessageBox.Show(e.GetBaseException().Message,"Трибуна",MessageBoxButtons.OK,MessageBoxIcon.Error);return 1;
        }
    }
    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
    static int Run(string[] args,string path) {
        CoreWebView2Environment.SetLoaderDllFolderPath(path);
        var version=CoreWebView2Environment.GetAvailableBrowserVersionString();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        using(var w=new GameWindow()) {
            if(args.Length>0 && args[0]=="--check"){
                w.Switch(true);if(w.FormBorderStyle!=FormBorderStyle.None)return 3;
                w.Switch(false);if(w.FormBorderStyle!=FormBorderStyle.Sizable)return 4;
                File.WriteAllText("window-check.log","OK "+version);return 0;
            }
            Application.Run(w);
        }
        return 0;
    }
}
class GameWindow:Form {
    readonly WebView2 game=new WebView2();
    const string Url="http://127.0.0.1:18746/";
    static void RecordFailure(string kind){
        try {
            string dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Tribuna");
            Directory.CreateDirectory(dir);
            string log=Path.Combine(dir,"crash.log");
            if(File.Exists(log)&&new FileInfo(log).Length>262144)File.WriteAllText(log,"");
            File.AppendAllText(log,DateTimeOffset.Now.ToString("o")+" 2.3.1 "+kind+Environment.NewLine);
        }catch(IOException){}catch(UnauthorizedAccessException){}
    }
    bool full;
    FormWindowState previous;
    Rectangle restore;
    public GameWindow(){
        Text="Трибуна • Владелец клуба";
        BackColor=Color.FromArgb(10,16,24);
        StartPosition=FormStartPosition.CenterScreen;
        Size=new Size(1280,800);
        MinimumSize=new Size(760,520);
        WindowState=FormWindowState.Maximized;
        game.Dock=DockStyle.Fill;
        game.DefaultBackgroundColor=BackColor;
        Controls.Add(game);
        Shown+=async (sender,args)=>{
            try {
                var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Environment.CurrentDirectory,"stress-profile"));
                await game.EnsureCoreWebView2Async(env);
                var core=game.CoreWebView2;
                core.Settings.AreBrowserAcceleratorKeysEnabled=false;
                core.Settings.AreDefaultContextMenusEnabled=false;
                core.Settings.IsStatusBarEnabled=false;
                core.NavigationStarting+=(o,e)=>{if(e.Uri!=Url)e.Cancel=true;};
                core.NewWindowRequested+=(o,e)=>{e.Handled=true;Uri uri;if(Uri.TryCreate(e.Uri,UriKind.Absolute,out uri)&&uri.Scheme=="https"&&(uri.Host=="www.championat.com"||uri.Host=="football42.ru"))System.Diagnostics.Process.Start(uri.AbsoluteUri);};
                core.WebMessageReceived+=(o,e)=>{
                    if(e.Source!=Url)return;
                    string cmd=e.TryGetWebMessageAsString();
                    if(cmd!=null&&System.Text.RegularExpressions.Regex.IsMatch(cmd,@"^js:[0-9]{1,7}:[0-9]{1,7}$"))RecordFailure(cmd);
                    if(cmd=="toggle")Switch(!full);
                    if(cmd=="exit"&&full)Switch(false);
                    if(cmd=="close")Close();
                };
                core.AddWebResourceRequestedFilter(Url,CoreWebView2WebResourceContext.Document);
                core.WebResourceRequested+=(o,e)=>{
                    if(e.Request.Uri!=Url)return;
                    var html=File.ReadAllBytes(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Owner.html"));
                    e.Response=env.CreateWebResourceResponse(new MemoryStream(html),200,"OK","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store");
                };
                bool recovered=false;
                core.ProcessFailed+=(o,e)=>{
                    RecordFailure(e.ProcessFailedKind.ToString());
                    if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited&&!recovered&&!IsDisposed){
                        recovered=true;
                        BeginInvoke((Action)(()=>{
                            if(IsDisposed||Disposing)return;
                            try{core.Reload();}catch(Exception ex){RecordFailure(ex.GetType().Name);}
                        }));
                    }
                };
                core.NavigationCompleted+=async(o,e)=>{try{File.WriteAllText("result.txt",await core.ExecuteScriptAsync(File.ReadAllText("stress.js")));}catch(Exception ex){File.WriteAllText("result.txt",ex.ToString());}Close();};core.Navigate(Url);
            } catch(Exception e) {if(!IsDisposed){File.WriteAllText("result.txt",e.ToString());Close();}}
        };
    }
    public void Switch(bool enter){
        if(full==enter)return;
        if(enter){
            var monitor=Screen.FromControl(this);
            previous=WindowState;
            restore=previous==FormWindowState.Normal?Bounds:RestoreBounds;
            WindowState=FormWindowState.Normal;
            FormBorderStyle=FormBorderStyle.None;
            Bounds=monitor.Bounds;
        }else{
            FormBorderStyle=FormBorderStyle.Sizable;
            Bounds=restore;
            WindowState=previous;
        }
        full=enter;
        if(game.CoreWebView2!=null)game.CoreWebView2.PostWebMessageAsString(full?"full":"window");
    }
}

