//+------------------------------------------------------------------+
//|                       TPO ADVANCED EURUSD.mq5                     |
//|                     EURUSD — Institutional Grid                  |
//+------------------------------------------------------------------+

#property copyright "Trading ADHD"

#property link      "https://www.mql5.com"

#property version   "3.00"

#property indicator_chart_window

#property indicator_plots 0



#include <Canvas\Canvas.mqh>

#include <Generic\ArrayList.mqh>



//--- enums

enum ENUM_PROFILE_MODE {

   MODE_COLLAPSED,      // Market Profile Classico

   MODE_SPLIT,          // Market Profile Espanso

   MODE_BLOCKS,         // Market Profile a Blocchi

   MODE_BLOCKS_SPLIT    // Market Profile a Blocchi Espanso

};



enum ENUM_COLOR_SCHEME {

   SCHEME_CUSTOM,       // 1. Custom (Usa Colori Sotto)

   SCHEME_WARM,         // 2. Warm / Fuoco

   SCHEME_OCEAN,        // 3. Ocean / Acqua

   SCHEME_FOREST,       // 4. Forest / Natura

   SCHEME_NEON,         // 5. Neon / Cyber

   SCHEME_MONOCHROME,   // 6. Monochrome / Scala di Grigi

   SCHEME_SUNSET,       // 7. Sunset / Tramonto

   SCHEME_CYBERPUNK,    // 8. Cyberpunk / Synthwave

   SCHEME_GOLD,         // 9. Gold / Oro

   SCHEME_AURORA,       // 10. Aurora Boreale

   SCHEME_AUTUMN        // 11. Autumn / Autunno

};



enum ENUM_PROFILE_PERIOD {

   PERIOD_SESSION_DAILY,   // Profilo Giornaliero

   PERIOD_SESSION_WEEKLY,  // Profilo Settimanale

   PERIOD_SESSION_MONTHLY  // Profilo Mensile

};



enum ENUM_VA_LINE_STYLE {
   VA_STYLE_SOLID,    // Linea Continua
   VA_STYLE_DASH,     // Tratteggio
   VA_STYLE_DOT       // Puntini
};



//--- input parameters

input string   Group1             = "=== General Settings ===";

input ENUM_PROFILE_MODE InpDisplayMode = MODE_COLLAPSED;  // Modalita' TPO (Classico o Espanso)

input ENUM_PROFILE_PERIOD InpProfilePeriod = PERIOD_SESSION_DAILY; // Tipo di Sessione

input uint     InpShowSessions    = 30;              // History Sessions To Show

input int      InpTpoMinutes      = 30;              // Minutes per TPO Bracket (Lettera)

input int      InpLetterScale     = 1;               // Letter Profile Scale Multiplier (1=Auto)

input int      InpBlockScale      = 1;               // Block Profile Scale Multiplier (1=Auto)

input string   InpFontName        = "Verdana";       // Font Style (Verdana, Tahoma, Arial)

input string   Group_Grid         = "=== Institutional Grid Resolution ===";

input int      InpTicksPerRow     = 20;              // Ticks Per Row (20 ticks = 0.00020 pt step for EURUSD) – Sartorial: range ~0.0060pt, 30 slot, 5 decimali, Price_Per_Row=0.00020






input string   Group_Vol          = "=== Volume Profile (Ibrido) ===";

input bool     InpShowVolume      = false;           // Mostra Istogramma Volumi

input int      InpVolAlpha        = 100;             // Opacita' Istogramma Volume (0-255)



input string   Group_Heatmap      = "=== TPO 16-Color Heatmap Gradient ===";

input ENUM_COLOR_SCHEME InpColorScheme = SCHEME_CUSTOM; // Tema Colori TPO

input color    InpColor1          = clrDarkOrange;   // Colore 1
input color    InpColor2          = clrGoldenrod;    // Colore 2
input color    InpColor3          = clrYellowGreen;  // Colore 3
input color    InpColor4          = clrLawnGreen;    // Colore 4
input color    InpColor5          = clrMediumAquamarine; // Colore 5
input color    InpColor6          = clrTurquoise;    // Colore 6
input color    InpColor7          = clrSkyBlue;      // Colore 7
input color    InpColor8          = clrDodgerBlue;   // Colore 8
input color    InpColor9          = clrRoyalBlue;    // Colore 9
input color    InpColor10         = clrBlueViolet;   // Colore 10
input color    InpColor11         = clrMediumOrchid; // Colore 11
input color    InpColor12         = clrMediumVioletRed; // Colore 12
input color    InpColor13         = clrDeepPink;     // Colore 13
input color    InpColor14         = clrCrimson;      // Colore 14
input color    InpColor15         = clrFireBrick;    // Colore 15
input color    InpColor16         = clrDarkRed;      // Colore 16



input string   Group3             = "=== Value Area & POC ===";

input int      InpDotSize         = 1;               // Dot Size (Pixels) quadratini VAH/VAL/POC

input double   InpVaPercent       = 0.68;            // Value Area % (68% = 1 deviazione standard — Steidlmayer/CBOT)

input color    InpPocColor        = clrMagenta;      // Point Of Control (POC) Color

input ENUM_VA_LINE_STYLE InpPocLineStyle = VA_STYLE_DOT; // Stile Linea POC

input string   Group_Golden       = "=== POC Istituzionali (Tempo, Volume, Delta) ===";
input bool     InpEnableGoldenPOC = true;            // Abilita riconoscimento Golden POC (Volumi + Tempo + VA)
input int      InpGoldenPOCTolTicks = 1;           // Golden POC Tolerance (1 riga = 0.00020 pt for EURUSD) – Sartorial: range ~0.0060pt, 30 slot, 5 decimali
input color    InpGoldenPOCColor  = clrGold;         // Colore specifico per Golden POC
input bool     InpShowVPOC        = true;            // Mostra Volume POC (VPOC) Distinto
input color    InpVpocColor       = clrDarkOrange;   // Colore specifico per Volume POC (VPOC)
input bool     InpShowDPOC        = true;            // Mostra Delta POC (DPOC) Dinamico
input color    InpDpocColor       = clrCyan;         // Colore specifico per Delta POC (Institutional)

input color    InpVaHighColor     = clrBlack;        // Value Area High (VAH) Color

input ENUM_VA_LINE_STYLE InpVaLineStyle = VA_STYLE_SOLID; // Stile Linee VAH / VAL (Linea Continua Sottile)

input color    InpVaLowColor      = clrBlack;        // Value Area Low (VAL) Color

input int      InpAlphaInside     = 255;             // [Lettere] Opacita' In Value Area (0-255)

input int      InpAlphaOutside    = 255;             // [Lettere] Opacita' Fuori Value Area (0-255)

input int      InpBlockAlphaInside = 255;            // [Blocchi] Opacita' In Value Area (0-255)

input int      InpBlockAlphaOutside = 255;           // [Blocchi] Opacita' Fuori Value Area (0-255)



input string   Group4             = "=== Single Prints ===";

input bool     InpShowSinglePrints = true;           // Mostra estensione Single Prints

input color    InpSinglePrintColor = clrMediumOrchid; // Colore Barretta Single Print

input int      InpSinglePrintAlpha = 150;            // Intensita' (0=trasparente, 255=pieno)

input string   Group_Tails        = "=== Tails & Excess (Rifiuti Funzionali) ===";
input int      InpMinTailTPOs     = 2;               // Minimo TPO Single Prints per Tail Confermato (Excess)
input double   InpMinTailPoints   = 0.00040;         // Minima estensione punti per Rifiuto Funzionale EURUSD (4 pips = 0.00040)



input string   Group5             = "=== Naked POC (nPOC) ===";

input bool     InpShowNakedPOC    = true;            // Mostra Naked POC (storici non revisitati)

input color    InpNakedPOCColor   = C'255,100,0';    // Colore linea Naked POC

input int      InpNakedPOCWidth   = 1;               // Spessore linea Naked POC

input ENUM_VA_LINE_STYLE InpNakedPOCStyle = VA_STYLE_DASH; // Stile Naked POC



input string   Group6             = "=== Ledge (Cornicione) ===";

input bool     InpShowLedge       = true;            // Mostra Ledge (3+ bracket stesso edge)

input int      InpLedgeMinBrk     = 5;               // Minimo bracket consecutivi

input color    InpLedgeColor      = clrGoldenrod;    // Colore Ledge

input int      InpLedgeAlpha      = 100;             // Intensita' Ledge (0-255)



input string   Group7             = "=== Classificazione Forme (Sopra Profilo) ===";

input bool     InpShowProfileShape= true;            // Mostra Classificazione CBOT (D/P/b/N/B)

input color    InpShapeColor      = clrOrangeRed;    // Colore Classificazione CBOT

input int      InpShapeFontSize   = 10;              // Dim. Font Classificazione CBOT

input bool     InpShowProfileShapeAdv = true;        // Mostra Classificazione Avanzata (Z/M/L/I)

input color    InpShapeAdvColor   = C'212,160,23';   // Colore Classificazione Avanzata

input int      InpShapeAdvFontSize = 10;             // Dim. Font Classificazione Avanzata



input string   Group8             = "=== Initial Balance (IB) ===";

input bool     InpShowIB          = true;            // Mostra Initial Balance

input int      InpIbBrackets      = 2;               // N° Bracket per IB (2 = prima ora)

input bool     InpIbUseRth        = true;            // Calcola IB su Sessione RTH USA (Cash Open)

input string   InpIbRthStartTime  = "09:00";         // Orario Server Apertura Sessione Europea / Londra (es. 09:00/10:00 IC Markets)

input color    InpIbColor         = clrMediumBlue;   // Colore Linea IB

input int      InpIbWidth         = 1;               // Spessore Linea IB



input string   Group10            = "=== Alert System Intelligente ===";

input bool     InpAlertNakedPOC   = false;           // Alert incrocio Naked POC storici

input bool     InpAlertSP         = false;           // Alert incrocio Single Print storiche

input bool     InpAlertTerminal   = false;           // Mostra Alert Finestra Popup

input bool     InpAlertPush       = false;           // Invia Notifica Push al Telefono

input bool     InpAlertSound      = false;           // Emetti Suono



input string   Group_Dash         = "=== Dashboard Istituzionale ===";

input bool     InpShowDashboard   = true;            // Mostra Dashboard Laterale (su grafico)

input bool     InpExportMaster    = true;            // Estrai dati per Master Dashboard Esterna

input color    InpDashTextColor   = clrDimGray;      // Colore Testo Dashboard

input int      InpDashFontSize    = 8;               // Dimensione Font Dashboard



input string   Group11            = "=== Footprint & Order Flow ===";

input bool     InpShowFootprint       = true;            // Attiva Footprint Immersivo (Richiede Tick Data)

input bool     InpPocFlowStrictTick   = true;            // Istituzionale: Estrae il Delta dal Tick VPOC esatto (No aggregazione visiva)

input double   InpImbalanceThreshold  = 2.0;             // Soglia Imbalance (200% volume in eccesso = ratio 3:1 - calibrata su tick reali EURUSD, liquidita' Forex)

input color    InpImbalanceBuyColor   = clrAqua;         // Colore Sfondo Buy Imbalance

input color    InpImbalanceSellColor  = clrMagenta;      // Colore Sfondo Sell Imbalance



//--- unique prefix to identify indicator objects

string ExtPrefixUniq;

int    g_chart_retry = 0;  // BUG-4 FIX: globale con reset in OnInit (era static locale irresettabile)
int    g_tick_retry = 0;
uint   g_last_tick_retry = 0;



uint   last_tick_time    = 0;

uint   history_retry_n   = 0;

uint   last_empty_retry  = 0;

bool   g_show_profiles = true;  // Toggle visibilità TPO
bool   g_show_dashboard = true; // Toggle visibilità Dashboard
bool   g_show_npoc = true;      // Toggle nPOC lines dal pannello dashboard (sincronizzato con InpShowNakedPOC)
bool   g_needs_redraw = false;  // Flag per unificare i ridisegni ed eliminare i microscatti
uint   g_last_init_time = 0;    // FIX: timestamp OnInit per invalidare cache statica FillSessionBlock al ricaricamento

//--- forward class declaration
class CMarketProfile;

// --- Global session pointers (per accesso istantaneo da OnChartEvent) ---
CMarketProfile *g_curr   = NULL;
CMarketProfile *g_prev_s = NULL;
CMarketProfile *g_prev2_s = NULL;
CMarketProfile *g_prev3_s = NULL;
CMarketProfile *g_prev4_s = NULL;




//+------------------------------------------------------------------+

//| Helper Interpolazione Sfumatura Colori per TPO

//+------------------------------------------------------------------+

color InterpolateColor(color start_color, color end_color, double fraction)

{

   if(fraction <= 0.0) return start_color;

   if(fraction >= 1.0) return end_color;

   

   int r1 = (start_color      ) & 0xFF;

   int g1 = (start_color >> 8 ) & 0xFF;

   int b1 = (start_color >> 16) & 0xFF;

   

   int r2 = (end_color        ) & 0xFF;

   int g2 = (end_color   >> 8 ) & 0xFF;

   int b2 = (end_color   >> 16) & 0xFF;

   

   int r = r1 + (int)((r2 - r1) * fraction);

   int g = g1 + (int)((g2 - g1) * fraction);

   int b = b1 + (int)((b2 - b1) * fraction);

   

   return (color)((b << 16) | (g << 8) | r);

}



//--- global indicator list
CArrayList<CMarketProfile*> mp_list;



//+------------------------------------------------------------------+

int OnInit()

{

   if(InpTpoMinutes <= 0 || InpShowSessions <= 0) {

      Print("Market Profile Error: 'TPO Minutes' and 'Show Sessions' must be strictly > 0.");

      return INIT_PARAMETERS_INCORRECT;

   }

   

   ExtPrefixUniq = "ADHD_MP";

   

   // Pulizia totale: rimuove tutti gli oggetti del chart (profili + dashboard)

   for(int i=ObjectsTotal(0)-1; i>=0; i--) {

      string name = ObjectName(0, i);

      if(StringFind(name, ExtPrefixUniq) == 0)

         ObjectDelete(0, name);

   }

   

   // FIX-A: Distrugge i vecchi oggetti C++ prima di ricreare i profili.

   // OnDeinit non e' sempre chiamato correttamente da MT5 (riavvio forzato,

   // cambio grafico rapido). Senza questo, mp_list contiene CMarketProfile con

   // canvas 'orfani' (gli oggetti chart sono stati cancellati sopra) e

   // la successiva Draw() non mostra nulla -> schermo bianco.

   int mp_size = mp_list.Count();

   for(int i = 0; i < mp_size; i++) {

      CMarketProfile *mp;

      mp_list.TryGetValue(i, mp);

      if(mp != NULL && CheckPointer(mp) != POINTER_INVALID)

         delete mp;

   }

   mp_list.Clear();

   g_chart_retry = 0;
   g_tick_retry = 0;
   g_last_tick_retry = 0;

   // Reset stato dashboard e puntatori sessione
   g_show_dashboard = true;
   g_show_npoc      = InpShowNakedPOC; // Sincronizza al valore del parametro input al ricaricamento
   g_last_init_time = GetTickCount();  // FIX: invalida cache statica FillSessionBlock al ricaricamento
   g_curr    = NULL;
   g_prev_s  = NULL;
   g_prev2_s = NULL;
   g_prev3_s = NULL;
   g_prev4_s = NULL;
   ArrayFree(g_alerted_prices);

   EventSetTimer(1); // ANTI-WEEKEND FREEZE: mantiene in vita la logica a mercati chiusi

   return(INIT_SUCCEEDED);

}



//+------------------------------------------------------------------+

void ProcessSessionProfile(uint session_idx)

{

   ENUM_TIMEFRAMES tf = PERIOD_D1;

   if(InpProfilePeriod == PERIOD_SESSION_WEEKLY) tf = PERIOD_W1;

   if(InpProfilePeriod == PERIOD_SESSION_MONTHLY) tf = PERIOD_MN1;



   MqlRates session_rate[];

   if(CopyRates(Symbol(), tf, session_idx, 1, session_rate)!=1) return; // BUG-5 FIX: !=-1 non catchava il caso 0 barre restituite



   datetime start_time_original = session_rate[0].time;

   datetime start_time = start_time_original;

   

   // MT5 FIX: All'apertura della settimana/giornata il timeframe D1 puo' ritardare il rollover.

   // Forza il rollover alla mezzanotte del giorno corrispondente al TimeCurrent

   if(session_idx == 0 && tf == PERIOD_D1) {

       MqlDateTime dt_c;
       TimeToStruct(TimeCurrent(), dt_c);
       dt_c.hour = 0; dt_c.min = 0; dt_c.sec = 0;
       datetime true_midnight = StructToTime(dt_c);
       if(true_midnight > start_time) {
           start_time = true_midnight;
       }

   }

   

   datetime stop_time;

   if(tf == PERIOD_MN1) {

      MqlDateTime dt;

      TimeToStruct(start_time, dt);

      dt.mon += 1;

      if(dt.mon > 12) { dt.mon = 1; dt.year += 1; }

      stop_time = StructToTime(dt) - 1;

   } else {

      stop_time = start_time + PeriodSeconds(tf) - 1;

   }



   // SYSTEM ANTI-FREEZE & DATA INDEPENDENCE FIX:

   // Fissiamo lo scanTF a PERIOD_M5 per la profilazione standard a 30 min. 

   // Questo garantisce che la risoluzione spaziale, la somma dei Tick Volume

   // e soprattutto il calcolo del DELTA siano MATEMATICAMENTE IDENTICI 

   // indipendentemente da quale timeframe l'utente sta guardando a video!

   ENUM_TIMEFRAMES scanTF = PERIOD_M5;

   if(InpTpoMinutes < 5) scanTF = PERIOD_M1; // Per scalping millimetrico



   

   MqlRates bars_in_day[];

   int copied = CopyRates(Symbol(), scanTF, start_time, stop_time, bars_in_day);

   

   // WEEKEND HACK FIX: Se la forzatura ha shiftato la start_time a un weekend vuoto 

   // (e.g. Sabato copiando 0 barre), resettiamo alla start_time originale del timeframe D1 (Venerdi')

   if((copied == -1 || ArraySize(bars_in_day) == 0) && start_time != start_time_original) {

       start_time = start_time_original;

       stop_time = start_time + PeriodSeconds(tf) - 1;

       copied = CopyRates(Symbol(), scanTF, start_time, stop_time, bars_in_day);

   }

   

   if(copied == -1 || ArraySize(bars_in_day) == 0) return;

   

   double real_high = -999999.0;
   double real_low = 999999.0;
   for(int i=0; i<ArraySize(bars_in_day); i++) {
      if(bars_in_day[i].high > real_high) real_high = bars_in_day[i].high;
      if(bars_in_day[i].low < real_low) real_low = bars_in_day[i].low;
   }

   // REAL-TIME BREAKOUT CAPTURE: incorpora tick live Bid e Ask per la sessione corrente
   if(session_idx == 0) {
       MqlTick live_tick;
       if(SymbolInfoTick(Symbol(), live_tick)) {
           if(live_tick.bid > 0.0) {
               int last_b = ArraySize(bars_in_day) - 1;
               if(last_b >= 0) {
                   if(live_tick.bid > bars_in_day[last_b].high) bars_in_day[last_b].high = live_tick.bid;
                   if(live_tick.ask > 0.0 && live_tick.ask > bars_in_day[last_b].high) bars_in_day[last_b].high = live_tick.ask;
                   if(live_tick.bid < bars_in_day[last_b].low)  bars_in_day[last_b].low  = live_tick.bid;
                   bars_in_day[last_b].close = live_tick.bid;
               }
               if(live_tick.bid > real_high) real_high = live_tick.bid;
               if(live_tick.bid < real_low)  real_low  = live_tick.bid;
               if(live_tick.ask > 0.0 && live_tick.ask > real_high) real_high = live_tick.ask;
           }
       }
   }



   CMarketProfile *market_profile = GetMarketProfileByDate(ExtPrefixUniq, start_time);

   bool data_changed = false;

   if(market_profile != NULL)

   {

      // Ridisegna SOLO se il prezzo o le barre sono realmente cambiate (anti-flicker sessione corrente)

      data_changed = market_profile.SetHiLoBars(real_high, real_low, bars_in_day);

   }

   else

   {

      market_profile = new CMarketProfile(ExtPrefixUniq, start_time, stop_time, real_high, real_low, bars_in_day);

      mp_list.Add(market_profile);

      data_changed = true;

   }

   

   int sizes_state = market_profile.UpdateSizes();

   // Evita ridisegni inutili ogni secondo quando mercato e' fermo o tra tick
   if(data_changed || sizes_state == 2)
   {
      market_profile.CalculateSessions();
      if(g_show_profiles) {
         market_profile.Draw();
      } else {
         market_profile.HideObjects();
      }
      g_needs_redraw = true; // Segna per ridisegno immediato unificato
   }
   else if(sizes_state == 1)
   {
      if(g_show_profiles) {
         market_profile.Draw();
      }
      g_needs_redraw = true;
   }

}



bool UpdateIndicatorDashboard()
{
    if(!InpShowDashboard && !InpExportMaster) return false;

    CMarketProfile *curr=NULL, *prev_s=NULL, *prev2_s=NULL, *prev3_s=NULL, *prev4_s=NULL;
    int s_count = mp_list.Count();
    if(s_count == 0) return false;

    // BUG-8 FIX: Ordiniamo logicamente le sessioni per GetStartTime() decrescente.
    for(int pass=0; pass<5; pass++) {
        datetime best_t = 0;
        CMarketProfile *best_p = NULL;
        for(int i=0; i<s_count; i++) {
            CMarketProfile *p;
            if(mp_list.TryGetValue(i, p) && p != NULL) {
                datetime p_time = p.GetStartTime();
                if(p_time > best_t) {
                    if(pass == 0) { best_t = p_time; best_p = p; }
                    else if(pass == 1 && curr != NULL && p_time < curr.GetStartTime()) { best_t = p_time; best_p = p; }
                    else if(pass == 2 && prev_s != NULL && p_time < prev_s.GetStartTime()) { best_t = p_time; best_p = p; }
                    else if(pass == 3 && prev2_s != NULL && p_time < prev2_s.GetStartTime()) { best_t = p_time; best_p = p; }
                    else if(pass == 4 && prev3_s != NULL && p_time < prev3_s.GetStartTime()) { best_t = p_time; best_p = p; }
                }
            }
        }
        if(pass == 0) curr = best_p;
        else if(pass == 1) prev_s = best_p;
        else if(pass == 2) prev2_s = best_p;
        else if(pass == 3) prev3_s = best_p;
        else if(pass == 4) prev4_s = best_p;
    }

    // Aggiorna puntatori globali per accesso istantaneo da OnChartEvent
    g_curr    = curr;
    g_prev_s  = prev_s;
    g_prev2_s = prev2_s;
    g_prev3_s = prev3_s;
    g_prev4_s = prev4_s;

    if(curr != NULL) return curr.UpdateDashboardUI(prev_s, prev2_s, prev3_s, prev4_s, InpShowDashboard, InpExportMaster);
    return false;
}

//+------------------------------------------------------------------+
int OnCalculate(const int rates_total,
                const int prev_calculated,
                const datetime &time[],
                const double &open[],
                const double &high[],
                const double &low[],
                const double &close[],
                const long &tick_volume[],
                const long &volume[],
                const int &spread[])
{
   if(prev_calculated == 0)
   {
      for(uint sess=0; sess<InpShowSessions; sess++) ProcessSessionProfile(sess);

      // BUG-1 FIX: Forza Draw() immediato sulla sessione corrente (sess=0) al primo caricamento.
      if(mp_list.Count() > 0) {
         datetime best_t = 0;
         CMarketProfile *best_p = NULL;
         for(int _i = 0; _i < mp_list.Count(); _i++) {
            CMarketProfile *_p;
            if(mp_list.TryGetValue(_i, _p) && _p != NULL && _p.GetStartTime() > best_t) {
               best_t = _p.GetStartTime();
               best_p = _p;
            }
         }
         if(best_p != NULL) {
            best_p.UpdateSizes();
            best_p.CalculateSessions();
            best_p.Draw();
         }
      }

      // Dashboard al primo caricamento (fuori dal gate 1s)
      if(InpShowDashboard || InpExportMaster) UpdateIndicatorDashboard();

      last_tick_time   = GetTickCount();
      last_empty_retry = last_tick_time;
      history_retry_n  = 0;
      ChartRedraw(0);
   }
   else
   {
      uint now = GetTickCount();

      // FIX-B SICURO: Se nessun profilo e' stato caricato, riprova ogni 2 secondi
      if(mp_list.Count() == 0 && now - last_empty_retry > 2000)
      {
         for(uint sess=0; sess<InpShowSessions; sess++) ProcessSessionProfile(sess);
         last_empty_retry = now;
         if(mp_list.Count() > 0) {
            last_tick_time = now;
            g_needs_redraw = true;
         }
         return(rates_total);
      }

      // Limita i ricalcoli del profilo durante i tick ravvicinati.
      // Un nuovo massimo/minimo resta prioritario con intervallo minimo di 100ms.
      bool force_update = false;
      double current_price = (rates_total > 0) ? close[rates_total-1] : 0.0;
      
      MqlTick live_tick;
      if(SymbolInfoTick(Symbol(), live_tick) && live_tick.bid > 0.0) {
         current_price = live_tick.bid;
      }
      
      if(g_curr != NULL) {
         // Breakout con intervallo minimo per evitare ricalcoli ripetuti
         if((current_price > g_curr.GetHigh() || (current_price < g_curr.GetLow() && current_price > 0.0)) && (now - last_tick_time >= 100)) {
            force_update = true; // Breakout reattivo controllato
         }
      }
      
      // Cadenzamento regolare per ridurre il carico sulle sessioni tick-intensive.
      if(force_update || (now - last_tick_time >= 350))
      {
         int _prev_count_s = mp_list.Count();
         ProcessSessionProfile(0);
         if(mp_list.Count() > _prev_count_s && _prev_count_s > 0) ProcessSessionProfile(1);

         // RETRY STORICO: scarico background sessioni residue (massimo 1Hz)
         if(history_retry_n < 30 && (uint)mp_list.Count() < InpShowSessions && (now - last_empty_retry >= 1000))
         {
            for(uint sess=1; sess<InpShowSessions; sess++)
               ProcessSessionProfile(sess);
            history_retry_n++;
            last_empty_retry = now;
         }

         // --- DASHBOARD REALTIME ENGINE ---
         bool dash_changed = false;
         if(InpShowDashboard || InpExportMaster) dash_changed = UpdateIndicatorDashboard();
         if(dash_changed || mp_list.Count() > _prev_count_s) g_needs_redraw = true;

         // Monitoraggio Real-Time a 1Hz: rimozione istantanea Naked POC testati & Allarmi
         static uint last_1hz_check = 0;
         if(now - last_1hz_check >= 1000 && rates_total > 0) {
            for(int i=0; i<mp_list.Count(); i++) {
               CMarketProfile *p;
               if(mp_list.TryGetValue(i, p) && p != NULL) {
                  if(p.IsHistorical()) {
                     p.DrawNakedPOCLine(); // Rimuove all'istante l'nPOC dal chart se violato dal prezzo corrente
                  }
                  if(InpAlertNakedPOC || InpAlertSP) {
                     p.CheckAlerts(current_price);
                  }
               }
            }
            last_1hz_check = now;
         }

         last_tick_time = now;
      }
   }

   // Flush redraw unificato anti-sfarfallio (frame-rate controllato ~6 FPS)
   static uint s_last_flush_redraw = 0;
   uint now_flush = GetTickCount();
   if(g_needs_redraw && (now_flush - s_last_flush_redraw >= 150)) {
       ChartRedraw(0);
       s_last_flush_redraw = now_flush;
       g_needs_redraw = false;
   }

   return(rates_total);
}



//+------------------------------------------------------------------+

//| ANTI-WEEKEND FREEZE: Timer asincrono per mercati chiusi          |

//+------------------------------------------------------------------+


