# 🌌 VOLUMATH QUANTUM 3D — GUIDA ALLA LETTURA DELLA NUVOLA DI PUNTI MATEMATICA & VOLUMETRICA

> **Documento Ufficiale di Riferimento Istituzionale**  
> *Piattaforma VoluMath v11.0 — 5D Phase-Space Quantum Engine*

---

## 1. STRUTTURA TEMPORALE: DA SINISTRA A DESTRA (00:00 ➔ 23:00)

La Nuvola di Punti si sviluppa in senso cronologico lungo l'asse orizzontale:
* **Inizio:** All'estrema **SINISTRA** a **Mezzanotte (`00:00 EST`)**.
* **Fine:** All'estrema **DESTRA** alla **Chiusura di New York / CME Settlement (`22:30 / 23:00 EST`)**.

L'intera giornata di contrattazione CME è suddivisa in **46 fette temporali (Brackets d'asta) da 30 minuti ciascuna**, indicate con le lettere sequenziali della metodologia Peter Steidlmayer / J. Peter Dalton (`A, B, C ... Z, AA, AB ... AT`).

### Mappatura delle 4 Sessioni Istituzionali sul Pavimento Spaziale (*Spatial Floor Grid*):

```
[00:00] ─────────────── [08:00] ─────────────── [14:30] ─────────────── [21:00] ─── [23:00]
  │   ASIA / PACIFIC      │   EUROPE / LONDON     │  US / NEW YORK OPEN   │ NY CLOSE / SETTLE │
  │    (Azzurro Cielo)    │   (Viola Elettrico)   │ (Ciano Fluo / Smeraldo)│      (Oro)        │
  └───────────────────────┴───────────────────────┴───────────────────────┴───────────────────┘
   ◄── INIZIO GIORNATA                                                     FINE GIORNATA ──►
```

1. **🌏 ASIA / PACIFIC (`00:00 – 07:30 EST` | Brackets A..P):**
   * *Colore Pavimento:* Azzurro cielo (`#38bdf8`)
   * *Dinamica:* Range notturno compresso, accumulazione ordinata a volumi moderati.
2. **🏛️ EUROPE / LONDON (`08:00 – 14:00 EST` | Brackets Q..Z, AA..AC):**
   * *Colore Pavimento:* Viola elettrico (`#a855f7`)
   * *Dinamica:* Espansione della volatilità, apertura di Francoforte e Londra, rottura o test dei massimi e minimi overnight.
3. **🗽 US / NEW YORK OPEN (`14:30 – 20:30 EST` | Brackets AD..AP):**
   * *Colore Pavimento:* Ciano/Smeraldo fluorescente (`#00f5c8`)
   * *Dinamica:* **Cuore della sessione globale**. Massima concentrazione di liquidità istituzionale (moltiplicatore volumetrico $2.3\times$) e forte dislocamento del Delta.
4. **🔔 NY CLOSE & CME SETTLEMENT (`21:00 – 23:00 EST` | Brackets AQ..AT):**
   * *Colore Pavimento:* Oro puro (`#ffd700`)
   * *Dinamica:* Chiusura d'asta, quadratura dei contratti e fissazione del settlement giornaliero CME.

---

## 2. I 3 ASSI CARTESIANI NELLO SPAZIO (X, Y, Z)

A differenza dei grafici bidimensionali tradizionali, l'architettura 5D di VoluMath non comprime né scarta alcuna variabile d'asta:

