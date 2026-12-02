# Progetto: Web App di Supporto alle Candidature di Mobilità UNIPD 2027/28 (LM Mathematical Engineering — IN2939)

> **Applicazione online:** https://sediagirevole.github.io/Mobilita_unipd_27-28/

## 1. Obiettivo e Cambio di Paradigma
Questa web app statica client-side (HTML + CSS + Vanilla JS in `docs/`, pubblicata su **GitHub Pages** e disponibile in **Italiano e Inglese**) aiuta gli studenti del corso di laurea magistrale **Mathematical Engineering (`IN2939`)** dell'Università di Padova a orientarsi e costruire una strategia consapevole per i bandi di mobilità **2027/28**:
- **Bando Ulisse** (`max 2 scelte` su sedi diverse)
- **Erasmus+ Scuola di Ingegneria** (`max 2 scelte`)
- **Erasmus+ Destinazioni di Ateneo** (`max 2 scelte`)
- **Erasmus+ oltre l'Europa KA171** (`max 1 scelta`)

### Perché NON stimiamo la probabilità di ammissione dal voto di laurea
Senza conoscere il pool reale dei candidati di quest'anno (chi si candiderà su ciascuna sede, i rispettivi voti di laurea o coefficienti di merito `CM`, e i parametri `Voto-Min` / `Voto-Max` delle diverse coorti di provenienza), qualunque stima numerica di `P(vincere)` calcolata a partire dal voto personale sarebbe arbitraria.

L'applicazione lavora quindi esclusivamente su **variabili oggettive, verificabili e osservate**:
1. **Idoneità oggettiva per sede, curriculum e attività:** verifica dei requisiti linguistici sulle 4 abilità (`Reading`, `Listening`, `Writing`, `Speaking`), validità temporale (`< 2 anni`, `2–5 anni al 30/06/2027`, `> 5 anni`), modalità online/in presenza, tempistica di conseguimento (*prima* vs *dopo la candidatura*), restrizioni di curriculum (*Financial Engineering* per ESILV) e attività (*Solo Tesi* vs *Esami*).
2. **Punteggio linguistico ufficiale UNIPD 2027/28 (`20 pt` + `+10 pt bonus` asimmetrico):** scala CEFR unificata (`A1=4, A2=8, B1=12, B2=16, C1/C2=20` per lingua principale; `A1=2 .. C1/C2=10` per eventuale seconda lingua bonus). Il `gap_linguistico` è calcolato rispetto ai `20 pt` principali (non avere la seconda lingua non penalizza), mentre chi la possiede ottiene un vantaggio asimmetrico sull'accessibilità (`+Bonus`).
3. **Pressione storica della domanda (`2026/27 -> 2027/28`) e bollini UNIPD:** rapporto idonei/posti storico (`R_26`), proiezione sui nuovi posti `2027/28` (`R_27`), subentri reali (`subentrati_vinc`, `max_rank_1a_subentrato`), posti vacanti in 2ª chiamata (`posti_2a`), rinunce incrociate (`vinc_1a_vincitori_altrove`) e bollini ufficiali del portale UNIPD per il Bando Ulisse (*Verde*, *Arancio*, *Rosso*, *Nuova attivazione*).
4. **Preferenze ordinali dell'utente (`Tier List`):** l'utente ordina le mete in `Tier 1`, `Tier 2`, `Tier 3` (o `Non valutata`) senza dover inventare pesi numerici arbitrari.

> **Nota metodologica sull'indicatore di coorte:** le statistiche sulle coorti anagrafiche precedenti (`pre-219`) presenti nei dataset di ricerca originali sono state intenzionalmente escluse dall'app pubblica, perché studenti di coorti più anziane hanno spesso coefficienti di merito `CM` inferiori e non rappresentano un indice attendibile di maggiore competitività.

---

## 2. Architettura Funzionale

### Intestazione, Avvisi & Profilo Personale
- **Avvisi & Scadenze Ufficiali 2027/28:** scadenza 1ª chiamata (`14 gennaio 2027, ore 13:00` in Uniweb) e link agli eventi informativi (es. *Mobility Fair 2026*).
- **Guida rapida, Avviso AI & Risorse Ufficiali:** sezione richiudibile con istruzioni d'uso, nota sull'assistenza AI e link diretti a bandi, Service4Mobility, Moodle Ingegneria e contatti uffici.
- **Profilo Personale:** selettore **Curriculum `IN2939`** (`Financial Engineering` / `Mathematical Modelling for Engineering and Science`), **Attività prevista** (`Esami e/o Tesi` vs `Solo esami / Corsi`) e gestione **Multi-certificazioni** (più certificati per Inglese e seconde lingue `FR`, `DE`, `ES`, `PT`, `NL`, `JP`, `KR`, `ZH`, ciascuno con tempistica, validità `< 2` / `2–5` / `> 5 anni` e flag Online/Home Edition).