//+------------------------------------------------------------------+
// REMOTE TOGGLE HELPER - chiamato da OnTimer e OnChartEvent
//+------------------------------------------------------------------+
void CheckRemoteToggle()
{
   string gv = "ADHD_TPO_REMOTE_TOGGLE_" + Symbol();
   if(!GlobalVariableCheck(gv)) return;
   bool desired_state = (GlobalVariableGet(gv) > 0.5);
   
   if(g_show_profiles == desired_state) return; // already in desired state
   
   g_show_profiles = desired_state;
   string btn = ExtPrefixUniq + "_BTN_TOGGLE";
   if(g_show_profiles) {
      ObjectSetString(0, btn, OBJPROP_TEXT, "TPO PROFILES : ON");
      ObjectSetInteger(0, btn, OBJPROP_BGCOLOR, C'0,120,215');
   } else {
      ObjectSetString(0, btn, OBJPROP_TEXT, "TPO PROFILES : OFF");
      ObjectSetInteger(0, btn, OBJPROP_BGCOLOR, C'60,60,60');
   }
   for(int i = ObjectsTotal(0)-1; i >= 0; i--) {
      string nm = ObjectName(0, i);
      if(StringFind(nm, ExtPrefixUniq) == 0 && StringFind(nm, "_DASH") < 0 && StringFind(nm, "_BTN") < 0)
         ObjectSetInteger(0, nm, OBJPROP_TIMEFRAMES, g_show_profiles ? OBJ_ALL_PERIODS : OBJ_NO_PERIODS);
   }
   ChartRedraw(0);
}

void OnTimer()
{
   CheckRemoteToggle();
   uint now = GetTickCount();

   // Se il mercato e' chiuso o calmo (nessun tick recente), mantieni vivo l'aggiornamento
   if(now - last_tick_time > 1000)
   {
       bool needs_redraw = false;

       if(mp_list.Count() == 0 && now - last_empty_retry > 2000)
       {
           for(uint sess=0; sess<InpShowSessions; sess++) ProcessSessionProfile(sess);
           last_empty_retry = now;
           if(mp_list.Count() > 0) needs_redraw = true;
       }
       else if ((uint)mp_list.Count() < InpShowSessions && now - last_empty_retry > 4000) 
       {
           for(uint sess=0; sess<InpShowSessions; sess++) ProcessSessionProfile(sess);
           last_empty_retry = now;
           needs_redraw = true;
       }

       if (mp_list.Count() > 0) {
           bool retry_ticks_now = (InpShowFootprint && g_tick_retry < 15 && (now - g_last_tick_retry >= 2000));
           bool did_tick_retry = false;
           for(int i=0; i<mp_list.Count(); i++) {
               CMarketProfile *mp;
               if(mp_list.TryGetValue(i, mp) && mp != NULL) {
                   bool is_live_p = !mp.IsHistorical();
                   bool need_ticks = (retry_ticks_now && is_live_p && mp.GetRawTicksCount() == 0);
                   bool vis = mp.isVisibleOnChart();
                   if(vis || need_ticks) {
                       int st = vis ? mp.UpdateSizes() : 0;
                       if(st == 2 || need_ticks) {
                           mp.CalculateSessions();
                           if(vis) { mp.Draw(); needs_redraw = true; }
                           if(need_ticks) {
                               did_tick_retry = true;
                               if(mp.GetRawTicksCount() > 0) { g_tick_retry = 0; needs_redraw = true; }
                           }
                       } else if(st == 1 && vis) {
                           mp.Draw();
                           needs_redraw = true;
                       }
                   }
               }
           }
           if(did_tick_retry) { g_last_tick_retry = now; g_tick_retry++; }
       }

       if(InpShowDashboard || InpExportMaster) {
           if(UpdateIndicatorDashboard()) needs_redraw = true;
       }

       if(needs_redraw) ChartRedraw(0);
       last_tick_time = now;
   }
}



//+------------------------------------------------------------------+

void OnDeinit(const int reason)

{

   // Rimuovi TUTTI gli oggetti dell'indicatore in un solo passaggio

   for(int i=ObjectsTotal(0)-1; i>=0; i--) {

      if(StringFind(ObjectName(0, i), ExtPrefixUniq) == 0)

         ObjectDelete(0, ObjectName(0, i));

   }

   

   // Distruggi i profili e libera la memoria

   int size=mp_list.Count();

   for(int i=0; i<size; i++)

   {

      CMarketProfile *market_profile;

      mp_list.TryGetValue(i, market_profile);

      if(market_profile!=NULL && CheckPointer(market_profile)!=POINTER_INVALID)

         delete market_profile;

   }

   mp_list.Clear();

   // Azzera puntatori globali per sicurezza (evita dangling pointer)
   g_curr    = NULL;
   g_prev_s  = NULL;
   g_prev2_s = NULL;
   g_prev3_s = NULL;
   g_prev4_s = NULL;
   ArrayFree(g_alerted_prices);

   EventKillTimer();

   ChartRedraw(0);

}



//+------------------------------------------------------------------+

void OnChartEvent(const int id, const long& lparam, const double& dparam, const string& sparam)

{

   // CheckRemoteToggle rimosso: evoca accessi a GlobalVariable (disco/RAM) 
   // ad ogni singolo tick del mouse, causando colli di bottiglia. 
   // E' sufficiente il check su OnTimer (1Hz) e l'evento click specifico.


   if(id>=CHARTEVENT_CUSTOM) return;



   if(CHARTEVENT_CHART_CHANGE==id)

   {

      bool needs_redraw = false;

      int size=mp_list.Count();

      

      // Rate-limiter per il refresh visivo da scroll verticale (pan).

      // Quando state=0 (nessuna variazione strutturale), Draw() viene chiamato

      // al massimo ogni 100ms (~10fps). NON chiama CalculateSessions() →

      // nessuna doppia VA, nessun VPOC instabile.

      static uint s_last_scroll_draw = 0;
      static long s_last_first_bar = -1;
      static long s_last_vis_bars = -1;
      static int  s_last_scale = -1;

      uint now_ev = GetTickCount();
      bool rate_ok = (now_ev - s_last_scroll_draw > 100);

      // Pass 1: ridimensiona / ridisegna i profili gia' esistenti che sono visibili
      long last_bar = ChartGetInteger(0, CHART_FIRST_VISIBLE_BAR);
      long vis_bars = ChartGetInteger(0, CHART_VISIBLE_BARS);
      if(vis_bars < 1) vis_bars = 1;
      long first_bar = last_bar - vis_bars;
      if(first_bar < 0) first_bar = 0;

      int cur_scale = (int)ChartGetInteger(0, CHART_SCALE);
      bool viewport_changed = (last_bar != s_last_first_bar || vis_bars != s_last_vis_bars || cur_scale != s_last_scale);
      if(viewport_changed) {
         s_last_first_bar = last_bar;
         s_last_vis_bars  = vis_bars;
         s_last_scale     = cur_scale;
      }
      
      datetime left_v = iTime(Symbol(), Period(), (int)last_bar);
      datetime right_v = iTime(Symbol(), Period(), (int)first_bar);

      for(int i=0; i<size; i++)
      {
         CMarketProfile *market_profile;
         if(mp_list.TryGetValue(i, market_profile) && market_profile != NULL)
         {
            if(market_profile.isVisibleInTimeRange(left_v, right_v))
            {
               int state = market_profile.UpdateSizes();
               if(state > 0)
               {
                  if(state == 2) market_profile.CalculateSessions();
                  market_profile.Draw();
                  needs_redraw = true;
               }
               else if(viewport_changed && rate_ok)
               {
                  market_profile.Draw();
                  needs_redraw = true;
               }
            }
         }
      }
      if(rate_ok && needs_redraw) s_last_scroll_draw = now_ev;

      

      // Pass 2: crea i profili storici mancanti (l'utente ha scrollato a sinistra

      // oppure MT5 ha appena finito di scaricare i dati in background).

      // Limitato a 15 tentativi per non girare all'infinito se il broker

      // non ha abbastanza history (InpShowSessions > data disponibile).

      // BUG-4 FIX: usa g_chart_retry globale (resettata in OnInit) invece di static irresettabile

      if((uint)mp_list.Count() < InpShowSessions && g_chart_retry < 15)

      {

         for(uint sess=1; sess<InpShowSessions; sess++)

            ProcessSessionProfile(sess);

         needs_redraw = true;

         g_chart_retry++;

      }

      

      if(needs_redraw) ChartRedraw();

   }

   

   if(id == CHARTEVENT_OBJECT_CLICK) {
      if(sparam == ExtPrefixUniq + "_BTN_MIN") {
          g_show_dashboard = !g_show_dashboard;
          GlobalVariableSet(ExtPrefixUniq + "_SHOW_DASH", (double)g_show_dashboard);
          ObjectSetInteger(0, sparam, OBJPROP_STATE, false); // FIX: rilascia visualmente il bottone
          UpdateIndicatorDashboard();
          ChartRedraw();
      }
      // --- TOGGLE nPOC LINES ---
      if(sparam == ExtPrefixUniq + "_BTN_NPOC") {
          g_show_npoc = !g_show_npoc;
          ObjectSetInteger(0, sparam, OBJPROP_STATE, false); // FIX: rilascia visualmente il bottone
          for(int _k = 0; _k < mp_list.Count(); _k++) {
              CMarketProfile *_p;
              if(mp_list.TryGetValue(_k, _p) && _p != NULL) _p.DrawNakedPOCLine();
          }
          UpdateIndicatorDashboard();
          ChartRedraw();
      }
   }

   if(id == CHARTEVENT_OBJECT_CLICK && sparam == ExtPrefixUniq + "_BTN_TOGGLE")
   {

      g_show_profiles = !g_show_profiles;
      
      // Aggiorna subito la GV
      string gv = "ADHD_TPO_REMOTE_TOGGLE_" + Symbol();
      GlobalVariableSet(gv, g_show_profiles ? 1.0 : 0.0);


      ObjectSetInteger(0, sparam, OBJPROP_STATE, false); // rilascia graficamente il bottone

      

      // Aggiornamento ISTANTANEO (reagisce subito anche a mercati chiusi)

      if(g_show_profiles) {

         ObjectSetString(0, sparam, OBJPROP_TEXT, "TPO PROFILES : ON");

         ObjectSetInteger(0, sparam, OBJPROP_BGCOLOR, C'0,120,215'); 

      } else {

         ObjectSetString(0, sparam, OBJPROP_TEXT, "TPO PROFILES : OFF");

         ObjectSetInteger(0, sparam, OBJPROP_BGCOLOR, C'60,60,60');

      }

      

      // Usa TIMEFRAMES per nascondere tutti gli oggetti del TPO eccetto Dashboard e Button stesso

      for(int i=ObjectsTotal(0)-1; i>=0; i--) {

          string name = ObjectName(0, i);

          if(StringFind(name, ExtPrefixUniq) == 0) {

              if(StringFind(name, "_DASH") < 0 && StringFind(name, "_BTN") < 0) {

                  ObjectSetInteger(0, name, OBJPROP_TIMEFRAMES, g_show_profiles ? OBJ_ALL_PERIODS : OBJ_NO_PERIODS);

              }

          }

      }

      

      // Evita ridisegni onCalculate se disabilitato

      ChartRedraw(0);

   }

}



//+------------------------------------------------------------------+

CMarketProfile* GetMarketProfileByDate(string prefix, datetime time)

{

   int size=mp_list.Count();

   for(int i=0; i<size; i++)

   {

      CMarketProfile *market_profile;

      mp_list.TryGetValue(i, market_profile);

      if(market_profile!=NULL)

      {

         if(market_profile.Check(prefix, time)) return(market_profile);

      }

   }

   return(NULL);

}



// --- ALERT SYSTEM ---

double g_alerted_prices[];

void FireAlert(string alert_msg, double price)

{

   for(int i=0; i<ArraySize(g_alerted_prices); i++) {

       double _alert_tol = SymbolInfoDouble(Symbol(), SYMBOL_POINT) * 10;
       if(_alert_tol <= 0) _alert_tol = 0.0001;
       if(MathAbs(g_alerted_prices[i] - price) < _alert_tol) return; // Gia' triggerato

   }

   // FIX #7: Ring-buffer cap — max 500 prezzi memorizzati (FIFO).

   // Senza cap, l'array cresceva indefinitamente causando ricerca O(n) lenta su sessioni lunghe.

   int s = ArraySize(g_alerted_prices);

   if(s >= 500) {

       // FIFO: rimuovi il piu' vecchio shiftando a sinistra

       for(int j = 0; j < s - 1; j++) g_alerted_prices[j] = g_alerted_prices[j+1];

       g_alerted_prices[s-1] = price;

   } else {

       ArrayResize(g_alerted_prices, s+1);

       g_alerted_prices[s] = price;

   }

   

   string final_msg = "Market Profile ["+Symbol()+"]: " + alert_msg + " @ " + DoubleToString(price, _Digits);

   if(InpAlertTerminal) Alert(final_msg);

   if(InpAlertPush) SendNotification(final_msg);

   if(InpAlertSound) PlaySound("alert.wav");

}



//+------------------------------------------------------------------+
//| Calcolo esatto pixel larghezza testo (Segoe UI Semibold GDI)    |
//+------------------------------------------------------------------+
int GetDashTextPixelWidth(const string text, int font_size)
{
   int len = StringLen(text);
   if(len == 0) return 0;
   
   double total_px = 0.0;
   for(int i = 0; i < len; i++) {
      ushort ch = StringGetCharacter(text, i);
      int w = 7;
      switch(ch) {
         case 'i': case 'j': case 'l': case ' ': case '|': case ':': case ';': case '.': case ',': case '`': case '\'':
            w = 3; break;
         case 'I': case 'f': case 'r': case 't': case '(': case ')': case '[': case ']': case '{': case '}': case '!':
            w = 4; break;
         case 'J': case 's': case '1': case '-': case '_': case '*': case '/': case '?': case '\\':
            w = 5; break;
         case 'E': case 'F': case 'L': case 'a': case 'c': case 'e': case 'k': case 'v': case 'x': case 'y': case 'z': case '7':
            w = 6; break;
         case 'B': case 'C': case 'K': case 'P': case 'R': case 'S': case 'T': case 'X': case 'Y': case 'Z':
         case 'b': case 'd': case 'g': case 'h': case 'n': case 'o': case 'p': case 'q': case 'u':
         case '0': case '2': case '3': case '4': case '5': case '6': case '8': case '9': case '$': case '#':
            w = 7; break;
         case 'A': case 'G': case 'U': case 'V': case '+': case '=': case '<': case '>': case '~': case '^':
            w = 8; break;
         case 'D': case 'H': case 'N': case 'O': case 'Q': case 'w': case '&':
            w = 9; break;
         case '%':
            w = 10; break;
         case 'M': case 'm': case '@':
            w = 11; break;
         case 'W':
            w = 12; break;
         default:
            w = 7; break;
      }
      total_px += (double)w;
   }
   if(font_size != 9 && font_size > 0)
      total_px = total_px * ((double)font_size / 9.0);
      
   return (int)MathRound(total_px);
}

//+------------------------------------------------------------------+

//| Class CMarketProfile per renderizzare veri TPO (Lettere)         |

//+------------------------------------------------------------------+

class CMarketProfile

{

public:

                     CMarketProfile() {};

                     CMarketProfile(string prefix, datetime time1, datetime time2, double high, double low, MqlRates &bars[]);

                    ~CMarketProfile(void);



   bool              Check(string prefix, datetime time);

   bool              SetHiLoBars(double high, double low, MqlRates &bars[]);

   int               UpdateSizes(void);

   bool              isVisibleOnChart(void);
   bool              isVisibleInTimeRange(datetime left, datetime right);

   bool              IsHistorical(void) { return m_time2 < TimeCurrent(); }

   void              CalculateSessions(void);

   bool              IsRowPostFilled(int r);
   void              CheckAlerts(double current_price);

   void              Draw(void);
   void              DrawNakedPOCLine(void);
   void              HideObjects();

   

   // --- Dashboard Getters ---

   double            GetVPOCPrice(void);

   double            GetTPOCPrice(void);
   double            GetDPOCPrice(void);
   double            GetVAHPrice(void);
   double            GetVALPrice(void);

   bool              GetPoorHigh(void);

   bool              GetPoorLow(void);

   int               GetTopTailCount(void);

   int               GetBottomTailCount(void);

   double            GetTopTailPoints(void);

   double            GetBottomTailPoints(void);

   string            GetTailStatusString(bool is_top, color &out_col);

   int               GetActiveSinglePrintCount(void);

   double            GetActiveSinglePrintPoints(void);

   string            GetIBStatus(void);
   double            GetOvernightHigh(void);
   double            GetOvernightLow(void);

   string            ClassifyOpen(CMarketProfile *prev);

   string            ClassifyPOCTest(CMarketProfile *prev);

   string            GetEvRStatus(string &out_diag);

   bool              UpdateDashboardUI(CMarketProfile *prev, CMarketProfile *prev2 = NULL, CMarketProfile *prev3 = NULL, CMarketProfile *prev4 = NULL, bool draw_local = true, bool export_master = true);

   void              FillSessionBlock(CMarketProfile *p, CMarketProfile *prev_for_open, string title, int offset, string &out_txt[], color &out_col[]);

   datetime          GetStartTime(void) { return m_time1; }
   double            GetHigh(void)      { return m_high;  }
   double            GetLow(void)       { return m_low;   }
   long              GetRawTicksCount(void) { return m_raw_ticks_count; }

   

   long              m_vpoc_buy_vol;

   long              m_vpoc_sell_vol;

   long              m_dynamic_min_vol;

   

protected:

   CCanvas           m_canvas;

   long              m_tick_buy_fixed[];

   long              m_tick_sell_fixed[];

   int               m_fixed_slot_count;

   

   string            m_prefix;

   string            m_name;

   double            m_high;

   double            m_low;

   datetime          m_time1;

   datetime          m_time2;

   int               m_height;

   int               m_width;

   MqlRates          m_bars[];

   double            m_vert_scale;

   

   // TPO Data Structures

   int               m_row_count;

   string            m_tpo_rows[];

   int               m_row_hits[];

   int               m_last_tpo_idx[];

   

   // Volume Profile

   long              m_vol_rows[];
   long              m_delta_rows[];
   long              m_max_vol;
   long              m_total_volume;
   long              m_session_delta;
   long              m_session_delta_raw;  // Nuova: Delta grezzo per Audit
   long              m_session_buy_weighted; // Pressione Buy V3
   long              m_session_sell_weighted; // Pressione Sell V3
   long              m_raw_ticks_count;

   long              m_accepted_ticks_count; // Tick che passano i filtri dedup

   
   int               m_total_tpo;

   

   // Initial Balance

   double            m_ib_low;

   double            m_ib_high;



   // Analytics

   int               m_vah_row;
   int               m_val_row;
   int               m_poc_row;
   
   int               m_vah2_row;
   int               m_val2_row;
   int               m_poc2_row;
   bool              m_has_double_distribution;

   int               m_vpoc_row;
int               m_dpoc_row;

   bool              m_is_golden_poc;
   bool              m_poc_tested;
   bool              m_poc2_tested;

   

   // State Tracker

   int               m_last_scale;

   int               m_max_bracket_idx;

   int               m_last_bars_count;  // Anti-flicker: numero ultime barre campionate

   int               m_canvas_w;         // Anti-flicker: larghezza attiva del canvas

   int               m_canvas_h;         // Anti-flicker: altezza attiva del canvas

   double            m_last_px_per_price; // Traccia scala verticale: cambia quando l'utente comprime/dilata il chart Y

   double            m_last_chart_min;   // FIX SCROLL: traccia CHART_PRICE_MIN per rilevare scroll verticale

   double            m_last_chart_max;   // FIX SCROLL: traccia CHART_PRICE_MAX per rilevare scroll verticale



   // Multiple POC / Ledge / Shape

   int               m_multi_poc_rows[];

   int               m_multi_poc_count;

   int               m_is_ledge_row[];   // 1=ledge, 0=normale

   string            m_profile_shape;      // Forma classica CBOT  (D/P/b/N/B)

   string            m_profile_shape_adv;  // Forma avanzata istituzionale (Z/M/L/I)

   

   // Cross-session fill detection (Ledge + Single Prints)

   double            m_post_fill_low;    // Min low delle barre post-sessione

   double            m_post_fill_high;   // Max high delle barre post-sessione

   

   // Font & Auto-Scaling

   int               m_let_h;

   int               m_let_w;

   double            m_price_per_row;

   

   // CACHE FLAG: impedisce di rifare il download dei tick ad ogni ridisegno

   bool              m_footprint_done;

   // CACHE DELTA/VOL TICK: preserva i valori tick-based tra chiamate successive.

   // Bug: senza cache, CalculateSessions() ad ogni tick resetta m_session_delta

   // al calcolo candele (close>open), sovrascrivendo i dati tick puri.

   long              m_cached_tick_delta;

   long              m_cached_tick_volume;

   long              m_cached_tick_delta_raw;
   long              m_cached_buy_weighted;
   long              m_cached_sell_weighted; // Cache per Audit
   long              m_cached_raw_ticks;

   long              m_cached_accepted_ticks;
   double            m_last_tick_bid;
   long              m_last_accepted_tick_msc;
   uint              m_last_accepted_tick_flags;
   ulong             m_last_accepted_tick_volume;
   bool              m_last_tick_dir_buy;

   

   string            GetTpoLetter(int bracket_idx);

   color             GetTpoColor(int bracket_idx);

   void              CalculateValueArea();
   void              CalculateLocalValueArea(int poc, int min_r, int max_r, int &vah, int &val);

   void              DrawCustomLine(int x_start, int x_end, int y_pos, color clr, ENUM_VA_LINE_STYLE style);


   void              DetectLedges(void);

   // --- Cache UI ---
   string            m_last_lines[68];
   color             m_last_col[68];
   string            m_last_disk_lines[68]; // Cache separata per export MasterBoard per evitare loop di scrittura
   color             m_last_disk_col[68];
   int               m_last_pos_x[68];
   int               m_last_pos_y[68];
   int               m_last_rect_w;
   int               m_last_rect_h;
   bool              m_last_show_dash;
   bool              m_last_show_prof;
   long              m_last_render_vol;
   double            m_last_conf_poc;   // Freccia direzionale Confluent POC
   string            m_last_conf_arrow;
   color             m_last_conf_col;
};



void CMarketProfile::CMarketProfile(string prefix, datetime time1, datetime time2, double high, double low, MqlRates &bars[]):

   m_prefix(prefix), m_time1(time1), m_time2(time2), m_high(high), m_low(low),

   m_vert_scale(0.0), m_last_scale(-1), m_max_bracket_idx(0), m_last_bars_count(0),

   m_canvas_w(0), m_canvas_h(0), m_last_px_per_price(0.0), m_last_chart_min(0.0), m_last_chart_max(0.0), m_multi_poc_count(0),

   m_profile_shape("?"), m_profile_shape_adv(""),

   m_post_fill_low(DBL_MAX), m_post_fill_high(-DBL_MAX),

   m_ib_low(DBL_MAX), m_ib_high(-DBL_MAX),

   m_max_vol(0), m_total_volume(0), m_raw_ticks_count(0), m_accepted_ticks_count(0), m_session_delta(0), m_session_delta_raw(0), m_total_tpo(0),

   m_vpoc_buy_vol(0), m_vpoc_sell_vol(0), m_dynamic_min_vol(1),

   m_height(10), m_width(10), m_row_count(1),

   m_poc_row(0), m_vah_row(0), m_val_row(0), m_poc2_row(-1), m_vah2_row(-1), m_val2_row(-1), m_dpoc_row(-1), m_has_double_distribution(false), m_vpoc_row(0), m_is_golden_poc(false),
   m_poc_tested(false), m_poc2_tested(false),

   m_let_h(10), m_let_w(8), m_price_per_row(1.0),

   m_footprint_done(false), m_fixed_slot_count(0),

   m_cached_tick_delta(0), m_cached_tick_delta_raw(0), m_cached_buy_weighted(0), m_cached_sell_weighted(0), m_cached_tick_volume(0), m_cached_raw_ticks(0), m_cached_accepted_ticks(0),
   m_last_tick_bid(-1.0), m_last_accepted_tick_msc(0), m_last_accepted_tick_flags(0), m_last_accepted_tick_volume(0), m_last_tick_dir_buy(true)
{
   m_last_conf_poc = 0.0;
   m_last_conf_arrow = " ~";
   m_last_conf_col = C'255,165,0';
   m_last_render_vol = -1;
   m_last_rect_w = -1;
   m_last_rect_h = -1;
   m_last_show_dash = !g_show_dashboard;
   m_last_show_prof = !g_show_profiles;
   for(int i=0; i<68; i++) { 
       m_last_lines[i] = "\x01FORCE_UPDATE\x01"; m_last_col[i] = clrBlack; 
       m_last_disk_lines[i] = "\x01FORCE_UPDATE\x01"; m_last_disk_col[i] = clrBlack;
       m_last_pos_x[i] = -1; m_last_pos_y[i] = -1;
   }
   ArrayCopy(m_bars, bars);

   m_name=ExtPrefixUniq+"_MP_"+TimeToString(time1, TIME_DATE);

   

   UpdateSizes();

   m_height=m_height?m_height:1;

   m_width=m_width?m_width:1;

   

   // FIX-ANCHOR: Use top_price (grid top) as canvas anchor, not m_high.
   // When InpTicksPerRow>0, top_price = m_low + row_count*price_per_row >= m_high.
   // Anchoring to m_high caused the profile to float above or below the actual price.
   double init_top_price = (InpTicksPerRow > 0 && m_price_per_row > 0)
       ? (m_low + m_row_count * m_price_per_row)
       : m_high;
   if(init_top_price < m_high) init_top_price = m_high;

   if(m_canvas.CreateBitmap(m_name, m_time1, init_top_price, m_width, m_height, COLOR_FORMAT_ARGB_NORMALIZE))

   {

      ObjectSetInteger(0, m_name, OBJPROP_BACK, true);

      ObjectSetInteger(0, m_name, OBJPROP_SELECTABLE, false);

      ObjectSetInteger(0, m_name, OBJPROP_SELECTED, false);

      ObjectSetInteger(0, m_name, OBJPROP_HIDDEN, true);

      ObjectSetInteger(0, m_name, OBJPROP_ZORDER, -1);

      ObjectSetString(0, m_name, OBJPROP_TOOLTIP, "\n");

   }

}



CMarketProfile::~CMarketProfile(void)

{

   ObjectDelete(0, m_name);

   ObjectDelete(0, m_name + "_SH");  // OBJ_TEXT classico (D/P/b/N/B)

   ObjectDelete(0, m_name + "_SHA"); // OBJ_TEXT avanzato (Z/M/L/I)

   ObjectDelete(0, m_name + "_nPOC");

   ObjectDelete(0, m_name + "_nPOC2");

   ObjectDelete(0, m_name + "_nVPOC");

   m_canvas.Destroy();

}



bool CMarketProfile::Check(string prefix, datetime time)
{
   if(m_time1 == time) return true;
   string calculated = prefix + "_MP_" + TimeToString(time, TIME_DATE);
   return (m_name == calculated);
}