| Asse | Orientamento Spaziale | Variabile Rappresentata | Significato di Mercato |
| :--- | :--- | :--- | :--- |
| **Asse X** | **Orizzontale (Sinistra ➔ Destra)** | **TEMPO CRONOLOGICO (00:00 ➔ 23:00)** | Scandisce l'evoluzione temporale dell'asta nei 46 brackets di 30 minuti. |
| **Asse Y** | **Verticale (Basso ➔ Alto)** | **PREZZO DI MERCATO ($)** | Quota di contrattazione (indicata in tempo reale con i valori quotati sulla parete di fondo). |
| **Asse Z** | **Profondità (Verso l'osservatore ➔ In profondità)** | **DELTA ORDER FLOW & IMBALANCE** | **Il fattore rivoluzionario**: misura lo sbilanciamento tra aggressori in acquisto ($Ask$) e in vendita ($Bid$). |

### Come Interpretare l'Asse Z (Profondità):
* **Punto spinto IN AVANTI (verso lo schermo/utente):** Pressione aggressiva in acquisto ($Ask > Bid$, Delta Positivo). I compratori hanno colpito la lettera con ordini a mercato.
* **Punto spinto ALL'INDIETRO (verso la parete di fondo):** Pressione aggressiva in vendita ($Bid > Ask$, Delta Negativo). I venditori hanno colpito il denaro con ordini a mercato.
* **Profondità Neutra ($Z \approx 0$):** Equilibrio d'asta e perfetta liquidità bidimensionale.

---

## 3. INTERPRETAZIONE DELLE PARTICELLE / SFERE

Ciascun nodo della nuvola identifica uno specifico **livello di prezzo scambiato in un determinato bracket di 30 minuti**:

* **Diametro della Sfera (Volume Totale):**
  * *Sfere Piccole:* Bassa concentrazione di scambi (*Low Volume Nodes* / vuoti di liquidità / zone di rifiuto rapido del prezzo).
  * *Sfere Grandi e Fluorescenti:* Elevata concentrazione di contratti istituzionali (*High Volume Nodes* / zone di accumulazione o distribuzione).
* **Cromatismi del Nodo (Sbilanciamento d'Ordine):**
  * *Ciano Fluo / Verde:* Dominanza acquirenti aggressivi ($Ask > Bid$).
  * *Rosa Neon / Magenta / Rosso:* Dominanza venditori aggressivi ($Bid > Ask$).
  * *Oro Luminoso con Alone:* Nodo a volume massimo del singolo bracket di 30 minuti (*Bracket VPOC*).
* **HUD Olografico al Passaggio del Mouse (*Raycasting 3D*):**
  Passando il cursore su una sfera, un mirino 3D traccia le linee di caduta sul pavimento e attiva un tooltip olografico con:
  * Livello di prezzo esatto al centesimo (es. `$5854.25`)
  * Volume totale dei contratti eseguiti
  * Net Delta Imbalance con rapporto moltiplicatore (es. `+1,420 [3.2x]`)
  * Volumi eseguiti Bid x Ask (es. `1,250 x 2,670`)
  * Nome della sessione d'asta (es. `US / NEW YORK OPEN`)
  * Orario esatto e lettera bracket (es. `15:30 EST | [AE]`)

---

## 4. ELEMENTI GEOMETRICI E MATEMATICI NELLO SPAZIO 3D

1. **★ Fascio Laser Dorato (`3D GOLDEN POC`):**
   * Fascio vettoriale continuo che trafigge la nuvola da sinistra a destra sul livello che ha registrato il **volume assoluto più alto dell'intera giornata** (*Volume Point of Control*). È il centro di gravità istituzionale.
2. **Piani Orizzontali Semitrasparenti (`3D VAH` e `3D VAL`):**
   * Piani delimitati al 70% della campana volumetrica (*Value Area* di Steidlmayer/Dalton). Il 70% degli scambi della giornata risiede tra questi due livelli.
3. **Superficie Topologica Reticolare (`KDE Manifold`):**
   * Campana matematica continua basata su stimatore di densità nucleare (*Kernel Density Estimation*). Le creste identificano le aree di solido consenso volumetrico, le valli indicano i vuoti di liquidità dove il prezzo scivola rapidamente.
4. **Traiettoria Streamline ad Anelli Dorati:**
   * Linea dinamica continua che connette il prezzo medio ponderato per volume ($VWAP$ locale) di ogni mezz'ora, evidenziando la rotta dell'asta.

---

## 5. CONTROLLO VISTE & PROIEZIONI CON UN CLICK

Tramite i pulsanti nella barra superiore del grafico:
* **`🪐 3D ORBIT`:** Prospettiva orbitale tridimensionale navigabile a 360° (Tasto Sinistro = Ruota, Tasto Destro = Trasla/Pan, Rotella = Zoom).
* **`📐 2D FRONTE`:** Allineamento ortografico frontale perfetto (Tempo X vs Prezzo Y). Trasforma istantaneamente la nuvola in una sequenza temporale piana ad altissima leggibilità.
* **`📊 2D PROFILO`:** Rotazione di 90° laterale (Delta Depth Z vs Prezzo Y). I 46 bracket si sovrappongono mostrando il **Volume Profile composito** puro per livelli di prezzo.
* **`🛰️ TOP-DOWN`:** Vista aerea zenitale (Tempo X vs Delta Depth Z) per visualizzare l'onda sinusoidale delle pressioni istituzionali.

---

## 6. SISTEMA DI PERSONALIZZAZIONE COLORI (Pulsante `🎨 COLORI 3D`)

Il pulsante nella testata del chart consente di personalizzare l'aspetto visivo con salvataggio persistente in `localStorage`:

* **Preset Tematici 1-Click:**
  1. **Cyberpunk Neon:** Ciano fluorescente, Rosa Shocking, Oro, Dark Void.
  2. **Obsidian Matrix:** Verde terminale, Cremisi, Giallo fluorescente, Nero Grafite.
  3. **Solar Flare:** Ciano elettrico, Arancio Solare, Ambra, Bronzo caldo.
  4. **Deep Space Ice:** Celeste ghiaccio, Lavanda reale, Giallo solare, Blu notte profondo.
  5. **Titanium Chrome:** Verde menta/titanio, Rosa corallo, Champagne, Grigio ardesia.
* **Color Pickers Manuali:** Regolazione fine dei colori di Buy Dominance, Sell Dominance, 3D Golden POC, KDE Manifold e Sfondo Spaziale.

---

## 7. NUOVI POTENZIAMENTI VOLUMETRICI AD ALTA PRECISIONE

### A. Linea del Prezzo Attuale Cristallina (Fascio Laser Non Invasivo)
* **Design Iper-Limpido:** Un raggio laser orizzontale a 1.2px con micro-tratteggio cibernetico e core bianco centrale, calibrato con trasparenza elegante per **non coprire o impastare** le particelle volumetriche retrostanti.
* **Badge Olografico HUD:** Cartellino fluttuante sul margine destro dello spazio 3D con quotazione in tempo reale `LIVE ▲ $XXXX.XX`, colore reattivo alla pressione istantanea del tick (Ciano per acquisti, Magenta per vendite).

### B. Faro Pulsante "Live Price Beacon" & Bracket Attivo
* **Colonna LED Verticale (Pillar Beam):** Un fascio luminoso a colonna che attraversa dal pavimento al soffitto l'ultimo bracket di scambio a destra (Bracket 45: 22:30–23:00).
* **Anello Base:** Ellisse al neon sul suolo 3D con etichetta `▲ ACTIVE BRACKET`.
* **Anelli Sonar Radar (Onde ad Impulso):** 3 anelli concentrici che pulsano ed espandono continuamente a 60 FPS attorno alla quota del prezzo live, evidenziando immediatamente dove batte il mercato senza dover cercare visivamente.

### C. Filtro Dimensioni Nodi / "Whale Radar" Slider (`🐳 WHALE`)
* **Slider da 0 a 3500+ Contratti:** Consente di filtrare istantaneamente le transazioni retail di basso volume ("il rumore di fondo").
* **Scintillio Istituzionale:** All'aumentare della soglia, nello spazio tridimensionale restano sospesi esclusivamente i grandi cluster istituzionali ("Whales"), rendendo le zone di accumulo e assorbimento delle balene visibili all'istante come diamanti al neon.

### D. Modalità "Split / Unsplit" con Animazione 3D Fluida (`🔀 SPLIT`)
* **Transizione Slerp 3D a 60 FPS:** Un solo click per comprimere morbidamente tutte le 46 mezze-ore orizzontali in una campana d'asta unica composita ($X \to 0$), oppure riespandere la sessione lungo la linea temporale (00:00–23:00).
* In modalità **Unsplit (Composito)**, l'asse trasversale Z diventa un barometro puro di Delta Netto: vedi istantaneamente su ciascun prezzo chi ha vinto lo scontro della giornata (compratori proiettati in avanti, venditori arretrati).

---

## 8. ALLINEAMENTO PERFETTO 3D CHART ⟷ ORDER FLOW FOOTPRINT DELTA

### A. Cammino Sincrono in Tempo Reale della Linea del Prezzo
* **Unico Cuore Dati Sincronizzato:** La quota del prezzo live tracciata dal fascio laser e dal faro Beacon sul Chart 3D e il cartellino di prezzo attivo (`● LTP`) sull'**Order Flow Footprint Delta** camminano **in perfetto sincronismo al centesimo/tick**.
* Ad ogni tick (sia da feed Rithmic Bulenox sia da micro-pulse istituzionale), il prezzo viene aggiornato simultaneamente sul chart e sulla ladder del Footprint, registrando i contratti eseguiti e mantenendo la riga della ladder centrata e allineata con il laser 3D.

### B. Coincidenza Assoluta del Golden POC
* **Identicità Matematica al 100%:** Il fascio laser dorato che trafigge lo spazio 3D (`★ 3D GOLDEN POC $XXXX.XX`) e la riga dorata evidenziata sull'Order Flow Footprint Delta (`★ GOLDEN POC`) risiedono **esattamente sullo stesso identico livello di prezzo**.
* Il livello a massimo volume composito della sessione viene condiviso e vincolato tra i due motori, azzerando qualsiasi delta di divergenza (`0.00 pts CONFLUENTE ★` nel cockpit di convergenza).

---

*VoluMath Institutional Platform — Creato per il Trading Volumetrico e Matematico Avanzato.*


