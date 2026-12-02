# Mobilita UNIPD 2027/28 — IN2939 Explorer & Planner

> **Web App online (GitHub Pages):** https://sediagirevole.github.io/Mobilita_unipd_27-28/

Web app statica (GitHub Pages) per aiutare gli studenti di **LM Mathematical Engineering (`IN2939`)** dell'Università di Padova a esplorare i bandi di mobilità **2027/28** (`Ulisse`, `Erasmus+ Ingegneria`, `Erasmus+ Ateneo`, `Erasmus+ KA171`), verificare l'idoneità linguistica sulle **4 abilità** e distribuire le candidature in modo coerente con le regole UNIPD e i dati storici di pressione.

Per la descrizione completa dell'idea, del modello decisionale e dell'architettura vedi [PROGETTO_IDEA_E_SPECIFICHE.md](PROGETTO_IDEA_E_SPECIFICHE.md).

## Struttura del repository
- `PROGETTO_IDEA_E_SPECIFICHE.md`: documento di specifica funzionale, metodologica e algoritmica.
- `AGENTS.md`: linee guida sintetiche per lo sviluppo tramite Agenti Remoti.
- `docs/`: sito statico pubblicabile su **GitHub Pages** (`docs/index.html` + `docs/data/*.json`).
- `data/`: dataset anonimizzati e strutturati in JSON e CSV:
  - `destinations_2728.json` / `destinazioni_in2939_2728.csv`: `53` destinazioni eleggibili `IN2939`, con posti LM, mesi borsa, attività, restrizioni e statistiche storiche aggregate (`R_26`, `R_27`, subentri, `posti_2a`, rinunce incrociate, `non_idonei`).
  - `requisiti_linguistici_dettaglio.json` / `.csv`: `125` righe strutturate con ogni certificazione accettata e i minimi su `Reading`, `Listening`, `Writing`, `Speaking`.
  - `bandi_e_regole_unipd.json`: limiti scelte, punteggi CEFR per bando, conversioni test e vincoli incrociati (`prevalenza Ateneo -> Scuola`, `Ulisse Art. 6.1`).

## Privacy e Disclaimer
- Tutti i dati storici sono **aggregati e anonimizzati** (nessuna matricola o dato personale).
- La fascia di accessibilità relativa si basa sullo storico 2026/27 e sulla competitività linguistica: non stima il punteggio di merito dei concorrenti e non costituisce garanzia di selezione.
