# Progetto: Web App di Supporto alle Candidature di Mobilità UNIPD 2027/28 (LM Mathematical Engineering — IN2939)

## 1. Obiettivo e Cambio di Paradigma
Questa applicazione web statica (ospitata su **GitHub Pages** nella cartella `docs/`) nasce per aiutare gli studenti del corso di laurea magistrale **Mathematical Engineering (`IN2939`)** dell'Università di Padova a orientarsi e costruire una strategia consapevole per i bandi di mobilità **2027/28**:
- **Bando Ulisse** (`max 2 scelte` su sedi diverse)
- **Erasmus+ Scuola di Ingegneria** (`max 2 scelte`)
- **Erasmus+ Destinazioni di Ateneo** (`max 2 scelte`)
- **Erasmus+ oltre l'Europa KA171** (`max 1 scelta`)

### Perché NON stimiamo la probabilità di ammissione dal voto di laurea
Senza conoscere il pool reale dei candidati di quest'anno (chi si candiderà su ciascuna sede, i rispettivi voti di laurea o coefficienti di merito `CM`, e i parametri `Voto-Min` / `Voto-Max` delle diverse coorti di provenienza), qualunque stima numerica di `P(vincere)` calcolata a partire dal voto personale sarebbe arbitraria.

L'applicazione lavora quindi esclusivamente su **variabili oggettive, verificabili e osservate**:
1. **Soddisfacimento dei requisiti linguistici** (idoneità certa sulle 4 abilità: `Reading`, `Listening`, `Writing`, `Speaking`, validità temporale e modalità online/in presenza).
2. **Competitività del livello linguistico posseduto** rispetto al tetto linguistico della sede (es. `20/20` con C1 vs `16/20` con B2 vs `8-10/20` senza lingua locale in Germania/Francia).
3. **Pressione storica della domanda (`2026/27 -> 2027/28`)**: rapporto idonei/posti storico (`R_26`), rapporto proiettato sui nuovi posti `2027/28` (`R_27`), subentri reali (`max_rank_1a_subentrato`), posti eventualmente rimasti vacanti in 2a chiamata (`posti_2a`), tasso di rinunce incrociate tra bandi (`vinc_1a_vincitori_altrove`) e non idonei storici (`non_idonei`).
4. **Preferenze ordinali dell'utente (`Tier List`)**: l'utente ordina le mete per interesse personale senza dover inventare pesi numerici arbitrari.

> **Nota metodologica sull'indicatore di coorte:** le statistiche sulle coorti anagrafiche precedenti (`pre-219`) presenti nei dataset di ricerca originali sono state intenzionalmente escluse dall'app pubblica, perché studenti di coorti più anziane hanno spesso coefficienti di merito `CM` inferiori e non rappresentano un indice attendibile di maggiore competitività.

---

## 2. Architettura Funzionale (3 Moduli)

### Modulo 1 — Esploratore Semplificato & Filtro Linguistico (4 Abilità)
Sostituisce la consultazione manuale di 59 schede separate su Service4Mobility in un'unica interfaccia filtrabile:
- **Input certificazioni dell'utente:**
  - Inglese: scelta del certificato posseduto (`CLA/TAL B1/B2/C1`, `IELTS Academic` con 4 sotto-punteggi, `TOEFL iBT / Home Edition / 2026` con 4 sotto-punteggi, `Duolingo DET` con min sezione, `Cambridge FCE/CAE/CPE`, `PTE Academic`).
  - Seconde lingue: livello CEFR posseduto per `FR`, `DE`, `ES`, `PT`, `JP`, `KR`, `ZH`.
- **Output per ciascuna delle `53` destinazioni eleggibili `IN2939`:**
  - Stato di idoneità: **`SI`** | **`COND`** (es. ammesso con soli corsi in inglese ma senza lingua locale, o vincoli specifici) | **`NO`** (con dettaglio esatto del requisito mancante, es. *"Mancano 0.5 pt in Writing"* oppure *"DET non accettato"*).
  - **Competitività linguistica personale:** punteggio lingua stimato (`pt_lingua`) vs massimo ottenibile in quella sede (`max_lingua_sede`) e relativo `gap_linguistico`.
  - **Scheda sintetica sede:** posti LM 27/28, mesi di borsa per posto, attività ammesse, semestri compatibili, restrizioni di facoltà, note finanziarie e link ai cataloghi.
  - **Analisi "What-If" linguistica:** confronto immediato su quante e quali destinazioni si sbloccherebbero migliorando la certificazione (es. da `CLA B2` a `IELTS 7.0` o `DET >= 130`).

### Modulo 2 — Costruttore Tier List (`localStorage`)
L'utente organizza le destinazioni in fasce ordinali salvate localmente nel browser (con `Export / Import JSON` e `Reset`):
- `Tier 1` — Massima preferenza
- `Tier 2` — Molto buone
- `Tier 3` — Buone / Alternative
- `Backup` — Paracadute
- `Non valutata` / `Esclusa`

