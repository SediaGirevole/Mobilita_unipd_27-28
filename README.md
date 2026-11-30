# Mobilita UNIPD 2027/28 — IN2939 Optimizer

Web app statica (GitHub Pages) per aiutare gli studenti del 1° anno di **LM Mathematical Engineering (`IN2939`)** dell'Università di Padova a valutare l'idoneità e ottimizzare la scelta delle destinazioni di mobilità internazionale (**2027/28**) tra:
- **Bando Ulisse** (`max 2 scelte`)
- **Erasmus+ Scuola di Ingegneria** (`max 2 scelte`)
- **Erasmus+ Destinazioni di Ateneo** (`max 2 scelte`, con regola di prevalenza Ateneo su Scuola)
- **Erasmus+ oltre l'Europa KA171** (`max 1 scelta`)

## Input utente previsti
1. **Voto di laurea triennale** (`66..110` + `Lode`, assumendo iscrizione al 1° anno LM senza coefficiente di merito `CM` attivo).
2. **Certificazioni linguistiche possedute** (Inglese: CLA/TAL, IELTS Academic con punteggi per banda, TOEFL iBT/2026, Duolingo DET, Cambridge, PTE; eventuali seconde lingue: FR, DE, ES, PT, JP, KR, ZH).
3. **Tier list personalizzata delle destinazioni** (ordine di preferenza, tier ed eventuale peso `u_fit_esami` / esclusione).

## Struttura del repository
- `docs/`: sito statico pubblicabile su **GitHub Pages** (`docs/index.html` + `docs/data/*.json`).
- `data/`: dataset anonimizzati in formato JSON e CSV:
  - `destinations_2728.json` / `destinazioni_in2939_2728.csv`: `53` destinazioni (`21` target valutati + `32` accordi aggiuntivi del catalogo `IN2939`), con posti LM 27/28, mesi borsa, storico graduatorie 2026/27 (`R_26`, `R_27`, subentri, coorti aggregate senza dati personali).
  - `requisiti_linguistici_dettaglio.json` / `.csv`: `125` righe strutturate con ogni certificazione accettata, punteggio minimo globale e minimi sulle 4 aree (`Reading`, `Listening`, `Writing`, `Speaking`), più `10` regole di equivalenza CEFR UNIPD.
- `AGENTS.md`: specifiche tecniche per gli agenti remoti (architettura, regole di calcolo e roadmap).

## Privacy e Disclaimer
- Tutti i dati storici sono **aggregati e anonimizzati** (nessuna matricola o dato personale).
- Le probabilità stimate hanno valore puramente indicativo basato sulle graduatorie 2026/27 e non costituiscono garanzia sull'esito ufficiale dei bandi 2027/28.
