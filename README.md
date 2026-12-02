# UNIPD Mobility 2027/28 — IN2939 Explorer & Planner

> **Live Web App (GitHub Pages):** https://sediagirevole.github.io/Mobilita_unipd_27-28/

Static client-side web app (bilingual **IT / EN**) designed to support **MSc in Mathematical Engineering (`IN2939`)** students at the University of Padua in planning their **2027/28** international mobility applications (*Ulisse Call*, *Erasmus+ School of Engineering*, *Erasmus+ University-wide Destinations*, *Erasmus+ KA171*).

## Key Features
- **Notices, Deadlines & Official Links:** official `2027/28` deadlines (1st call `January 14, 2027, 13:00`), orientation events, and direct links to calls, Service4Mobility, Engineering Moodle, and office contacts.
- **Complete Personal Profile:**
  - Selection of **`IN2939` curriculum** (*Financial Engineering* vs *Mathematical Modelling for Engineering and Science*, with automatic check for the *ESILV* restriction to Financial Engineering) and planned activity (*Exams / courses only* vs *Exams and/or Thesis*).
  - **Multi-certification language profile** (English + second languages `FR`, `DE`, `ES`, `PT`, `NL`, `JP`, `KR`, `ZH`) with **timing** (*before* vs *after application*), **validity** (`< 2 years`, `2–5 years as of 30/06/2027`, `> 5 years`), and **Online / Home Edition** support.
  - **Official UNIPD 2027/28 scoring model (`20 pt` + asymmetric `+10 pt bonus`):** unified CEFR scale (`A1=4 .. C1/C2=20` and bonus `A1=2 .. C1/C2=10`); the language gap is computed against the main `20 pt` (not having a second language does not penalize), while students who hold one receive an accessibility boost (`+Bonus`). Duolingo DET is counted only on destinations that explicitly accept it.
- **1. Explore:**
  - All **53 eligible `IN2939` destinations** grouped by **Continent** and sorted **alphabetically** (with filters, column sorting, detailed legend, and a modal displaying all 125 verified language rules).
  - **Actual 2026/27 ranking data** (`R_26`, `R_27` projection on 2027/28 available spots, replacements/reassignments, remaining spots in the 2nd call, cross-call withdrawals) and **official UNIPD portal badges** for the Ulisse Call (*Green*, *Orange*, *Red*, *New activation*).
  - **Language "What-If" Analysis** to simulate which destinations unlock when improving a certificate.
- **2. Tier List (`localStorage`):**
  - Clean start with all destinations in `Unranked` (grouped by Continent and sorted alphabetically) and assignment via **Drag & Drop** or quick buttons (`T1` / `T2` / `T3`) across the 3 Tiers, with optional *IN2939 Preset*, *Export/Import JSON*, and *Reset*.
- **3. Applications (`Candidature`):**
  - Automatic distribution across the 4 calls (`Ulisse <= 2` on distinct partner institutions, `Engineering <= 2`, `University-wide <= 2`, `KA171 <= 1`), always filling all available slots to maximize the chance of departure, with **Prudent** (enforces at least one *High* accessibility safety net) vs **Ambitious** mode, **University-wide → School precedence** warning, and **Double Mobility (`Ulisse Art. 6.1`)** check.

## Repository Structure
- `docs/`: static site published on **GitHub Pages** (`index.html`, `styles.css`, `js/i18n.js`, `js/evaluator.js`, `js/planner.js`, `js/app.js` + `docs/data/*.json`).
- `data/`: structured, anonymized datasets in JSON and CSV:
  - `destinations_2728.json` / `destinazioni_in2939_2728.csv`: `53` eligible `IN2939` destinations with spots, months, restrictions, and 2026/27 historical stats.
  - `requisiti_linguistici_dettaglio.json` / `.csv`: `125` normalized language rules across the 4 skills (`Reading`, `Listening`, `Writing`, `Speaking`), validity, and online mode.
  - `bollini_e_lingue_punteggi.json` / `.csv`: official UNIPD portal badges (Ulisse) and `20 pt` / `10 pt bonus` languages for each destination.
  - `bandi_e_regole_unipd.json`: rules of the 4 calls, 2027/28 CEFR scales, conversion tables, and cross-call constraints.
- `PROGETTO_IDEA_E_SPECIFICHE.md`: functional, methodological, and algorithmic specification of the project.

## Privacy & Disclaimer
- All historical data are **aggregated and anonymized** (no student IDs or personal data; `pre-219` cohorts excluded).
- Support tool built with the assistance of AI tools: always verify requirements, deadlines, and scores on the official UNIPD documentation and on Service4Mobility.