Opzione attivabile: *"Consenti di usare anche destinazioni non ancora classificate come eventuale paracadute di sicurezza"*.

### Modulo 3 — Motore di Distribuzione delle Candidature tra i Bandi
Obiettivo: proporre all'utente una **distribuzione delle candidature** sui 4 bandi (`Ulisse <= 2`, `Ingegneria <= 2`, `Ateneo <= 2`, `KA171 <= 1`) che massimizzi il **Tier raggiungibile** rispettando:
1. Idoneità linguistica (`SI` o, se consentito dall'utente, `COND`);
2. Competitività del livello linguistico (`gap_linguistico` ridotto);
3. Pressione storica sostenibile o bilanciata;
4. **Vincolo di copertura / sicurezza ("paracadute")**: evitare di restare senza opzioni realistiche.

#### Classificazione di Accessibilità Relativa (euristica multi-criterio)
Per ogni destinazione idonea viene calcolata una fascia qualitativa trasparente:
- **Alta Accessibilità:** `R_27 <= 1.5x` **oppure** `posti_2a > 0` (posti avanzati in 2a chiamata) **oppure** ampi scorrimenti storici (`subentrati_vinc >= 2` con `R_27 <= 2.5x`), **e** `gap_linguistico == 0`.
- **Media Accessibilità:** `1.5x < R_27 <= 3.5x` con `gap_linguistico <= 4`, oppure `R_27 <= 1.5x` con `gap_linguistico == 4`.
- **Contesa / Rischiosa:** `R_27 > 3.5x`, oppure `gap_linguistico > 4` (es. lingua locale obbligatoria o bonus 10-20 pt mancante), oppure stato `COND`.

*(Nota: la fascia "Alta Accessibilità" non costituisce una garanzia matematica al 100%, ma identifica le sedi in cui storicamente l'offerta è vicina o superiore alla domanda qualificata).*

#### Regole di Selezione e Vincoli Incrociati UNIPD
- **Strategia per singolo bando (`<= 2` scelte per Ulisse, Ingegneria, Ateneo; `<= 1` KA171):**
  - **Modalità Prudente (consigliata):** seleziona come `1a scelta` il miglior `Tier` idoneo (preferendo a parità di Tier minore pressione `R_27` e minore `gap_linguistico`), e impone che almeno una delle scelte complessive (o la `2a scelta` di almeno un bando principale) abbia accessibilità **Alta** (vincolo paracadute).
  - **Modalità Ambiziosa:** massimizza il `Tier` su tutte le scelte idonee, mostrando comunque un avviso esplicito se nessuna sede selezionata ha accessibilità `Alta`.
- **Vincolo di Prevalenza `Ateneo -> Scuola`:**
  - Per regolamento UNIPD, se uno studente vince sia `Erasmus+ Ateneo` sia `Erasmus+ Ingegneria` e le accetta entrambe, prevale d'ufficio **Ateneo**.
  - Il motore non abbina in `Ateneo` una meta di `Tier` inferiore rispetto alle mete proposte in `Ingegneria` (oppure avvisa esplicitamente di non accettare `Ateneo` in caso di doppia vittoria).
- **Vincolo Doppia Mobilità (`Ulisse Art. 6.1`):**
  - Il posticipo dal 1° al 2° semestre è ammesso (se compatibile con la scheda), mentre l'anticipo dal 2° al 1° semestre è **vietato**.
  - Se l'utente attiva l'opzione Doppia Mobilità, il motore verifica `semestri_compatibili` (`1S` / `2S`) evitando incastri impossibili.

---

## 3. Dataset Inclusi nel Repository
Tutti i dati si trovano in `data/` e `docs/data/` (formato JSON e CSV, **100% anonimizzati**, zero matricole):
1. `destinations_2728.json` (`53` destinazioni eleggibili per `IN2939` 2027/28): anagrafica, bando, posti LM, mesi borsa, attività, semestri, note, link e statistiche storiche 2026/27 (`R_26`, `R_27`, subentri, `posti_2a`, rinunce incrociate, `non_idonei`).
2. `requisiti_linguistici_dettaglio.json` (`125` regole normalizzate su `53` destinazioni): ogni certificato accettato, logica `AND`/`OR`/`CONDIZIONATO_CORSI`, punteggio globale e soglie sulle 4 aree (`min_reading`, `min_listening`, `min_writing`, `min_speaking`), validità e restrizioni online.
3. `bandi_e_regole_unipd.json`: regole strutturate dei 4 bandi UNIPD (limiti scelte, punteggi CEFR, bonus seconda lingua, prevalenza Ateneo/Scuola, `Art. 6.1`, tabelle di conversione `CEFR -> test`).