bool CMarketProfile::SetHiLoBars(double high, double low, MqlRates &bars[])
{
   bool changed = false;
   int new_count = ArraySize(bars);

   // Rileva variazione di prezzo (nuovi massimi/minimi)
   if(high > m_high || low < m_low)
   {
      bool new_low = (low < m_low);
      double old_low = m_low;
      m_high = MathMax(high, m_high);
      m_low  = MathMin(low, m_low);
      // FIX-ANCHOR: Do NOT update OBJPROP_PRICE here — Draw() will set the
      // correct top_price anchor (which may exceed m_high for fixed-tick grids).
      changed = true;

      // Se e' sceso il minimo, l'origine degli slot si sposta verso il basso.
      // Invece di distruggere la cache e riprocessare centinaia di migliaia di tick (causa primaria di blocco MT5!),
      // trasliamo gli slot esistenti verso l'alto e azzeriamo solo i nuovi slot alla base.
      if(new_low) {
         double tick_size = SymbolInfoDouble(Symbol(), SYMBOL_TRADE_TICK_SIZE);
         if(tick_size <= 0) tick_size = 0.00001;
         int shift_slots = (int)MathRound((old_low - m_low) / tick_size);
         if(shift_slots > 0 && m_fixed_slot_count > 0) {
             int new_slot_count = m_fixed_slot_count + shift_slots;
             if(new_slot_count <= 200000) {
                 ArrayResize(m_tick_buy_fixed, new_slot_count);
                 ArrayResize(m_tick_sell_fixed, new_slot_count);
                 for(int si = new_slot_count - 1; si >= shift_slots; si--) {
                     m_tick_buy_fixed[si] = m_tick_buy_fixed[si - shift_slots];
                     m_tick_sell_fixed[si] = m_tick_sell_fixed[si - shift_slots];
                 }
                 for(int si = 0; si < shift_slots; si++) {
                     m_tick_buy_fixed[si] = 0;
                     m_tick_sell_fixed[si] = 0;
                 }
                 m_fixed_slot_count = new_slot_count;
                 // Cache dei tick preservata! L'elaborazione incrementale continua fluida!
             } else {
                 m_fixed_slot_count = 0;
                 m_cached_raw_ticks = 0;
                 m_last_accepted_tick_msc = 0;
                 m_last_accepted_tick_flags = 0;
                 m_last_accepted_tick_volume = 0;
             }
         } else {
             m_fixed_slot_count = 0;
             m_cached_raw_ticks = 0;
             m_last_accepted_tick_msc = 0;
             m_last_accepted_tick_flags = 0;
             m_last_accepted_tick_volume = 0;
         }
      }
      m_footprint_done = false;
   }

   // Rileva variazione nel numero di barre (nuova candela formata)
   if(new_count != m_last_bars_count)
   {
      m_last_bars_count = new_count;
      changed = true;
   }
   else if(new_count > 0 && ArraySize(m_bars) > 0)
   {
      // Rileva variazione dell'ultima barra in realtime (tick di prezzo, close o volume sulla candela corrente)
      int last = new_count - 1;
      if(bars[last].high != m_bars[last].high || 
         bars[last].low  != m_bars[last].low  ||
         bars[last].close != m_bars[last].close ||
         bars[last].tick_volume != m_bars[last].tick_volume)
         changed = true;
   }

   ArrayCopy(m_bars, bars);
   return changed;
}



int CMarketProfile::UpdateSizes(void)
{
   int current_scale = (int)ChartGetInteger(0, CHART_SCALE);
   bool force_redraw = false;
   if(current_scale != m_last_scale) {
       force_redraw = true;
       m_last_scale = current_scale;
   }

   // VIEWPORT-SAFE ANCHOR: usa una coordinata temporale sicuramente visibile nel viewport
   // per evitare che ChartTimePriceToXY fallisca quando m_time1 e' off-screen a sinistra (eliminando il salto di scala)
   datetime anchor_t = m_time1;
   long first_bar_idx = ChartGetInteger(0, CHART_FIRST_VISIBLE_BAR);
   if(first_bar_idx >= 0) {
       datetime vis_t = iTime(Symbol(), Period(), (int)first_bar_idx);
       if(vis_t > 0) anchor_t = vis_t;
   }

   double tick_size_us = SymbolInfoDouble(Symbol(), SYMBOL_TRADE_TICK_SIZE);
   if(tick_size_us <= 0) tick_size_us = _Point;

   int new_row_count = 65;
   double new_price_per_row = 1.0;
   if(InpTicksPerRow > 0) {
       double fixed_prc = tick_size_us * InpTicksPerRow;
       // Calibrazione Automatica Sartoriale Multi-Broker per EURUSD (Euro vs US Dollar):
       // Lo standard istituzionale per il NASDAQ e' 1.00 punto indice per riga (4 tick CME = 1 pt).
       if(_Digits == 1 && tick_size_us >= 0.09 && fixed_prc > 5.0) {
           fixed_prc = (double)InpTicksPerRow * 0.01;
           if(fixed_prc < tick_size_us) fixed_prc = tick_size_us;
       }
       else if(_Digits == 0 && tick_size_us >= 0.9 && fixed_prc > 5.0) {
           fixed_prc = MathMax(1.0, (double)InpTicksPerRow * 0.01);
       }
       if(fixed_prc > 0) new_row_count = (int)MathCeil((m_high - m_low) / fixed_prc) + 1;
       new_price_per_row = fixed_prc;
   }

   // Allineamento verticale perfetto: ancora il top price al prezzo reale del limite superiore del profilo
   double top_price = (InpTicksPerRow > 0) ? (m_low + new_row_count * new_price_per_row) : m_high;

   int x_hi = 0, y_hi = 0, x_lo = 0, y_lo = 0;
   bool xy_ok = ChartTimePriceToXY(0, 0, anchor_t, top_price, x_hi, y_hi) &&
                ChartTimePriceToXY(0, 0, anchor_t, m_low,     x_lo, y_lo);

   int new_height = 100; // default safe value
   if(xy_ok && y_lo > y_hi) {
       new_height = y_lo - y_hi; // pixel-perfect: garantisce sync col renderer MT5
   } else {
       // Fallback aritmetico (es: prezzo fuori schermo)
       double chart_max = ChartGetDouble(0, CHART_PRICE_MAX);
       double chart_min = ChartGetDouble(0, CHART_PRICE_MIN);
       int chart_h = (int)ChartGetInteger(0, CHART_HEIGHT_IN_PIXELS);
       if(chart_max > chart_min && chart_h > 0) {
           double px_per_price = chart_h / (chart_max - chart_min);
           new_height = (int)MathRound((top_price - m_low) * px_per_price);
       }
   }

   if(new_height < 10) new_height = 10;
   if(new_height > 16384) new_height = 16384;

   int letter_mult = (InpLetterScale < 1) ? 1 : InpLetterScale;
   int block_mult  = (InpBlockScale  < 1) ? 1 : InpBlockScale;

   if(InpTicksPerRow <= 0) {
       if (InpDisplayMode == MODE_COLLAPSED || InpDisplayMode == MODE_SPLIT) {
           int target_min_h = 12 * letter_mult;
           if(target_min_h < 9) target_min_h = 9;
           if (new_row_count > 0 && target_min_h > 0 && (new_height / new_row_count < target_min_h)) new_row_count = new_height / target_min_h;
       } else {
           int target_min_h = 12 * block_mult; 
           if(target_min_h < 6) target_min_h = 6;
           if (new_row_count > 0 && target_min_h > 0 && (new_height / new_row_count < target_min_h)) new_row_count = new_height / target_min_h;
       }
       if(new_row_count < 1) new_row_count = 1;
       new_price_per_row = (m_high - m_low) / new_row_count;
       double min_step = SymbolInfoDouble(Symbol(), SYMBOL_POINT) * 10;
       if(new_price_per_row < min_step && min_step > 0) {
          new_row_count = (int)MathRound((m_high - m_low) / min_step);
          if(new_row_count < 1) new_row_count = 1;
          new_price_per_row = (m_high - m_low) / new_row_count;
       }
   }
   if(new_row_count < 1) new_row_count = 1;

   // STRICT ANTI-FLICKER: Ridisegna solo se la struttura interna (righe) e' davvero cambiata.
   // state=1 -> solo Draw() | state=2 -> CalculateSessions() + Draw()
   int state = 0;
   if (new_height != m_height)                       state = 1;
   if (new_row_count != m_row_count || force_redraw) state = 2;
   if(state == 0) return 0;
   
   m_height      = new_height;
   m_row_count   = new_row_count;
   m_price_per_row = (InpTicksPerRow > 0) ? new_price_per_row : ((m_high - m_low) / m_row_count);
   if(m_price_per_row <= 0) m_price_per_row = _Point > 0 ? _Point : 0.01;
   m_vert_scale  = (double)m_height / (double)m_row_count;
// 2. AUTO-AGGIORNAMENTO DEL FONT per garantire un allineamento perfetto con spaziature

   m_let_h = (int)MathRound(m_vert_scale); // adesso arrotondato correttamente

   if(m_let_h < 3) m_let_h = 3;

   

   int auto_font_size = (int)(m_let_h * 0.53); // Ratio bilanciato: ne' troppo piccolo ne' enorme

   if(auto_font_size < 3) auto_font_size = 3;

   

   // Tolto il FW_BOLD per le lettere per evitare che occupino troppo spazio orizzontale

   uint fw_weight = FW_NORMAL;

   

   // Applichiamo il Font scelto dall'utente

   m_canvas.FontSet(InpFontName, auto_font_size, fw_weight);

   

   // CALCOLO LARGHEZZA TPO IN BASE ALLO ZOOM DEL GRAFICO (X-Axis Zooming)

   int scale_zoom = (int)ChartGetInteger(0, CHART_SCALE); 

   int base_w = (1 << scale_zoom); // pixel per singola barra

   

   // Quante barre copre un singolo bracket TPO?

   int period_secs       = (int)PeriodSeconds(Period());

   int bars_per_bracket  = (period_secs > 0) ? MathMax(1, (InpTpoMinutes * 60) / period_secs) : 1;

   

   if(InpDisplayMode == MODE_COLLAPSED || InpDisplayMode == MODE_SPLIT) {

       int text_w=0, text_h=0;

       m_canvas.TextSize("W", text_w, text_h);

       m_let_w = text_w + 2 + (letter_mult > 1 ? (letter_mult - 1) * 2 : 0);

       if(m_let_w < 8) m_let_w = 8;

   } else {

       if (InpDisplayMode == MODE_BLOCKS_SPLIT) {

           m_let_w = base_w * bars_per_bracket; // Copre perfettamente la larghezza di mezz'ora di candele

           if(m_let_w < 1) m_let_w = 1;

       } else { // MODE_BLOCKS

           m_let_w = m_let_h * block_mult; // Blocchi proporzionati (quadrati perfetti) in modalità compresso

           if(m_let_w < 4) m_let_w = 4;

       }

   }

   

   return state;

}



bool CMarketProfile::isVisibleInTimeRange(datetime left, datetime right) {
   // Correzione Logica: m_time2 e' la fine, deve essere incluso. 
   // Se m_time2 e' 0 (current session), usiamo un tempo futuro infinito.
   datetime t2 = (m_time2 == 0) ? TimeCurrent() + 86400*7 : m_time2;
   return((m_time1 >= left && m_time1 <= right) || 
          (t2 >= left && t2 <= right) || 
          (m_time1 <= left && t2 >= right));
}

bool CMarketProfile::isVisibleOnChart(void) {
   long last_bar = ChartGetInteger(0, CHART_FIRST_VISIBLE_BAR);
   long vis_bars = ChartGetInteger(0, CHART_VISIBLE_BARS);
   if(vis_bars < 1) vis_bars = 1;
   long first_bar = last_bar - vis_bars;
   if(first_bar < 0) first_bar = 0;
   
   datetime left = iTime(Symbol(), Period(), (int)last_bar);
   datetime right = iTime(Symbol(), Period(), (int)first_bar);
   return isVisibleInTimeRange(left, right);
}



string CMarketProfile::GetTpoLetter(int bracket_idx)

{

   // ENCODING INTERNO: char = bracket_idx + 1

   // Il renderer decodifica con (int)ch - 1 per recuperare bracket_idx.

   // NON modificare: il sistema di codifica/decodifica deve rimanere consistente.

   ushort true_ch = (ushort)(bracket_idx + 1);

   return ShortToString(true_ch);

}



color CMarketProfile::GetTpoColor(int bracket_idx)
{
   color palette[16];
   if (InpColorScheme == SCHEME_WARM) {
       color p[16] = { clrYellow, clrGold, clrOrange, clrDarkOrange, clrTomato, clrOrangeRed, clrRed, clrCrimson, clrFireBrick, clrIndianRed, clrLightCoral, C'220,80,80', C'210,90,90', C'200,100,100', C'190,110,110', C'180,120,120' };
       ArrayCopy(palette, p);
   } else if (InpColorScheme == SCHEME_OCEAN) {
       color p[16] = { clrLightCyan, clrPaleTurquoise, clrAquamarine, clrTurquoise, clrMediumTurquoise, clrDarkTurquoise, clrDeepSkyBlue, clrDodgerBlue, clrRoyalBlue, clrCornflowerBlue, clrSteelBlue, C'80,120,200', C'90,130,210', C'100,140,220', C'110,150,230', C'120,160,240' };
       ArrayCopy(palette, p);
   } else if (InpColorScheme == SCHEME_FOREST) {
       color p[16] = { clrGreenYellow, clrChartreuse, clrLawnGreen, clrLime, clrLimeGreen, clrPaleGreen, clrLightGreen, clrMediumSpringGreen, clrSpringGreen, clrMediumSeaGreen, clrSeaGreen, clrForestGreen, clrMediumAquamarine, C'80,180,130', C'100,190,140', C'120,200,150' };
       ArrayCopy(palette, p);
   } else if (InpColorScheme == SCHEME_NEON) {
       color p[16] = { clrMagenta, clrFuchsia, clrDeepPink, clrHotPink, clrMediumVioletRed, clrOrchid, clrMediumOrchid, clrDarkOrchid, clrBlueViolet, clrMediumPurple, clrMediumSlateBlue, C'140,80,200', C'160,100,210', C'180,120,220', C'200,140,230', C'220,160,240' };
       ArrayCopy(palette, p);
   } else if (InpColorScheme == SCHEME_MONOCHROME) {
       color p[16] = { clrWhite, clrWhiteSmoke, clrGainsboro, clrLightGray, clrSilver, clrDarkGray, clrGray, C'150,150,150', C'140,140,140', C'130,130,130', C'120,120,120', C'110,110,110', C'100,100,100', C'90,90,90', C'80,80,80', C'70,70,70' };
       ArrayCopy(palette, p);
   } else if (InpColorScheme == SCHEME_SUNSET) {
       color p[16] = { clrLightYellow, clrYellow, clrGold, clrOrange, clrDarkOrange, clrTomato, clrCoral, clrHotPink, clrDeepPink, clrMediumVioletRed, clrOrchid, clrMediumOrchid, C'180,80,180', C'190,100,190', C'200,120,200', C'210,140,210' };
       ArrayCopy(palette, p);
   } else if (InpColorScheme == SCHEME_CYBERPUNK) {
       color p[16] = { clrAqua, clrCyan, clrDeepSkyBlue, clrDodgerBlue, clrMagenta, clrFuchsia, clrDeepPink, clrHotPink, clrOrchid, clrMediumOrchid, clrMediumPurple, C'160,80,200', C'170,100,210', C'180,120,220', C'190,140,230', C'200,160,240' };
       ArrayCopy(palette, p);
   } else if (InpColorScheme == SCHEME_GOLD) {
       color p[16] = { clrLightGoldenrod, clrPaleGoldenrod, clrKhaki, clrGold, clrGoldenrod, clrDarkGoldenrod, clrPeru, clrChocolate, clrSandyBrown, clrBurlyWood, clrTan, C'200,160,120', C'190,150,110', C'180,140,100', C'170,130,90', C'160,120,80' };
       ArrayCopy(palette, p);
   } else if (InpColorScheme == SCHEME_AURORA) {
       color p[16] = { clrLightCyan, clrPaleTurquoise, clrAquamarine, clrSpringGreen, clrMediumSpringGreen, clrMediumSeaGreen, clrSeaGreen, clrLightSeaGreen, clrMediumAquamarine, clrCadetBlue, clrSteelBlue, clrCornflowerBlue, C'100,140,200', C'120,160,210', C'140,180,220', C'160,200,230' };
       ArrayCopy(palette, p);
   } else if (InpColorScheme == SCHEME_AUTUMN) {
       color p[16] = { clrYellow, clrGold, clrGoldenrod, clrDarkGoldenrod, clrOrange, clrDarkOrange, clrChocolate, clrPeru, clrSandyBrown, clrBurlyWood, C'210,140,80', C'200,130,70', C'190,120,60', C'180,110,50', C'170,100,40', C'160,90,30' };
       ArrayCopy(palette, p);
   } else {
       color p[16] = { InpColor1, InpColor2, InpColor3, InpColor4, InpColor5, InpColor6, InpColor7, InpColor8, InpColor9, InpColor10, InpColor11, InpColor12, InpColor13, InpColor14, InpColor15, InpColor16 };
       ArrayCopy(palette, p);
   }

   int total_brackets = m_max_bracket_idx + 1;
   if(total_brackets <= 1) return palette[0];
   
   double fraction = (double)bracket_idx / (double)(total_brackets - 1);
   if (fraction > 1.0) fraction = 1.0;
   
   // 15 segmenti tra 16 colori
   double num_segments = 15.0;
   double scaled_frac = fraction * num_segments; 
   int idx = (int)MathFloor(scaled_frac);
   
   if(idx >= 15) return palette[15];
   
   double local_frac = scaled_frac - idx;
   return InterpolateColor(palette[idx], palette[idx+1], local_frac);
}



void CMarketProfile::CalculateSessions(void)
{
   if(m_price_per_row <= 0) {
      m_profile_shape = "?";
      m_profile_shape_adv = "";
      return; 
   }
   ArrayResize(m_tpo_rows, m_row_count);
   ArrayResize(m_row_hits, m_row_count);
   ArrayResize(m_last_tpo_idx, m_row_count);
   ArrayResize(m_vol_rows, m_row_count);
   ArrayResize(m_delta_rows, m_row_count);

   for(int i=0; i<m_row_count; i++) {
      m_tpo_rows[i] = "";
      m_row_hits[i] = 0;
      m_last_tpo_idx[i] = -1;
      m_vol_rows[i] = 0;
      m_delta_rows[i] = 0;
   }

   m_max_vol = 0;
   m_total_volume = 0;
   m_raw_ticks_count = 0;
   m_accepted_ticks_count = 0;
   m_session_delta = 0;
   m_session_delta_raw = 0; m_session_buy_weighted = 0; m_session_sell_weighted = 0;
   m_total_tpo = 0;
   m_ib_low = DBL_MAX;
   m_ib_high = -DBL_MAX;

   m_max_bracket_idx = 0;
   int size=ArraySize(m_bars);
   if(size > 0) {
      m_max_bracket_idx = (int)(m_bars[size-1].time - m_time1) / 60 / InpTpoMinutes;
   }
   
   // IB start and end time pre-calculated outside loop
   datetime ib_start_time = (size > 0) ? m_bars[0].time : 0;
   if(InpShowIB && InpIbUseRth && InpProfilePeriod == PERIOD_SESSION_DAILY && size > 0) {
      int rth_h = 9, rth_m = 0;
      string rth_parts[];
      if(StringSplit(InpIbRthStartTime, ':', rth_parts) >= 2) {
         rth_h = (int)StringToInteger(rth_parts[0]);
         rth_m = (int)StringToInteger(rth_parts[1]);
      }
      MqlDateTime mdt;
      TimeToStruct(m_time1, mdt);
      mdt.hour = rth_h;
      mdt.min  = rth_m;
      mdt.sec  = 0;
      ib_start_time = StructToTime(mdt);
   }
   datetime ib_end_time = ib_start_time + InpIbBrackets * InpTpoMinutes * 60;
   
   for(int i=0; i<size; i++)
   {
      int elapsed_mins = (int)(m_bars[i].time - m_time1) / 60;
      int bracket_idx = elapsed_mins / InpTpoMinutes;
      string letter = GetTpoLetter(bracket_idx);
      
      int start_row = (int)((m_bars[i].low - m_low) / m_price_per_row);
      int stop_row  = (int)((m_bars[i].high - m_low) / m_price_per_row);
      
      if(start_row < 0) start_row = 0;
      if(stop_row >= m_row_count) stop_row = m_row_count - 1;
      
      if(InpShowIB && size > 0 && m_bars[i].time >= ib_start_time && m_bars[i].time < ib_end_time) {
         if(m_bars[i].low < m_ib_low)   m_ib_low  = m_bars[i].low;
         if(m_bars[i].high > m_ib_high) m_ib_high = m_bars[i].high;
      }
      
      long b_vol = m_bars[i].tick_volume;
      m_total_volume += b_vol;
      if(m_bars[i].close > m_bars[i].open) {
          m_session_delta += b_vol;
          m_session_delta_raw += b_vol;
          m_session_buy_weighted += b_vol;
      }
      else if(m_bars[i].close < m_bars[i].open) {
          m_session_delta -= b_vol;
          m_session_delta_raw -= b_vol;
          m_session_sell_weighted += b_vol;
      } else {
          // Doji: split volume
          m_session_buy_weighted += b_vol / 2;
          m_session_sell_weighted += b_vol / 2;
      }
      
      long vpr = 0;
      if(stop_row >= start_row && b_vol > 0) {
         vpr = b_vol / ((stop_row - start_row) + 1);
         if(vpr < 1) vpr = 1;
      }

      for(int r = start_row; r <= stop_row; r++)
      {
         m_vol_rows[r] += vpr;
         if(m_vol_rows[r] > m_max_vol) m_max_vol = m_vol_rows[r];
         
         if(m_last_tpo_idx[r] != bracket_idx)
         {
            m_tpo_rows[r] += letter;
            m_row_hits[r]++;
            m_total_tpo++;
            m_last_tpo_idx[r] = bracket_idx;
         }
      }
   }
   
   if (InpShowFootprint) {
        bool is_live_session = (m_time2 > TimeCurrent());
        
        // --- SYSTEM ANTI-FREEZE CACHE ---
        // Se la sessione e' storica e abbiamo gia' i dati aggregati (m_tick_buy_fixed),
        // non c'e' motivo di rileggere i tick o il CSV dal disco ad ogni zoom/resize.
        bool needs_data = !(!is_live_session && m_footprint_done && m_fixed_slot_count > 0);

        if (needs_data) {
            long start_ms = (long)m_time1 * 1000;
            long stop_ms  = (long)m_time2 * 1000 + 999;
            if (is_live_session) stop_ms = TimeCurrent() * 1000 + 999;
            
            MqlTick ticks[];
            int copied = CopyTicksRange(Symbol(), ticks, COPY_TICKS_ALL, start_ms, stop_ms);
            if (copied <= 0) copied = CopyTicksRange(Symbol(), ticks, COPY_TICKS_INFO, start_ms, stop_ms);
            
            // SARTORIAL FIX: CSV Fallback for EURUSD Footprint Data (VoluMath Export)
            if (copied <= 0 && m_cached_tick_volume > 0 && m_cached_raw_ticks > 0 && m_fixed_slot_count > 0 && ArraySize(m_tick_buy_fixed) >= m_fixed_slot_count && ArraySize(m_tick_sell_fixed) >= m_fixed_slot_count) {
                m_total_volume = m_cached_tick_volume;
                m_session_delta = m_cached_tick_delta;
                m_session_delta_raw = m_cached_tick_delta_raw;
                m_session_buy_weighted = m_cached_buy_weighted;
                m_session_sell_weighted = m_cached_sell_weighted;
                m_raw_ticks_count = m_cached_raw_ticks;
                m_accepted_ticks_count = m_cached_accepted_ticks;
                copied = 0;
            }
            else if (copied <= 0) {
                string date_str = TimeToString(m_time1, TIME_DATE);
                StringReplace(date_str, ".", "-");
                string csv_name = "VoluMath_Export\\Ticks_" + Symbol() + "_" + date_str + ".csv";
                
                if(FileIsExist(csv_name) == false) {
                    string test_fix = "VoluMath_Export\\Ticks_EURUSD_" + date_str + ".csv";
                    if(FileIsExist(test_fix)) csv_name = test_fix;
                }

                int h = FileOpen(csv_name, FILE_READ | FILE_TXT | FILE_ANSI);
                if (h != INVALID_HANDLE) {
                    FileReadString(h); // Skip header line
                    
                    int tick_idx = 0;
                    int ticks_cap = 50000;
                    ArrayResize(ticks, ticks_cap);
                    while(!FileIsEnding(h)) {
                        string line = FileReadString(h);
                        if (line == "") continue;
                        
                        int p1 = StringFind(line, ",");
                        if(p1 < 0) continue;
                        int p2 = StringFind(line, ",", p1+1);
                        if(p2 < 0) continue;
                        int p3 = StringFind(line, ",", p2+1);
                        if(p3 < 0) continue;
                        int p4 = StringFind(line, ",", p3+1);
                        if(p4 < 0) continue;
                        int p5 = StringFind(line, ",", p4+1);
                        
                        long t_ms = StringToInteger(StringSubstr(line, p1+1, p2-p1-1));
                        if (t_ms >= start_ms && t_ms <= stop_ms) {
                            ticks[tick_idx].time_msc = t_ms;
                            ticks[tick_idx].time = (datetime)(t_ms / 1000);
                            ticks[tick_idx].last = StringToDouble(StringSubstr(line, p2+1, p3-p2-1));
                            ticks[tick_idx].volume = (ulong)StringToInteger(StringSubstr(line, p3+1, p4-p3-1));
                            ticks[tick_idx].flags = (uint)StringToInteger(StringSubstr(line, p4+1, p5 < 0 ? -1 : p5-p4-1));
                            
                            if (p5 >= 0) {
                                string dir_str = StringSubstr(line, p5+1, 4);
                                if (StringFind(dir_str, "BUY") >= 0) ticks[tick_idx].flags |= TICK_FLAG_BUY;
                                if (StringFind(dir_str, "SELL") >= 0) ticks[tick_idx].flags |= TICK_FLAG_SELL;
                            }
                            
                            tick_idx++;
                            if (tick_idx >= ticks_cap) {
                                if (ticks_cap >= 3000000) break;
                                ticks_cap = MathMin(ticks_cap * 2, 3000000);
                                if (ArrayResize(ticks, ticks_cap) < ticks_cap) break;
                            }
                        }
                    }
                    FileClose(h);
                    copied = tick_idx;
                    ArrayResize(ticks, copied);
                }
            }
            
            if(copied > 0 && copied < 5000000) {
                double tick_size = SymbolInfoDouble(Symbol(), SYMBOL_TRADE_TICK_SIZE);
                if (tick_size <= 0) tick_size = 0.00001;
                
                int new_slot_count = (int)MathRound((m_high - m_low) / tick_size) + 2;
                if (new_slot_count > 200000) new_slot_count = 200000;
                if (new_slot_count < 1) new_slot_count = 1;

                int start_t = 0;
                bool is_tester = (bool)MQLInfoInteger(MQL_TESTER);
                
                if (is_live_session && m_cached_raw_ticks > 0 && copied >= m_cached_raw_ticks && m_fixed_slot_count > 0) {
                    start_t = (int)m_cached_raw_ticks;
                    m_total_volume = m_cached_tick_volume;
                    m_raw_ticks_count = copied;
                    m_accepted_ticks_count = m_cached_accepted_ticks;
                    m_session_delta = m_cached_tick_delta;
                    m_session_delta_raw = m_cached_tick_delta_raw;
                    m_session_buy_weighted = m_cached_buy_weighted;
                    m_session_sell_weighted = m_cached_sell_weighted;
                    
                    if(new_slot_count > m_fixed_slot_count) {
                        int old_sc = m_fixed_slot_count;
                        m_fixed_slot_count = new_slot_count;
                        ArrayResize(m_tick_buy_fixed, m_fixed_slot_count);
                        ArrayResize(m_tick_sell_fixed, m_fixed_slot_count);
                        for(int si = old_sc; si < m_fixed_slot_count; si++) {
                            m_tick_buy_fixed[si] = 0;
                            m_tick_sell_fixed[si] = 0;
                        }
                    }
                } else {
                    m_total_volume = 0;
                    m_raw_ticks_count = copied;
                    m_accepted_ticks_count = 0;
                    m_session_delta = 0;
                    m_session_delta_raw = 0; m_session_buy_weighted = 0; m_session_sell_weighted = 0;
                    m_last_tick_bid = -1.0;
                    m_last_accepted_tick_msc = 0;
                    m_last_accepted_tick_flags = 0;
                    m_last_accepted_tick_volume = 0;
                    m_last_tick_dir_buy = true;
                    
                    m_fixed_slot_count = new_slot_count;
                    ArrayResize(m_tick_buy_fixed, m_fixed_slot_count);
                    ArrayResize(m_tick_sell_fixed, m_fixed_slot_count);
                    ArrayInitialize(m_tick_buy_fixed, 0);
                    ArrayInitialize(m_tick_sell_fixed, 0);
                }

                int _ticks_avail = ArraySize(ticks);
                if (copied > _ticks_avail) copied = _ticks_avail;
                for (int t = start_t; t < copied; t++) {
                    double price = ticks[t].last;
                    if (price <= 0.0) price = ticks[t].bid;
                    if (price <= 0.0) price = ticks[t].ask;
                    if (price <= 0.0) continue;
                    
                    bool has_buy_flag  = ((ticks[t].flags & TICK_FLAG_BUY) == TICK_FLAG_BUY);
                    bool has_sell_flag = ((ticks[t].flags & TICK_FLAG_SELL) == TICK_FLAG_SELL);
                    ulong tick_volume_raw = ticks[t].volume;
                    
                    // Dedup Istituzionale calibrato: elimina solo il replay esatto identico o quote passive senza trade.
                    // I trade successivi allo stesso prezzo (con nuovo ms, flag o volume) restano validi per non svuotare il volume e il delta!
                    bool exact_duplicate = (price == m_last_tick_bid &&
                                            ticks[t].time_msc == m_last_accepted_tick_msc &&
                                            ticks[t].flags == m_last_accepted_tick_flags &&
                                            tick_volume_raw == m_last_accepted_tick_volume);
                    if (exact_duplicate) continue;
                    if (price == m_last_tick_bid && !has_buy_flag && !has_sell_flag && tick_volume_raw == 0) continue;
                    
                    if (is_tester && m_last_tick_bid > 0.0) {
                        double gap = MathAbs(price - m_last_tick_bid);
                        if (gap > 0.000000001 && gap < tick_size * 0.9) { m_last_tick_bid = price; continue; }
                    }
                    
                    m_accepted_ticks_count++;
                    long v = (ticks[t].volume > 1) ? (long)ticks[t].volume : 1;
                    if (v <= 1 && m_last_tick_bid > 0.0) {
                        // INSTITUTIONAL TICK ENGINE V3 - PURE LOG DISPLACEMENT (SCALED FOR EURUSD)
                        double displacement = MathAbs(price - m_last_tick_bid) / tick_size;
                        if (displacement > 5000.0) displacement = 5000.0;
                        long disp_log = (long)MathFloor(MathLog(displacement + 1.0) / MathLog(2.0));
                        if (disp_log > 1) v = disp_log;
                    }
                    
                    bool is_buy = false, is_sell = false;
                    if (has_buy_flag) { is_buy = true; m_last_tick_dir_buy = true; }
                    else if (has_sell_flag) { is_sell = true; m_last_tick_dir_buy = false; }
                    else {
                        if (price > m_last_tick_bid && m_last_tick_bid > 0) { is_buy = true; m_last_tick_dir_buy = true; }
                        else if (price < m_last_tick_bid && m_last_tick_bid > 0) { is_sell = true; m_last_tick_dir_buy = false; }
                        else {
                            if (m_last_tick_dir_buy) is_buy = true; else is_sell = true;
                        }
                    }
                    
                    m_last_tick_bid = price;
                    m_last_accepted_tick_msc    = ticks[t].time_msc;
                    m_last_accepted_tick_flags  = ticks[t].flags;
                    m_last_accepted_tick_volume = tick_volume_raw;
                    m_total_volume += v;
                    if (is_buy) { m_session_delta += v; m_session_delta_raw++; m_session_buy_weighted += v; }
                    else { m_session_delta -= v; m_session_delta_raw--; m_session_sell_weighted += v; } 
                    
                    int raw_row = (int)MathFloor((price - m_low) / tick_size);
                    if (raw_row >= 0 && raw_row < m_fixed_slot_count) {
                        if(is_buy) m_tick_buy_fixed[raw_row] += v; else m_tick_sell_fixed[raw_row] += v;
                    }
                }
            }
            m_cached_tick_volume = m_total_volume;
            m_cached_tick_delta  = m_session_delta;
            m_cached_tick_delta_raw = m_session_delta_raw;
            m_cached_buy_weighted = m_session_buy_weighted;
            m_cached_sell_weighted = m_session_sell_weighted;
            m_cached_raw_ticks   = (long)copied;
            m_cached_accepted_ticks = m_accepted_ticks_count;
            if (!is_live_session && m_cached_tick_volume > 0) m_footprint_done = true;
        }

        // Proiezione rapida dei volumi nei visual rows (sia per live che per storico in RAM)
        if(m_fixed_slot_count > 0)
        {
            double tick_size = SymbolInfoDouble(Symbol(), SYMBOL_TRADE_TICK_SIZE);
            if (tick_size <= 0) tick_size = 0.00001;

            m_max_vol = 0;
            ArrayInitialize(m_vol_rows, 0);
            ArrayInitialize(m_delta_rows, 0);
            
            for(int r = 0; r < m_fixed_slot_count; r++) {
                long vol_at_tick = m_tick_buy_fixed[r] + m_tick_sell_fixed[r];
                if (vol_at_tick > 0) {
                    double price_v = m_low + r * tick_size;
                    int visual_row = (int)((price_v - m_low) / m_price_per_row);
                    if(visual_row >= 0 && visual_row < m_row_count) {
                        m_vol_rows[visual_row] += vol_at_tick;
                        m_delta_rows[visual_row] += (m_tick_buy_fixed[r] - m_tick_sell_fixed[r]);
                        if(m_vol_rows[visual_row] > m_max_vol) m_max_vol = m_vol_rows[visual_row];
                    }
                }
            }
        }
    }
   
   CalculateValueArea();
   DetectLedges();
   
   m_post_fill_low  = DBL_MAX;
   m_post_fill_high = -DBL_MAX;
   if(m_time2 < TimeCurrent() && m_price_per_row > 0)
   {
      MqlRates post_bars[];
      int pcount = CopyRates(Symbol(), _Period, m_time2, TimeCurrent(), post_bars);
      if(pcount <= 0) pcount = CopyRates(Symbol(), PERIOD_M5, m_time2, TimeCurrent(), post_bars);
      if(pcount <= 0) pcount = CopyRates(Symbol(), PERIOD_D1, m_time2, TimeCurrent(), post_bars);
      if(pcount > 0) {
         for(int pi=0; pi<pcount; pi++) {
            if(post_bars[pi].low < m_post_fill_low) m_post_fill_low = post_bars[pi].low;
            if(post_bars[pi].high > m_post_fill_high) m_post_fill_high = post_bars[pi].high;
         }
         double bid_live = SymbolInfoDouble(Symbol(), SYMBOL_BID);
         if(bid_live > 0.0) {
            if(bid_live < m_post_fill_low)  m_post_fill_low  = bid_live;
            if(bid_live > m_post_fill_high) m_post_fill_high = bid_live;
         }
      }
   }
}
void CMarketProfile::CalculateValueArea()