### Pagina 1 — `1. Esplora` (Verifica Linguistica, Pressione & What-If)
- Tabella raggruppata di default per **Continente** (*Europa*, *Nord America*, *America Latina*, *Asia*, *Oceania*, *Africa*) e **ordine alfabetico**, con filtri (testo, bando, idoneità, accessibilità, Tier) e ordinamento per colonna.
- Legenda dettagliata di tutte le colonne, stato `SI` / `COND` / `NO`, punteggio `pt_20/20` + eventuale `+10 pt bonus`, pressione `26/27 → 27/28` + bollino UNIPD, modale di dettaglio completo e **Analisi "What-If" linguistica**.

### Pagina 2 — `2. Tier List` (`localStorage`)
- Avvio pulito con tutte le `53` destinazioni in `Non valutata` (divise per Continente e ordine alfabetico) e sole 4 categorie (`Tier 1`, `Tier 2`, `Tier 3`, `Non valutata`).
- Interfaccia a 2 colonne con **Drag & Drop** e pulsanti rapidi (`T1` / `T2` / `T3` / `×`), più *Carica Preset IN2939*, *Esporta / Importa JSON*, *Reset* e opzione per usare `Non valutata` come paracadute in *3. Candidature*.

### Pagina 3 — `3. Candidature` (Motore di Distribuzione tra i Bandi)
- **Accessibilità Relativa:**
  - **Alta:** `(R_27 <= 1.5x OR posti_2a > 0 OR (subentrati_vinc >= 2 AND R_27 <= 2.5x))` con `gap_linguistico == 0`.
  - **Media:** `(1.5x < R_27 <= 3.5x AND gap_linguistico <= 4)` oppure `(R_27 <= 1.5x AND 0 < gap_linguistico <= 4)`.
  - **Contesa:** `R_27 > 3.5x`, oppure `gap_linguistico > 4`, oppure stato `COND`.
  - **Boost asimmetrico `+Bonus`:** possedere una seconda lingua bonus (`>= 6 pt`, B1+) con `gap_linguistico == 0` fa salire la fascia (`Media → Alta (+Bonus)`; `Contesa → Media (+Bonus)` o `Alta (+Bonus)` se `>= 8 pt` e `R_27 <= 6.0x`).
- **Regole di Allocazione:**
  - Riempie sempre tutte le scelte disponibili su tutti e 4 i bandi (`Ulisse <= 2` su `codice_sede` distinti, `Ingegneria <= 2`, `Ateneo <= 2`, `KA171 <= 1`) per massimizzare la probabilità di partenza.
  - **Modalità Prudente** (impone almeno una scelta `Alta` come paracadute) vs **Modalità Ambiziosa**.
  - **Prevalenza `Ateneo → Scuola`:** avvisa esplicitamente di non accettare `Ateneo` in caso di doppia vincita con `Ingegneria` se `Ingegneria` ha Tier superiore.
  - **Doppia Mobilità (`Ulisse Art. 6.1`):** verifica l'incastro semestrale (`1S` + `2S`), segnalando l'impossibilità di anticipo `2S → 1S`.

---

## 3. Dataset Inclusi nel Repository
Tutti i dati si trovano in `data/` (JSON + CSV) e `docs/data/` (JSON serviti alla web app), **100% anonimizzati**:
1. `destinations_2728.json` / `destinazioni_in2939_2728.csv`: `53` destinazioni eleggibili per `IN2939` 2027/28.
2. `requisiti_linguistici_dettaglio.json` / `.csv`: `125` regole linguistiche normalizzate sulle 4 abilità.
3. `bollini_e_lingue_punteggi.json` / `.csv`: bollini ufficiali del portale UNIPD (Ulisse) e lingue `20 pt` / `10 pt bonus`.
4. `bandi_e_regole_unipd.json`: regole strutturate dei 4 bandi, scale CEFR 2027/28 e tabelle di conversione.
