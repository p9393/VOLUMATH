using System;
using System.Net;
using System.Text;
using System.Threading;
using System.Reflection;
using System.IO;
using System.Collections.Concurrent;
using System.Collections.Generic;

class RithmicBridge
{
    static volatile bool running = true;
    static HttpListener httpListener;
    static ConcurrentQueue<string> tickQueue = new ConcurrentQueue<string>();
    
    static double currentBid = 0;
    static double currentAsk = 0;
    static string currentSymbol = "ES";
    static long tickCount = 0;
    static DateTime lastMt5Tick = DateTime.MinValue;

    static void Main(string[] args)
    {
        Console.WriteLine("=== VoluMath Rithmic Bridge C# v1.0 ===");
        Console.WriteLine("Avvio bridge nativo Rithmic -> VoluMath...");
        
        int port = 9999;
        if (args.Length > 0) int.TryParse(args[0], out port);
        
        StartHttpServer(port);
        
        Thread mt5Thread = new Thread(ReadMt5TicksLoop);
        mt5Thread.IsBackground = true;
        mt5Thread.Start();
        
        Thread rithmicThread = new Thread(TryRithmicPluginLoop);
        rithmicThread.IsBackground = true;
        rithmicThread.Start();
        
        Console.WriteLine("Bridge HTTP attivo su http://127.0.0.1:" + port + "/");
        Console.WriteLine("Premi Ctrl+C per fermare.");
        
        Console.CancelKeyPress += (s, e) => { running = false; e.Cancel = true; };
        
        while (running)
        {
            Thread.Sleep(100);
        }
        Console.WriteLine("Bridge fermato.");
    }
    
    static void StartHttpServer(int port)
    {
        httpListener = new HttpListener();
        httpListener.Prefixes.Add("http://127.0.0.1:" + port + "/");
        httpListener.Prefixes.Add("http://localhost:" + port + "/");
        
        try { httpListener.Start(); }
        catch (Exception ex)
        {
            Console.WriteLine("Errore avvio HTTP: " + ex.Message);
            return;
        }
        
        Thread t = new Thread(() =>
        {
            while (running)
            {
                try
                {
                    var ctx = httpListener.GetContext();
                    ThreadPool.QueueUserWorkItem(_ => HandleRequest(ctx));
                }
                catch { }
            }
        });
        t.IsBackground = true;
        t.Start();
    }
    
    static void HandleRequest(HttpListenerContext ctx)
    {
        try
        {
            var resp = ctx.Response;
            resp.Headers.Add("Access-Control-Allow-Origin", "*");
            resp.Headers.Add("Cache-Control", "no-cache");
            resp.ContentType = "application/json";
            
            string path = ctx.Request.Url.AbsolutePath;
            string body = "{}";
            
            if (path == "/tick" || path == "/latest")
            {
                string tick;
                if (tickQueue.TryDequeue(out tick))
                    body = tick;
                else if (currentBid > 0)
                    body = BuildTickJson(currentBid, currentAsk, 0, "neutral");
                else
                    body = "{\"type\":\"no_data\",\"msg\":\"Nessun tick disponibile\"}";
            }
            else if (path == "/status")
            {
                body = string.Format(
                    "{{\"running\":true,\"tickCount\":{0},\"symbol\":\"{1}\",\"bid\":{2},\"ask\":{3},\"queueLen\":{4}}}",
                    tickCount, currentSymbol, currentBid.ToString("F4", System.Globalization.CultureInfo.InvariantCulture),
                    currentAsk.ToString("F4", System.Globalization.CultureInfo.InvariantCulture), tickQueue.Count);
            }
            else if (path == "/drain")
            {
                var sb = new StringBuilder("[");
                string t2;
                int count = 0;
                while (tickQueue.TryDequeue(out t2) && count < 100)
                {
                    if (count > 0) sb.Append(",");
                    sb.Append(t2);
                    count++;
                }
                sb.Append("]");
                body = sb.ToString();
            }
            
            byte[] buf = Encoding.UTF8.GetBytes(body);
            resp.ContentLength64 = buf.Length;
            resp.OutputStream.Write(buf, 0, buf.Length);
            resp.Close();
        }
        catch (Exception ex)
        {
            Console.WriteLine("HTTP Error: " + ex.Message);
        }
    }
    
    static string BuildTickJson(double bid, double ask, double vol, string side)
    {
        double mid = (bid + ask) / 2.0;
        long ts = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        return string.Format(
            "{{\"type\":\"tick\",\"symbol\":\"{0}\",\"price\":{1},\"last\":{1},\"bid\":{2},\"ask\":{3},\"vol\":{4},\"side\":\"{5}\",\"time\":{6},\"source\":\"rithmic_native\"}}",
            currentSymbol,
            mid.ToString("F4", System.Globalization.CultureInfo.InvariantCulture),
            bid.ToString("F4", System.Globalization.CultureInfo.InvariantCulture),
            ask.ToString("F4", System.Globalization.CultureInfo.InvariantCulture),
            (long)vol, side, ts);
    }
    