{

   m_poc_row = 0;
   m_poc2_row = -1;
   m_vah2_row = -1;
   m_val2_row = -1;
   m_has_double_distribution = false;

   int max_hits = 0;

   int total_hits = 0;

   

   for(int i=0; i<m_row_count; i++) {

      total_hits += m_row_hits[i];

      if(m_row_hits[i] > max_hits) { max_hits = m_row_hits[i]; m_poc_row = i; }

   }

   if(total_hits == 0) { m_multi_poc_count=0; m_profile_shape="?"; return; }

   

   // Rilevamento di tutti i POC condivisi

   m_multi_poc_count = 0;

   for(int i=0; i<m_row_count; i++) if(m_row_hits[i]==max_hits) m_multi_poc_count++;

   ArrayResize(m_multi_poc_rows, m_multi_poc_count);

   int mpoc_idx=0;

   for(int i=0; i<m_row_count; i++) if(m_row_hits[i]==max_hits) m_multi_poc_rows[mpoc_idx++]=i;

   

   // TIE-BREAKER Istituzionale: Se ci sono due o piÃ¹ picchi uguali bimo-dali, scegli quello piÃ¹ vicino al centro del Profilo

   if(m_multi_poc_count > 1) {

       int center_row = m_row_count / 2;

       int best_poc = m_multi_poc_rows[0];

       int min_dist = 999999;

       

       for(int k=0; k<m_multi_poc_count; k++) {

           int dist = (int)MathAbs(m_multi_poc_rows[k] - center_row);

           if(dist < min_dist) {

               min_dist = dist;

               best_poc = m_multi_poc_rows[k];

           }

       }

       m_poc_row = best_poc;

       // Forziamo il renderer a disegnare una sola linea POC per pulizia visiva

       m_multi_poc_count = 1;

       m_multi_poc_rows[0] = best_poc;

   }

   

   // CBOT Dual-Row Value Area Expansion

   int target_hits  = (int)(total_hits * InpVaPercent);

   int current_hits = m_row_hits[m_poc_row];

   int upper = m_poc_row + 1;

   int lower = m_poc_row - 1;

   while(current_hits < target_hits && (upper < m_row_count || lower >= 0))

   {

      int up_1=(upper<m_row_count)?m_row_hits[upper]:0;

      int up_2=(upper+1<m_row_count)?m_row_hits[upper+1]:0;

      int dn_1=(lower>=0)?m_row_hits[lower]:0;

      int dn_2=(lower-1>=0)?m_row_hits[lower-1]:0;

      if(up_1+up_2==0 && dn_1+dn_2==0) { if(upper<m_row_count)upper++; if(lower>=0)lower--; continue; }

      bool expand_up = false;
      if(upper >= m_row_count) {
         expand_up = false; // Raggiunto estremo superiore del profilo: espandi solo verso il basso
      } else if(lower < 0) {
         expand_up = true;  // Raggiunto estremo inferiore del profilo: espandi solo verso l'alto
      } else if(up_1 + up_2 > dn_1 + dn_2) {
         expand_up = true;
      } else if(up_1 + up_2 < dn_1 + dn_2) {
         expand_up = false;
      } else {
         // Steidlmayer Tie-Breaker CBOT: a parita' di TPO, espandi nella direzione del trend intraday (rispetto all'Open)
         if(ArraySize(m_bars) > 0 && m_bars[ArraySize(m_bars)-1].close >= m_bars[0].open)
            expand_up = true;
         else
            expand_up = false;
      }

      if(expand_up) {
         current_hits += up_1; upper++;
         if(current_hits < target_hits && up_2 > 0) { current_hits += up_2; upper++; }
      } else {
         current_hits += dn_1; lower--;
         if(current_hits < target_hits && dn_2 > 0) { current_hits += dn_2; lower--; }
      }

   }

   m_vah_row = (int)MathMin(upper - 1, m_row_count - 1);
   m_val_row = (int)MathMax(lower + 1, 0);
   if(m_val_row > m_vah_row) { int _vtmp = m_val_row; m_val_row = m_vah_row; m_vah_row = _vtmp; }

   

   // =====================================================================

   // FORMA DEL PROFILO — Due livelli

   //   Classico CBOT   (m_profile_shape)     : D / P / b / N / B

   //   Avanzato Istit. (m_profile_shape_adv) : Z / M / L / I

   // =====================================================================

   double poc_pct     = (m_row_count>1) ? (double)m_poc_row/(double)(m_row_count-1) : 0.5;

   // BUG-FIX A: +1 per includere sia VAH che VAL nel conteggio copertura Value Area.

   // Senza +1 si sottostima la coverage di 1/m_row_count (fino al 10% su profili corti).

   double va_coverage = (m_row_count>0) ? (double)(m_vah_row-m_val_row+1)/(double)m_row_count : 1.0;

   

   // ------ TIER 1: CLASSICO CBOT ------

   // D, P, b → base dal POC pct

   if     (poc_pct > 0.65) m_profile_shape = "P";

   else if(poc_pct < 0.35) m_profile_shape = "b";

   else                    m_profile_shape = "D";

   // N: Value Area stretta con POC centrale

   if(va_coverage < 0.40 && poc_pct >= 0.35 && poc_pct <= 0.65) m_profile_shape = "N";

   

   // ------ TIER 2: AVANZATO ISTITUZIONALE ------

   m_profile_shape_adv = "";

   // L: eccesso ESTREMO (POC oltre il 75% o sotto il 25% del range)

   if(poc_pct > 0.75 || poc_pct < 0.25) m_profile_shape_adv = "L";

   // BUG-FIX B: I = Spike/Trend day — conta SOLO le righe realmente toccate (hits > 0).

   // Prima contava anche le righe a 0 hit (non toccate), gonfiando sp_c e classificando

   // come "I" profili stretti con molte righe vuote fuori dal range della sessione.

   if(m_row_count >= 4) {

      int sp_c = 0, touched = 0;

      for(int i=0; i<m_row_count; i++) {

         if(m_row_hits[i] == 0) continue; // salta righe non toccate

         touched++;

         if(m_row_hits[i] == 1) sp_c++;

      }

      if(touched > 0 && (double)sp_c / (double)touched >= 0.65) m_profile_shape_adv = "I";

   }

   

   // ------ ANALISI BIMODALE/TRIMODALE (B per classico, Z/M per avanzato) ------

   if(m_row_count >= 8)

   {

      // Smoothing: media mobile 3 punti

      int sh[];

      ArrayResize(sh, m_row_count);

      for(int i=0; i<m_row_count; i++) {

         int s=m_row_hits[i], n=1;

         if(i>0)             { s+=m_row_hits[i-1]; n++; }

         if(i<m_row_count-1) { s+=m_row_hits[i+1]; n++; }

         sh[i] = s/n;

      }

      int poc_v = sh[m_poc_row];

      int min_dist = MathMax(m_row_count/8, 2);

      

      // Trova tutti i massimi locali >= 30% del POC

      int rp[], rv[]; int np=0;

      for(int i=0; i<m_row_count; i++) {

         if(sh[i] < poc_v*0.30) continue;

         bool lm=true;

         if(i>0             && sh[i-1]>sh[i]) lm=false;

         if(i<m_row_count-1 && sh[i+1]>sh[i]) lm=false;

         if(!lm) continue;

         ArrayResize(rp,np+1); ArrayResize(rv,np+1);

         rp[np]=i; rv[np]=sh[i]; np++;

      }

      // Filtra picchi troppo vicini

      bool vld[]; ArrayResize(vld,np); ArrayInitialize(vld,true);

      for(int i=0; i<np; i++) {

         if(!vld[i]) continue;

         for(int j=i+1; j<np; j++) {

            if(!vld[j]) continue;

            if(MathAbs(rp[i]-rp[j])<min_dist) {

               if(rv[i]>=rv[j]) vld[j]=false;

               else { vld[i]=false; break; }

            }

         }

      }

      int fp[], fv[]; int nfp=0;

      for(int i=0; i<np; i++) {

         if(!vld[i]) continue;

         ArrayResize(fp,nfp+1); ArrayResize(fv,nfp+1);

         fp[nfp]=rp[i]; fv[nfp]=rv[i]; nfp++;

      }

      

      // Valli profonde tra picchi adiacenti

      int deep_v=0; int bz1=-1, bz2=-1;

      double mid = (double)(m_row_count-1)/2.0;

      for(int k=0; k<nfp-1; k++) {

         int pa=fp[k], pb=fp[k+1], va=fv[k], vb=fv[k+1];

         int valley=MathMin(va,vb);

         for(int i=pa+1; i<pb; i++) if(sh[i]<valley) valley=sh[i];

         double vr=(MathMin(va,vb)>0)?(double)valley/(double)MathMin(va,vb):1.0;

         if(vr < 0.72) {

            deep_v++;

            if(bz1<0||MathMin(va,vb)>MathMin(fv[bz1],fv[bz2])){bz1=k;bz2=k+1;}

         }

      }

      

      if(deep_v >= 1) {

         // B classico CBOT: doppia distribuzione (qualsiasi)
         m_profile_shape = "B";

         // Identifica e calcola il secondo picco di distribuzione (Double Distribution)
         if(bz1 >= 0 && bz2 >= 0) {
            int peak_a = fp[bz1];
            int peak_b = fp[bz2];
            int sec_poc = (MathAbs(peak_a - m_poc_row) < MathAbs(peak_b - m_poc_row)) ? peak_b : peak_a;

            if(sec_poc != m_poc_row && sec_poc >= 0 && sec_poc < m_row_count && m_row_hits[sec_poc] > 0) {
               m_poc2_row = sec_poc;
               m_has_double_distribution = true;

               int min_pk = MathMin(peak_a, peak_b);
               int max_pk = MathMax(peak_a, peak_b);
               int v_split = (min_pk + max_pk) / 2;

               if(m_poc2_row > v_split) {
                  CalculateLocalValueArea(m_poc2_row, v_split + 1, m_row_count - 1, m_vah2_row, m_val2_row);
               } else {
                  CalculateLocalValueArea(m_poc2_row, 0, MathMax(0, v_split - 1), m_vah2_row, m_val2_row);
               }
            } else {
               m_has_double_distribution = false;
               m_poc2_row  = -1;
               m_vah2_row  = -1;
               m_val2_row  = -1;
            }
         } else {
            m_has_double_distribution = false;
            m_poc2_row  = -1;
            m_vah2_row  = -1;
            m_val2_row  = -1;
         }

         // Avanzato: tipo specifico

         if(deep_v >= 2) {

            m_profile_shape_adv = "M"; // M: tripla distribuzione

         } else if(bz1 >= 0) {

            bool p1_up = (fp[bz1] > mid);

            bool p2_up = (fp[bz2] > mid);

            if(p1_up != p2_up) m_profile_shape_adv = "Z"; // Z: picchi in meta' opposte

            // stessa meta' → nessuna avanzata specifica (B e' gia' chiaro)

         }

      }

   }

   

   // =====================================================================

   // VPOC: Volume Point of Control — calcolato SEMPRE, indipendente da InpEnableGoldenPOC.

   // FIX STRUTTURALE: in precedenza m_vpoc_row era calcolato solo dentro il blocco Golden POC.

   // Se InpEnableGoldenPOC = false, m_vpoc_row rimaneva 0 e il dashboard mostrava sempre

   // "DIVERGENT!" anche quando TPOC e VPOC coincidevano. Ora il VPOC e' sempre aggiornato.

   // =====================================================================

   m_vpoc_row = m_poc_row;
   m_dpoc_row = -1;
   if(m_row_count > 0 && m_max_vol > 0)
   {
       long max_v = 0;
       long max_d = 0;
       for(int i=0; i<m_row_count; i++) {
           // VPOC: Max Volume (Filtered)
           if(m_vol_rows[i] > max_v) { max_v = m_vol_rows[i]; m_vpoc_row = i; }
           
           // DPOC: Max Absolute Delta (Institutional Pressure Filtered)
           long abs_d = (m_delta_rows[i] < 0) ? -m_delta_rows[i] : m_delta_rows[i];
           if(abs_d > max_d) { max_d = abs_d; m_dpoc_row = i; }
       }
   }

   

   // =====================================================================

   // GOLDEN POC: Confluenza Istituzionale Tempo (TPOC) / Volume (VPOC) / Valore (VA)

   // InpGoldenPOCTolTicks = tolleranza in RIGHE di profilo (non tick raw).

   // 1 riga = price_per_row (es. 0.20 su DE40, ~0.5pt su Gold).

   // Valore 3 = TPOC e VPOC devono cadere entro 3 righe adiacenti del profilo.

   // =====================================================================

   m_is_golden_poc = false;
   if(InpEnableGoldenPOC && m_row_count > 0 && m_max_vol > 0)
   {
       int diff_rows = (int)MathAbs(m_poc_row - m_vpoc_row);
       
       // Golden POC: Confluenza pura di Tempo (TPOC) e Volume (VPOC)
       if(diff_rows <= InpGoldenPOCTolTicks)
       {
           m_is_golden_poc = true;
       }
   }

   

   // --- GOLDEN ORDER FLOW DELTA ---

   m_vpoc_buy_vol = 0;

   m_vpoc_sell_vol = 0;

   if (InpShowFootprint && ArraySize(m_tick_buy_fixed) > 0 && ArraySize(m_tick_sell_fixed) > 0) {

       double tick_size = SymbolInfoDouble(Symbol(), SYMBOL_TRADE_TICK_SIZE);

       if (tick_size <= 0) tick_size = 0.00001;

       

       if (InpPocFlowStrictTick) {

           // METODO ISTITUZIONALE: Cerca l'Apice Assoluto del volume misurato al singolo Tick.

           // Svincola il delta dalla risoluzione video/zoom del grafico.

           int best_slot = -1;

           long max_slot_vol = -1;

           for(int r = 0; r < m_fixed_slot_count; r++) {

               long vol = m_tick_buy_fixed[r] + m_tick_sell_fixed[r];

               if (vol > max_slot_vol) {

                   max_slot_vol = vol;

                   best_slot = r;

               }

           }

           if (best_slot >= 0) {

              m_vpoc_buy_vol  += m_tick_buy_fixed[best_slot];

              m_vpoc_sell_vol += m_tick_sell_fixed[best_slot];

           }

       } else {

           // METODO VISUAL-AGGREGATO (Legacy): Accumula tutti i tick dentro la riga visiva del POC

           for(int r = 0; r < m_fixed_slot_count; r++) {

               double price = m_low + r * tick_size;

               int visual_row = (int)((price - m_low) / m_price_per_row);

               if (visual_row == m_vpoc_row) {

                     m_vpoc_buy_vol  += m_tick_buy_fixed[r];

                     m_vpoc_sell_vol += m_tick_sell_fixed[r];

               }

           }

       }

   }

}



void CMarketProfile::CalculateLocalValueArea(int poc, int min_r, int max_r, int &vah, int &val)

{

   int total_hits = 0;

   for(int i=min_r; i<=max_r; i++) total_hits += m_row_hits[i];

   if(total_hits <= 0) { vah = poc; val = poc; return; }



   int target_hits  = (int)(total_hits * InpVaPercent);

   int current_hits = m_row_hits[poc];

   int upper = poc + 1;

   int lower = poc - 1;

   

   while(current_hits < target_hits && (upper <= max_r || lower >= min_r))

   {

      int up_1 = (upper <= max_r) ? m_row_hits[upper] : 0;

      int up_2 = (upper + 1 <= max_r) ? m_row_hits[upper + 1] : 0;

      int dn_1 = (lower >= min_r) ? m_row_hits[lower] : 0;

      int dn_2 = (lower - 1 >= min_r) ? m_row_hits[lower - 1] : 0;

      

      if(up_1 + up_2 == 0 && dn_1 + dn_2 == 0) { 

         if(upper <= max_r) upper++; 

         if(lower >= min_r) lower--; 

         continue; 

      }

      

      bool expand_local_up = false;
      if(upper > max_r) {
         expand_local_up = false;
      } else if(lower < min_r) {
         expand_local_up = true;
      } else if(up_1 + up_2 > dn_1 + dn_2) {
         expand_local_up = true;
      } else if(up_1 + up_2 < dn_1 + dn_2) {
         expand_local_up = false;
      } else {
         if(ArraySize(m_bars) > 0 && m_bars[ArraySize(m_bars)-1].close >= m_bars[0].open)
            expand_local_up = true;
         else
            expand_local_up = false;
      }

      if(expand_local_up) {
         current_hits += up_1; upper++;
         if(current_hits < target_hits && up_2 > 0) { current_hits += up_2; upper++; }
      } else {
         current_hits += dn_1; lower--;
         if(current_hits < target_hits && dn_2 > 0) { current_hits += dn_2; lower--; }
      }

   }

   vah = (int)MathMin(upper - 1, max_r);

   val = (int)MathMax(lower + 1, min_r);

}



void CMarketProfile::DetectLedges(void)

{

   ArrayResize(m_is_ledge_row, m_row_count);

   ArrayInitialize(m_is_ledge_row, 0);

   if(!InpShowLedge || m_row_count < InpLedgeMinBrk) return;

   

   int edge_bracket[];

   ArrayResize(edge_bracket, m_row_count);

   ArrayInitialize(edge_bracket, -1);

   for(int r=0; r<m_row_count; r++) {

      if(m_row_hits[r]==0) continue;

      int len=StringLen(m_tpo_rows[r]);

      if(len>0) edge_bracket[r]=(int)StringGetCharacter(m_tpo_rows[r],len-1)-1;

   }

   int r=0;

   while(r<m_row_count) {

      if(edge_bracket[r]<0) { r++; continue; }

      int run=1;

      while(r+run<m_row_count && edge_bracket[r+run]==edge_bracket[r]) run++;

      if(run>=InpLedgeMinBrk) for(int k=r;k<r+run;k++) m_is_ledge_row[k]=1;

      r+=run;

   }

}



void CMarketProfile::DrawNakedPOCLine(void)
{
   string npoc_name  = m_name + "_nPOC";
   string npoc2_name = m_name + "_nPOC2";
   string nvpoc_name = m_name + "_nVPOC";

   // Purge obsolete secondary rays unconditionally (zero phantom lines on chart)
   ObjectDelete(0, npoc2_name);
   ObjectDelete(0, nvpoc_name);

   if(!g_show_npoc || m_time2 > TimeCurrent() || m_price_per_row == 0) {
      ObjectDelete(0, npoc_name);
      return;
   }

   // PERFORMANCE BOOSTER: Se il POC è già stato testato e cancellato, zero lavoro!
   if(m_poc_tested) {
      ObjectDelete(0, npoc_name);
      return;
   }

   // Recupera le barre post-sessione partendo dal timeframe chart corrente per massima precisione
   MqlRates post_bars[];
   int bar_count = CopyRates(Symbol(), _Period, m_time2, TimeCurrent(), post_bars);
   if(bar_count <= 0) bar_count = CopyRates(Symbol(), PERIOD_M5, m_time2, TimeCurrent(), post_bars);
   if(bar_count <= 0) bar_count = CopyRates(Symbol(), PERIOD_D1, m_time2, TimeCurrent(), post_bars);

   if(bar_count <= 0) {
      return;
   }

   double max_h = -DBL_MAX, min_l = DBL_MAX;
   for(int i = 0; i < bar_count; i++) {
      if(post_bars[i].high > max_h) max_h = post_bars[i].high;
      if(post_bars[i].low  < min_l) min_l = post_bars[i].low;
   }
   
   // Incorpora la sessione live e il prezzo live istantaneo
   if(g_curr != NULL && g_curr != GetPointer(this)) {
      if(g_curr.GetHigh() > max_h) max_h = g_curr.GetHigh();
      if(g_curr.GetLow() < min_l && g_curr.GetLow() > 0.0) min_l = g_curr.GetLow();
   }

   MqlTick live_tick;
   if(SymbolInfoTick(Symbol(), live_tick)) {
      if(live_tick.ask > 0.0 && live_tick.ask > max_h) max_h = live_tick.ask;
      if(live_tick.bid > 0.0 && live_tick.bid < min_l) min_l = live_tick.bid;
   } else {
      double bid = SymbolInfoDouble(Symbol(), SYMBOL_BID);
      if(bid > 0.0) {
         if(bid > max_h) max_h = bid;
         if(bid < min_l) min_l = bid;
      }
   }

   // --- UNICO NAKED POC AUTOREVOLE ---
   if(m_row_hits[m_poc_row] > 0) {
      double poc_price  = m_low + (m_poc_row + 0.5) * m_price_per_row;
      double poc_bottom = m_low + m_poc_row * m_price_per_row;
      double poc_top    = m_low + (m_poc_row + 1.0) * m_price_per_row;
      
      // Il POC è considerato testato se il prezzo post-sessione è entrato nella riga del POC
      bool is_tested = (min_l <= poc_top) && (max_h >= poc_bottom);
      bool is_naked  = !is_tested;
      
      if(!is_naked) { 
         m_poc_tested = true;
         ObjectDelete(0, npoc_name); 
      } else {
         if(ObjectFind(0, npoc_name) < 0) {
            ObjectCreate(0, npoc_name, OBJ_TREND, 0, m_time2, poc_price, m_time2 + 86400, poc_price);
            ObjectSetInteger(0, npoc_name, OBJPROP_RAY_RIGHT,  true);
            ObjectSetInteger(0, npoc_name, OBJPROP_RAY_LEFT,   false);
            ObjectSetInteger(0, npoc_name, OBJPROP_SELECTABLE, false);
            ObjectSetInteger(0, npoc_name, OBJPROP_HIDDEN,     true);
            ObjectSetString(0,  npoc_name, OBJPROP_TOOLTIP, "nPOC: " + DoubleToString(poc_price, _Digits));
         }
         if(ObjectGetDouble(0, npoc_name, OBJPROP_PRICE, 0) != poc_price) {
            ObjectSetDouble(0, npoc_name, OBJPROP_PRICE, 0, poc_price);
            ObjectSetDouble(0, npoc_name, OBJPROP_PRICE, 1, poc_price);
         }
         if (m_is_golden_poc) {
            ObjectSetInteger(0, npoc_name, OBJPROP_COLOR, InpPocColor); // Magenta identico alla foto
            ObjectSetInteger(0, npoc_name, OBJPROP_WIDTH, InpNakedPOCWidth + 1);
            ObjectSetInteger(0, npoc_name, OBJPROP_STYLE, STYLE_SOLID);
            ObjectSetString(0,  npoc_name, OBJPROP_TOOLTIP, "Golden POC / Virgin POC: " + DoubleToString(poc_price, _Digits));
         } else {
            ObjectSetInteger(0, npoc_name, OBJPROP_COLOR, InpNakedPOCColor);
            ObjectSetInteger(0, npoc_name, OBJPROP_WIDTH, InpNakedPOCWidth);
            ENUM_LINE_STYLE s = (InpNakedPOCStyle == VA_STYLE_DASH) ? STYLE_DASH : (InpNakedPOCStyle == VA_STYLE_DOT ? STYLE_DOT : STYLE_SOLID);
            ObjectSetInteger(0, npoc_name, OBJPROP_STYLE, s);
         }
      }
   } else {
      m_poc_tested = true;
      ObjectDelete(0, npoc_name);
   }
}

