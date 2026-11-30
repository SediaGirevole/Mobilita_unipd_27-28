# AGENTS.md — Specifiche per Agenti Remoti

Questo repository ospita la web app statica (GitHub Pages in `docs/`) per gli studenti del 1° anno LM `Mathematical Engineering (IN2939)` @ UNIPD (bandi 2027/28).

## Obiettivo implementativo
Trasformare `docs/index.html` in un simulatore/ottimizzatore client-side (HTML + CSS + Vanilla JS, zero build step obbligatorio, zero backend) che calcoli in tempo reale idoneità, punteggi, probabilità indicative di selezione e portafogli ottimi a partire da 3 input utente:

1. **Voto di laurea triennale** (`66..110` + flag `lode`):
   - Assunzione base: studente al 1° anno LM senza `CM` (Profilo 3), quindi il punteggio di merito su `30` dipende dal voto triennale.
   - Supportare opzionalmente `Voto-Min` e `Voto-Max` (default configurabili) per la normalizzazione dei bandi Ateneo/Ulisse: `(Voto - Voto_Min) / (Voto_Max - Voto_Min) * 30`.
   - Propagare il merito effettivo su `30` nel punteggio totale (`pt_tot = merito_su_30 + pt_lingua`) e nella stima di probabilità `p_win`.

2. **Certificazioni linguistiche**:
   - L'utente inserisce le certificazioni possedute con eventuale punteggio globale e per singola abilità (`Reading`, `Listening`, `Writing`, `Speaking`), oltre a livello CEFR per altre lingue (`FR`, `DE`, `ES`, `PT`, `JP`, `KR`, `ZH`).
   - Valutare automaticamente l'idoneità su tutte le `53` destinazioni incrociando `docs/data/requisiti_linguistici_dettaglio.json`:
     - rispettare `gruppo_req` e `tipo_vincolo` (`OBBLIGATORIO` = tutti i gruppi richiesti; `ALTERNATIVO_OR` = almeno una certificazione idonea; `CONDIZIONATO_CORSI` = segnalare vincolo);
     - verificare sia `score_overall_min` (e `score_overall_max` se presente) sia `min_reading`, `min_listening`, `min_writing`, `min_speaking`.

3. **Tier list delle destinazioni**:
   - Pre-caricare le `53` destinazioni da `docs/data/destinations_2728.json`.
   - Permettere all'utente di assegnare `Tier` (`Tier 1..4` o `Esclusa`), ordine di preferenza e punteggio di utilità `u_fit_esami` (`0..100`, oppure `-1` = non valutato), salvando lo stato in `localStorage` con `Export/Import JSON` e `Reset`.

## Vincoli di progetto
- **Solo client-side in `docs/`:** nessun server, nessuna dipendenza runtime pesante; deve funzionare direttamente via GitHub Pages.
- **Privacy:** non introdurre mai matricole, nomi di candidati o file PDF/RTF personali.
- **Chiarezza bandi UNIPD:** rispettare i limiti di scelta (`Ulisse <= 2`, `Erasmus+ Ingegneria <= 2`, `Erasmus+ Ateneo <= 2` con alert prevalenza Ateneo su Scuola, `Erasmus+ KA171 <= 1`).
