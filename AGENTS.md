# AGENTS.md — Specifiche per Agenti Remoti

Questo repository ospita la web app statica (GitHub Pages in `docs/`) per gli studenti di **LM Mathematical Engineering (`IN2939`)** @ UNIPD (bandi 2027/28).

Le specifiche funzionali e metodologiche complete sono descritte in [`PROGETTO_IDEA_E_SPECIFICHE.md`](PROGETTO_IDEA_E_SPECIFICHE.md).

## Obiettivo implementativo
Trasformare `docs/index.html` in una web app statica client-side (HTML + CSS + Vanilla JS, nessun backend, nessun build step obbligatorio) basata su **variabili oggettive** (senza stimare probabilità personali dal voto di laurea), articolata in 3 moduli:

1. **Esploratore & Verifica Linguistica (4 Abilità):**
   - L'utente inserisce le certificazioni linguistiche possedute (es. CLA/TAL, IELTS con R/L/W/S, TOEFL iBT/2026 con R/L/W/S, DET con min sezione, Cambridge, PTE) e le eventuali seconde lingue (`FR`, `DE`, `ES`, `PT`, `JP`, `KR`, `ZH`).
   - L'app verifica automaticamente tutte le `53` destinazioni incrociando `docs/data/requisiti_linguistici_dettaglio.json` (`gruppo_req`, `tipo_vincolo`, soglie globali e per singola area, validità, online ammesso).
   - Mostra lo stato (`SI` / `COND` / `NO`), il **gap linguistico** personale rispetto al tetto della sede (`docs/data/bandi_e_regole_unipd.json`) e la pressione storica (`R_26`, `R_27`, `subentrati_vinc`, `max_rank_1a_subentrato`, `posti_2a`, `vinc_1a_vincitori_altrove`, `non_idonei`).
   - Include analisi **What-If linguistica** (quali sedi si sbloccano migliorando il certificato).

2. **Costruttore Tier List (`localStorage`):**
   - L'utente assegna le destinazioni a fasce ordinali (`Tier 1`, `Tier 2`, `Tier 3`, `Backup`, `Non valutata`, `Esclusa`), con `Export / Import JSON` e `Reset`.

3. **Motore di Distribuzione tra i Bandi (`Ulisse <= 2`, `Ingegneria <= 2`, `Ateneo <= 2`, `KA171 <= 1`):**
   - Calcola la **Fascia di Accessibilità Relativa** (`Alta` / `Media` / `Contesa`) secondo le regole in `docs/data/bandi_e_regole_unipd.json`.
   - Propone una distribuzione che massimizza il **Tier** raggiungibile imponendo il **vincolo paracadute** (almeno una scelta in fascia `Alta` accessibilità in modalità Prudente), nel rispetto della **prevalenza Ateneo -> Scuola** e della **regola Doppia Mobilità (`Ulisse Art. 6.1`)**.

## Vincoli di progetto
- **Solo client-side in `docs/`:** deve funzionare direttamente su GitHub Pages.
- **Privacy & Rigore:** nessuna matricola, nessuna statistica `pre-219`, nessuna falsa previsione probabilistica basata sul voto di laurea.