void CMarketProfile::DrawCustomLine(int x_start, int x_end, int y_pos, color clr, ENUM_VA_LINE_STYLE style)

{

    uint colARGB = ColorToARGB(clr, (uchar)255);

    int thick = InpDotSize;

    if(thick < 1) thick = 1;

    if(thick > 5) thick = 5; // Cap thickness per evitare mostruosita' visive

    

    int offset = thick / 2;

    int y1 = y_pos - offset;

    int y2 = y1 + thick - 1;



    if(style == VA_STYLE_SOLID) {
        m_canvas.FillRectangle(x_start, y1, x_end, y2, colARGB);
    } 

    else if(style == VA_STYLE_DASH) {

        int dash_len = thick * 4;

        if(dash_len < 6) dash_len = 6;

        for(int lx=x_start; lx<x_end; lx+=(dash_len*2)) {

            m_canvas.FillRectangle(lx, y1, (int)MathMin(lx + dash_len - 1, x_end), y2, colARGB);

        }

    }

    else if(style == VA_STYLE_DOT) {

        // Enforce visible square dots (quadratini)

        int dot_s = thick;

        if(dot_s < 2) dot_s = 2; // Minimo assoluto 2x2 per vederli!

        

        int spacing = dot_s * 3; // Spaziatura di 3 volte la dimensione del dot

        

        for(int lx=x_start; lx<x_end; lx+=spacing) {

            m_canvas.FillRectangle(lx, y_pos - (dot_s/2), lx + dot_s - 1, y_pos - (dot_s/2) + dot_s - 1, colARGB);

        }

    }

}



//+------------------------------------------------------------------+

//| Dashboard Getters & UI Engine

//+------------------------------------------------------------------+

double CMarketProfile::GetVPOCPrice(void) {

   // FIX #5: Usa m_vpoc_row gia' calcolato in CalculateValueArea() — elimina scansione ridondante.

   // m_vpoc_row e' aggiornato ogni CalculateSessions() con lo stesso criterio (max m_vol_rows[]).

   if (m_price_per_row == 0 || m_max_vol == 0 || m_row_count == 0) return 0.0;

   if (m_vpoc_row < 0 || m_vpoc_row >= m_row_count) return 0.0;

   return m_low + (m_vpoc_row + 0.5) * m_price_per_row;

}



double CMarketProfile::GetTPOCPrice(void) {

   if (m_price_per_row == 0) return 0.0;

   return m_low + (m_poc_row + 0.5) * m_price_per_row;

}



double CMarketProfile::GetDPOCPrice(void) {
   if (m_price_per_row == 0 || m_row_count == 0) return 0.0;
   // Clamp row index to safety
   int r = m_dpoc_row;
   if(r < 0) r = 0;
   if(r >= m_row_count) r = m_row_count - 1;
   
   double p = m_low + (r + 0.5) * m_price_per_row;
   
   // Final safety clamp: non puo' mai uscire dal range sessione
   if(p < m_low) p = m_low;
   if(p > m_high) p = m_high;
   
   return p;
}

double CMarketProfile::GetVAHPrice(void) {
   if (m_price_per_row <= 0 || m_row_count == 0) return 0.0;
   if (m_vah_row < 0 || m_vah_row >= m_row_count) return 0.0;
   return m_low + (m_vah_row + 0.5) * m_price_per_row;
}

double CMarketProfile::GetVALPrice(void) {
   if (m_price_per_row <= 0 || m_row_count == 0) return 0.0;
   if (m_val_row < 0 || m_val_row >= m_row_count) return 0.0;
   return m_low + (m_val_row + 0.5) * m_price_per_row;
}



bool CMarketProfile::GetPoorHigh(void) {

   if(m_row_count == 0) return false;

   // Regola Istituzionale CBOT / Dalton: se l'estremo superiore ha un Tail confermato
   // (Excess >= InpMinTailTPOs righe), per definizione NON e' un Poor High!
   if(GetTopTailCount() >= InpMinTailTPOs) return false;

   int last = m_row_count - 1;

   while(last >= 0 && m_row_hits[last] == 0) last--;

   // FIX #2 — CBOT Standard: Poor High = estremo PIATTO con 2+ bracket consecutivi.

   // Il prezzo si e' fermato PER INERZIA (non per rigetto violento) → Asta Incompleta.

   // Il mercato tornera' a completare quell'asta (calamita strutturale CBOT).

   // DISTINZIONE CRITICA: hits == 1 = TAIL (rigetto netto, sano) — NON e' un Poor Extreme.

   // Il Veto non deve bloccare vendite su un Tail, ma su un vero tetto piatto (hits >= 2).

   // FIX #REPAIR: Per sessioni storiche, se il prezzo e' gia' tornato sopra il Poor High

   // (m_post_fill_high >= m_high), l'estremo e' stato riparato -> Veto SPENTO.

   if (last >= 0 && m_row_hits[last] >= 2) {

      if(IsHistorical()) {

         if(m_post_fill_high > -DBL_MAX && m_post_fill_high >= m_high)

            return false; // REPAIRED: il prezzo post-sessione ha pulito il Poor High

         // DYNAMIC LIVE CHECK: se la sessione corrente ha gia' superato m_high
         if(g_curr != NULL && g_curr != GetPointer(this) && g_curr.GetHigh() >= m_high)
            return false; // REPAIRED: la sessione live odierna ha superato il Poor High

         // DYNAMIC LIVE TICK CHECK: se il tick live corrente ha superato m_high
         double live_bid = SymbolInfoDouble(Symbol(), SYMBOL_BID);
         if(live_bid > 0.0 && live_bid >= m_high)
            return false; // REPAIRED: il tick live corrente ha superato il Poor High

      }

      return true;

   }

   return false;

}



bool CMarketProfile::GetPoorLow(void) {

   if(m_row_count == 0) return false;

   // Regola Istituzionale CBOT / Dalton: se l'estremo inferiore ha un Tail confermato
   // (Excess >= InpMinTailTPOs righe), per definizione NON e' un Poor Low!
   if(GetBottomTailCount() >= InpMinTailTPOs) return false;

   int first = 0;

   while(first < m_row_count && m_row_hits[first] == 0) first++;

   // FIX #2 — CBOT Standard: Poor Low = estremo PIATTO con 2+ bracket consecutivi.

   // Il prezzo si e' fermato PER INERZIA (non per rigetto violento) → Asta Incompleta.

   // Il mercato tornera' a completare quell'asta (calamita strutturale CBOT).

   // DISTINZIONE CRITICA: hits == 1 = TAIL (rigetto netto, sano) — NON e' un Poor Extreme.

   // Il Veto non deve bloccare acquisti su un Tail, ma su un vero pavimento piatto (hits >= 2).

   // FIX #REPAIR: Per sessioni storiche, se il prezzo e' gia' tornato sotto il Poor Low

   // (m_post_fill_low <= m_low), l'estremo e' stato riparato -> Veto SPENTO.

   if (first < m_row_count && m_row_hits[first] >= 2) {

      if(IsHistorical()) {

         if(m_post_fill_low < DBL_MAX && m_post_fill_low <= m_low)

            return false; // REPAIRED: il prezzo post-sessione ha pulito il Poor Low

         // DYNAMIC LIVE CHECK: se la sessione corrente e' gia' scesa sotto m_low
         if(g_curr != NULL && g_curr != GetPointer(this) && g_curr.GetLow() <= m_low && g_curr.GetLow() > 0.0)
            return false; // REPAIRED: la sessione live odierna ha bucato il Poor Low

         // DYNAMIC LIVE TICK CHECK: se il tick live corrente e' sceso sotto m_low
         double live_bid = SymbolInfoDouble(Symbol(), SYMBOL_BID);
         if(live_bid > 0.0 && live_bid <= m_low)
            return false; // REPAIRED: il tick live corrente ha bucato il Poor Low

      }

      return true;

   }

   return false;

}



int CMarketProfile::GetTopTailCount(void) {

   if(m_row_count == 0) return 0;

   int last = m_row_count - 1;

   while(last >= 0 && m_row_hits[last] == 0) last--;

   if(last < 0) return 0;

   // 1. Classical pure single-print tail dall'estremo assoluto
   int count = 0;
   int r = last;
   while(r >= 0 && m_row_hits[r] == 1) { count++; r--; }

   // 2. Tolleranza sartoriale micro-overlap per CFD elettronici (EURUSD griglia a 1.0pt):
   // Se l'estremo assoluto ha hits <= 2 (tipico overlap dell'apertura/chiusura del bracket
   // successivo o test di 1 tick a cavallo di riga), ma subito sotto c'e' una sequenza solida
   // di single prints (>= InpMinTailTPOs righe consecutive), catturiamo il vero rifiuto funzionale d'asta!
   if(count == 0 && last > 0 && m_row_hits[last] <= 2) {
      int sub_count = 0;
      int sr = last - 1;
      while(sr >= 0 && m_row_hits[sr] == 1) { sub_count++; sr--; }
      if(sub_count >= InpMinTailTPOs) count = sub_count;
   }

   return count;

}



int CMarketProfile::GetBottomTailCount(void) {

   if(m_row_count == 0) return 0;

   int first = 0;

   while(first < m_row_count && m_row_hits[first] == 0) first++;

   if(first >= m_row_count) return 0;

   // 1. Classical pure single-print tail dall'estremo assoluto
   int count = 0;
   int r = first;
   while(r < m_row_count && m_row_hits[r] == 1) { count++; r++; }

   // 2. Tolleranza sartoriale micro-overlap per CFD elettronici (EURUSD griglia a 1.0pt):
   // Se l'estremo assoluto ha hits <= 2 (tipico overlap dell'apertura/chiusura del bracket
   // successivo o test di 1 tick a cavallo di riga), ma subito sopra c'e' una sequenza solida
   // di single prints (>= InpMinTailTPOs righe consecutive), catturiamo il vero rifiuto funzionale d'asta!
   if(count == 0 && first < m_row_count - 1 && m_row_hits[first] <= 2) {
      int sub_count = 0;
      int sr = first + 1;
      while(sr < m_row_count && m_row_hits[sr] == 1) { sub_count++; sr++; }
      if(sub_count >= InpMinTailTPOs) count = sub_count;
   }

   return count;

}



double CMarketProfile::GetTopTailPoints(void) {
   return (double)GetTopTailCount() * m_price_per_row;
}

double CMarketProfile::GetBottomTailPoints(void) {
   return (double)GetBottomTailCount() * m_price_per_row;
}

int CMarketProfile::GetActiveSinglePrintCount(void) {
   if(m_row_count == 0) return 0;
   int first_multi_row = -1, last_multi_row = -1;
   for(int ir = 0; ir < m_row_count; ir++) {
      if(m_row_hits[ir] >= 2) { first_multi_row = ir; break; }
   }
   for(int ir = m_row_count - 1; ir >= 0; ir--) {
      if(m_row_hits[ir] >= 2) { last_multi_row = ir; break; }
   }
   if(first_multi_row < 0 || last_multi_row <= first_multi_row) return 0;

   int active_sp = 0;
   for(int r = first_multi_row + 1; r < last_multi_row; r++) {
      if(m_row_hits[r] == 1 && !IsRowPostFilled(r)) active_sp++;
   }
   return active_sp;
}

double CMarketProfile::GetActiveSinglePrintPoints(void) {
   return (double)GetActiveSinglePrintCount() * m_price_per_row;
}

string CMarketProfile::GetTailStatusString(bool is_top, color &out_col) {
   int count = is_top ? GetTopTailCount() : GetBottomTailCount();
   double pts = (double)count * m_price_per_row;
   bool is_poor = is_top ? GetPoorHigh() : GetPoorLow();

   // 1. Sessione Live in formazione: rileva probe attivo se il prezzo e' vicino all'estremo
   if(!IsHistorical() && count <= 1) {
      double live_bid = SymbolInfoDouble(Symbol(), SYMBOL_BID);
      double ext_price = is_top ? m_high : m_low;
      double dist = MathAbs(live_bid - ext_price);
      if(live_bid > 0.0 && dist <= 0.00015) {
         out_col = C'255,220,0'; // Giallo vivo (Probe attivo)
         return "PROBE [Live]";
      }
   }

   // 2. Confirmed Excess Tail (Rifiuto Funzionale Istituzionale EURUSD)
   double pips = pts / 0.00010;
   if((count >= InpMinTailTPOs && pts >= InpMinTailPoints) || (pips >= 4.0 && count >= 1)) {
      if(pips >= 8.0) {
         out_col = C'0,255,200'; // Ciano neon (Forte rifiuto excess)
         return StringFormat("%.1fpip [EXCESS]", pips);
      } else {
         out_col = C'50,220,180'; // Verde-acqua
         return StringFormat("%.1fpip [TAIL]", pips);
      }
   }

   // 3. Weak poke (1 TPO)
   if(count == 1) {
      out_col = C'190,190,190'; // Grigio chiaro
      return StringFormat("%.1fpip (Weak)", pips);
   }

   // 4. Count == 0: Poor extreme attivo
   if(is_poor) {
      out_col = C'255,140,0'; // Arancio
      return "POOR [Magnet]";
   }

   // 5. Storico riparato
   if(IsHistorical()) {
      int ext_hits = 0;
      if(is_top) {
         int last = m_row_count - 1;
         while(last >= 0 && m_row_hits[last] == 0) last--;
         if(last >= 0) ext_hits = m_row_hits[last];
      } else {
         int first = 0;
         while(first < m_row_count && m_row_hits[first] == 0) first++;
         if(first < m_row_count) ext_hits = m_row_hits[first];
      }
      if(ext_hits >= 2) {
         out_col = C'130,140,150'; // Grigio fumo
         return "POOR [Repaired]";
      }
   }

   out_col = C'150,150,150';
   return "0pt (No Exc)";
}



string CMarketProfile::GetIBStatus(void) {

   if (!InpShowIB) return "IB: Off";
   if (m_ib_high <= m_ib_low || m_ib_low == DBL_MAX) {
      if(InpIbUseRth && !IsHistorical()) return "IB: Pending RTH (" + InpIbRthStartTime + ")";
      return "IB: N/A";
   }

   double ib_range = m_ib_high - m_ib_low;

   if(ib_range == 0) return "IB: Flat";

   

   // Per sessioni STORICHE concluse: usa il prezzo di chiusura reale della sessione

   // (l'ultima barra disponibile prima della fine sessione), non il prezzo live.

   // Per la sessione CORRENTE: usa il prezzo live BID in tempo reale.

   double ref_price;

   if(IsHistorical() && ArraySize(m_bars) > 0) {

       ref_price = m_bars[ArraySize(m_bars) - 1].close; // Chiusura storica reale

   } else {

       ref_price = SymbolInfoDouble(Symbol(), SYMBOL_BID); // Live real-time

   }

   

   // BUG-FIX C: Nomenclatura IBx corretta per standard CBOT accademico.

   // IBx 1.0 = prezzo ha superato l'estremo IB (IB Break)

   // IBx 2.0 = prezzo oltre l'IB di 1x il range IB stesso

   // IBx 3.0 = prezzo oltre l'IB di 2x il range IB stesso

   string range_str = " (" + DoubleToString(ib_range / 0.00010, 1) + "pip)";
   if(ref_price > m_ib_high + ib_range * 2.0) return "IBx 3.0 UP" + range_str;
   if(ref_price > m_ib_high + ib_range * 1.0) return "IBx 2.0 UP" + range_str;
   if(ref_price < m_ib_low  - ib_range * 2.0) return "IBx 3.0 DOWN" + range_str;
   if(ref_price < m_ib_low  - ib_range * 1.0) return "IBx 2.0 DOWN" + range_str;
   if(ref_price > m_ib_high) return "IBx 1.0 UP" + range_str;
   if(ref_price < m_ib_low)  return "IBx 1.0 DOWN" + range_str;
   return "In-Balance" + range_str;

}

double CMarketProfile::GetOvernightHigh(void)
{
   if(!InpIbUseRth || ArraySize(m_bars) == 0) return 0.0;
   int rth_h = 9, rth_m = 0;
   string rth_parts[];
   if(StringSplit(InpIbRthStartTime, ':', rth_parts) >= 2) {
      rth_h = (int)StringToInteger(rth_parts[0]);
      rth_m = (int)StringToInteger(rth_parts[1]);
   }
   MqlDateTime mdt;
   TimeToStruct(m_time1, mdt);
   mdt.hour = rth_h; mdt.min = rth_m; mdt.sec = 0;
   datetime rth_t = StructToTime(mdt);
   
   double on_high = -DBL_MAX;
   for(int i = 0; i < ArraySize(m_bars); i++) {
      if(m_bars[i].time >= rth_t) break;
      if(m_bars[i].high > on_high) on_high = m_bars[i].high;
   }
   return (on_high == -DBL_MAX) ? 0.0 : on_high;
}

double CMarketProfile::GetOvernightLow(void)
{
   if(!InpIbUseRth || ArraySize(m_bars) == 0) return 0.0;
   int rth_h = 9, rth_m = 0;
   string rth_parts[];
   if(StringSplit(InpIbRthStartTime, ':', rth_parts) >= 2) {
      rth_h = (int)StringToInteger(rth_parts[0]);
      rth_m = (int)StringToInteger(rth_parts[1]);
   }
   MqlDateTime mdt;
   TimeToStruct(m_time1, mdt);
   mdt.hour = rth_h; mdt.min = rth_m; mdt.sec = 0;
   datetime rth_t = StructToTime(mdt);
   
   double on_low = DBL_MAX;
   for(int i = 0; i < ArraySize(m_bars); i++) {
      if(m_bars[i].time >= rth_t) break;
      if(m_bars[i].low < on_low) on_low = m_bars[i].low;
   }
   return (on_low == DBL_MAX) ? 0.0 : on_low;
}



string CMarketProfile::ClassifyOpen(CMarketProfile *prev) {

   if (prev == NULL) return "N/A (Missing Prev Session)";

   if (ArraySize(m_bars) == 0) return "N/A";

   

   double open_p = m_bars[0].open;

   

   // Calcolo Value Area Esatta

   // BUG-FIX #3: Usa il CENTRO della riga (+ 0.5) per coerenza con GetTPOCPrice/GetVPOCPrice.

   // Prima usava il bordo inferiore (row * price_per_row), creando una sistematica inconsistenza.

   double prev_vah = prev.m_low + (prev.m_vah_row + 0.5) * prev.m_price_per_row;

   double prev_val = prev.m_low + (prev.m_val_row + 0.5) * prev.m_price_per_row;

   

   // Estremi di Range

   double p_high = prev.m_high;

   double p_low  = prev.m_low;

   

   string gap_str = "";

   

   // CASO 1: Open OUT of Range (Estremo squilibrio / Gap) — CHECK PRIORITARIO

   // FIX #9: Questo blocco DEVE venire prima del check Golden/Virgin POC.

   // Se l'open e' fuori range ma vicino al GPOC, la classificazione corretta e'

   // "Out of Range: Drive/Rejection" — non "TEST OF GOLDEN POC".

   // Il test del Virgin POC e' un contesto aggiuntivo, non sovrascrive la struttura primaria.

   if (open_p > p_high || open_p < p_low) {

       bool is_up = (open_p > p_high);

       gap_str = is_up ? " (Gap UP)" : " (Gap DOWN)";

       

       // Semplice check del primo test
       if ((is_up && m_bars[0].low > p_high) || (!is_up && m_bars[0].high < p_low))
           return "Out of Range: Drive" + gap_str;
       else
           return "Out of Range: Test/Rejection" + gap_str;

   }

   

   // CASO 2: Open In Range, OUT of Value

   if ((open_p > prev_vah && open_p <= p_high) || (open_p < prev_val && open_p >= p_low)) {
       return "In Range, Out of Value";
   }
   
   // CASO 3: Open In Range, IN Value
   return "In Range & In Value";

}



// Restituisce il contesto del Golden/Virgin POC test all'apertura (riga separata in dashboard)
string CMarketProfile::ClassifyPOCTest(CMarketProfile *prev) {

   if (prev == NULL || !prev.m_is_golden_poc) return "";

   if (ArraySize(m_bars) == 0) return "";

   double open_p    = m_bars[0].open;

   double prev_gpoc = prev.GetTPOCPrice();

   if (MathAbs(open_p - prev_gpoc) <= prev.m_price_per_row * 4.0)

       return "TEST Golden POC (Virgin POC)";

   return "";

}



//+------------------------------------------------------------------+

//| Effort vs Result Analysis Engine

//+------------------------------------------------------------------+

string CMarketProfile::GetEvRStatus(string &out_diag)

{

    if (m_row_count == 0) { out_diag = "Pending"; return "EvR Analysis: N/A"; }

    

    double pnt = SymbolInfoDouble(Symbol(), SYMBOL_POINT);

    if (pnt == 0) pnt = 1.0;

    

    double cur_range = (m_high - m_low) / pnt;

    if (cur_range <= 0) cur_range = 1.0;



    // BUG-FIX #4: Selezione sessioni di confronto per TIMESTAMP, non per indice array.

    // mp_list NON e' ordinata temporalmente: usare indici consecutivi selezionava sessioni

    // casuali invece delle 5 immediatamente precedenti a questa per data.

    // Ora si raccolgono le 5 sessioni con m_time1 < corrente, ordinate per recenza.

    int list_size = mp_list.Count();



    double avg_vol = 0;

    double avg_tpo = 0;

    double avg_delta = 0;

    double avg_range = 0;

    int count = 0;



    // Insertion sort: mantieni le 5 sessioni precedenti piu' recenti

    datetime comp_times[5];

    double   c_vol[5], c_tpo[5], c_dlt[5], c_rng[5];

    int      comp_count = 0;

    ArrayInitialize(comp_times, 0);

    ArrayInitialize(c_vol, 0.0); ArrayInitialize(c_tpo, 0.0);

    ArrayInitialize(c_dlt, 0.0); ArrayInitialize(c_rng, 0.0);



    // FIX #4: Garantisce confronto omogeneo nell'EvR.

    // m_total_volume vale tick-count OANDA (deduplicati) se footprint=ON,

    // oppure somma candle tick_volume (ordini di grandezza diversi) se footprint=OFF.

    // Mischiare le due unita' invalida vol_ratio e quindi effort_score.

    bool cur_is_fp = (m_cached_tick_volume > 0);

    

    for(int k = 0; k < list_size; k++) {

        CMarketProfile *candidate;

        if(!mp_list.TryGetValue(k, candidate) || candidate == NULL) continue;

        if(candidate.m_time1 >= m_time1) continue;  // salta corrente e future

        if(candidate.m_high <= candidate.m_low || candidate.m_total_tpo == 0) continue;

        // Salta sessioni con modalita' calcolo volume incompatibile (footprint ON vs OFF)

        bool cand_is_fp = (candidate.m_cached_tick_volume > 0);

        if(cur_is_fp != cand_is_fp) continue;



        datetime c_t = candidate.m_time1;

        int ins = -1;

        for(int j = 0; j < 5; j++) {

            if(comp_times[j] == 0 || c_t > comp_times[j]) { ins = j; break; }

        }

        if(ins >= 0) {

            for(int j = 4; j > ins; j--) {

                comp_times[j] = comp_times[j-1];

                c_vol[j] = c_vol[j-1]; c_tpo[j] = c_tpo[j-1];

                c_dlt[j] = c_dlt[j-1]; c_rng[j] = c_rng[j-1];

            }

            comp_times[ins] = c_t;

            c_vol[ins] = (double)candidate.m_total_volume;

            c_tpo[ins] = (double)candidate.m_total_tpo;

            c_dlt[ins] = MathAbs((double)candidate.m_session_delta);

            c_rng[ins] = (candidate.m_high - candidate.m_low) / pnt;

            if(comp_count < 5) comp_count++;

        }

    }



    if(comp_count > 0) {

        for(int j = 0; j < comp_count; j++) {

            avg_vol += c_vol[j]; avg_tpo += c_tpo[j];

            avg_delta += c_dlt[j]; avg_range += c_rng[j];

        }

        count = comp_count;

        avg_vol /= count; avg_tpo /= count; avg_delta /= count; avg_range /= count;

    } else {

        avg_vol   = (double)m_total_volume;

        avg_tpo   = (double)m_total_tpo;

        avg_delta = MathAbs((double)m_session_delta);

        avg_range = cur_range;

    }

    

    if (avg_range <= 0 || avg_vol <= 0) { out_diag = "Pending"; return "EvR Analysis: Pending"; }

    

    double base_vol_dens = avg_vol / avg_range;

    double base_tpo_dens = avg_tpo / avg_range;

    double base_delta_dens = avg_delta / avg_range;

    if (base_vol_dens <= 0) base_vol_dens = 1.0;
    if (base_tpo_dens <= 0) base_tpo_dens = 1.0;
    if (base_delta_dens <= 0) base_delta_dens = 1.0; 

    

    double cur_vol_dens = (double)m_total_volume / cur_range;

    double cur_tpo_dens = (double)m_total_tpo / cur_range;

    double cur_delta_dens = MathAbs((double)m_session_delta) / cur_range;

    

    double vol_ratio = cur_vol_dens / base_vol_dens;

    double tpo_ratio = cur_tpo_dens / base_tpo_dens;

    double delta_ratio = cur_delta_dens / base_delta_dens;

    

    // Sforzo Strutturale (Volume + Tempo)

    double base_effort = (vol_ratio + tpo_ratio) / 2.0; 

    if (m_total_volume == 0) base_effort = tpo_ratio;

    

    // Booster Direzionale: Delta extra oltre la media aggiunge un normale peso

    double delta_bonus = 0.0;

    if (delta_ratio > 1.0) {

        // DELTA ANOMALY BOOSTER (V3 - Institutional Precision / Time-Adjusted):

        // Rileva le Absorption con uno sbilancio direzionale netto (>= 9%).

        // Soglia 9% DEFINITIVA (confermata 10-Apr-2026): bilancia sensitivita' e precisione.

        // Soglia piu' bassa (7%) = piu' segnali, piu' rumore apertura. 9% = istituzionale.

        delta_bonus = (delta_ratio - 1.0) * 0.20;

    }

    

    double result_score = cur_range / avg_range;

    double delta_pct_of_vol = (m_total_volume > 0) ? MathAbs((double)m_session_delta) / (double)m_total_volume : 0.0;

    

    // Stabilizzatore Temporale: calcola la frazione di range attesa in base al tempo (TPO) trascorso

    double expected_time_progress = 1.0;

    if (avg_tpo > 0) {

        expected_time_progress = (double)m_total_tpo / avg_tpo;

        if (expected_time_progress < 0.05) expected_time_progress = 0.05; // Cap minimo per evitare fiammate matematiche

    }

    

    // Adjusted Velocity: espansione di range rispetto al tempo. Se siamo a inizio seduta è normale un range basso.

    double temporal_velocity = result_score / expected_time_progress;

    

    // Ignition Filter: evita trigger su volumi irrisori (es. primissimi minuti o pre-market a secco)

    bool has_enough_volume = ((double)m_total_volume > (avg_vol * 0.10));

    

    // Booster scatta se il delta supera il 9%, se i volumi sono idonei, e se VELOCITY temporale è in stallo (< 0.85)

    if (delta_pct_of_vol >= 0.09 && temporal_velocity < 0.85 && has_enough_volume) {

        // Calcola l'Effort artificiale minimo garantito per far scattare il trigger Absorption (1.35)

        double target_effort = 1.35 + ((delta_pct_of_vol - 0.09) * 8.0);

        if ((base_effort + delta_bonus) < target_effort) {

            delta_bonus = target_effort - base_effort;

        }

    }

    

    double effort_score = base_effort + delta_bonus;

    

    int eff_pct = (int)MathRound(effort_score * 100);

    int res_pct = (int)MathRound(result_score * 100);

    

    out_diag = "Neutral / Balancing";

    

    if (effort_score > 1.30 && result_score < 0.85) {

         // Assorbimento AMT: alto Effort + basso Result -> vince il lato PASSIVO (opposto al Delta aggressivo)
         out_diag = (m_session_delta < 0) ? "Absorption (BUY)" : "Absorption (SELL)";

    } 

    else if (effort_score > 1.10 && result_score > 1.15) {

         out_diag = "Confirmed Trend Expansion";

    }

    else if (effort_score < 0.70 && result_score < 0.85) {

         out_diag = "No Demand / Low Interest";

    }

    else if (effort_score < 0.85 && result_score > 1.25) {

         out_diag = "Air Pocket / Thin Liquidity";

    }

    else if (effort_score > 1.50) {

         out_diag = "Heavy Churning / Battle";

    }

    

     // Integrazione Golden Accumulation: Se la sessione sta costruendo un Golden POC e l'assorbimento o il bilanciamento è in corso

     if (m_is_golden_poc && (out_diag == "Neutral / Balancing" || StringFind(out_diag, "Absorption") >= 0)) {

          if (out_diag == "Absorption (BUY)") out_diag = "HIGH CONFIDENCE ACCUMULATION";
          else if (out_diag == "Absorption (SELL)") out_diag = "HIGH CONFIDENCE DISTRIBUTION";
          else out_diag = (m_session_delta >= 0) ? "HIGH CONFIDENCE ACCUMULATION" : "HIGH CONFIDENCE DISTRIBUTION";

     }

    

    return "EvR Density: Effort " + IntegerToString(eff_pct) + "% | Result " + IntegerToString(res_pct) + "%";

}



