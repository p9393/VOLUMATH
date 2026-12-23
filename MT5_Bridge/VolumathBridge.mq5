//+------------------------------------------------------------------+
//|                                               VolumathBridge.mq5 |
//|                     VOLUMATH UNIVERSAL INSTITUTIONAL DATA BRIDGE |
//|                                  Copyright 2026, VoluMath v9.0   |
//+------------------------------------------------------------------+
#property copyright "VoluMath Institutional"
#property link      "https://volumath.io"
#property version   "9.00"
#property description "Streams Real Level 2 Market Depth and Aggressive Trades to VoluMath Terminal"

int socket_handle = INVALID_HANDLE;
input string BridgeHost = "127.0.0.1";
input int BridgePort = 8081;
input bool EnableLevel2Depth = true; // Stream Order Book Level 2 (DOM)

struct TrackedSymbol {
   string symbol;
   long last_msc;
   bool book_active;
};
TrackedSymbol symbols[];

//+------------------------------------------------------------------+
//| Funzione di connessione sicura al Bridge TCP                     |
//+------------------------------------------------------------------+
bool ConnectToBridge() {
   if(socket_handle != INVALID_HANDLE) {
      SocketClose(socket_handle);
      socket_handle = INVALID_HANDLE;
   }
   
   socket_handle = SocketCreate();
   if(socket_handle == INVALID_HANDLE) return false;
   
   if(SocketConnect(socket_handle, BridgeHost, BridgePort, 1000)) {
      Print(">>> VOLUMATH BRIDGE CONNESSO CON SUCCESSO (Porta ", BridgePort, ")");
      return true;
   }
   return false;
}

int OnInit() {
   ConnectToBridge();
   EventSetMillisecondTimer(50); // 20 FPS high-speed institutional poll
   
   // Iscrivi al Level 2 DOM per il simbolo corrente se supportato dal broker
   if(EnableLevel2Depth) {
      MarketBookAdd(_Symbol);
   }
   return(INIT_SUCCEEDED);
}

void OnDeinit(const int reason) {
   EventKillTimer();
   if(EnableLevel2Depth) {
      MarketBookRelease(_Symbol);
   }
   if(socket_handle != INVALID_HANDLE) {
      SocketClose(socket_handle);
      socket_handle = INVALID_HANDLE;
   }
}

int GetSymbolIndex(string sym) {
   int size = ArraySize(symbols);
   for(int i=0; i<size; i++) if(symbols[i].symbol == sym) return i;
   ArrayResize(symbols, size+1);
   symbols[size].symbol = sym;
   symbols[size].last_msc = 0;
   symbols[size].book_active = false;
   if(EnableLevel2Depth) {
      MarketBookAdd(sym);
      symbols[size].book_active = true;
   }
   return size;
}

//+------------------------------------------------------------------+
//| Invio dati sicuro via TCP Socket                                 |
//+------------------------------------------------------------------+
bool SendJsonToBridge(string json) {
   if(socket_handle == INVALID_HANDLE || !SocketIsConnected(socket_handle)) return false;
   uchar data[];
   StringToCharArray(json + "\n", data);
   int len = ArraySize(data) - 1;
   if(len <= 0) return true;
   return SocketSend(socket_handle, data, len);
}

//+------------------------------------------------------------------+
//| OnBookEvent: Ricezione Profondità di Mercato Level 2 Reale       |
//+------------------------------------------------------------------+
void OnBookEvent(const string &symbol) {
   if(!EnableLevel2Depth) return;
   if(socket_handle == INVALID_HANDLE || !SocketIsConnected(socket_handle)) return;

   MqlBookInfo book[];
   if(MarketBookGet(symbol, book)) {
      int size = ArraySize(book);
      if(size > 0) {
         string json = StringFormat("{\"type\":\"depth\", \"symbol\":\"%s\", \"count\":%d, \"levels\":[", symbol, size);
         int added = 0;
         for(int i=0; i<size && added < 20; i++) {
            string side = (book[i].type == BOOK_TYPE_BUY || book[i].type == BOOK_TYPE_BUY_MARKET) ? "bid" : "ask";
            json += StringFormat("%s{\"side\":\"%s\",\"price\":%f,\"volume\":%I64u}", 
                                 (added > 0 ? "," : ""), side, book[i].price, (long)book[i].volume);
            added++;
         }
         json += "]}";
         SendJsonToBridge(json);
      }
   }
}

//+------------------------------------------------------------------+
//| OnTimer: Tick-by-Tick con rilevamento aggressori Buyer/Seller    |
//+------------------------------------------------------------------+
bool IsMarketClosed() {
   MqlDateTime dt;
   TimeToStruct(TimeCurrent(), dt);
   if(dt.day_of_week == 0 || dt.day_of_week == 6) return true;
   if(SymbolInfoInteger(_Symbol, SYMBOL_TRADE_MODE) == SYMBOL_TRADE_MODE_DISABLED) return true;
   long calc_mode = SymbolInfoInteger(_Symbol, SYMBOL_TRADE_CALC_MODE);
   if(calc_mode == SYMBOL_CALC_MODE_EXCH_FUTURES || calc_mode == SYMBOL_CALC_MODE_EXCH_STOCKS) {
      long deals = 0;
      if(SymbolInfoInteger(_Symbol, SYMBOL_SESSION_DEALS, deals) && deals == 0) return true;
   }
   return false;
}

void OnTimer() {
   // WEEKEND / MARKET CLOSED GUARD: a mercati chiusi nessun tick spurio
   if(IsMarketClosed()) return;

   static int retry_count = 0;
   if(socket_handle == INVALID_HANDLE || !SocketIsConnected(socket_handle)) {
      retry_count++;
      if(retry_count > 40) { // Tentativo ogni 2 secondi
         Print("Riconnessione al Bridge VoluMath...");
         ConnectToBridge();
         retry_count = 0;
      }
      return;
   }
   
   long currChart = ChartFirst();
   while(currChart >= 0) {
      string sym = ChartSymbol(currChart);
      int idx = GetSymbolIndex(sym);
      MqlTick last_tick;
      if(SymbolInfoTick(sym, last_tick)) {
         if(last_tick.time_msc > symbols[idx].last_msc) {
            symbols[idx].last_msc = last_tick.time_msc;
            
            // Determina aggressività d'asta istituzionale (Flag nativo MT5)
            string side = "unknown";
            if((last_tick.flags & TICK_FLAG_BUY) != 0) {
               side = "buy";  // Aggressore ha colpito l'Ask (Buy trade)
            } else if((last_tick.flags & TICK_FLAG_SELL) != 0) {
               side = "sell"; // Aggressore ha colpito il Bid (Sell trade)
            } else {
               // Fallback tick rule
               side = (last_tick.last >= last_tick.ask) ? "buy" : (last_tick.last <= last_tick.bid) ? "sell" : "buy";
            }
            
            string json = StringFormat("{\"type\":\"tick\",\"symbol\":\"%s\",\"bid\":%f,\"ask\":%f,\"last\":%f,\"vol\":%I64u,\"side\":\"%s\",\"time\":%I64u}", 
                                       sym, last_tick.bid, last_tick.ask, last_tick.last, (long)last_tick.volume, side, last_tick.time_msc);
            
            if(!SendJsonToBridge(json)) {
               Print("Connessione persa. Reset socket...");
               SocketClose(socket_handle);
               socket_handle = INVALID_HANDLE;
               break;
            }
         }
      }
      currChart = ChartNext(currChart);
   }
}
