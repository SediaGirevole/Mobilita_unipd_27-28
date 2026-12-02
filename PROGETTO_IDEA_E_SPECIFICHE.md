# Project: Support Web App for UNIPD Mobility Applications 2027/28 (MSc Mathematical Engineering — IN2939)

> **Live application:** https://sediagirevole.github.io/Mobilita_unipd_27-28/

## 1. Goal and Paradigm Shift
This static client-side web app (HTML + CSS + Vanilla JS in `docs/`, published on **GitHub Pages** and available in **Italian and English**) helps students of the **MSc in Mathematical Engineering (`IN2939`)** at the University of Padua explore destinations and build an informed strategy for the **2027/28** mobility calls:
- **Ulisse Call** (`max 2 choices` on distinct partner institutions)
- **Erasmus+ School of Engineering** (`max 2 choices`)
- **Erasmus+ University-wide Destinations** (`max 2 choices`)
- **Erasmus+ Beyond Europe KA171** (`max 1 choice`)

### Why we do NOT estimate admission probability from GPA/degree grade
Without knowing the actual applicant pool for the current year (who will apply to each destination, their degree grades or merit coefficients `CM`, and the `Voto-Min` / `Voto-Max` parameters of the different cohorts), any numerical `P(win)` estimate derived from a personal grade would be arbitrary.

The application therefore relies exclusively on **objective, verifiable, and observed variables**:
1. **Objective eligibility by destination, curriculum, and activity:** verification of language requirements across the 4 skills (`Reading`, `Listening`, `Writing`, `Speaking`), temporal validity (`< 2 years`, `2–5 years as of 30/06/2027`, `> 5 years`), online vs in-person mode, timing of attainment (*before* vs *after application*), curriculum restrictions (*Financial Engineering* for ESILV), and activity restrictions (*Thesis only* vs *Exams*).
2. **Official UNIPD 2027/28 language score (`20 pt` + asymmetric `+10 pt bonus`):** unified CEFR scale (`A1=4, A2=8, B1=12, B2=16, C1/C2=20` for the main language; `A1=2 .. C1/C2=10` for an optional second bonus language). `gap_linguistico` is calculated against the main `20 pt` (not having a second language does not penalize), whereas students who hold one receive an asymmetric accessibility boost (`+Bonus`).
3. **Historical demand pressure (`2026/27 -> 2027/28`) and UNIPD badges:** historical applicants-to-spots ratio (`R_26`), projection on `2027/28` available spots (`R_27`), actual replacements (`subentrati_vinc`, `max_rank_1a_subentrato`), remaining spots in the 2nd call (`posti_2a`), cross-call withdrawals (`vinc_1a_vincitori_altrove`), and official UNIPD portal badges for the Ulisse Call (*Green*, *Orange*, *Red*, *New activation*).
4. **User ordinal preferences (`Tier List`):** the user ranks destinations into `Tier 1`, `Tier 2`, `Tier 3` (or `Unranked`) without having to invent arbitrary numerical weights.

> **Methodological note on the cohort indicator:** statistics on older enrollment cohorts (`pre-219`) present in the original research datasets were intentionally excluded from the public app, because students from older cohorts often have lower merit coefficients `CM` and do not represent a reliable indicator of higher competitiveness.

---

## 2. Functional Architecture

### Header, Notices & Personal Profile
- **Notices & Official 2027/28 Deadlines:** 1st call deadline (`January 14, 2027, 13:00` in Uniweb) and links to orientation events (e.g., *Mobility Fair 2026*).
- **Quick Guide, AI Notice & Official Resources:** collapsible section with usage instructions, AI-assistance disclaimer, and direct links to calls, Service4Mobility, Engineering Moodle, and office contacts.
- **Personal Profile:** **`IN2939` Curriculum** selector (*Financial Engineering* / *Mathematical Modelling for Engineering and Science*), **Planned Activity** (*Exams and/or Thesis* vs *Exams / Courses only*), and **Multi-certification** manager (multiple certificates for English and second languages `FR`, `DE`, `ES`, `PT`, `NL`, `JP`, `KR`, `ZH`, each with timing, validity `< 2` / `2–5` / `> 5 years`, and Online/Home Edition flag).

### Page 1 — `1. Explore` (Language Check, Demand Pressure & What-If)
- Table grouped by default by **Continent** (*Europe*, *North America*, *Latin America*, *Asia*, *Oceania*, *Africa*) and sorted **alphabetically**, with filters (search text, call, eligibility, accessibility, Tier) and column sorting.
- Detailed legend for all columns, `YES` / `COND` / `NO` status, `pt_20/20` score + optional `+10 pt bonus`, `26/27 → 27/28` demand pressure + UNIPD badge, full detail modal, and **Language "What-If" Analysis**.

### Page 2 — `2. Tier List` (`localStorage`)
- Clean start with all `53` destinations in `Unranked` (grouped by Continent and sorted alphabetically) and only 4 categories (`Tier 1`, `Tier 2`, `Tier 3`, `Unranked`).
- Two-column interface with **Drag & Drop** and quick buttons (`T1` / `T2` / `T3` / `×`), plus *Load IN2939 Preset*, *Export / Import JSON*, *Reset*, and an option to use `Unranked` as a safety net in *3. Applications*.

### Page 3 — `3. Applications` (Cross-Call Distribution Engine)
- **Relative Accessibility:**
  - **High:** `(R_27 <= 1.5x OR posti_2a > 0 OR (subentrati_vinc >= 2 AND R_27 <= 2.5x))` with `gap_linguistico == 0`.
  - **Medium:** `(1.5x < R_27 <= 3.5x AND gap_linguistico <= 4)` or `(R_27 <= 1.5x AND 0 < gap_linguistico <= 4)`.
  - **Contested:** `R_27 > 3.5x`, or `gap_linguistico > 4`, or `COND` status.
  - **Asymmetric `+Bonus` Boost:** holding a second bonus language (`>= 6 pt`, B1+) with `gap_linguistico == 0` upgrades the accessibility tier (`Medium → High (+Bonus)`; `Contested → Medium (+Bonus)` or `High (+Bonus)` if `>= 8 pt` and `R_27 <= 6.0x`).
- **Allocation Rules:**
  - Always fills all available choices across all 4 calls (`Ulisse <= 2` on distinct `codice_sede`, `Engineering <= 2`, `University-wide <= 2`, `KA171 <= 1`) to maximize the chance of departure.
  - **Prudent Mode** (enforces at least one `High` choice as a safety net) vs **Ambitious Mode**.
  - **Precedence `University-wide → School`:** explicitly warns not to accept `University-wide` in case of a double win with `Engineering` if `Engineering` has a higher Tier.
  - **Double Mobility (`Ulisse Art. 6.1`):** checks semester alignment (`1S` + `2S`), flagging the impossibility of moving `2S → 1S` earlier.

---

## 3. Datasets Included in the Repository
All data are located in `data/` (JSON + CSV) and `docs/data/` (JSON served to the web app), **100% anonymized**:
1. `destinations_2728.json` / `destinazioni_in2939_2728.csv`: `53` eligible destinations for `IN2939` 2027/28.
2. `requisiti_linguistici_dettaglio.json` / `.csv`: `125` normalized language rules across the 4 skills.
3. `bollini_e_lingue_punteggi.json` / `.csv`: official UNIPD portal badges (Ulisse) and `20 pt` / `10 pt bonus` languages.
4. `bandi_e_regole_unipd.json`: structured rules for the 4 calls, 2027/28 CEFR scales, and conversion tables.
