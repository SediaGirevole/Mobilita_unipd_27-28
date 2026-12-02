# Mobilità UNIPD 2027/28 — IN2939 Explorer & Planner

> **Web App online (GitHub Pages):** https://sediagirevole.github.io/Mobilita_unipd_27-28/

Web app statica client-side (bilingue **IT / EN**) progettata per supportare gli studenti di **LM Mathematical Engineering (`IN2939`)** dell'Università di Padova nella scelta delle candidature di mobilità internazionale **2027/28** (*Bando Ulisse*, *Erasmus+ Scuola di Ingegneria*, *Erasmus+ Destinazioni di Ateneo*, *Erasmus+ KA171*).

## Caratteristiche principali
- **Avvisi, Scadenze & Link Ufficiali:** scadenze ufficiali `2027/28` (1ª chiamata `14 gennaio 2027, ore 13:00`), eventi di orientamento e collegamenti diretti a bandi, Service4Mobility, Moodle Ingegneria e contatti degli uffici.
- **Profilo Personale Completo:**
  - Selezione del curriculum **`IN2939`** (*Financial Engineering* vs *Mathematical Modelling for Engineering and Science*, con controllo automatico sulla riserva di *ESILV* a Financial Engineering) e dell'attività prevista (*Solo esami/corsi* vs *Esami e/o Tesi*).
  - **Multi-certificazioni linguistiche** (Inglese + seconde lingue `FR`, `DE`, `ES`, `PT`, `NL`, `JP`, `KR`, `ZH`) con gestione della **tempistica** (*prima* vs *dopo la candidatura*), **validità** (`< 2 anni`, `2–5 anni al 30/06/2027`, `> 5 anni`) e **modalità Online / Home Edition**.
  - **Modello ufficiale UNIPD 2027/28 (`20 pt` + `+10 pt bonus` asimmetrico):** scala CEFR unificata (`A1=4 .. C1/C2=20` e bonus `A1=2 .. C1/C2=10`); il gap è calcolato sui `20 pt` principali (non avere la seconda lingua non penalizza), mentre chi possiede il bonus riceve un incremento sulla fascia di accessibilità (`+Bonus`). Duolingo DET è conteggiato solo sulle sedi che lo accettano esplicitamente.
- **1. Esplora:**
  - Tutte le **53 destinazioni** eleggibili `IN2939` raggruppate per **Continente** e ordinate **alfabeticamente** (con filtri, ordinamento per colonna, legenda dettagliata e modale con tutte le 125 regole linguistiche verificate).
  - **Dati reali delle graduatorie 2026/27** (`R_26`, proiezione `R_27` sui nuovi posti 27/28, subentri, posti residui in 2ª chiamata, rinunce incrociate) e **bollini ufficiali del portale UNIPD** per il Bando Ulisse (*Verde*, *Arancio*, *Rosso*, *Nuova attivazione*).
  - **Analisi "What-If" linguistica** per simulare quali sedi si sbloccano migliorando il certificato.
- **2. Tier List (`localStorage`):**
  - Avvio pulito con tutte le sedi in `Non valutata` (divise per Continente e ordine alfabetico) e assegnazione tramite **Drag & Drop** o pulsanti rapidi (`T1` / `T2` / `T3`) nei 3 Tier, con *Preset IN2939* opzionale, *Export/Import JSON* e *Reset*.
- **3. Candidature:**
  - Distribuzione automatica sui 4 bandi (`Ulisse <= 2` su sedi diverse, `Ingegneria <= 2`, `Ateneo <= 2`, `KA171 <= 1`) riempiendo sempre tutte le scelte disponibili per massimizzare la probabilità di partenza, con modalità **Prudente** (vincolo paracadute *Alta* accessibilità) vs **Ambiziosa**, avviso di **prevalenza Ateneo → Scuola** e verifica **Doppia Mobilità (`Ulisse Art. 6.1`)**.

## Struttura del repository
- `docs/`: sito statico pubblicato su **GitHub Pages** (`index.html`, `styles.css`, `js/i18n.js`, `js/evaluator.js`, `js/planner.js`, `js/app.js` + `docs/data/*.json`).
- `data/`: dataset strutturati e anonimizzati in JSON e CSV:
  - `destinations_2728.json` / `destinazioni_in2939_2728.csv`: `53` destinazioni eleggibili `IN2939` con posti, mesi, restrizioni e statistiche storiche 2026/27.
  - `requisiti_linguistici_dettaglio.json` / `.csv`: `125` regole linguistiche normalizzate sulle 4 abilità (`Reading`, `Listening`, `Writing`, `Speaking`), validità e modalità online.
  - `bollini_e_lingue_punteggi.json` / `.csv`: bollini ufficiali del portale UNIPD (Ulisse) e lingue `20 pt` / `10 pt bonus` per ciascuna sede.
  - `bandi_e_regole_unipd.json`: regole dei 4 bandi, scale CEFR 2027/28, tabelle di conversione e vincoli incrociati.
- `PROGETTO_IDEA_E_SPECIFICHE.md`: specifica funzionale, metodologica e algoritmica del progetto.

## Privacy e Disclaimer
- Tutti i dati storici sono **aggregati e anonimizzati** (nessuna matricola o dato personale; escluse coorti `pre-219`).
- Strumento di supporto realizzato con l'assistenza di strumenti di intelligenza artificiale: verificare sempre requisiti, scadenze e punteggi sulla documentazione ufficiale UNIPD e su Service4Mobility.
