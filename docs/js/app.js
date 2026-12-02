(function () {
  'use strict';

  const STORAGE_KEYS = {
    PROFILE: 'unipd_in2939_profile_v2',
    TIERS: 'unipd_in2939_tiers_v2',
    OPTS: 'unipd_in2939_opts_v2'
  };

  const TIER_OPTIONS = ['Tier 1', 'Tier 2', 'Tier 3', 'Non valutata'];

  const BANDO_LABELS = {
    Ulisse: 'Bando Ulisse',
    Erasmus_Ingegneria: 'Erasmus+ Ingegneria',
    Erasmus_Ateneo: 'Erasmus+ Ateneo',
    Erasmus_KA171: 'Erasmus+ KA171'
  };

  const GEO_ORDER = ['Europa', 'Nord America', 'America Latina', 'Asia', 'Oceania', 'Africa'];

  const COUNTRY_TO_GEO = {
    'Bosnia and Herzegovina': 'Europa',
    France: 'Europa',
    Francia: 'Europa',
    Germania: 'Europa',
    Germany: 'Europa',
    Irlanda: 'Europa',
    'Paesi Bassi': 'Europa',
    Poland: 'Europa',
    'Repubblica Ceca': 'Europa',
    Romania: 'Europa',
    Spagna: 'Europa',
    Svizzera: 'Europa',
    Ungheria: 'Europa',
    Canada: 'Nord America',
    USA: 'Nord America',
    Argentina: 'America Latina',
    Brazil: 'America Latina',
    Chile: 'America Latina',
    China: 'Asia',
    Giappone: 'Asia',
    Japan: 'Asia',
    Malaysia: 'Asia',
    'South Korea': 'Asia',
    Taiwan: 'Asia',
    Australia: 'Oceania',
    'New Zealand': 'Oceania',
    Morocco: 'Africa',
    'South Africa': 'Africa'
  };

  function getGeoArea(paese) {
    return COUNTRY_TO_GEO[paese] || 'Altro';
  }

  const LANG_TYPES = {
    EN: [
      { value: 'CLA_TAL', label: 'CLA / TAL UNIPD' },
      { value: 'IELTS_ACADEMIC', label: 'IELTS Academic' },
      { value: 'TOEFL_IBT', label: 'TOEFL iBT (0-120)' },
      { value: 'TOEFL_2026', label: 'TOEFL 2026 (1-6)' },
      { value: 'DET', label: 'Duolingo English Test (DET)' },
      { value: 'CAMBRIDGE', label: 'Cambridge (FCE / CAE / CPE)' },
      { value: 'PTE_ACADEMIC', label: 'PTE Academic' }
    ],
    FR: [{ value: 'CEFR_UNIPD', label: 'CEFR / CLA Francese' }],
    DE: [{ value: 'CEFR_UNIPD', label: 'CEFR / CLA Tedesco' }],
    ES: [{ value: 'CEFR_UNIPD', label: 'CEFR / CLA Spagnolo' }],
    PT: [{ value: 'CEFR_UNIPD', label: 'CEFR / CLA Portoghese' }],
    NL: [{ value: 'CEFR_UNIPD', label: 'CEFR / CLA Olandese' }],
    JP: [{ value: 'JLPT', label: 'JLPT (Giapponese)' }],
    KR: [
      { value: 'TOPIK', label: 'TOPIK (Coreano)' },
      { value: 'KLAT', label: 'KLAT (Coreano)' },
      { value: 'PROF_REPORT', label: 'Prof. Assessment Report' }
    ],
    ZH: [{ value: 'HSK', label: 'HSK (Cinese)' }]
  };

  const CERT_DEFAULTS = {
    CLA_TAL: { cefr: 'B2' },
    IELTS_ACADEMIC: { overall: 7.0, reading: 6.5, listening: 6.5, writing: 6.5, speaking: 6.5 },
    TOEFL_IBT: { overall: 95, reading: 22, listening: 22, writing: 22, speaking: 22 },
    TOEFL_2026: { overall: 4.5, reading: 4.5, listening: 4.5, writing: 4.5, speaking: 4.5 },
    DET: { overall: 125, minSection: 120 },
    CAMBRIDGE: { overall: 180, minSection: 169 },
    PTE_ACADEMIC: { overall: 65, minSection: 60 },
    CEFR_UNIPD: { cefr: 'B1' },
    JLPT: { cefr: 'N2' },
    TOPIK: { overall: 4 },
    KLAT: { overall: 4 },
    HSK: { overall: 6 },
    PROF_REPORT: { overall: 4 }
  };

  function makeCert(overrides) {
    const lang = (overrides && overrides.lang) || 'EN';
    const type = (overrides && overrides.type) || LANG_TYPES[lang][0].value;
    return {
      id: 'c_' + Math.random().toString(36).slice(2, 9),
      lang,
      type,
      timing: 'by_deadline',
      validity: 'under_2y',
      isOnlineTest: false,
      ...(CERT_DEFAULTS[type] || {}),
      ...(overrides || {})
    };
  }

  function defaultProfile() {
    return {
      curriculum: 'ALL',
      activityMode: 'ALL',
      certifications: [makeCert({ lang: 'EN', type: 'CLA_TAL', cefr: 'B2', timing: 'by_deadline', validity: 'under_2y' })]
    };
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.certifications)) {
          parsed.curriculum = parsed.curriculum || 'ALL';
          parsed.activityMode = parsed.activityMode || 'ALL';
          parsed.certifications = parsed.certifications.map(c => ({
            ...c,
            timing: c.timing === 'before_departure' ? 'before_departure' : 'by_deadline',
            validity: c.validity || (c.validUnder2Years === false ? '2_to_5y' : 'under_2y')
          }));
          return parsed;
        }
      }
    } catch (_) {}
    return defaultProfile();
  }

  function saveProfile() {
    try {
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(state.profile));
    } catch (_) {}
  }

  function loadOpts() {
    const def = {
      mode: 'prudente',
      includeCond: false,
      allowUnratedAsParachute: false,
      doubleMobility: false
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.OPTS);
      if (raw) return { ...def, ...JSON.parse(raw) };
    } catch (_) {}
    return def;
  }

  function saveOpts() {
    try {
      localStorage.setItem(STORAGE_KEYS.OPTS, JSON.stringify(state.opts));
    } catch (_) {}
  }

  function buildEmptyTiers(dests) {
    const map = {};
    dests.forEach(d => {
      map[d.portale_idx] = 'Non valutata';
    });
    return map;
  }

  function buildPresetTiers(dests) {
    const map = {};
    dests.forEach(d => {
      if (d.tier === 'TIER 1') map[d.portale_idx] = 'Tier 1';
      else if (d.tier === 'TIER 2') map[d.portale_idx] = 'Tier 2';
      else if (d.tier === 'TIER 3') map[d.portale_idx] = 'Tier 3';
      else map[d.portale_idx] = 'Non valutata';
    });
    return map;
  }

  function loadTiers(dests) {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.TIERS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          const sanitized = {};
          dests.forEach(d => {
            const val = parsed[d.portale_idx];
            sanitized[d.portale_idx] = TIER_OPTIONS.includes(val) ? val : 'Non valutata';
          });
          return sanitized;
        }
      }
    } catch (_) {}
    // Prima apertura: tutte le sedi in "Non valutata"
    return buildEmptyTiers(dests);
  }

  function saveTiers() {
    try {
      localStorage.setItem(STORAGE_KEYS.TIERS, JSON.stringify(state.tiers));
    } catch (_) {}
  }

  const state = {
    dests: [],
    reqs: [],
    bandiRegole: null,
    bolliniMap: new Map(),
    profile: loadProfile(),
    tiers: {},
    opts: loadOpts(),
    evalMap: new Map(),
    sort: { key: 'geo', dir: 'asc' },
    activeTab: 'explorer',
    draggedId: null
  };

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function recomputeEvaluations() {
    state.evalMap.clear();
    state.dests.forEach(d => {
      const bEntry = state.bolliniMap.get(d.portale_idx) || null;
      const ev = window.UnipdEvaluator.evaluateDestination(d, state.reqs, state.profile, state.bandiRegole, bEntry);
      state.evalMap.set(d.portale_idx, ev);
    });
  }

  function renderProfileSummaryPills() {
    const currEl = document.getElementById('user-curriculum');
    if (currEl) currEl.value = state.profile.curriculum || 'ALL';
    const actEl = document.getElementById('user-activity');
    if (actEl) actEl.value = state.profile.activityMode || 'ALL';

    const certs = state.profile.certifications || [];
    const pills = [];
    if (state.profile.curriculum === 'FE') {
      pills.push('<span class="summary-pill">Financial Engineering</span>');
    } else if (state.profile.curriculum === 'MMES') {
      pills.push('<span class="summary-pill">Math Modelling (MMES)</span>');
    }

    if (certs.length === 0) {
      pills.push('<span class="summary-pill">Nessuna certificazione inserita</span>');
    } else {
      certs.forEach(c => {
        let desc = '';
        if (c.type === 'CLA_TAL' || c.type === 'CEFR_UNIPD' || c.type === 'JLPT') {
          desc = `${c.lang} ${c.cefr}`;
        } else if (c.type === 'IELTS_ACADEMIC' || c.type === 'TOEFL_IBT' || c.type === 'TOEFL_2026') {
          const minS = Math.min(c.reading || 0, c.listening || 0, c.writing || 0, c.speaking || 0);
          desc = `${c.type.replace('_', ' ')} ${c.overall} (min ${minS})`;
        } else if (c.type === 'DET' || c.type === 'CAMBRIDGE' || c.type === 'PTE_ACADEMIC') {
          desc = `${c.type} ${c.overall} (min ${c.minSection})`;
        } else {
          desc = `${c.lang} ${c.type} ${c.overall || ''}`;
        }
        const timingTag = c.timing === 'before_departure' ? ' · dopo candidatura' : '';
        pills.push(`<span class="summary-pill highlight">${escapeHtml(desc + timingTag)}</span>`);
      });
    }

    document.getElementById('profile-summary-pills').innerHTML = pills.join('');
  }

  function renderCertificationsList() {
    const container = document.getElementById('cert-list');
    const certs = state.profile.certifications || [];

    if (certs.length === 0) {
      container.innerHTML = '<div style="font-size:13px;color:var(--muted);padding:10px 0;">Nessuna certificazione inserita. Clicca su "+ Aggiungi certificazione" per iniziare.</div>';
      renderProfileSummaryPills();
      return;
    }

    container.innerHTML = certs.map((c, idx) => {
      const typeOptions = LANG_TYPES[c.lang] || LANG_TYPES.EN;
      let scoresHtml = '';

      if (c.type === 'CLA_TAL' || c.type === 'CEFR_UNIPD') {
        scoresHtml = `
          <div class="field" style="max-width:160px;">
            <label>Livello CEFR</label>
            <select data-cert-field="cefr" data-cert-idx="${idx}">
              ${['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(l => `<option value="${l}" ${c.cefr === l ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </div>
        `;
      } else if (c.type === 'JLPT') {
        scoresHtml = `
          <div class="field" style="max-width:160px;">
            <label>Livello JLPT</label>
            <select data-cert-field="cefr" data-cert-idx="${idx}">
              ${['N2', 'N1'].map(l => `<option value="${l}" ${c.cefr === l ? 'selected' : ''}>JLPT ${l}</option>`).join('')}
            </select>
          </div>
        `;
      } else if (c.type === 'IELTS_ACADEMIC' || c.type === 'TOEFL_IBT' || c.type === 'TOEFL_2026') {
        const step = c.type === 'TOEFL_IBT' ? '1' : '0.5';
        scoresHtml = `
          <div class="field"><label>Overall</label><input type="number" step="${step}" value="${c.overall ?? ''}" data-cert-field="overall" data-cert-idx="${idx}"></div>
          <div class="field"><label>Reading</label><input type="number" step="${step}" value="${c.reading ?? ''}" data-cert-field="reading" data-cert-idx="${idx}"></div>
          <div class="field"><label>Listening</label><input type="number" step="${step}" value="${c.listening ?? ''}" data-cert-field="listening" data-cert-idx="${idx}"></div>
          <div class="field"><label>Writing</label><input type="number" step="${step}" value="${c.writing ?? ''}" data-cert-field="writing" data-cert-idx="${idx}"></div>
          <div class="field"><label>Speaking</label><input type="number" step="${step}" value="${c.speaking ?? ''}" data-cert-field="speaking" data-cert-idx="${idx}"></div>
        `;
      } else if (c.type === 'DET' || c.type === 'CAMBRIDGE' || c.type === 'PTE_ACADEMIC') {
        scoresHtml = `
          <div class="field"><label>Overall</label><input type="number" step="1" value="${c.overall ?? ''}" data-cert-field="overall" data-cert-idx="${idx}"></div>
          <div class="field"><label>Min sezione</label><input type="number" step="1" value="${c.minSection ?? ''}" data-cert-field="minSection" data-cert-idx="${idx}"></div>
        `;
      } else if (c.type === 'TOPIK' || c.type === 'KLAT' || c.type === 'HSK') {
        scoresHtml = `
          <div class="field" style="max-width:160px;">
            <label>Livello (numero)</label>
            <input type="number" step="1" min="1" max="6" value="${c.overall ?? 4}" data-cert-field="overall" data-cert-idx="${idx}">
          </div>
        `;
      }

      return `
        <div class="cert-row">
          <div class="cert-row-top">
            <div class="field">
              <label>Lingua</label>
              <select data-cert-field="lang" data-cert-idx="${idx}">
                <option value="EN" ${c.lang === 'EN' ? 'selected' : ''}>Inglese (EN)</option>
                <option value="FR" ${c.lang === 'FR' ? 'selected' : ''}>Francese (FR)</option>
                <option value="DE" ${c.lang === 'DE' ? 'selected' : ''}>Tedesco (DE)</option>
                <option value="ES" ${c.lang === 'ES' ? 'selected' : ''}>Spagnolo (ES)</option>
                <option value="PT" ${c.lang === 'PT' ? 'selected' : ''}>Portoghese (PT)</option>
                <option value="NL" ${c.lang === 'NL' ? 'selected' : ''}>Olandese (NL)</option>
                <option value="JP" ${c.lang === 'JP' ? 'selected' : ''}>Giapponese (JP)</option>
                <option value="KR" ${c.lang === 'KR' ? 'selected' : ''}>Coreano (KR)</option>
                <option value="ZH" ${c.lang === 'ZH' ? 'selected' : ''}>Cinese (ZH)</option>
              </select>
            </div>

            <div class="field">
              <label>Certificato</label>
              <select data-cert-field="type" data-cert-idx="${idx}">
                ${typeOptions.map(o => `<option value="${o.value}" ${c.type === o.value ? 'selected' : ''}>${o.label}</option>`).join('')}
              </select>
            </div>

            <div class="field">
              <label>Tempistica</label>
              <select data-cert-field="timing" data-cert-idx="${idx}">
                <option value="by_deadline" ${c.timing !== 'before_departure' ? 'selected' : ''}>Possiedo già la certificazione o la conseguirò prima di candidarmi</option>
                <option value="before_departure" ${c.timing === 'before_departure' ? 'selected' : ''}>La conseguirò dopo essermi candidato</option>
              </select>
            </div>

            <button type="button" class="btn btn-danger btn-sm" data-remove-cert="${idx}" title="Rimuovi certificazione">&times; Rimuovi</button>
          </div>

          <div class="cert-row-scores">
            ${scoresHtml}
          </div>

          <div class="cert-row-flags">
            <div class="field" style="min-width:240px;max-width:340px;">
              <label>Validità certificato</label>
              <select data-cert-field="validity" data-cert-idx="${idx}">
                <option value="under_2y" ${(c.validity || 'under_2y') === 'under_2y' ? 'selected' : ''}>Meno di 2 anni (valido ovunque)</option>
                <option value="2_to_5y" ${c.validity === '2_to_5y' ? 'selected' : ''}>Tra 2 e 5 anni (valido Ateneo/Ing. al 30/06/2027, no partner 2 anni)</option>
                <option value="over_5y" ${c.validity === 'over_5y' ? 'selected' : ''}>Oltre 5 anni (scaduto al 30/06/2027)</option>
              </select>
            </div>
            <label class="checkbox-label" style="margin-top:16px;">
              <input type="checkbox" data-cert-field="isOnlineTest" data-cert-idx="${idx}" ${c.isOnlineTest ? 'checked' : ''}>
              Modalità Online / Home Edition
            </label>
          </div>
        </div>
      `;
    }).join('');

    renderProfileSummaryPills();
  }

  function renderBadges() {
    let siCount = 0;
    state.evalMap.forEach(ev => {
      if (ev.stato === 'SI') siCount++;
    });
    document.getElementById('badge-si-count').textContent = `${siCount} SI`;

    const ratedCount = state.dests.filter(d => {
      const t = state.tiers[d.portale_idx] || 'Non valutata';
      return t !== 'Non valutata';
    }).length;
    document.getElementById('badge-rated-count').textContent = `${ratedCount}/${state.dests.length}`;
  }

  function statoBadgeHtml(stato) {
    if (stato === 'SI') return '<span class="badge badge-si">SI</span>';
    if (stato === 'COND') return '<span class="badge badge-cond">COND</span>';
    return '<span class="badge badge-no">NO</span>';
  }

  function accessBadgeHtml(acc, boosted) {
    const tag = boosted ? ' (+Bonus)' : '';
    if (acc === 'Alta') return `<span class="badge badge-alta">Alta${tag}</span>`;
    if (acc === 'Media') return `<span class="badge badge-media">Media${tag}</span>`;
    if (acc === 'Contesa') return `<span class="badge badge-contesa">Contesa</span>`;
    return '<span class="badge badge-bando">Non idonea</span>';
  }

  function renderExplorer() {
    let si = 0, cond = 0, no = 0, alta = 0;
    state.evalMap.forEach(ev => {
      if (ev.stato === 'SI') si++;
      else if (ev.stato === 'COND') cond++;
      else no++;
      if (ev.accessibilita === 'Alta') alta++;
    });

    document.getElementById('explorer-kpis').innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Idonee certe (SI)</div>
        <div class="kpi-value" style="color:var(--si-text);">${si}</div>
        <div class="kpi-sub">su ${state.dests.length} destinazioni IN2939</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Condizionate (COND)</div>
        <div class="kpi-value" style="color:var(--cond-text);">${cond}</div>
        <div class="kpi-sub">es. soli corsi in inglese</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Non idonee (NO)</div>
        <div class="kpi-value" style="color:var(--no-text);">${no}</div>
        <div class="kpi-sub">requisiti o ciclo LM mancanti</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Alta Accessibilità</div>
        <div class="kpi-value" style="color:var(--alta-text);">${alta}</div>
        <div class="kpi-sub">gap linguistico 0 &amp; pressione bassa</div>
      </div>
    `;

    const q = document.getElementById('filter-search').value.trim().toLowerCase();
    const fBando = document.getElementById('filter-bando').value;
    const fStato = document.getElementById('filter-stato').value;
    const fAccess = document.getElementById('filter-access').value;
    const fTier = document.getElementById('filter-tier').value;

    const filtered = state.dests.filter(d => {
      const ev = state.evalMap.get(d.portale_idx);
      const userTier = state.tiers[d.portale_idx] || 'Non valutata';

      if (fBando !== 'ALL' && d.programma_db !== fBando) return false;
      if (fStato === 'SI_COND' && ev.stato === 'NO') return false;
      if (fStato !== 'ALL' && fStato !== 'SI_COND' && ev.stato !== fStato) return false;
      if (fAccess !== 'ALL' && ev.accessibilita !== fAccess) return false;
      if (fTier !== 'ALL' && userTier !== fTier) return false;

      if (q) {
        const hay = `${d.nome} ${d.paese} ${d.codice_sede} ${d.dipartimento_fit || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const resetBtn = document.getElementById('btn-reset-sort');
    if (resetBtn) resetBtn.classList.toggle('hidden', state.sort.key === 'geo');

    document.querySelectorAll('thead th[data-sort]').forEach(th => {
      th.classList.remove('sort-asc', 'sort-desc');
      if (th.dataset.sort === state.sort.key) {
        th.classList.add(state.sort.dir === 'asc' ? 'sort-asc' : 'sort-desc');
      }
    });

    if (state.sort.key !== 'geo') {
      const statoOrder = { SI: 1, COND: 2, NO: 3 };
      const accOrder = { Alta: 1, Media: 2, Contesa: 3, 'Non idonea': 4 };

      filtered.sort((a, b) => {
        const evA = state.evalMap.get(a.portale_idx);
        const evB = state.evalMap.get(b.portale_idx);
        const tA = window.UnipdPlanner.getTierRank(state.tiers[a.portale_idx] || 'Non valutata');
        const tB = window.UnipdPlanner.getTierRank(state.tiers[b.portale_idx] || 'Non valutata');
        let cmp = 0;

        switch (state.sort.key) {
          case 'nome': cmp = a.nome.localeCompare(b.nome, 'it'); break;
          case 'bando': cmp = a.programma_db.localeCompare(b.programma_db); break;
          case 'stato': cmp = statoOrder[evA.stato] - statoOrder[evB.stato]; break;
          case 'gap': cmp = evA.gap_linguistico - evB.gap_linguistico; break;
          case 'posti': cmp = (b.posti_lm_2728 || 0) - (a.posti_lm_2728 || 0); break;
          case 'r27': cmp = (a.r_2728_proiettato ?? 99) - (b.r_2728_proiettato ?? 99); break;
          case 'access': cmp = accOrder[evA.accessibilita] - accOrder[evB.accessibilita]; break;
          case 'tier':
          default:
            cmp = tA - tB;
            if (cmp === 0) cmp = a.nome.localeCompare(b.nome, 'it');
            break;
        }
        return state.sort.dir === 'asc' ? cmp : -cmp;
      });
    }

    document.getElementById('explorer-count').textContent = `Mostrate ${filtered.length} di ${state.dests.length} sedi`;

    const bollinoBadgeHtml = bEntry => {
      if (!bEntry || !bEntry.bollino_portale || bEntry.bollino_portale === 'N/A_NO_ULISSE') return '';
      const bp = bEntry.bollino_portale;
      const desc = escapeHtml(bEntry.bollino_descrizione_portale || '');
      if (bp === 'VERDE') return `<div><span class="bollino-pill bollino-verde" title="${desc}"><span class="bollino-dot"></span>Bollino Verde</span></div>`;
      if (bp === 'ARANCIO') return `<div><span class="bollino-pill bollino-arancio" title="${desc}"><span class="bollino-dot"></span>Bollino Arancio</span></div>`;
      if (bp === 'ROSSO') return `<div><span class="bollino-pill bollino-rosso" title="${desc}"><span class="bollino-dot"></span>Bollino Rosso</span></div>`;
      if (bp === 'NUOVA_ATTIVAZIONE') return `<div><span class="bollino-pill bollino-nuova" title="${desc}"><span class="bollino-dot"></span>Nuova attivazione</span></div>`;
      return '';
    };

    const renderExplorerRow = d => {
      const ev = state.evalMap.get(d.portale_idx);
      const bEntry = state.bolliniMap.get(d.portale_idx);
      const userTier = state.tiers[d.portale_idx] || 'Non valutata';
      const r26 = d.r_domanda_1a != null ? `${d.r_domanda_1a}x` : 'Nuovo';
      const r27 = d.r_2728_proiettato != null ? `${d.r_2728_proiettato}x` : 'N/D';
      const subInfo = d.subentrati_vinc > 0 ? ` · ${d.subentrati_vinc} sub.` : '';
      const p2aInfo = d.posti_2a > 0 ? ` · ${d.posti_2a} in 2ª` : '';
      const bonusHtml = ev.bonus_lang_label
        ? `<div class="dest-meta" style="${ev.pt_10 > 0 ? 'color:var(--si-text);font-weight:700;' : ''}">+${ev.pt_10}/10 pt bonus (${escapeHtml(ev.bonus_lang_label)})</div>`
        : '';

      return `
        <tr>
          <td>
            <div class="dest-name" data-detail="${d.portale_idx}">${escapeHtml(d.nome)}</div>
            <div class="dest-meta">${escapeHtml(d.paese)} · <span class="mono">${escapeHtml(d.codice_sede)}</span> · Sem: ${escapeHtml(d.semestri_compatibili || 'N/D')}</div>
          </td>
          <td><span class="badge badge-bando">${escapeHtml(BANDO_LABELS[d.programma_db] || d.programma_db)}</span></td>
          <td>
            ${statoBadgeHtml(ev.stato)}
            <div class="reason-text">${escapeHtml(ev.motivo)}</div>
          </td>
          <td class="mono">
            <strong>${ev.pt_20}/20</strong>
            <div class="dest-meta">Gap: ${ev.gap_linguistico} pt</div>
            ${bonusHtml}
          </td>
          <td class="mono">
            <strong>${d.posti_lm_2728 ?? '-'}</strong> posti
            <div class="dest-meta">${d.mesi_per_posto_2728 ?? '-'} mesi</div>
          </td>
          <td class="mono" title="Idonei per posto nel 2026/27 (R26) vs proiezione sui posti 2027/28 (R27)">
            <span style="font-size:11px;color:var(--muted);">26/27:</span> ${r26} &rarr; <span style="font-size:11px;color:var(--muted);">27/28:</span> <strong>${r27}</strong>
            <div class="dest-meta">${escapeHtml(subInfo + p2aInfo) || 'Nessun subentro'}</div>
            ${bollinoBadgeHtml(bEntry)}
          </td>
          <td>${accessBadgeHtml(ev.accessibilita, ev.boostedByBonus)}</td>
          <td>
            <select class="tier-select" data-tier-id="${d.portale_idx}" aria-label="Tier per ${escapeHtml(d.nome)}">
              ${TIER_OPTIONS.map(t => `<option value="${t}" ${t === userTier ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </td>
        </tr>
      `;
    };

    const tbody = document.getElementById('explorer-tbody');
    if (state.sort.key === 'geo') {
      const grouped = new Map();
      GEO_ORDER.forEach(area => grouped.set(area, []));
      filtered.forEach(d => {
        const area = getGeoArea(d.paese);
        if (!grouped.has(area)) grouped.set(area, []);
        grouped.get(area).push(d);
      });

      let html = '';
      for (const [area, items] of grouped.entries()) {
        if (items.length === 0) continue;
        items.sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
        html += `<tr class="geo-table-row"><td colspan="8">${escapeHtml(area)} <span class="mono" style="margin-left:6px;color:var(--muted);">(${items.length})</span></td></tr>`;
        html += items.map(renderExplorerRow).join('');
      }
      tbody.innerHTML = html;
    } else {
      tbody.innerHTML = filtered.map(renderExplorerRow).join('');
    }

    renderWhatIf();
  }

  function renderWhatIf() {
    const results = window.UnipdEvaluator.runWhatIfAnalysis(state.dests, state.reqs, state.profile, state.bandiRegole, state.bolliniMap);
    document.getElementById('whatif-grid').innerHTML = results.map(r => {
      const unlockedText = r.unlocked.length > 0
        ? `+${r.unlocked.length} sbloccate: ${r.unlocked.slice(0, 5).map(escapeHtml).join(', ')}${r.unlocked.length > 5 ? ` (+${r.unlocked.length - 5} altre)` : ''}`
        : 'Nessuna nuova sede sbloccata rispetto al profilo attuale.';
      const gapText = r.improvedGap.length > 0
        ? `<div style="font-size:11px;color:var(--alta-text);margin-top:4px;">Riduce gap su ${r.improvedGap.length} sedi già idonee</div>`
        : '';

      return `
        <div class="whatif-card">
          <div class="whatif-title">${escapeHtml(r.label)}</div>
          <div class="whatif-stats">Totale idonee (SI): <strong class="mono">${r.totalSi}</strong> / ${state.dests.length}</div>
          <div class="whatif-unlocked">${unlockedText}</div>
          ${gapText}
        </div>
      `;
    }).join('');
  }

  function renderTierCard(d, currentTier) {
    const ev = state.evalMap.get(d.portale_idx);
    const r27 = d.r_2728_proiettato != null ? `${d.r_2728_proiettato}x` : 'N/D';
    return `
      <div class="tier-card" draggable="true" data-drag-id="${d.portale_idx}">
        <div class="tier-item-top">
          <div>
            <div class="dest-name" data-detail="${d.portale_idx}" style="font-size:13px;">${escapeHtml(d.nome)}</div>
            <div class="dest-meta">${escapeHtml(d.paese)} · ${escapeHtml(BANDO_LABELS[d.programma_db] || d.programma_db)} · R27: <span class="mono">${r27}</span></div>
          </div>
          <div style="display:flex;gap:4px;align-items:center;">
            ${statoBadgeHtml(ev.stato)}
            ${accessBadgeHtml(ev.accessibilita)}
          </div>
        </div>
        <div class="tier-item-bottom">
          <div class="dest-meta mono" style="margin:0;">Posti: ${d.posti_lm_2728 ?? '-'} · Gap: ${ev.gap_linguistico} pt</div>
          <div class="tier-quick-actions">
            <button type="button" class="tier-quick-btn ${currentTier === 'Tier 1' ? 'active-tier' : ''}" data-set-tier="Tier 1" data-id="${d.portale_idx}" title="Sposta in Tier 1">T1</button>
            <button type="button" class="tier-quick-btn ${currentTier === 'Tier 2' ? 'active-tier' : ''}" data-set-tier="Tier 2" data-id="${d.portale_idx}" title="Sposta in Tier 2">T2</button>
            <button type="button" class="tier-quick-btn ${currentTier === 'Tier 3' ? 'active-tier' : ''}" data-set-tier="Tier 3" data-id="${d.portale_idx}" title="Sposta in Tier 3">T3</button>
            ${currentTier !== 'Non valutata' ? `<button type="button" class="tier-quick-btn" data-set-tier="Non valutata" data-id="${d.portale_idx}" title="Riporta in Non valutata">&times;</button>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function renderTierList() {
    document.getElementById('opt-allow-unrated').checked = state.opts.allowUnratedAsParachute;

    const q = (document.getElementById('tier-search').value || '').trim().toLowerCase();
    const bandoFilter = document.getElementById('tier-bando-filter').value;

    const unratedAll = state.dests.filter(d => (state.tiers[d.portale_idx] || 'Non valutata') === 'Non valutata');
    const unratedFiltered = unratedAll.filter(d => {
      if (bandoFilter !== 'ALL' && d.programma_db !== bandoFilter) return false;
      if (q && !`${d.nome} ${d.paese} ${d.codice_sede}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const t1 = state.dests.filter(d => state.tiers[d.portale_idx] === 'Tier 1');
    const t2 = state.dests.filter(d => state.tiers[d.portale_idx] === 'Tier 2');
    const t3 = state.dests.filter(d => state.tiers[d.portale_idx] === 'Tier 3');

    document.getElementById('count-unrated').textContent = `${unratedFiltered.length}/${unratedAll.length}`;
    document.getElementById('count-t1').textContent = t1.length;
    document.getElementById('count-t2').textContent = t2.length;
    document.getElementById('count-t3').textContent = t3.length;

    const emptyMsg = msg => `<div style="font-size:12px;color:var(--muted);padding:12px;text-align:center;">${msg}</div>`;

    let unratedHtml = '';
    if (unratedFiltered.length > 0) {
      const grouped = new Map();
      GEO_ORDER.forEach(area => grouped.set(area, []));
      unratedFiltered.forEach(d => {
        const area = getGeoArea(d.paese);
        if (!grouped.has(area)) grouped.set(area, []);
        grouped.get(area).push(d);
      });

      for (const [area, items] of grouped.entries()) {
        if (items.length === 0) continue;
        items.sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
        unratedHtml += `
          <div class="geo-group-header">
            <span>${escapeHtml(area)}</span>
            <span class="mono">${items.length}</span>
          </div>
          ${items.map(d => renderTierCard(d, 'Non valutata')).join('')}
        `;
      }
    } else {
      unratedHtml = emptyMsg('Nessuna sede non valutata corrispondente al filtro.');
    }

    document.getElementById('list-unrated').innerHTML = unratedHtml;

    document.getElementById('list-t1').innerHTML = t1.length > 0
      ? t1.map(d => renderTierCard(d, 'Tier 1')).join('')
      : emptyMsg('Trascina qui le sedi di Tier 1 o clicca T1.');

    document.getElementById('list-t2').innerHTML = t2.length > 0
      ? t2.map(d => renderTierCard(d, 'Tier 2')).join('')
      : emptyMsg('Trascina qui le sedi di Tier 2 o clicca T2.');

    document.getElementById('list-t3').innerHTML = t3.length > 0
      ? t3.map(d => renderTierCard(d, 'Tier 3')).join('')
      : emptyMsg('Trascina qui le sedi di Tier 3 o clicca T3.');
  }

  function renderPlanner() {
    document.getElementById('planner-mode').value = state.opts.mode;
    document.getElementById('planner-include-cond').checked = state.opts.includeCond;
    document.getElementById('planner-double-mobility').checked = state.opts.doubleMobility;

    const result = window.UnipdPlanner.planDistribution(state.dests, state.evalMap, state.tiers, state.opts);

    document.getElementById('planner-alerts').innerHTML = result.alerts.map(a => {
      const cls = a.type === 'ok' ? 'alert-ok' : (a.type === 'err' ? 'alert-err' : 'alert-warn');
      return `<div class="alert ${cls}">${escapeHtml(a.text)}</div>`;
    }).join('');

    const bandiOrder = [
      { key: 'Ulisse', title: 'Bando Ulisse (Extra-UE)', max: 2 },
      { key: 'Erasmus_Ingegneria', title: 'Erasmus+ Scuola di Ingegneria', max: 2 },
      { key: 'Erasmus_Ateneo', title: 'Erasmus+ Destinazioni di Ateneo', max: 2 },
      { key: 'Erasmus_KA171', title: 'Erasmus+ oltre l\'Europa (KA171)', max: 1 }
    ];

    document.getElementById('planner-bandi-grid').innerHTML = bandiOrder.map(b => {
      const picks = result.plan[b.key] || [];
      const bRule = state.bandiRegole?.bandi?.[b.key];
      const certNote = bRule?.certificato_in_domanda || '';

      return `
        <div class="bando-card">
          <div class="bando-card-header">
            <div>
              <h3 class="bando-card-title">${escapeHtml(b.title)}</h3>
              <div class="bando-card-sub">Max ${b.max} ${b.max === 1 ? 'scelta' : 'scelte'} · ${escapeHtml(certNote)}</div>
            </div>
            <span class="badge badge-bando mono">${picks.length}/${b.max}</span>
          </div>

          ${picks.length === 0 ? '<div style="font-size:13px;color:var(--muted);padding:8px 0;">Nessuna sede idonea/compatibile selezionata per questo bando.</div>' : picks.map((p, idx) => {
            const r27 = p.dest.r_2728_proiettato != null ? `${p.dest.r_2728_proiettato}x` : 'N/D';
            return `
              <div class="choice-slot">
                <div class="choice-rank">${idx + 1}ª Scelta · ${escapeHtml(p.userTier)}</div>
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                  <div>
                    <div class="dest-name" data-detail="${p.dest.portale_idx}">${escapeHtml(p.dest.nome)}</div>
                    <div class="dest-meta">${escapeHtml(p.dest.paese)} · ${p.dest.posti_lm_2728} posti · ${p.dest.mesi_per_posto_2728} mesi · Sem: ${escapeHtml(p.dest.semestri_compatibili || 'N/D')}</div>
                  </div>
                  <div style="display:flex;gap:5px;align-items:center;">
                    ${statoBadgeHtml(p.eval.stato)}
                    ${accessBadgeHtml(p.eval.accessibilita, p.eval.boostedByBonus)}
                  </div>
                </div>
                <div class="dest-meta mono" style="margin-top:6px;">
                  Lingua: ${p.eval.pt_20}/20${p.eval.pt_10 > 0 ? ` + ${p.eval.pt_10} bonus` : ''} pt (gap ${p.eval.gap_linguistico}) · Pressione R27: ${r27}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }).join('');
  }

  function openDetailModal(portaleIdx) {
    const d = state.dests.find(x => x.portale_idx === Number(portaleIdx));
    if (!d) return;
    const ev = state.evalMap.get(d.portale_idx);

    document.getElementById('modal-title').textContent = d.nome;
    document.getElementById('modal-subtitle').textContent = `${d.paese} · ${d.codice_sede} · ${BANDO_LABELS[d.programma_db] || d.programma_db}`;

    const r26 = d.r_domanda_1a != null ? `${d.r_domanda_1a}x` : 'Nuovo';
    const r27 = d.r_2728_proiettato != null ? `${d.r_2728_proiettato}x` : 'N/D';
    const bonusBadge = ev.bonus_lang_label
      ? `<span class="badge ${ev.pt_10 > 0 ? 'badge-si' : 'badge-bando'} mono">+${ev.pt_10}/10 pt bonus (${escapeHtml(ev.bonus_lang_label)})</span>`
      : '';

    const bEntry = state.bolliniMap.get(d.portale_idx);
    const bollinoModalBadge = bEntry && bEntry.bollino_portale && bEntry.bollino_portale !== 'N/A_NO_ULISSE'
      ? `<span class="badge badge-bando" title="${escapeHtml(bEntry.bollino_descrizione_portale || '')}">Portale UNIPD: ${escapeHtml(bEntry.bollino_portale)}</span>`
      : '';

    document.getElementById('modal-body').innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        ${statoBadgeHtml(ev.stato)}
        ${accessBadgeHtml(ev.accessibilita, ev.boostedByBonus)}
        <span class="badge badge-bando">Tier: ${escapeHtml(state.tiers[d.portale_idx] || 'Non valutata')}</span>
        <span class="badge badge-bando mono">Lingua: ${ev.pt_20}/20 pt (Gap ${ev.gap_linguistico})</span>
        ${bonusBadge}
        ${bollinoModalBadge}
      </div>

      <div class="detail-grid">
        <div class="detail-box"><div class="detail-box-label">Posti LM 27/28</div><div class="detail-box-val mono">${d.posti_lm_2728 ?? '-'}</div></div>
        <div class="detail-box"><div class="detail-box-label">Mesi borsa</div><div class="detail-box-val mono">${d.mesi_per_posto_2728 ?? '-'}</div></div>
        <div class="detail-box"><div class="detail-box-label">Semestri compatibili</div><div class="detail-box-val mono">${escapeHtml(d.semestri_compatibili || 'N/D')}</div></div>
        <div class="detail-box"><div class="detail-box-label">Pressione R26 &rarr; R27</div><div class="detail-box-val mono">${r26} &rarr; ${r27}</div></div>
        <div class="detail-box"><div class="detail-box-label">Subentri (max rank)</div><div class="detail-box-val mono">${d.subentrati_vinc || 0} (${d.max_rank_1a_subentrato ?? '-'})</div></div>
        <div class="detail-box"><div class="detail-box-label">Posti 2ª chiamata / Rinunce</div><div class="detail-box-val mono">${d.posti_2a || 0} / ${d.vinc_1a_vincitori_altrove || 0}</div></div>
      </div>

      <div>
        <p class="section-label">Verifica Requisiti Linguistici (Regole Scheda)</p>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${ev.ruleResults.map(rr => {
            const r = rr.rule;
            const reqDesc = [
              `G${r.gruppo_req} · ${r.tipo_vincolo}`,
              r.lingua,
              r.tipo_certificato,
              r.livello_cefr || (r.score_overall_min != null ? `>= ${r.score_overall_min}` : ''),
              r.min_tutte_sezioni ? `min sez ${r.min_tutte_sezioni}` : '',
              r.online_ammesso === 'NO' ? 'NO online' : '',
              r.validita_max_anni ? `<= ${r.validita_max_anni} anni` : ''
            ].filter(Boolean).join(' · ');

            return `
              <div class="rule-row">
                <div>
                  <div style="font-weight:700;">${escapeHtml(reqDesc)}</div>
                  <div style="color:var(--muted);font-size:12px;">${escapeHtml(rr.check.reason)}${r.note_specifiche ? ' — ' + escapeHtml(r.note_specifiche) : ''}</div>
                </div>
                ${rr.check.ok ? '<span class="badge badge-si">OK</span>' : '<span class="badge badge-no">NO</span>'}
              </div>
            `;
          }).join('')}
        </div>
      </div>

      ${d.lingua_2728 ? `<div><p class="section-label">Testo Originale Requisiti Lingua (Portale)</p><div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(d.lingua_2728)}</div></div>` : ''}
      ${d.dipartimento_fit ? `<div><p class="section-label">Area / Dipartimento Fit</p><div>${escapeHtml(d.dipartimento_fit)}</div></div>` : ''}
      ${d.note_esami ? `<div><p class="section-label">Note Esami &amp; Strategia</p><div>${escapeHtml(d.note_esami)}</div></div>` : ''}
      ${d.attivita_2728 ? `<div><p class="section-label">Attività Ammesse</p><div style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(d.attivita_2728)}</div></div>` : ''}
      ${d.restrizioni_2728 ? `<div><p class="section-label">Restrizioni di Facoltà / Corsi</p><div style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(d.restrizioni_2728)}</div></div>` : ''}
      ${d.note_portale_2728 ? `<div><p class="section-label">Note Portale / Finanziarie</p><div style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(d.note_portale_2728)}</div></div>` : ''}
    `;

    document.getElementById('detail-modal').classList.add('open');
  }

  function renderAll() {
    recomputeEvaluations();
    renderProfileSummaryPills();
    renderBadges();
    if (state.activeTab === 'explorer') renderExplorer();
    if (state.activeTab === 'tierlist') renderTierList();
    if (state.activeTab === 'planner') renderPlanner();
  }

  function bindEvents() {
    // Tabs
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeTab = btn.dataset.tab;
        document.querySelectorAll('.nav-tab').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById('view-explorer').classList.toggle('hidden', state.activeTab !== 'explorer');
        document.getElementById('view-tierlist').classList.toggle('hidden', state.activeTab !== 'tierlist');
        document.getElementById('view-planner').classList.toggle('hidden', state.activeTab !== 'planner');
        renderAll();
      });
    });

    // Toggle disclaimer body
    document.getElementById('disclaimer-toggle').addEventListener('click', () => {
      const body = document.getElementById('disclaimer-body');
      body.classList.toggle('collapsed');
      document.getElementById('btn-toggle-disclaimer').textContent =
        body.classList.contains('collapsed') ? 'Mostra guida e link' : 'Nascondi';
    });

    // Toggle profile body
    document.getElementById('profile-toggle').addEventListener('click', () => {
      const body = document.getElementById('profile-body');
      body.classList.toggle('collapsed');
      document.getElementById('btn-toggle-profile').textContent =
        body.classList.contains('collapsed') ? 'Modifica certificati' : 'Nascondi pannello';
    });

    // Toggle legend
    document.getElementById('btn-toggle-legend').addEventListener('click', () => {
      const leg = document.getElementById('explorer-legend');
      leg.classList.toggle('hidden');
      document.getElementById('btn-toggle-legend').textContent =
        leg.classList.contains('hidden') ? 'Mostra legenda' : 'Nascondi legenda';
    });

    // Curriculum & activity selectors
    document.getElementById('user-curriculum').addEventListener('change', e => {
      state.profile.curriculum = e.target.value;
      saveProfile();
      renderAll();
    });
    document.getElementById('user-activity').addEventListener('change', e => {
      state.profile.activityMode = e.target.value;
      saveProfile();
      renderAll();
    });

    // Add certification
    document.getElementById('btn-add-cert').addEventListener('click', () => {
      state.profile.certifications.push(makeCert({ lang: 'EN', type: 'IELTS_ACADEMIC', timing: 'by_deadline', validity: 'under_2y' }));
      saveProfile();
      renderCertificationsList();
      renderAll();
    });

    // Delegated certification updates & removal
    const certList = document.getElementById('cert-list');
    certList.addEventListener('change', e => {
      const idx = e.target.dataset.certIdx;
      const field = e.target.dataset.certField;
      if (idx == null || !field) return;
      const cert = state.profile.certifications[Number(idx)];
      if (!cert) return;

      if (field === 'isOnlineTest') {
        cert[field] = e.target.checked;
      } else if (field === 'lang') {
        const newLang = e.target.value;
        const defaultType = LANG_TYPES[newLang][0].value;
        state.profile.certifications[Number(idx)] = {
          ...cert,
          lang: newLang,
          type: defaultType,
          ...(CERT_DEFAULTS[defaultType] || {})
        };
        renderCertificationsList();
      } else if (field === 'type') {
        const newType = e.target.value;
        state.profile.certifications[Number(idx)] = {
          ...cert,
          type: newType,
          ...(CERT_DEFAULTS[newType] || {})
        };
        renderCertificationsList();
      } else {
        cert[field] = e.target.value;
      }

      saveProfile();
      renderAll();
    });

    certList.addEventListener('input', e => {
      const idx = e.target.dataset.certIdx;
      const field = e.target.dataset.certField;
      if (idx == null || !field) return;
      if (e.target.type !== 'number') return;
      const cert = state.profile.certifications[Number(idx)];
      if (!cert) return;
      cert[field] = parseFloat(e.target.value) || 0;
      saveProfile();
      renderAll();
    });

    certList.addEventListener('click', e => {
      const rem = e.target.closest('[data-remove-cert]');
      if (!rem) return;
      const idx = Number(rem.dataset.removeCert);
      state.profile.certifications.splice(idx, 1);
      saveProfile();
      renderCertificationsList();
      renderAll();
    });

    // Filters Explorer
    ['filter-search', 'filter-bando', 'filter-stato', 'filter-access', 'filter-tier'].forEach(id => {
      const evType = id === 'filter-search' ? 'input' : 'change';
      document.getElementById(id).addEventListener(evType, renderExplorer);
    });

    // Table sorting
    document.querySelectorAll('thead th[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const k = th.dataset.sort;
        if (state.sort.key === k) {
          state.sort.dir = state.sort.dir === 'asc' ? 'desc' : 'asc';
        } else {
          state.sort.key = k;
          state.sort.dir = 'asc';
        }
        renderExplorer();
      });
    });

    document.getElementById('btn-reset-sort').addEventListener('click', () => {
      state.sort = { key: 'geo', dir: 'asc' };
      renderExplorer();
    });

    // Tier List filters
    document.getElementById('tier-search').addEventListener('input', renderTierList);
    document.getElementById('tier-bando-filter').addEventListener('change', renderTierList);

    // Drag & Drop for Tier List
    const tierWorkspace = document.getElementById('tier-workspace');
    tierWorkspace.addEventListener('dragstart', e => {
      const card = e.target.closest('[data-drag-id]');
      if (!card) return;
      state.draggedId = Number(card.dataset.dragId);
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(state.draggedId));
    });

    tierWorkspace.addEventListener('dragend', e => {
      const card = e.target.closest('[data-drag-id]');
      if (card) card.classList.remove('dragging');
      document.querySelectorAll('[data-tier-target]').forEach(z => z.classList.remove('drag-over'));
      state.draggedId = null;
    });

    document.querySelectorAll('[data-tier-target]').forEach(zone => {
      zone.addEventListener('dragover', e => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        zone.classList.add('drag-over');
      });
      zone.addEventListener('dragleave', e => {
        if (!zone.contains(e.relatedTarget)) {
          zone.classList.remove('drag-over');
        }
      });
      zone.addEventListener('drop', e => {
        e.preventDefault();
        zone.classList.remove('drag-over');
        const id = state.draggedId || Number(e.dataTransfer.getData('text/plain'));
        const targetTier = zone.dataset.tierTarget;
        if (id && TIER_OPTIONS.includes(targetTier)) {
          state.tiers[id] = targetTier;
          saveTiers();
          renderAll();
        }
      });
    });

    // Quick tier buttons (T1 / T2 / T3 / ×) and explorer select
    document.addEventListener('change', e => {
      if (e.target.matches('select[data-tier-id]')) {
        const id = Number(e.target.dataset.tierId);
        state.tiers[id] = e.target.value;
        saveTiers();
        renderAll();
      }
    });

    document.addEventListener('click', e => {
      const quickBtn = e.target.closest('[data-set-tier]');
      if (quickBtn) {
        const id = Number(quickBtn.dataset.id);
        state.tiers[id] = quickBtn.dataset.setTier;
        saveTiers();
        renderAll();
        return;
      }

      const detailEl = e.target.closest('[data-detail]');
      if (detailEl) {
        openDetailModal(detailEl.dataset.detail);
      }
    });

    // Modal close
    document.getElementById('modal-close').addEventListener('click', () => {
      document.getElementById('detail-modal').classList.remove('open');
    });
    document.getElementById('detail-modal').addEventListener('click', e => {
      if (e.target.id === 'detail-modal') {
        document.getElementById('detail-modal').classList.remove('open');
      }
    });

    // Tier List controls
    document.getElementById('opt-allow-unrated').addEventListener('change', e => {
      state.opts.allowUnratedAsParachute = e.target.checked;
      saveOpts();
      renderAll();
    });

    document.getElementById('btn-preset-tiers').addEventListener('click', () => {
      state.tiers = buildPresetTiers(state.dests);
      saveTiers();
      renderAll();
    });

    document.getElementById('btn-reset-tiers').addEventListener('click', () => {
      state.tiers = buildEmptyTiers(state.dests);
      saveTiers();
      renderAll();
    });

    document.getElementById('btn-export-tiers').addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        cds: 'IN2939',
        tiers: state.tiers
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'in2939_tier_list_2728.json';
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById('btn-import-tiers').addEventListener('click', () => {
      document.getElementById('import-tiers-file').click();
    });

    document.getElementById('import-tiers-file').addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          const parsed = JSON.parse(ev.target.result);
          const imported = parsed.tiers || parsed;
          if (imported && typeof imported === 'object') {
            const sanitized = {};
            state.dests.forEach(d => {
              const val = imported[d.portale_idx];
              sanitized[d.portale_idx] = TIER_OPTIONS.includes(val) ? val : 'Non valutata';
            });
            state.tiers = sanitized;
            saveTiers();
            renderAll();
          }
        } catch (err) {
          alert('File JSON non valido: ' + err.message);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Planner controls
    document.getElementById('planner-mode').addEventListener('change', e => {
      state.opts.mode = e.target.value;
      saveOpts();
      renderPlanner();
    });
    document.getElementById('planner-include-cond').addEventListener('change', e => {
      state.opts.includeCond = e.target.checked;
      saveOpts();
      renderPlanner();
    });
    document.getElementById('planner-double-mobility').addEventListener('change', e => {
      state.opts.doubleMobility = e.target.checked;
      saveOpts();
      renderPlanner();
    });
  }

  async function init() {
    const [destRes, langRes, bandiRes, bolliniRes] = await Promise.all([
      fetch('data/destinations_2728.json'),
      fetch('data/requisiti_linguistici_dettaglio.json'),
      fetch('data/bandi_e_regole_unipd.json'),
      fetch('data/bollini_e_lingue_punteggi.json')
    ]);

    const destJson = await destRes.json();
    const langJson = await langRes.json();
    state.bandiRegole = await bandiRes.json();
    const bolliniList = await bolliniRes.json();
    state.bolliniMap = new Map();
    if (Array.isArray(bolliniList)) {
      bolliniList.forEach(b => state.bolliniMap.set(b.portale_idx, b));
    }
    state.dests = destJson.destinazioni || [];
    state.reqs = langJson.requisiti || [];
    state.tiers = loadTiers(state.dests);

    bindEvents();
    renderCertificationsList();
    renderAll();
  }

  init().catch(err => {
    document.getElementById('explorer-count').textContent =
      'Errore nel caricamento dei dataset JSON (avvia un server HTTP locale o GitHub Pages): ' + err.message;
  });
})();