string FormatVolume(long vol) {
   string s = IntegerToString(vol);
   int len = StringLen(s);
   if(len <= 3 || (len == 4 && vol < 0)) return s;
   
   string res = "";
   int start = (vol < 0) ? 1 : 0;
   int first_group = (len - start) % 3;
   if(first_group == 0) first_group = 3;
   
   res = (vol < 0 ? "-" : "") + StringSubstr(s, start, first_group);
   for(int i = start + first_group; i < len; i += 3) {
      res += "." + StringSubstr(s, i, 3);
   }
   return res;
}

void CMarketProfile::FillSessionBlock(CMarketProfile *p, CMarketProfile *prev_for_open, string title, int offset, string &out_txt[], color &out_col[]) {

if (p == NULL) {
    out_txt[offset+0] = title; out_col[offset+0] = C'255,220,0';
    out_txt[offset+1] = "N/A"; out_col[offset+1] = C'190,190,190';
    for(int i=2; i<17; i++) { out_txt[offset+i] = " "; out_col[offset+i] = clrBlack; }
    return;
}

out_txt[offset+0] = title;
out_col[offset+0] = C'255,220,0';

// 1. SHAPE
   out_txt[offset+1] = "| SHAPE: " + (p.m_profile_shape=="?"?"Pending":p.m_profile_shape) + " (Adv: " + (p.m_profile_shape_adv==""?"P":p.m_profile_shape_adv) + ")";
   out_col[offset+1] = C'100,210,255';

// 2. OPEN & INITIAL BALANCE (RTH)
   string ib_dash_str = InpShowIB ? (" | " + p.GetIBStatus()) : "";
   out_txt[offset+2] = "| OPEN: " + p.ClassifyOpen(prev_for_open) + ib_dash_str;
   out_col[offset+2] = C'255,120,200';

// 3. POC STATUS
   string poc_status = "Aligned";
   if(p.m_max_vol == 0) {
       poc_status = "N/A (No Vol)";
   } else if(p.m_is_golden_poc) {
       poc_status = "GOLDEN POC";
   } else {
       int diff_rows = (int)MathAbs(p.m_poc_row - p.m_vpoc_row);
       if(diff_rows > InpGoldenPOCTolTicks) poc_status = "DIVERGENT";
   }

   color poc_col = C'60,255,120';
   if(poc_status == "DIVERGENT") poc_col = C'255,80,30';
   else if(poc_status == "GOLDEN POC") poc_col = clrGold;
   else if(poc_status == "N/A (No Vol)") poc_col = clrDarkGray;

   out_txt[offset+3] = "| POC STATUS: " + poc_status;
   out_col[offset+3] = poc_col;

// 4. TAILS & FUNCTIONAL REJECTIONS
   color col_top = clrWhite, col_bot = clrWhite;
   string top_t_str = p.GetTailStatusString(true, col_top);
   string bot_t_str = p.GetTailStatusString(false, col_bot);

   int sp_count = p.GetActiveSinglePrintCount();
   double sp_pts = p.GetActiveSinglePrintPoints();
   string sp_str = "";
   if(sp_count >= InpMinTailTPOs && sp_pts >= InpMinTailPoints) {
      sp_str = StringFormat("  |  SP: %.1fpip", sp_pts / 0.00010);
   }

   out_txt[offset+4] = "| TAILS: Top " + top_t_str + "  |  Bot " + bot_t_str + sp_str;
   if(p.GetPoorHigh() || p.GetPoorLow()) out_col[offset+4] = C'255,140,0';
   else if(p.GetTopTailCount() >= InpMinTailTPOs || p.GetBottomTailCount() >= InpMinTailTPOs || sp_count >= InpMinTailTPOs) out_col[offset+4] = C'50,220,180';
   else out_col[offset+4] = C'190,190,190';

// 5. EVR Metrics
   string diag = "";
   out_txt[offset+5] = "| EVR Metrics: " + p.GetEvRStatus(diag);
   out_col[offset+5] = C'30,170,215';

// 6. EVR Sensor
   out_txt[offset+6] = "| EVR Sensor: " + diag;
   if(StringFind(diag, "HIGH CONFIDENCE ACCUMULATION") >= 0) out_col[offset+6] = C'0,255,127';    // Verde neon - segnale massima priorita'
   else if(StringFind(diag, "HIGH CONFIDENCE DISTRIBUTION") >= 0) out_col[offset+6] = C'255,50,50'; // Rosso vivo - segnale massima priorita'
   else if(StringFind(diag, "Absorption (BUY)") >= 0) out_col[offset+6] = C'60,255,120';
   else if(StringFind(diag, "Absorption (SELL)") >= 0) out_col[offset+6] = C'255,80,30';
   else if(StringFind(diag, "Air Pocket") >= 0) out_col[offset+6] = C'200,100,255';
   else if(StringFind(diag, "Expansion") >= 0) out_col[offset+6] = C'255,215,0';
   else if(StringFind(diag, "No Demand") >= 0) out_col[offset+6] = C'100,200,255';
   else if(StringFind(diag, "Churning") >= 0) out_col[offset+6] = C'255,140,0';
   else out_col[offset+6] = C'190,190,190';

// --- CSV DATA OVERRIDE PER DASHBOARD (OPTIMIZED) ---
   long d_tot_vol = p.m_total_volume;
   long d_delta = p.m_session_delta;
   long d_delta_raw = p.m_session_delta_raw;
   long d_vpoc_buy = p.m_vpoc_buy_vol;
   long d_vpoc_sell = p.m_vpoc_sell_vol;
   string d_dedup_str = "";
   double d_intensity = 0.0;
   
   if (p.m_raw_ticks_count > 0) {
       double dedup_pct = ((double)p.m_raw_ticks_count - p.m_accepted_ticks_count) / (double)p.m_raw_ticks_count * 100.0;
       if (dedup_pct < 0.0) dedup_pct = 0.0;
       d_dedup_str = " (Dedup: " + DoubleToString(dedup_pct, 1) + "%)";
       d_intensity = (p.m_accepted_ticks_count > 0) ? ((double)p.m_total_volume / (double)p.m_accepted_ticks_count) : 0.0;
   } else {
       d_dedup_str = " (Dedup: NO TICK DATA)";
   }

   // FLUIDITÀ REAL-TIME: La sessione corrente (offset == 0) usa SEMPRE i dati live in memoria ad ogni tick!
   // Nessun blocco artificiale a 2000ms. I dati fluiscono fluidi, reattivi e istantanei!
   if(offset > 0) {
       static uint cache_last_update[4] = {0,0,0,0};
       static long cache_tot_vol[4] = {0,0,0,0};
       static long cache_delta[4] = {0,0,0,0};
       static long cache_vpoc_buy[4] = {0,0,0,0};
       static long cache_vpoc_sell[4] = {0,0,0,0};
       static string cache_dedup[4] = {"","","",""};
       static double cache_intensity[4] = {0.0, 0.0, 0.0, 0.0};
       
       int cache_idx = offset / 17;
       if(cache_idx > 3) cache_idx = 0;
       
       uint now = GetTickCount();
       if (now - cache_last_update[cache_idx] > 5000 || cache_last_update[cache_idx] == 0 || cache_last_update[cache_idx] < g_last_init_time) {
           string time_str = TimeToString(p.GetStartTime(), TIME_DATE);
           StringReplace(time_str, ".", "-");
           string csv_filename = "VoluMath_Export\\Summary_" + _Symbol + "_" + time_str + ".csv";
           if(!FileIsExist(csv_filename)) csv_filename = "VoluMath_Export\\Summary_EURUSD_" + time_str + ".csv";
           if(FileIsExist(csv_filename)) {
               int h = FileOpen(csv_filename, FILE_READ | FILE_CSV | FILE_ANSI, ',');
               if (h != INVALID_HANDLE) {
                   while(!FileIsEnding(h)) {
                       string key = FileReadString(h);
                       string val = FileReadString(h);
                       if(key == "Inst_Total_Volume") d_tot_vol = StringToInteger(val);
                       else if(key == "Inst_Session_Delta") d_delta = StringToInteger(val);
                       else if(key == "Tick_Dedup_Rate") d_dedup_str = " (Dedup: " + val + ")";
                       else if(key == "Inst_Avg_Intensity") d_intensity = StringToDouble(val);
                       else if(key == "VPOC_Buy_Vol_Aggregato") d_vpoc_buy = StringToInteger(val);
                       else if(key == "VPOC_Sell_Vol_Aggregato") d_vpoc_sell = StringToInteger(val);
                   }
                   FileClose(h);
               }
           }
           cache_tot_vol[cache_idx] = d_tot_vol;
           cache_delta[cache_idx] = d_delta;
           cache_vpoc_buy[cache_idx] = d_vpoc_buy;
           cache_vpoc_sell[cache_idx] = d_vpoc_sell;
           cache_dedup[cache_idx] = d_dedup_str;
           cache_intensity[cache_idx] = d_intensity;
           cache_last_update[cache_idx] = now;
       } else {
           d_tot_vol = cache_tot_vol[cache_idx];
           d_delta = cache_delta[cache_idx];
           d_vpoc_buy = cache_vpoc_buy[cache_idx];
           d_vpoc_sell = cache_vpoc_sell[cache_idx];
           d_dedup_str = cache_dedup[cache_idx];
           d_intensity = cache_intensity[cache_idx];
       }
   }
// ----------------------------------------

// 7. TOTAL VOL (Ex Gross Vol)
   out_txt[offset+7] = "| TOTAL VOL: " + FormatVolume(d_tot_vol) + d_dedup_str + " (INTENSITÀ: " + DoubleToString(d_intensity, 1) + ")";
   out_col[offset+7] = C'184,134,11';

// 8. SESSION FLOW
   string delta_sign = (d_delta > 0) ? "+" : "";
   double quality = (d_tot_vol > 0) ? MathAbs((double)d_delta) / (double)d_tot_vol * 100.0 : 0.0;
   string qual_str = (quality > 5.0) ? "ALTA" : ((quality > 1.5) ? "MEDIA" : "BASSA");
   out_txt[offset+8] = "| SESSION FLOW: " + delta_sign + FormatVolume(d_delta) + " Net Delta [QUALITÀ: " + qual_str + " (" + DoubleToString(quality, 1) + ")]";
   out_col[offset+8] = (d_delta > 0) ? C'60,255,120' : ((d_delta < 0) ? C'255,60,60' : C'190,190,190');

// 9. POC METRICS & SHIELD DEFENSE
   if (InpShowFootprint) {
       long delta_poc = d_vpoc_buy - d_vpoc_sell;
       long p_wall = (delta_poc >= 0) ? d_vpoc_buy : d_vpoc_sell;
       string sign_a = (delta_poc >= 0) ? "+" : "";
       
       double def_pct = (p_wall > 0) ? (1.0 - ((double)MathAbs(delta_poc) / (double)p_wall)) * 100.0 : 0.0;
       if (def_pct < 0.0) def_pct = 0.0;
       if (def_pct > 100.0) def_pct = 100.0;
       string def_tag = (def_pct >= 85.0) ? " [DIFESA: " + DoubleToString(def_pct, 1) + "% TENUTA]" 
                                          : " [DIFESA: " + DoubleToString(def_pct, 1) + "%]";
       
       out_txt[offset+9] = "| POC DEFENSE: Atk " + sign_a + FormatVolume(delta_poc) + " | Shld " + FormatVolume(p_wall) + def_tag;
       if (def_pct >= 85.0) {
           out_col[offset+9] = C'0,255,127'; // Verde neon se difesa ha tenuto
       } else {
           out_col[offset+9] = (delta_poc >= 0) ? C'60,255,120' : C'255,80,30';
       }
   } else {
       out_txt[offset+9] = "| POC DEFENSE: N/A";
       out_col[offset+9] = C'160,160,160';
   }

// 10-16: Volume-dependent rows + Bracket letter
   int cur_b_idx = p.m_max_bracket_idx;
   int print_idx = cur_b_idx % 52;
   string b_letter = (print_idx < 26) ? StringFormat("%c", (uchar)('A' + print_idx)) : StringFormat("%c", (uchar)('a' + (print_idx - 26)));

   if (d_tot_vol > 0) {
       // 10. VALUE AREA 70% (mappa esatta dei confini)
       double vah_val = p.GetVAHPrice();
       double val_val = p.GetVALPrice();
       if (vah_val > 0.0 && val_val > 0.0) {
           double c_bid = SymbolInfoDouble(Symbol(), SYMBOL_BID);
           if (c_bid <= 0.0) {
               int b_cnt = ArraySize(p.m_bars);
               c_bid = (b_cnt > 0) ? p.m_bars[b_cnt - 1].close : ((p.m_high + p.m_low) * 0.5);
           }
           string va_pos = "[IN VALUE]";
           color va_col = C'255,215,0'; // Oro per In Value
           if (c_bid > vah_val) {
               va_pos = "[ABOVE VAH / BULL]";
               va_col = C'0,255,127'; // Verde neon
           } else if (c_bid < val_val) {
               va_pos = "[BELOW VAL / BEAR]";
               va_col = C'255,60,60'; // Rosso
           }
           out_txt[offset+10] = "| VALUE AREA: VAL " + DoubleToString(val_val, _Digits) + " | VAH " + DoubleToString(vah_val, _Digits) + " " + va_pos;
           out_col[offset+10] = va_col;
       } else {
           out_txt[offset+10] = "| VALUE AREA: N/A";
           out_col[offset+10] = C'160,160,160';
       }

       // 11. LIVE BRACKET — chi sta spingendo ORA (delta cumulativo sessione + lettera bracket corrente)
       string lb_sign = (d_delta >= 0) ? "+" : "";
       string lb_dir  = (d_delta > 0) ? "[BUYERS IN PUSH]" : ((d_delta < 0) ? "[SELLERS IN PUSH]" : "[NEUTRAL]");
       out_txt[offset+11] = "| LIVE BRACKET [TPO " + b_letter + "]: " + lb_sign + FormatVolume(d_delta) + " Net Delta " + lb_dir;
       out_col[offset+11] = (d_delta > 0) ? C'0,255,127' : ((d_delta < 0) ? C'255,80,30' : C'190,190,190');

       // 12. SESSION PRESSURE
       long s_buy  = (d_tot_vol + d_delta) / 2;
       long s_sell = (d_tot_vol - d_delta) / 2;
       long s_wall = (d_delta >= 0) ? s_buy : s_sell;
       string sw_sign = (d_delta >= 0) ? "+" : "-";
       long total_s = s_buy + s_sell;
       double dom_pct = (total_s > 0) ? ((double)s_wall / (double)total_s * 100.0) : 0.0;
       out_txt[offset+12] = "| SESSION PRESSURE: B " + FormatVolume(s_buy) + " vs S " + FormatVolume(s_sell);
       out_col[offset+12] = C'255,215,0';

       // 13. SESSION WALL
       out_txt[offset+13] = "| SESSION WALL: " + sw_sign + FormatVolume(s_wall) + "  [dom: " + DoubleToString(dom_pct, 1) + "%]";
       out_col[offset+13] = (d_delta >= 0) ? C'60,255,120' : C'255,60,60';

       // 14. TPOC / VPOC / DPOC
       double t_val = p.GetTPOCPrice();
       double v_val = p.GetVPOCPrice();
       double d_val = p.GetDPOCPrice();
       double conf_poc = t_val;
       int conf_count = 1;
       if(v_val > 0.0) { conf_poc += v_val; conf_count++; }
       if(d_val > 0.0) { conf_poc += d_val; conf_count++; }
       conf_poc /= (double)conf_count;

       // --- FRECCIA DIREZIONALE CONFLUENT POC (STABILIZZATA ZERO-JITTER) ---
       double conf_thr = (p.m_price_per_row > 0) ? p.m_price_per_row * 0.5 : 0.10;
       if(p.m_last_conf_poc > 0.0) {
           if(conf_poc > p.m_last_conf_poc + conf_thr) {
               p.m_last_conf_arrow = " /\\"; // Freccia UP
               p.m_last_conf_col   = C'0,230,80';
               p.m_last_conf_poc   = conf_poc;
           } else if(conf_poc < p.m_last_conf_poc - conf_thr) {
               p.m_last_conf_arrow = " \\/"; // Freccia DOWN
               p.m_last_conf_col   = C'255,60,60';
               p.m_last_conf_poc   = conf_poc;
           }
       } else {
           p.m_last_conf_poc   = conf_poc;
           p.m_last_conf_arrow = " ~";
           p.m_last_conf_col   = C'255,165,0';
       }
       string conf_arrow    = p.m_last_conf_arrow;
       color  conf_line_col = p.m_last_conf_col;

       string tpoc_p     = DoubleToString(t_val, _Digits);
       string wall_price = (v_val > 0.0) ? DoubleToString(v_val, _Digits) : "N/A";
       string dpoc_p     = (d_val > 0.0) ? DoubleToString(d_val, _Digits) : "N/A";
       out_txt[offset+14] = "| TPOC " + tpoc_p + "  VPOC " + wall_price + "  DPOC " + dpoc_p;
       out_col[offset+14] = C'180,0,255';

       // 15. CONFLUENT POC
       out_txt[offset+15] = "| CONFLUENT POC (SUMMARIZE): " + DoubleToString(conf_poc, _Digits) + conf_arrow;
       out_col[offset+15] = conf_line_col;

       // 16. EXTREME TRAP
       string cw_sign  = (d_delta >= 0) ? "+" : "";
       string trap_dir = (d_delta >= 0) ? "[UP]" : "[DN]";
       double trap_prc = (d_delta >= 0) ? p.m_high : p.m_low;
       string trap_st  = (d_delta >= 0) ? "[TOP ABSORBED]" : "[BOT ABSORBED]";
       out_txt[offset+16] = "| EXTREME TRAP: " + trap_dir + " @ " + DoubleToString(trap_prc, _Digits) + " D" + cw_sign + FormatVolume(d_delta) + " " + trap_st;
       out_col[offset+16] = C'0,255,127';

   } else {
       for(int i=10; i<17; i++) { out_txt[offset+i] = " "; out_col[offset+i] = clrBlack; }
   }

}