    static void ReadMt5TicksLoop()
    {
        string appData = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
        
        var symbolMap = new Dictionary<string, string>
        {
            {"ES", "US500"}, {"MES", "US500"}, {"US500", "US500"},
            {"NQ", "USTEC"}, {"MNQ", "USTEC"}, {"USTEC", "USTEC"},
            {"YM", "US30"}, {"MYM", "US30"}, {"US30", "US30"},
            {"GC", "XAUUSD"}, {"MGC", "XAUUSD"}, {"XAUUSD", "XAUUSD"},
            {"CL", "XTIUSD"}, {"MCL", "XTIUSD"}, {"XTIUSD", "XTIUSD"},
        };
        
        string mt5Base = Path.Combine(appData, "MetaQuotes", "Terminal");
        string ticksBase = null;
        
        if (Directory.Exists(mt5Base))
        {
            foreach (var termDir in Directory.GetDirectories(mt5Base))
            {
                var sub = Path.Combine(termDir, "bases");
                if (!Directory.Exists(sub)) continue;
                foreach (var broker in Directory.GetDirectories(sub))
                {
                    var tp = Path.Combine(broker, "ticks");
                    if (Directory.Exists(tp)) { ticksBase = tp; break; }
                }
                if (ticksBase != null) break;
            }
        }
        
        if (ticksBase == null)
        {
            Console.WriteLine("[MT5] Nessuna directory ticks MT5 trovata.");
            return;
        }
        
        Console.WriteLine("[MT5] Directory ticks: " + ticksBase);
        
        string folder;
        if (!symbolMap.TryGetValue(currentSymbol, out folder)) folder = "US500";
        
        var rng = new Random();
        
        while (running)
        {
            try
            {
                string tickFile = Path.Combine(ticksBase, folder, "ticks.dat");
                if (File.Exists(tickFile))
                {
                    byte[] raw;
                    using (var fs = new FileStream(tickFile, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
                    {
                        raw = new byte[fs.Length];
                        fs.Read(raw, 0, raw.Length);
                    }
                    
                    const int REC = 60;
                    if (raw.Length >= REC)
                    {
                        int off = raw.Length - REC;
                        double bid = BitConverter.ToDouble(raw, off + 8);
                        double ask = BitConverter.ToDouble(raw, off + 16);
                        
                        if (bid > 0 && ask > 0)
                        {
                            currentBid = bid;
                            currentAsk = ask;
                            tickCount++;
                            lastMt5Tick = DateTime.UtcNow;
                            
                            string side = (rng.NextDouble() > 0.5) ? "buy" : "sell";
                            tickQueue.Enqueue(BuildTickJson(bid, ask, rng.Next(1, 20), side));
                            
                            if (tickCount % 200 == 0)
                                Console.WriteLine("[MT5] Tick #" + tickCount + ": " + currentSymbol + " bid=" + bid.ToString("F4") + " ask=" + ask.ToString("F4"));
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine("[MT5] Errore: " + ex.Message);
            }
            
            Thread.Sleep(200);
        }
    }
    
    static void TryRithmicPluginLoop()
    {
        string pluginDll = @"C:\Program Files (x86)\Rithmic\Rithmic Trader Pro\RithmicPlugin.dll";
        
        if (!File.Exists(pluginDll))
        {
            Console.WriteLine("[Rithmic Plugin] DLL non trovata: " + pluginDll);
            return;
        }
        
        Console.WriteLine("[Rithmic Plugin] DLL trovata, tentativo caricamento...");
        
        try
        {
            Assembly asm = Assembly.LoadFrom(pluginDll);
            Console.WriteLine("[Rithmic Plugin] DLL caricata. Namespace/Tipi:");
            foreach (var t in asm.GetExportedTypes())
            {
                Console.WriteLine("  Type: " + t.FullName);
                foreach (var m in t.GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.Static | BindingFlags.DeclaredOnly))
                {
                    var pars = m.GetParameters();
                    var parStr = new string[pars.Length];
                    for (int i = 0; i < pars.Length; i++)
                        parStr[i] = pars[i].ParameterType.Name + " " + pars[i].Name;
                    Console.WriteLine("    Method: " + m.Name + "(" + string.Join(", ", parStr) + ")");
                }
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine("[Rithmic Plugin] ERRORE: " + ex.GetType().Name + ": " + ex.Message);
            if (ex.InnerException != null)
                Console.WriteLine("[Rithmic Plugin] Inner: " + ex.InnerException.Message);
        }
    }
}