bool CMarketProfile::UpdateDashboardUI(CMarketProfile *prev, CMarketProfile *prev2, CMarketProfile *prev3, CMarketProfile *prev4, bool draw_local, bool export_master) {

   // 1. MASTER DISK EXPORT (Completamente disaccoppiato dall'interfaccia a video)
   if (export_master) {
       static uint last_export_time = 0;
       static uint last_disk_write_time = 0;
       uint now_exp = GetTickCount();
       if (now_exp - last_export_time >= 500 || last_export_time == 0) {
           string exp_lines[68];
           color  exp_col[68];
           for(int i=0; i<68; i++) { exp_lines[i] = ""; exp_col[i] = clrWhite; }

           FillSessionBlock(GetPointer(this), prev,  "::: CURRENT SESSION :::",      0, exp_lines, exp_col);
           FillSessionBlock(prev,             prev2, "::: PREVIOUS SESSION 1 :::", 17, exp_lines, exp_col);
           FillSessionBlock(prev2,            prev3, "::: PREVIOUS SESSION 2 :::", 34, exp_lines, exp_col);
           FillSessionBlock(prev3,            prev4, "::: PREVIOUS SESSION 3 :::", 51, exp_lines, exp_col);

           bool disk_changed = false;
           for(int i=0; i<68; i++) {
               if(exp_lines[i] != m_last_disk_lines[i] || exp_col[i] != m_last_disk_col[i]) {
                   disk_changed = true;
                   break;
               }
           }
           if (disk_changed || last_disk_write_time == 0 || now_exp - last_disk_write_time >= 10000) {
               string filename = "TPO_DATA_" + Symbol() + ".txt";
               int h = FileOpen(filename, FILE_WRITE | FILE_TXT | FILE_COMMON | FILE_SHARE_READ);
               if (h != INVALID_HANDLE) {
                   for(int i=0; i<68; i++) {
                       FileWrite(h, IntegerToString(i) + "\t" + exp_lines[i] + "\t" + IntegerToString((int)exp_col[i]));
                       m_last_disk_lines[i] = exp_lines[i];
                       m_last_disk_col[i]   = exp_col[i];
                   }
                   FileClose(h);
                   last_disk_write_time = now_exp;
               }
           }
           last_export_time = now_exp;
       }
   }

   if (!draw_local) return false;

   // 2. ANTI-SFARFALLIO DASHBOARD UI ENGINE:
   // Frequenza di campionamento a video stabilizzata a 300ms (~3.3 FPS).
   // Elimina radicalmente il micro-sfarfallio GDI delle scritte causato dai tick veloci.
   static uint s_last_ui_render = 0;
   uint now_ui = GetTickCount();

   static int  s_last_rect_w     = -1;
   static int  s_last_rect_h     = -1;
   static int  s_last_active_top = -1;
   static int  s_last_font_size  = -1;
   static bool s_last_show_prof  = false;
   static bool s_last_show_dash  = false;
   static bool s_last_show_npoc  = false;
   static uint s_last_init_time  = 0;
   static string s_ui_cached_lines[17];
   static color  s_ui_cached_cols[17];

   bool force_ui_render = (g_last_init_time != s_last_init_time) ||
                          (g_show_dashboard != s_last_show_dash) ||
                          (g_show_profiles  != s_last_show_prof) ||
                          (g_show_npoc      != s_last_show_npoc);

   if (!force_ui_render && s_last_ui_render > 0 && (now_ui - s_last_ui_render < 300)) {
       return false; // Throttled: zero chiamate GDI superflue tra un frame e l'altro
   }
   s_last_ui_render = now_ui;
   m_last_render_vol = m_total_volume;

   if(g_last_init_time != s_last_init_time) {
       s_last_rect_w     = -1;
       s_last_rect_h     = -1;
       s_last_active_top = -1;
       s_last_font_size  = -1;
       s_last_show_prof  = !g_show_profiles;
       s_last_show_dash  = !g_show_dashboard;
       s_last_show_npoc  = !g_show_npoc;
       for(int i=0; i<17; i++) {
           s_ui_cached_lines[i] = "\x01FORCE_UPDATE\x01";
           s_ui_cached_cols[i]  = clrBlack;
           m_last_lines[i]      = "\x01FORCE_UPDATE\x01";
           m_last_col[i]        = clrBlack;
       }
       s_last_init_time = g_last_init_time;
   }

   // --- CHART ONLY: Compilazione CURRENT SESSION (17 linee max) ---
   string curr_lines[17];
   color  curr_col[17];
   for(int i=0; i<17; i++) { curr_lines[i] = ""; curr_col[i] = clrWhite; }

   FillSessionBlock(GetPointer(this), prev, "::: CURRENT SESSION :::", 0, curr_lines, curr_col);

   string compact_lines[17];
   color  compact_col[17];
   for(int i=0; i<17; i++) { compact_lines[i] = ""; compact_col[i] = clrBlack; }

   int idx = 0;
   compact_lines[idx] = curr_lines[0]; compact_col[idx] = curr_col[0]; idx++;
   for(int i=1; i<17; i++) {
       if (StringLen(curr_lines[i]) > 0 && curr_lines[i] != " ") {
           compact_lines[idx] = curr_lines[i]; compact_col[idx] = curr_col[i]; idx++;
       }
   }

   string final_ui_lines[17];
   color  final_ui_col[17];
   for(int i=0; i<17; i++) { final_ui_lines[i] = ""; final_ui_col[i] = clrBlack; }
   for(int i=0; i<idx; i++) { final_ui_lines[i] = compact_lines[i]; final_ui_col[i] = compact_col[i]; }

   int active_top = g_show_dashboard ? idx : 0;

   // --- GEOMETRIA DASHBOARD: CORNER_LEFT_UPPER ---
   int corner    = CORNER_LEFT_UPPER;
   int padding_x = 10;
   int padding_y = 10;
   int line_h    = InpDashFontSize + 11;
   int header_h  = 45;
   int min_hdr_w = 305;
   int calc_w    = InpDashFontSize * 56 - 99;
   if(calc_w < min_hdr_w) calc_w = min_hdr_w;
   int rect_w    = g_show_dashboard ? calc_w : min_hdr_w;
   int rect_h    = g_show_dashboard ? (header_h + (active_top * line_h) + 15) : 32;

   int pos_x[17];
   int pos_y[17];
   for(int i=0; i<17; i++) { pos_x[i] = -1000; pos_y[i] = -1000; }

   if (g_show_dashboard) {
       for(int i=0; i<active_top; i++) {
           pos_x[i] = padding_x + 15;
           pos_y[i] = padding_y + header_h + (i * line_h);
       }
   }

   bool layout_changed = (active_top       != s_last_active_top) ||
                         (rect_h           != s_last_rect_h)     ||
                         (rect_w           != s_last_rect_w)     ||
                         (InpDashFontSize  != s_last_font_size);

   // --- SFONDO DASHBOARD ---
   string bg_name = ExtPrefixUniq + "_DASH_BG";
   if(ObjectFind(0, bg_name) < 0) { 
       ObjectCreate(0, bg_name, OBJ_RECTANGLE_LABEL, 0, 0, 0); 
       ObjectSetInteger(0, bg_name, OBJPROP_SELECTABLE,   false); 
       ObjectSetInteger(0, bg_name, OBJPROP_HIDDEN,       true); 
       ObjectSetInteger(0, bg_name, OBJPROP_CORNER,       corner);
       ObjectSetInteger(0, bg_name, OBJPROP_BGCOLOR,      clrBlack);
       ObjectSetInteger(0, bg_name, OBJPROP_BORDER_TYPE,  BORDER_FLAT);
       ObjectSetInteger(0, bg_name, OBJPROP_COLOR,        C'40,40,40');
       ObjectSetInteger(0, bg_name, OBJPROP_XDISTANCE,    padding_x);
       ObjectSetInteger(0, bg_name, OBJPROP_YDISTANCE,    padding_y);
       ObjectSetInteger(0, bg_name, OBJPROP_ZORDER,       0);
       ObjectSetInteger(0, bg_name, OBJPROP_BACK,         false);
       s_last_rect_w = -1; s_last_rect_h = -1;
       layout_changed = true;
   }
   if(rect_w != s_last_rect_w || rect_h != s_last_rect_h) { 
       ObjectSetInteger(0, bg_name, OBJPROP_XSIZE, rect_w); 
       ObjectSetInteger(0, bg_name, OBJPROP_YSIZE, rect_h); 
       s_last_rect_w = rect_w; s_last_rect_h = rect_h;
       layout_changed = true; 
   }

   // --- BTN TOGGLE PROFILI ---
   string btn_name = ExtPrefixUniq + "_BTN_TOGGLE";
   if(ObjectFind(0, btn_name) < 0) {
       ObjectCreate(0, btn_name, OBJ_BUTTON, 0, 0, 0);
       ObjectSetInteger(0, btn_name, OBJPROP_SELECTABLE, false);
       ObjectSetInteger(0, btn_name, OBJPROP_HIDDEN,     true);
       ObjectSetInteger(0, btn_name, OBJPROP_CORNER,     corner);
       ObjectSetInteger(0, btn_name, OBJPROP_XDISTANCE,  padding_x + 15);
       ObjectSetInteger(0, btn_name, OBJPROP_YDISTANCE,  padding_y + 10);
       ObjectSetInteger(0, btn_name, OBJPROP_XSIZE,      180);
       ObjectSetInteger(0, btn_name, OBJPROP_YSIZE,      22);
       ObjectSetString(0,  btn_name, OBJPROP_FONT,       "Segoe UI Bold");
       ObjectSetInteger(0, btn_name, OBJPROP_FONTSIZE,   8);
       ObjectSetInteger(0, btn_name, OBJPROP_ZORDER,     10);
       s_last_show_prof = !g_show_profiles;
       layout_changed = true;
   }
   if(g_show_profiles != s_last_show_prof) { 
       ObjectSetString(0,  btn_name, OBJPROP_TEXT,   g_show_profiles ? "TPO PROFILES : ON" : "TPO PROFILES : OFF"); 
       ObjectSetInteger(0, btn_name, OBJPROP_BGCOLOR, g_show_profiles ? C'0,120,215' : C'60,60,60'); 
       s_last_show_prof = g_show_profiles;
       layout_changed = true;
   }

   // --- BTN MINIMIZE/EXPAND ---
   string btn_min = ExtPrefixUniq + "_BTN_MIN";
   if(ObjectFind(0, btn_min) < 0) {
       ObjectCreate(0, btn_min, OBJ_BUTTON, 0, 0, 0);
       ObjectSetInteger(0, btn_min, OBJPROP_SELECTABLE, false);
       ObjectSetInteger(0, btn_min, OBJPROP_HIDDEN,     true);
       ObjectSetInteger(0, btn_min, OBJPROP_CORNER,     corner);
       ObjectSetInteger(0, btn_min, OBJPROP_XDISTANCE,  padding_x + 15 + 185);
       ObjectSetInteger(0, btn_min, OBJPROP_YDISTANCE,  padding_y + 10);
       ObjectSetInteger(0, btn_min, OBJPROP_XSIZE,      22);
       ObjectSetInteger(0, btn_min, OBJPROP_YSIZE,      22);
       ObjectSetInteger(0, btn_min, OBJPROP_COLOR,      clrBlack);
       ObjectSetString(0,  btn_min, OBJPROP_FONT,       "Segoe UI Bold");
       ObjectSetInteger(0, btn_min, OBJPROP_FONTSIZE,   10);
       ObjectSetInteger(0, btn_min, OBJPROP_ZORDER,     10);
       s_last_show_dash = !g_show_dashboard;
       layout_changed = true;
   }
   if(g_show_dashboard != s_last_show_dash) { 
       ObjectSetString(0,  btn_min, OBJPROP_TEXT,   g_show_dashboard ? "-" : "+"); 
       ObjectSetInteger(0, btn_min, OBJPROP_BGCOLOR, g_show_dashboard ? clrRed : clrLimeGreen); 
       s_last_show_dash = g_show_dashboard;
       layout_changed = true;
   }

   // --- BTN nPOC TOGGLE ---
   string btn_npoc = ExtPrefixUniq + "_BTN_NPOC";
   if(ObjectFind(0, btn_npoc) < 0) {
       ObjectCreate(0, btn_npoc, OBJ_BUTTON, 0, 0, 0);
       ObjectSetInteger(0, btn_npoc, OBJPROP_SELECTABLE, false);
       ObjectSetInteger(0, btn_npoc, OBJPROP_HIDDEN,     true);
       ObjectSetInteger(0, btn_npoc, OBJPROP_CORNER,     corner);
       ObjectSetInteger(0, btn_npoc, OBJPROP_XDISTANCE,  padding_x + 15 + 185 + 27);
       ObjectSetInteger(0, btn_npoc, OBJPROP_YDISTANCE,  padding_y + 10);
       ObjectSetInteger(0, btn_npoc, OBJPROP_XSIZE,      62);
       ObjectSetInteger(0, btn_npoc, OBJPROP_YSIZE,      22);
       ObjectSetInteger(0, btn_npoc, OBJPROP_COLOR,      clrWhite);
       ObjectSetString(0,  btn_npoc, OBJPROP_FONT,       "Segoe UI Bold");
       ObjectSetInteger(0, btn_npoc, OBJPROP_FONTSIZE,   7);
       ObjectSetInteger(0, btn_npoc, OBJPROP_ZORDER,     10);
       s_last_show_npoc = !g_show_npoc;
       layout_changed = true;
   }
   if(g_show_npoc != s_last_show_npoc) { 
       ObjectSetString(0,  btn_npoc, OBJPROP_TEXT,   g_show_npoc ? "nPOC:ON" : "nPOC:OFF"); 
       ObjectSetInteger(0, btn_npoc, OBJPROP_BGCOLOR, g_show_npoc ? C'0,150,80' : C'80,80,80'); 
       s_last_show_npoc = g_show_npoc;
       layout_changed = true;
   }

   // --- PULIZIA VECCHI OGGETTI GHOST (> 16) ---
   static bool s_cleaned_ghosts = false;
   if(!s_cleaned_ghosts) {
       for(int g = 17; g < 68; g++) {
           string ghost_name = ExtPrefixUniq + "_DASH_" + IntegerToString(g);
           if(ObjectFind(0, ghost_name) >= 0) ObjectDelete(0, ghost_name);
       }
       s_cleaned_ghosts = true;
   }

   // --- LABELS: TURBO ANTI-FLICKER CACHE ENGINE (17 LABEL EXACT) ---
   string bold_font = "Segoe UI Semibold";
   for(int i = 0; i < 17; i++) {
       string obj_name = ExtPrefixUniq + "_DASH_" + IntegerToString(i);
       if(ObjectFind(0, obj_name) < 0) { 
           ObjectCreate(0, obj_name, OBJ_LABEL, 0, 0, 0); 
           ObjectSetInteger(0, obj_name, OBJPROP_SELECTABLE, false); 
           ObjectSetInteger(0, obj_name, OBJPROP_HIDDEN,     true); 
           ObjectSetInteger(0, obj_name, OBJPROP_ZORDER,     5); 
           ObjectSetInteger(0, obj_name, OBJPROP_BACK,       false);
           ObjectSetInteger(0, obj_name, OBJPROP_CORNER,     corner);
           ObjectSetInteger(0, obj_name, OBJPROP_ANCHOR,     ANCHOR_LEFT_UPPER);
           ObjectSetString(0,  obj_name, OBJPROP_FONT,       bold_font);
           ObjectSetInteger(0, obj_name, OBJPROP_FONTSIZE,   InpDashFontSize);
           ObjectSetInteger(0, obj_name, OBJPROP_XDISTANCE,  pos_x[i]);
           ObjectSetInteger(0, obj_name, OBJPROP_YDISTANCE,  pos_y[i]);
           s_ui_cached_lines[i] = "\x01FORCE_UPDATE\x01";
           s_ui_cached_cols[i]  = clrBlack;
           m_last_lines[i]      = "\x01FORCE_UPDATE\x01";
           m_last_col[i]        = clrBlack;
           layout_changed = true;
       } else if(layout_changed) {
           ObjectSetInteger(0, obj_name, OBJPROP_FONTSIZE,   InpDashFontSize);
           ObjectSetInteger(0, obj_name, OBJPROP_XDISTANCE,  pos_x[i]);
           ObjectSetInteger(0, obj_name, OBJPROP_YDISTANCE,  pos_y[i]);
       }
       
       // Aggiornamento testo e colore: SOLO se effettivamente modificati
       string target_txt = (final_ui_lines[i] == "" || !g_show_dashboard) ? " " : final_ui_lines[i];
       color  target_col = (!g_show_dashboard) ? clrBlack : final_ui_col[i];

       if (target_txt != s_ui_cached_lines[i] || target_col != s_ui_cached_cols[i]) {
           ObjectSetString(0,  obj_name, OBJPROP_TEXT,  target_txt);
           ObjectSetInteger(0, obj_name, OBJPROP_COLOR, target_col);
           s_ui_cached_lines[i] = target_txt;
           s_ui_cached_cols[i]  = target_col;
           m_last_lines[i]      = target_txt;
           m_last_col[i]        = target_col;
       }
   }

   if(layout_changed) {
       s_last_active_top = active_top;
       s_last_font_size  = InpDashFontSize;
   }
   return layout_changed;
}
// end of UpdateDashboardUI

void CMarketProfile::Draw(void)
{
   m_canvas.Erase(ColorToARGB(clrBlack, (uchar)0)); // Transparent bg

   

   // FONT AUTO-AGGIORNATO (Adesso segue m_let_h, che ha incorporato lo scale multiplier)

   int auto_font_size = (int)(m_let_h * 0.62); // 16px -> ~10pt

   if(auto_font_size < 3) auto_font_size = 3;

   

   uint fw_weight = (InpDisplayMode == MODE_COLLAPSED || InpDisplayMode == MODE_SPLIT) ? FW_BOLD : FW_NORMAL;

   m_canvas.FontSet(InpFontName, auto_font_size, fw_weight);

   

   // HIGH-PERFORMANCE GDI CACHE: Memorizza in RAM le misure dei caratteri evitando decine di migliaia di chiamate OS

   int cached_text_w[256];

   ArrayInitialize(cached_text_w, -1);

   

   // HIGH-PERFORMANCE X-AXIS CACHE USING BAR SHIFTS: Elimina fallimenti off-screen di MT5 e freezing!

   int scale_zoom = (int)ChartGetInteger(0, CHART_SCALE); 

   int bar_pixels = (1 << scale_zoom);

   if(bar_pixels < 1) bar_pixels = 1;

   int idx_start = iBarShift(Symbol(), Period(), m_time1, false);

   

   // ALIGNMENT FIX: Aggancia il canvas all'open time ESATTO del bar idx_start per TUTTE le modalita' (Collapsed, Split, Blocks)
   if(idx_start >= 0)
   {
      datetime exact_bar_time = iTime(Symbol(), Period(), idx_start);
      if(exact_bar_time > 0 && exact_bar_time != m_time1)
         ObjectSetInteger(0, m_name, OBJPROP_TIME, exact_bar_time);
      else if(exact_bar_time == m_time1)
         ObjectSetInteger(0, m_name, OBJPROP_TIME, m_time1); // assicura coerenza
   }

   // FIX-ANCHOR: Aggiorna l'ancora verticale (OBJPROP_PRICE) al top_price reale della griglia.
   // Quando InpTicksPerRow>0, top_price = m_low + row_count*price_per_row >= m_high.
   // Senza questo aggiornamento il canvas resta ancorato a m_high e il profilo
   // "galleggia" non allineato al prezzo ogni volta che la griglia si espande.
   {
      double top_price_anchor = (InpTicksPerRow > 0 && m_price_per_row > 0)
          ? (m_low + m_row_count * m_price_per_row)
          : m_high;
      if(top_price_anchor < m_high) top_price_anchor = m_high;
      double cur_anchor = ObjectGetDouble(0, m_name, OBJPROP_PRICE);
      if(MathAbs(cur_anchor - top_price_anchor) > _Point * 0.5)
         ObjectSetDouble(0, m_name, OBJPROP_PRICE, top_price_anchor);
   }

   

   int cached_tpo_x[];

   ArrayResize(cached_tpo_x, m_max_bracket_idx + 10);

   ArrayInitialize(cached_tpo_x, -1);

   

   int max_tpo_len = 0;

   

   // Pre-scan per bounding box

   for(int r=0; r<m_row_count; r++) {

       if(m_row_hits[r] == 0) continue;

       

       if (InpDisplayMode == MODE_COLLAPSED) {

          if (StringLen(m_tpo_rows[r]) > max_tpo_len) max_tpo_len = StringLen(m_tpo_rows[r]);

       } else {

          int len = StringLen(m_tpo_rows[r]);

          if (len > 0) {

             ushort ch = StringGetCharacter(m_tpo_rows[r], len-1);

             int b_idx = (int)ch - 1;

             if (b_idx + 1 > max_tpo_len) max_tpo_len = b_idx + 1;

          }

       }

   }

   

   int profile_pixel_width = 8 + max_tpo_len * m_let_w + 5;

   m_width = profile_pixel_width + 50; // BUG-7 FIX: aggiorna sempre m_width (era monotono crescente, non si riduceva mai su zoom-out)

   

   // EXTEND TO END OF SESSION E CROP ASSOLUTO (BAR SHIFT LOGIC)

    int session_end_width = m_width;

    // STRICT FIX: Solo la vera sessione corrente viene estesa. 

    // Risolve il bug delle "doppie value area" causato da sessioni storiche mantenute "current" 24h dopo la chiusura.

    bool is_current_session = (m_time2 > TimeCurrent());

    if(!is_current_session) {

        bool is_newest = true;

        for(int mpi=0; mpi<mp_list.Count(); mpi++) {

            CMarketProfile *cmp;

            if(mp_list.TryGetValue(mpi, cmp) && cmp != NULL) {

                if(cmp.GetStartTime() > m_time1) { is_newest = false; break; }

            }

        }

        // BUG-2 FIX: Protezione weekend attiva SOLO se non esiste gia' una sessione live in mp_list.
        // Senza questo check, all'avvio la sessione precedente veniva promossa "current" prima che
        // la corrente fosse inserita, causando il Golden POC esteso oltre il confine della sessione.
        if(is_newest) {
            bool live_exists = false;
            for(int mpi2=0; mpi2<mp_list.Count(); mpi2++) {
                CMarketProfile *cmp2;
                if(mp_list.TryGetValue(mpi2, cmp2) && cmp2 != NULL && cmp2.m_time2 > TimeCurrent()) {
                    live_exists = true;
                    break;
                }
            }
            if(!live_exists) is_current_session = true; // Protezione weekend: nessuna sessione live trovata
        }

    }



    int true_session_px = m_width;

    if(!is_current_session)

    {

       // Sessione STORICA conclusa: croppa il canvas al bordo reale di fine sessione

       int idx_end = iBarShift(Symbol(), Period(), m_time2 + 1, false);

       if(idx_end >= 0 && idx_start >= idx_end) {

            int max_allowed_pixel_width = (idx_start - idx_end) * bar_pixels; // rimosso - m_let_w per allineamento a fine sessione

            if(max_allowed_pixel_width > 10) {

                true_session_px = max_allowed_pixel_width;

            }

       }

    }

    else

    {

       // Sessione CORRENTE (ancora in corso):

       // iBarShift restituisce bar 0 (candela attuale), quindi session_end_width

       // si fermava al prezzo corrente invece di arrivare a fine sessione.

       // Calcoliamo le barre ancora da formare ed estendiamo di conseguenza.

       int extended_width = idx_start * bar_pixels + bar_pixels; // Stop exactly at current live candle

       if(extended_width > 10)

       {

          true_session_px = extended_width;

       }

    }

    

    // Le linee (VAH, VAL, POC) si fermano ESATTAMENTE al confine fisico della sessione!

    session_end_width = true_session_px;

    

    // Il canvas invece deve poter contenere comodamente sia la sessione che i testi/blocchi TPO sovrasbordanti (se larghi)

    m_width = (int)MathMax(true_session_px, profile_pixel_width + 50);

    

    // SAFEGUARD: Previene Crash della GPU MT5 in caso di profili Mensili sottoposti a Zoom folli (VRAM Texture Max Width)

    if(m_width > 8192) m_width = 8192;

    if(session_end_width > 8192) session_end_width = 8192;

    

    // ANTI-FLICKER: Ridimensiona il canvas SOLO se le dimensioni sono davvero cambiate.

    // Il doppio Resize (in UpdateSizes + Draw) era la causa principale del lampeggio della sessione corrente.

    // SMART VRAM ALLOCATION (Anti-Disappearance Fix):

    // Ridimensiona il canvas in "blocchi" grossi per evitare di chiamare ResourceFree/ResourceCreate

    // ad ogni variazione di 1 pixel quando il grafico auto-scala verticalmente.

    // Questo previene l'esaurimento dei GDI handles e la scomparsa della sessione dopo TOT minuti.

    int req_canvas_h = m_height + 4; // padding di sicurezza

    int mem_width  = ((m_width / 200) + 1) * 200;

    int mem_height = ((req_canvas_h / 100) + 1) * 100;

    

    bool force_rebind = false;

    

    if(m_canvas_w < m_width || m_canvas_h < req_canvas_h || m_canvas_w > m_width + 400 || m_canvas_h > req_canvas_h + 300)

    {

       m_canvas.Resize(mem_width, mem_height);

       ObjectSetInteger(0, m_name, OBJPROP_XSIZE, mem_width);

       ObjectSetInteger(0, m_name, OBJPROP_YSIZE, mem_height);

       m_canvas_w = mem_width;

       m_canvas_h = mem_height;

       force_rebind = true;

    }

    

    // SAFETY REBIND: Quando un grafico va in background, ChartTimePriceToXY fallisce, 

    // causando resize drastici. Al ritorno, un nuovo resize sgancia l'oggetto Dalla texture.

    if(ObjectFind(0, m_name) < 0) {

        // MT5 ha rimosso l'oggetto per ottimizzare la memoria o gestire il background estremo

        int safe_w = m_canvas_w > m_width ? m_canvas_w : mem_width;

        int safe_h = m_canvas_h > req_canvas_h ? m_canvas_h : mem_height;

        // FIX-ANCHOR: rebind must use the same top_price_anchor as the normal create path
        double rebind_anchor = (InpTicksPerRow > 0 && m_price_per_row > 0)
            ? (m_low + m_row_count * m_price_per_row)
            : m_high;
        if(rebind_anchor < m_high) rebind_anchor = m_high;

        if(m_canvas.CreateBitmap(m_name, m_time1, rebind_anchor, safe_w, safe_h, COLOR_FORMAT_ARGB_NORMALIZE)) {

           ObjectSetInteger(0, m_name, OBJPROP_BACK, true);

           ObjectSetInteger(0, m_name, OBJPROP_SELECTABLE, false);

           ObjectSetInteger(0, m_name, OBJPROP_SELECTED, false);

           ObjectSetInteger(0, m_name, OBJPROP_HIDDEN, true);

           ObjectSetInteger(0, m_name, OBJPROP_ZORDER, -1);

           force_rebind = true;

        }

    }

    

    if(force_rebind) {

        // Assicura che la texture "sganciata" venga riattaccata

        ObjectSetString(0, m_name, OBJPROP_BMPFILE, m_canvas.ResourceName());

    }

   

   // === COLORE LETTERA AUTOMATICO — segue il tema MT5 ===

   // Sfondo scuro (default) → lettere bianche. Sfondo chiaro → lettere nere.

   // NOTA: In MT5, color = 0x00BBGGRR → (& 0xFF) = R, (>>8 & 0xFF) = G, (>>16 & 0xFF) = B

   color chart_bg = (color)ChartGetInteger(0, CHART_COLOR_BACKGROUND);

   double bg_lum  = 0.299*((chart_bg)&0xFF) + 0.587*((chart_bg>>8)&0xFF) + 0.114*((chart_bg>>16)&0xFF);

   color chart_letter_col = (bg_lum > 160) ? clrBlack : clrWhite;

    // ROOT CAUSE FIX: Cancella il canvas prima di ogni ridisegno.

    // Senza Erase(), i pixel delle VA/POC lines si accumulano frame dopo frame → linee doppie.

    // Erase(0) = ARGB trasparente puro: corretto per canvas con sfondo trasparente.

    m_canvas.Erase(0);

    // Identifica i limiti delle distribuzioni principali (almeno 2 TPO hits)
    // per isolare i veri Single Prints intraday dalle code di massimo/minimo (Tails/Excess)
    int first_multi_row = -1;
    int last_multi_row  = -1;
    for(int ir = 0; ir < m_row_count; ir++) {
       if(m_row_hits[ir] >= 2) { first_multi_row = ir; break; }
    }
    for(int ir = m_row_count - 1; ir >= 0; ir--) {
       if(m_row_hits[ir] >= 2) { last_multi_row = ir; break; }
    }
    bool has_distributions = (first_multi_row >= 0 && last_multi_row >= 0 && first_multi_row < last_multi_row);

    for(int r=0; r<m_row_count; r++)

    {



      // PIXEL PRECISION ALIGNMENT: Utilizziamo MathRound globale per eliminare l'errore progressivo.

      // E' essenziale per evitare scollamenti del profilo dal prezzo in alto su sessioni molto ampie

      int y_bot = (int)MathRound(m_height - r       * m_vert_scale);

      int y_top = (int)MathRound(m_height - (r + 1) * m_vert_scale);

      if(y_top < 0) y_top = 0;

      if(y_bot > m_height) y_bot = m_height;

      int box_h = y_bot - y_top;

      if(box_h < 1) box_h = 1;

      int y_center = y_top + box_h / 2;

      

      // (POC e VA sono state spostate alla fine per renderle sempre visibili sopra ai blocchi sferici e volume profile)



      if(m_row_hits[r] == 0) continue;

      if(m_is_golden_poc && InpEnableGoldenPOC && r == m_poc_row) {
          uint gold_shading = ColorToARGB(C'255,215,0', 180);
          uint gold_border  = ColorToARGB(clrMagenta, 220);

          m_canvas.FillRectangle(6, y_top, session_end_width, y_bot - 1, gold_shading);

          m_canvas.LineHorizontal(6, session_end_width, y_top,     gold_border);
          m_canvas.LineHorizontal(6, session_end_width, y_bot - 1, gold_border);
          m_canvas.LineVertical(session_end_width, y_top, y_bot - 1, gold_border);
          m_canvas.LineVertical(6,                 y_top, y_bot - 1, gold_border);
      }

      // ---- VOLUME PROFILE IBRIDO (Background Overlay allineato a DESTRA) ----

      // Disegnato sul lato DESTRO della sessione per 'guardarsi in faccia' col TPO (a SINISTRA).

      if(InpShowVolume && m_max_vol > 0 && m_vol_rows[r] > 0)

      {

         int max_vol_px = (int)((session_end_width - 2) * 0.35); // Limita sbracature laterali (MAX 35% della box)

         if(max_vol_px > 350) max_vol_px = 350;                  // Hard cap

         if(max_vol_px < 10)  max_vol_px = 10;

         

         int vol_w = (int)(((double)m_vol_rows[r] / (double)m_max_vol) * max_vol_px);

         if(vol_w > 0) {

            // Estrae il colore per il gradiente 8-color in base al primo TPO

            color vol_col = clrGray; // fallback

            if(StringLen(m_tpo_rows[r]) > 0) {

               int first_b = (int)StringGetCharacter(m_tpo_rows[r], 0) - 1;

               vol_col = GetTpoColor(first_b);

            }

            

            uint vol_argb = ColorToARGB(vol_col, (uchar)MathMin(MathMax(InpVolAlpha,0),255));

            

            int right_edge = session_end_width; // Allineamento esatto sul pixel di fine sessione

            int left_edge  = right_edge - vol_w;

            if (left_edge < 0) left_edge = 0;

            

            m_canvas.FillRectangle(left_edge, y_top + 1, right_edge, y_bot - 1, vol_argb);

             

            // 3D Soft Tube Bevel per le barre del Volume
            uint vol_hl = ColorToARGB(clrWhite, 30);
            uint vol_sh = ColorToARGB(clrBlack, 40);

            m_canvas.LineHorizontal(left_edge, right_edge, y_top + 1, vol_hl);
            m_canvas.LineHorizontal(left_edge, right_edge, y_bot - 1, vol_sh);
            m_canvas.LineVertical(left_edge, y_top + 1, y_bot - 1, vol_hl); // Sinistra
            m_canvas.LineVertical(right_edge, y_top + 1, y_bot - 1, vol_sh); // Destra

            // Imbalance Highlight (Buy/Sell Imbalance istituzionale Order Flow)
            if(InpShowFootprint && InpImbalanceThreshold > 1.0) {
               long r_buy  = (m_vol_rows[r] + m_delta_rows[r]) / 2;
               long r_sell = (m_vol_rows[r] - m_delta_rows[r]) / 2;
               bool is_buy_imb  = (r_sell > 0) ? (((double)r_buy / (double)r_sell) >= InpImbalanceThreshold) : (r_buy >= 5);
               bool is_sell_imb = (r_buy > 0)  ? (((double)r_sell / (double)r_buy) >= InpImbalanceThreshold) : (r_sell >= 5);
               if(is_buy_imb) {
                  uint imb_b = ColorToARGB(InpImbalanceBuyColor, 220);
                  m_canvas.LineVertical(right_edge, y_top + 1, y_bot - 1, imb_b);
                  m_canvas.LineVertical(right_edge - 1, y_top + 1, y_bot - 1, imb_b);
               } else if(is_sell_imb) {
                  uint imb_s = ColorToARGB(InpImbalanceSellColor, 220);
                  m_canvas.LineVertical(right_edge, y_top + 1, y_bot - 1, imb_s);
                  m_canvas.LineVertical(right_edge - 1, y_top + 1, y_bot - 1, imb_s);
               }
            }

         }

      }



      for(int c=0; c<StringLen(m_tpo_rows[r]); c++) 

      {

         ushort ch = StringGetCharacter(m_tpo_rows[r], c);

         

         int bracket_idx = (int)ch - 1;

         

         color box_col = GetTpoColor(bracket_idx);

         

         // Inizializziamo le trasparenze (Alpha per gestire infiniti sfondi)

         uchar text_alpha = (uchar)MathMin(MathMax(InpAlphaInside, 0), 255);

         uchar border_alpha = 255;

         uchar block_fill_alpha = (uchar)MathMin(MathMax(InpBlockAlphaInside, 0), 255);

         uchar block_border_alpha = 255;

         

         // Highlight Value Area

         if (r < m_val_row || r > m_vah_row) {

             if (InpDisplayMode == MODE_BLOCKS || InpDisplayMode == MODE_BLOCKS_SPLIT) {

                 // Sfumatura tramite trasparenza per mantenere PURI i colori originali!

                 block_fill_alpha = (uchar)MathMin(MathMax(InpBlockAlphaOutside, 0), 255); 

                 block_border_alpha = 80;

             } else {

                 // Per le lettere usiamo l'alpha (trasparenza)

                 text_alpha = (uchar)MathMin(MathMax(InpAlphaOutside, 0), 255);

                 border_alpha = 80;

             }

         }

         

         // Multiple POC: colora tutte le righe con il conteggio massimo

         bool is_mpoc = false;

         for(int k=0; k<m_multi_poc_count; k++) if(r==m_multi_poc_rows[k]) { is_mpoc=true; break; }

         if(is_mpoc) { 
            box_col=InpPocColor; text_alpha=255; border_alpha=255; 
         }

         

         // Calcolo Posizione Orizzontale Esatta al pixel

         int tpo_x = 0;

         if (InpDisplayMode == MODE_COLLAPSED || InpDisplayMode == MODE_BLOCKS) {

             tpo_x = 6 + c * m_let_w;

         } else {

             // Sincronizzazione con la candela corrispondente tramite bar shift

             if (bracket_idx >= ArraySize(cached_tpo_x)) {

                 int old_size = ArraySize(cached_tpo_x);

                 ArrayResize(cached_tpo_x, bracket_idx + 50);

                 for(int fill=old_size; fill<ArraySize(cached_tpo_x); fill++) cached_tpo_x[fill] = -1;

             }

             

             if (cached_tpo_x[bracket_idx] == -1) {

                 datetime tpo_time = m_time1 + bracket_idx * InpTpoMinutes * 60;

                 int idx_tpo = iBarShift(Symbol(), Period(), tpo_time, false);

                 if (idx_tpo >= 0 && idx_start >= idx_tpo) {

                     cached_tpo_x[bracket_idx] = (idx_start - idx_tpo) * bar_pixels;

                 } else { 

                     cached_tpo_x[bracket_idx] = 6 + bracket_idx * m_let_w; 

                 }

             }

             tpo_x = cached_tpo_x[bracket_idx];

         }

         

         if (InpDisplayMode == MODE_BLOCKS || InpDisplayMode == MODE_BLOCKS_SPLIT) 

         {

            // --- BOOST COLOR LUMINOUSITY (Accendiamo i colori del 40% SOLO per i blocchi) ---

            int r_c = (box_col) & 0xFF;

            int g_c = (box_col >> 8) & 0xFF;

            int b_c = (box_col >> 16) & 0xFF;

            r_c = (int)MathMin(r_c * 1.40, 255.0);

            g_c = (int)MathMin(g_c * 1.40, 255.0);

            b_c = (int)MathMin(b_c * 1.40, 255.0);

            color bright_col = (color)((b_c << 16) | (g_c << 8) | r_c);

            

            // Aggiungiamo un leggero boost all'Alpha per i blocchi in Value Area

            uchar final_alpha = block_fill_alpha;

            if(final_alpha < 255 && final_alpha > 0) final_alpha = (uchar)MathMin(final_alpha * 1.3, 255.0);

            

            uint fill_color = ColorToARGB(bright_col, final_alpha); 

            

            // Assenza totale di scaling artifacts

            m_canvas.FillRectangle(tpo_x, y_top, tpo_x + m_let_w - 1, y_bot - 1, fill_color);

            

            int box_h_tpo = y_bot - y_top;

            

            if (m_let_w >= 4 && box_h_tpo >= 4) {

               if (final_alpha > 0) {

                  // BLOCCO 3D NORMALE (Value Area o visibilità > 0)

                  uchar hl_alpha = is_mpoc ? (uchar)220 : (uchar)120;

                  uint hl1 = ColorToARGB(clrWhite, hl_alpha); 

                  uint sh1 = ColorToARGB(clrBlack, 115); 

                  

                  if(m_let_w >= 6 && box_h_tpo >= 6) {

                     m_canvas.LineHorizontal(tpo_x + 1, tpo_x + m_let_w - 2, y_top, hl1);

                     m_canvas.LineVertical(tpo_x, y_top + 1, y_bot - 2, hl1);

                     m_canvas.LineHorizontal(tpo_x + 1, tpo_x + m_let_w - 2, y_bot - 1, sh1);

                     m_canvas.LineVertical(tpo_x + m_let_w - 1, y_top + 1, y_bot - 2, sh1);

                  } else {

                     m_canvas.LineHorizontal(tpo_x, tpo_x + m_let_w - 1, y_top, hl1);

                     m_canvas.LineVertical(tpo_x, y_top, y_bot - 1, hl1);

                     m_canvas.LineHorizontal(tpo_x, tpo_x + m_let_w - 1, y_bot - 1, sh1);

                     m_canvas.LineVertical(tpo_x + m_let_w - 1, y_top, y_bot - 1, sh1);

                  }

               } else {

                  // OUT OF VALUE a ZERO -> Solo un reticolo bianco/nero netto (Wireframe)

                  m_canvas.Rectangle(tpo_x, y_top, tpo_x + m_let_w - 1, y_bot - 1, ColorToARGB(chart_letter_col, 200));

               }

            }

         } 

         else 

          {

             int rc = (box_col) & 0xFF, gc = (box_col>>8) & 0xFF, bc = (box_col>>16) & 0xFF;

             rc=(int)MathMin(rc*1.20,255.0); gc=(int)MathMin(gc*1.20,255.0); bc=(int)MathMin(bc*1.20,255.0);

             color vivid_col = (color)((bc<<16)|(gc<<8)|rc);

             int cell_r = tpo_x + m_let_w - 2;

             m_canvas.FillRectangle(tpo_x, y_top, cell_r, y_bot-1, ColorToARGB(vivid_col, text_alpha));

             if(box_h >= 3) {

                if (text_alpha > 0) {

                   // 3D FULL EFFECT (In Value Area o Alpha > 0)

                   m_canvas.LineHorizontal(tpo_x, cell_r, y_top,   ColorToARGB(clrWhite, (uchar)(is_mpoc?160:100)));

                   if(box_h>=5) m_canvas.LineHorizontal(tpo_x, cell_r, y_top+1, ColorToARGB(clrWhite,(uchar)(is_mpoc?80:45)));

                   if(box_h>=9) m_canvas.LineHorizontal(tpo_x, cell_r, y_top+2, ColorToARGB(clrWhite, 18));

                   if(box_h>=4) m_canvas.LineHorizontal(tpo_x, cell_r, y_bot-1,  ColorToARGB(clrBlack, 100));

                   if(box_h>=7) m_canvas.LineHorizontal(tpo_x, cell_r, y_bot-2,  ColorToARGB(clrBlack, 40));

                   m_canvas.LineVertical(cell_r+1, y_top, y_bot-1, ColorToARGB(clrBlack, 90));

               } else {

                   // OUT OF VALUE a ZERO (Trasparente puro)

                   // Niente effetti di luce, SOLO bordino bianco/nero netto

                   m_canvas.Rectangle(tpo_x, y_top, cell_r+1, y_bot-1, ColorToARGB(chart_letter_col, 200));

                }

             }

             if(is_mpoc && box_h>=4) {

                m_canvas.LineHorizontal(tpo_x, cell_r, y_top,   ColorToARGB(InpPocColor,230));

                m_canvas.LineHorizontal(tpo_x, cell_r, y_bot-1, ColorToARGB(InpPocColor,190));

             }

             if(box_h>=6 && auto_font_size>=4) {

                int print_idx = bracket_idx % 52;

                string upper_let = "";

                if(print_idx<26) upper_let=StringFormat("%c",(uchar)('A'+print_idx));

                else             upper_let=StringFormat("%c",(uchar)('a'+(print_idx-26)));

                int text_w=0;

                ushort char_code=StringGetCharacter(upper_let,0);

                if(char_code<256) {

                   if(cached_text_w[char_code]==-1) cached_text_w[char_code]=m_canvas.TextWidth(upper_let);

                   text_w=cached_text_w[char_code];

                } else { text_w=m_canvas.TextWidth(upper_let); }

                int text_x=tpo_x+(m_let_w-text_w)/2;

                int text_y=(y_top+(box_h-auto_font_size)/2)-1;

                m_canvas.TextOut(text_x, text_y, upper_let, ColorToARGB(chart_letter_col,255));

             }

          }

      }

      

      // ---------------------------------------------------------------

      // SINGLE PRINT EXTENSION

      // Mostra barretta SOLO se la riga e' stata toccata da 1 solo bracket TPO

      // E si trova all'INTERNO del profilo (separa distribuzioni con hits >= 2),

      // escludendo rigorosamente le code di rigetto/estremi della giornata (Tails/Excess).

      // E il prezzo post-sessione NON e' mai tornato su quel livello.

      // Appena il prezzo torna -> sparisce automaticamente.

      // ---------------------------------------------------------------

      bool is_intraday_sp = has_distributions && (r > first_multi_row && r < last_multi_row);

      bool row_post_filled = IsRowPostFilled(r);

      bool draw_sp  = InpShowSinglePrints && (m_row_hits[r] == 1) && is_intraday_sp && !row_post_filled;

      

      if(draw_sp)

      {

         // --- Calcola x_sp: bordo destro dell'ultimo blocco di questa riga ---

         int x_sp = 6 + m_let_w; // default modalitÃ  collassata (1 colonna)

         

         if(InpDisplayMode == MODE_COLLAPSED || InpDisplayMode == MODE_BLOCKS)

         {

            // In modalitÃ  collassata: parte dopo le N colonne giÃ  disegnate

            x_sp = 6 + StringLen(m_tpo_rows[r]) * m_let_w;

         }

         else

         {

            // In modalitÃ  espansa: usa la posizione del bracket piÃ¹ a destra

            int    sp_len  = StringLen(m_tpo_rows[r]);

            ushort last_ch = StringGetCharacter(m_tpo_rows[r], sp_len - 1);

            int    last_b  = (int)last_ch - 1;

            if(last_b >= 0 && last_b < ArraySize(cached_tpo_x) && cached_tpo_x[last_b] >= 0)

               x_sp = cached_tpo_x[last_b] + m_let_w;

            else

               x_sp = 6 + sp_len * m_let_w;

         }

         

         int sp_end_x = is_current_session ? MathMin(session_end_width, profile_pixel_width + 30) : session_end_width;
         if(x_sp < sp_end_x)
          {
             uchar alpha  = (uchar)MathMin(MathMax(InpSinglePrintAlpha, 0), 255);
             color sp_col = InpSinglePrintColor;
             bool do_3d_sp = (box_h >= 6); // 3D uguale per TUTTI i modi (blocchi e lettere)
             
             if(do_3d_sp)
             {
                // === SINGLE PRINT 3D VOLUMETRICO (stessa tecnica celle TPO XAUUSD) ===
                for(int y_i = y_top; y_i < y_bot; y_i++)
                {
                   double ratio = (box_h > 1) ? (double)(y_i - y_top) / (double)(box_h - 1) : 0.5;
                   color line_c;
                   if(ratio <= 0.28) {
                      double glow = 1.0 - (ratio / 0.28);
                      line_c = InterpolateColor(sp_col, clrWhite, glow * 0.50);
                   } else if(ratio <= 0.65) {
                      line_c = sp_col;
                   } else {
                      double shadow = (ratio - 0.65) / 0.35;
                      line_c = InterpolateColor(sp_col, clrBlack, shadow * 0.68);
                   }
                   m_canvas.LineHorizontal(x_sp, sp_end_x - 1, y_i, ColorToARGB(line_c, alpha));
                }
                // Glass top + bottom shadow + left/right edges
                m_canvas.LineHorizontal(x_sp + 1, sp_end_x - 1, y_top,     ColorToARGB(clrWhite, 160));
                if(box_h >= 12)
                   m_canvas.LineHorizontal(x_sp + 1, sp_end_x - 1, y_top+1, ColorToARGB(clrWhite, 50));
                m_canvas.LineHorizontal(x_sp + 1, sp_end_x - 1, y_bot - 1, ColorToARGB(clrBlack, 180));
                m_canvas.LineVertical(x_sp, y_top, y_bot - 1, ColorToARGB(clrWhite, 160));
                m_canvas.LineVertical(sp_end_x - 1, y_top, y_bot - 1, ColorToARGB(clrBlack, 180));
             }
             else
             {
                m_canvas.FillRectangle(x_sp, y_top, sp_end_x - 1, y_bot - 1, ColorToARGB(sp_col, alpha));
             }
          }
       }

    }

    // ---- LEDGE OVERLAY: cornicione sul bordo destro del profilo ----

   if(InpShowLedge && ArraySize(m_is_ledge_row) == m_row_count)

   {

      uint ledge_argb = ColorToARGB(InpLedgeColor, (uchar)MathMin(MathMax(InpLedgeAlpha,0),255));

      for(int r=0; r<m_row_count; r++)

      {

         // Scompare se il prezzo post-sessione ha rifillato questo livello

         bool ledge_post_filled = IsRowPostFilled(r);

         if(m_is_ledge_row[r]==0 || m_row_hits[r]==0 || ledge_post_filled) continue;

         int yl_bot = (int)MathRound(m_height - r       * m_vert_scale);

         int yl_top = (int)MathRound(m_height - (r + 1) * m_vert_scale);

         if(yl_top < 0) yl_top = 0;

         if(yl_bot > m_height) yl_bot = m_height;

         int x_edge = 6 + StringLen(m_tpo_rows[r]) * m_let_w;

         if(InpDisplayMode == MODE_SPLIT || InpDisplayMode == MODE_BLOCKS_SPLIT) {

            int sp_len = StringLen(m_tpo_rows[r]);

            if(sp_len > 0) {

               int last_b = (int)StringGetCharacter(m_tpo_rows[r], sp_len-1) - 1;

               if(last_b>=0 && last_b<ArraySize(cached_tpo_x) && cached_tpo_x[last_b]>=0)

                  x_edge = cached_tpo_x[last_b] + m_let_w;

            }

         }

         if(x_edge < m_width) {

            int l_x2 = (int)MathMin(x_edge+m_let_w-1, m_width-1);

            

            // Disegna una "X" geometrica marcata invece di un rettangolo pieno

            uint x_argb = ColorToARGB(InpLedgeColor, 255); // Linee solide per visibilita

            

            // Croce primaria

            m_canvas.Line(x_edge, yl_top, l_x2, yl_bot-1, x_argb);

            m_canvas.Line(x_edge, yl_bot-1, l_x2, yl_top, x_argb);

            

            // Raddoppiamo lo spessore se il box lo consente

            int box_h = (yl_bot-1) - yl_top;

            if (box_h > 3 && (l_x2 - x_edge) > 3) {

               m_canvas.Line(x_edge, yl_top+1, l_x2-1, yl_bot-1, x_argb);

               m_canvas.Line(x_edge+1, yl_bot-1, l_x2, yl_top, x_argb);

            }

         }

      }

   }

   

   // ---- FORMA DEL PROFILO: DUE ETICHETTE SOPRA IL PROFILO ----

   bool cbot_visible = InpShowProfileShape    && m_profile_shape != "?" && (m_poc_row >= 0 && m_poc_row < m_row_count && m_row_hits[m_poc_row] > 0);
   bool adv_visible  = InpShowProfileShapeAdv && m_profile_shape_adv != "" && (m_poc_row >= 0 && m_poc_row < m_row_count && m_row_hits[m_poc_row] > 0);

   

   // Calcola la Y pixel del massimo del profilo per ancorare le etichette

   // Se m_high e' fuori schermo (sopra il viewport), ChartTimePriceToXY restituisce y_hi < 0.

   // In quel caso usiamo y=4 (bordo superiore visibile) per non far sparire l'etichetta.

   int x_label = 0, y_label = 0;

   ChartTimePriceToXY(0, 0, m_time1, m_high, x_label, y_label);

   

   // Clamp: se il massimo e' oltre il bordo superiore del chart, ancora al top

   if(y_label < 2) y_label = 2;

   

   // Converte Y pixel → prezzo esatto VISIBILE per l'ancora dell'OBJ_TEXT

   datetime anchor_time  = m_time1;

   double   anchor_price = m_high;

   int      sub_w = 0;

   ChartXYToTimePrice(0, x_label, y_label, sub_w, anchor_time, anchor_price);

   // Ripristina il tempo a m_time1 (vogliamo solo il prezzo corretto, non il tempo)

   anchor_time = m_time1;

   

   // --- Etichetta 1: Classico CBOT ---

   string sh1 = m_name + "_SH";

   if(cbot_visible) {

      if(ObjectFind(0, sh1) < 0) {
         ObjectCreate(0, sh1, OBJ_TEXT, 0, anchor_time, anchor_price);
         ObjectSetInteger(0, sh1, OBJPROP_SELECTABLE, false);
         ObjectSetInteger(0, sh1, OBJPROP_HIDDEN,     true);
         ObjectSetInteger(0, sh1, OBJPROP_ANCHOR,     ANCHOR_LEFT_LOWER);
         ObjectSetInteger(0, sh1, OBJPROP_COLOR,      InpShapeColor);
         ObjectSetInteger(0, sh1, OBJPROP_FONTSIZE,   InpShapeFontSize);
         ObjectSetString(0,  sh1, OBJPROP_FONT,       InpFontName);
      }
      string cur_t1 = ObjectGetString(0, sh1, OBJPROP_TEXT);
      double cur_p1 = ObjectGetDouble(0, sh1, OBJPROP_PRICE);
      if(cur_t1 != m_profile_shape || MathAbs(cur_p1 - anchor_price) > _Point) {
         string tip1 = "CBOT Classic: ";
         if(m_profile_shape=="D") tip1 += "Normal (bell curve)";
         else if(m_profile_shape=="P") tip1 += "Buying tail (POC high)";
         else if(m_profile_shape=="b") tip1 += "Selling tail (POC low)";
         else if(m_profile_shape=="N") tip1 += "Trend / Neutral day";
         else if(m_profile_shape=="B") tip1 += "Double Distribution";
         ObjectSetString(0,  sh1, OBJPROP_TOOLTIP,  tip1);
         ObjectSetString(0,  sh1, OBJPROP_TEXT,     m_profile_shape);
         ObjectSetDouble(0,  sh1, OBJPROP_PRICE,    anchor_price);  // Prezzo clamped al viewport
         ObjectSetInteger(0, sh1, OBJPROP_TIME,     anchor_time);
      }
   } else { ObjectDelete(0, sh1); }
   
   // --- Etichetta 2: Avanzato Istituzionale ---
   string sh2 = m_name + "_SHA";
   if(adv_visible) {
      // Offset orizzontale rispetto alla prima etichetta
      int gap_px   = cbot_visible ? (InpShapeFontSize * 3) : 0;
      int x_adv_px = x_label + gap_px;
      
      datetime time_adv  = anchor_time;
      double   price_adv = anchor_price;
      ChartXYToTimePrice(0, x_adv_px, y_label, sub_w, time_adv, price_adv);
      // NON resettiamo time_adv: contiene l'offset orizzontale necessario per non sovrapporre le etichette
      
      if(ObjectFind(0, sh2) < 0) {
         ObjectCreate(0, sh2, OBJ_TEXT, 0, time_adv, price_adv);
         ObjectSetInteger(0, sh2, OBJPROP_SELECTABLE, false);
         ObjectSetInteger(0, sh2, OBJPROP_HIDDEN,     true);
         ObjectSetInteger(0, sh2, OBJPROP_ANCHOR,     ANCHOR_LEFT_LOWER);
         ObjectSetInteger(0, sh2, OBJPROP_COLOR,      InpShapeAdvColor);
         ObjectSetInteger(0, sh2, OBJPROP_FONTSIZE,   InpShapeAdvFontSize);
         ObjectSetString(0,  sh2, OBJPROP_FONT,       InpFontName);
      }
      string cur_t2 = ObjectGetString(0, sh2, OBJPROP_TEXT);
      double cur_p2 = ObjectGetDouble(0, sh2, OBJPROP_PRICE);
      datetime cur_tm2 = (datetime)ObjectGetInteger(0, sh2, OBJPROP_TIME);
      if(cur_t2 != m_profile_shape_adv || MathAbs(cur_p2 - price_adv) > _Point || cur_tm2 != time_adv) {
         string tip2 = "Advanced: ";
         if(m_profile_shape_adv=="Z") tip2 += "Z-Shape (cross-midpoint bimodal)";
         else if(m_profile_shape_adv=="M") tip2 += "M-Shape (triple distribution)";
         else if(m_profile_shape_adv=="L") tip2 += "L-Shape (extreme excess)";
         else if(m_profile_shape_adv=="I") tip2 += "I-Shape (spike / thin day)";
         ObjectSetString(0,  sh2, OBJPROP_TOOLTIP,  tip2);
         ObjectSetString(0,  sh2, OBJPROP_TEXT,     m_profile_shape_adv);
         ObjectSetDouble(0,  sh2, OBJPROP_PRICE,    price_adv);  // Prezzo clamped al viewport
         ObjectSetInteger(0, sh2, OBJPROP_TIME,     time_adv);
      }
   } else { ObjectDelete(0, sh2); }

   

   // ---- DISEGNO LINEE VAH / VAL / POC IN PRIMO PIANO ----

   // Viene richiamato in un miniloop dedicato a fine rendering

   // Cosi le linee risultano sempre sopra i blocchi e il volume (anche se opacity = 255)

   for(int r=0; r<m_row_count; r++)

   {

      int y_bot = (int)MathRound(m_height - r       * m_vert_scale);

      int y_top = (int)MathRound(m_height - (r + 1) * m_vert_scale);

      if(y_top < 0) y_top = 0;

      if(y_bot > m_height) y_bot = m_height;

      int y_center = y_top + (y_bot - y_top) / 2;

      

      // STABLE SINGLE POC: esattamente UN SOLO POC autorevole sulla riga m_poc_row principale (Pallini Magenta)
      if(r == m_poc_row && m_row_hits[r] > 0) {
         DrawCustomLine(6, session_end_width, y_center, InpPocColor, InpPocLineStyle);
      }

      // VALUE AREA: Esattamente UNA Value Area primaria (VAH e VAL) per profilo (zero duplicati)
      if(r == m_vah_row && m_row_hits[r] > 0) DrawCustomLine(6, session_end_width, y_center, InpVaHighColor, InpVaLineStyle);
      if(r == m_val_row && m_row_hits[r] > 0) DrawCustomLine(6, session_end_width, y_center, InpVaLowColor, InpVaLineStyle);

}

   



   

   // ---- NAKED POC: gestisce OBJ_TREND per sessioni storiche non revisitate ----

   DrawNakedPOCLine();

   

   // ---- INITIAL BALANCE (IB) ----
   if(InpShowIB && m_ib_low < m_ib_high && m_ib_low != DBL_MAX && m_price_per_row > 0)
   {
      int ib_y_bot = (int)MathRound(m_height - ((m_ib_low - m_low) / m_price_per_row) * m_vert_scale);
      int ib_y_top = (int)MathRound(m_height - (((m_ib_high - m_low) / m_price_per_row) + 1) * m_vert_scale);

      if(ib_y_top < 0) ib_y_top = 0;
      if(ib_y_bot >= m_height) ib_y_bot = m_height - 1;
      if(ib_y_top > ib_y_bot) { int _t = ib_y_top; ib_y_top = ib_y_bot; ib_y_bot = _t; }

      uint ib_argb = ColorToARGB(InpIbColor, 255);
      int ib_w = InpIbWidth;
      if(ib_w < 1) ib_w = 1;

      // Disegna barra verticale di spessore InpIbWidth (XAUUSD standard)
      m_canvas.FillRectangle(1, ib_y_top, 1 + ib_w, ib_y_bot, ib_argb);
      // Ticks orizzontali top & bot (T-bars di 8 pixel per marcare con chiarezza il range IB)
      m_canvas.FillRectangle(1, ib_y_top, 9, ib_y_top + 2, ib_argb);
      m_canvas.FillRectangle(1, MathMax(0, ib_y_bot - 2), 9, ib_y_bot, ib_argb);
   }

   

   m_canvas.Update(false);

}

//+------------------------------------------------------------------+

bool CMarketProfile::IsRowPostFilled(int r)
{
   if(r < 0 || r >= m_row_count || m_price_per_row <= 0) return false;
   double r_bot = m_low + r * m_price_per_row;
   double r_top = m_low + (r + 1) * m_price_per_row;
   
   double eff_h = m_post_fill_high;
   double eff_l = m_post_fill_low;
   
   if(g_curr != NULL && g_curr != GetPointer(this)) {
      if(g_curr.GetHigh() > eff_h) eff_h = g_curr.GetHigh();
      if(g_curr.GetLow() < eff_l && g_curr.GetLow() > 0.0) eff_l = g_curr.GetLow();
   }
   MqlTick live_t;
   if(SymbolInfoTick(Symbol(), live_t)) {
      if(live_t.ask > 0.0 && live_t.ask > eff_h) eff_h = live_t.ask;
      if(live_t.bid > 0.0 && live_t.bid < eff_l) eff_l = live_t.bid;
   } else {
      double live_b = SymbolInfoDouble(Symbol(), SYMBOL_BID);
      if(live_b > 0.0) {
         if(live_b > eff_h) eff_h = live_b;
         if(live_b < eff_l) eff_l = live_b;
      }
   }
   
   return (eff_h > eff_l) && (eff_h >= r_bot) && (eff_l <= r_top);
}

void CMarketProfile::CheckAlerts(double current_price)

{

   if(!IsHistorical() || m_price_per_row <= 0) return;

   double threshold = m_price_per_row; 

   

   if(InpAlertNakedPOC && m_poc_row >= 0 && m_poc_row < m_row_count && m_row_hits[m_poc_row] > 0) {
      double poc_price = m_low + (m_poc_row + 0.5) * m_price_per_row; // FIX #6: centro riga (+0.5), coerente con DrawNakedPOCLine e tooltip
      bool poc_post_filled = IsRowPostFilled(m_poc_row);
      if(!poc_post_filled && MathAbs(current_price - poc_price) <= threshold) {
         ::FireAlert("[ALERT] NAKED POC Raggiunto", poc_price);
      }
   }

   if(InpAlertSP) {
      int first_multi_row = -1;
      int last_multi_row  = -1;
      for(int ir = 0; ir < m_row_count; ir++) {
         if(m_row_hits[ir] >= 2) { first_multi_row = ir; break; }
      }
      for(int ir = m_row_count - 1; ir >= 0; ir--) {
         if(m_row_hits[ir] >= 2) { last_multi_row = ir; break; }
      }
      bool has_distributions = (first_multi_row >= 0 && last_multi_row >= 0 && first_multi_row < last_multi_row);

      for(int r=0; r<m_row_count; r++) {
         bool is_intraday_sp = has_distributions && (r > first_multi_row && r < last_multi_row);
         if(m_row_hits[r] == 1 && is_intraday_sp) { // SP intatta intraday
            // FIX #9: Centro riga (+0.5) — coerente con nPOC (Fix #6) e GetTPOCPrice/GetVPOCPrice.
            // Prima usava il bordo inferiore, creando asimmetria di ~mezza riga nel trigger alert.
            double sp_price = m_low + (r + 0.5) * m_price_per_row;
            bool sp_post_filled = IsRowPostFilled(r);
            if(!sp_post_filled && MathAbs(current_price - sp_price) <= threshold) {
               ::FireAlert("[ALERT] SINGLE PRINT Toccata", sp_price);
            }
         }
      }
   }

}



void CMarketProfile::HideObjects()

{

    string sh1 = m_name + "_SH";

    string sh2 = m_name + "_SHA";

    if(ObjectFind(0, sh1) >= 0) ObjectSetInteger(0, sh1, OBJPROP_TIMEFRAMES, OBJ_NO_PERIODS);

    if(ObjectFind(0, sh2) >= 0) ObjectSetInteger(0, sh2, OBJPROP_TIMEFRAMES, OBJ_NO_PERIODS);

    

    string npoc = m_name + "_nPOC";

    if(ObjectFind(0, npoc) >= 0) ObjectSetInteger(0, npoc, OBJPROP_TIMEFRAMES, OBJ_NO_PERIODS);

    string npoc2 = m_name + "_nPOC2";

    if(ObjectFind(0, npoc2) >= 0) ObjectDelete(0, npoc2);

    string nvpoc = m_name + "_nVPOC";

    if(ObjectFind(0, nvpoc) >= 0) ObjectDelete(0, nvpoc);

    

    ObjectSetInteger(0, m_name, OBJPROP_TIMEFRAMES, OBJ_NO_PERIODS);

}

//+------------------------------------------------------------------+  

