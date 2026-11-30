(function () {
  'use strict';

  const STORAGE_KEYS = {
    PROFILE: 'unipd_in2939_profile_v1',
    TIERS: 'unipd_in2939_tiers_v1',
    OPTS: 'unipd_in2939_opts_v1'
  };

  const TIER_OPTIONS = ['Tier 1', 'Tier 2', 'Tier 3', 'Backup', 'Non valutata', 'Esclusa'];

  const BANDO_LABELS = {
    Ulisse: 'Bando Ulisse',
    Erasmus_Ingegneria: 'Erasmus+ Ingegneria',
    Erasmus_Ateneo: 'Erasmus+ Ateneo',
    Erasmus_KA171: 'Erasmus+ KA171'
  };

  const CERT_DEFAULTS = {
    NONE: {},
    CLA_TAL: { cefr: 'B2' },
    IELTS_ACADEMIC: { overall: 7.0, reading: 6.5, listening: 6.5, writing: 6.5, speaking: 6.5 },
    TOEFL_IBT: { overall: 95, reading: 22, listening: 22, writing: 22, speaking: 22 },
    TOEFL_2026: { overall: 4.5, reading: 4.5, listening: 4.5, writing: 4.5, speaking: 4.5 },
    DET: { overall: 125, minSection: 120 },
    CAMBRIDGE: { overall: 180, minSection: 169 },
    PTE_ACADEMIC: { overall: 65, minSection: 60 }
  };

  const state = {
    dests: [],
    reqs: [],
    bandiRegole: null,
    profile: loadProfile(),
    tiers: {},
    opts: loadOpts(),
    evalMap: new Map(),
    sort: { key: 'tier', dir: 'asc' },
    activeTab: 'explorer'
  };

  function defaultProfile() {
    return {
      english: { type: 'CLA_TAL', cefr: 'B2' },
      secondLangs: { FR: 'Nessuno', DE: 'Nessuno', ES: 'Nessuno', PT: 'Nessuno', JP: 'Nessuno', KR: 'Nessuno', ZH: 'Nessuno' },
      validUnder2Years: true,
      isOnlineTest: false
    };
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
      if (raw) return { ...defaultProfile(), ...JSON.parse(raw) };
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

  function buildPresetTiers(dests) {
    const map = {};
    dests.forEach(d => {
      if (d.tier === 'TIER 1') map[d.portale_idx] = 'Tier 1';
      else if (d.tier === 'TIER 2') map[d.portale_idx] = 'Tier 2';
      else if (d.tier === 'TIER 3') map[d.portale_idx] = 'Tier 3';
      else if (d.tier === 'ESCLUSA') map[d.portale_idx] = 'Esclusa';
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
          return parsed;
        }
      }
    } catch (_) {}
    return buildPresetTiers(dests);
  }

  function saveTiers() {
    try {
      localStorage.setItem(STORAGE_KEYS.TIERS, JSON.stringify(state.tiers));
    } catch (_) {}
  }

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
      const ev = window.UnipdEvaluator.evaluateDestination(d, state.reqs, state.profile, state.bandiRegole);
      state.evalMap.set(d.portale_idx, ev);
    });
  }

  function syncProfileUI() {
    const en = state.profile.english || { type: 'NONE' };
    document.getElementById('en-type').value = en.type || 'NONE';

    const wrapCefr = document.getElementById('wrap-en-cefr');
    const wrap4 = document.getElementById('wrap-en-4skills');
    const wrapMin = document.getElementById('wrap-en-minsec');

    wrapCefr.classList.add('hidden');
    wrap4.classList.add('hidden');
    wrapMin.classList.add('hidden');

    if (en.type === 'CLA_TAL') {
      wrapCefr.classList.remove('hidden');
      document.getElementById('en-cefr').value = en.cefr || 'B2';
    } else if (en.type === 'IELTS_ACADEMIC' || en.type === 'TOEFL_IBT' || en.type === 'TOEFL_2026') {
      wrap4.classList.remove('hidden');
      const step = en.type === 'TOEFL_IBT' ? '1' : '0.5';
      ['en-overall', 'en-reading', 'en-listening', 'en-writing', 'en-speaking'].forEach(id => {
        document.getElementById(id).step = step;
      });
      document.getElementById('en-overall').value = en.overall ?? '';
      document.getElementById('en-reading').value = en.reading ?? '';
      document.getElementById('en-listening').value = en.listening ?? '';
      document.getElementById('en-writing').value = en.writing ?? '';
      document.getElementById('en-speaking').value = en.speaking ?? '';
    } else if (en.type === 'DET' || en.type === 'CAMBRIDGE' || en.type === 'PTE_ACADEMIC') {
      wrapMin.classList.remove('hidden');
      document.getElementById('en-overall-min').value = en.overall ?? '';
      document.getElementById('en-min-section').value = en.minSection ?? '';
    }

    document.getElementById('opt-valid-2y').checked = state.profile.validUnder2Years !== false;
    document.getElementById('opt-online-test').checked = Boolean(state.profile.isOnlineTest);

    ['FR', 'DE', 'ES', 'PT', 'JP', 'KR', 'ZH'].forEach(lang => {
      const el = document.getElementById(`lang-${lang}`);
      if (el) el.value = (state.profile.secondLangs && state.profile.secondLangs[lang]) || 'Nessuno';
    });

    renderProfileSummaryPills();
  }

  function renderProfileSummaryPills() {
    const pills = [];
    const en = state.profile.english || { type: 'NONE' };
    if (en.type === 'NONE') {
      pills.push('<span class="summary-pill">Inglese: Nessuno</span>');
    } else if (en.type === 'CLA_TAL') {
      pills.push(`<span class="summary-pill highlight">Inglese: CLA/TAL ${escapeHtml(en.cefr)}</span>`);
    } else if (en.type === 'IELTS_ACADEMIC' || en.type === 'TOEFL_IBT' || en.type === 'TOEFL_2026') {
      const minSkill = Math.min(en.reading || 0, en.listening || 0, en.writing || 0, en.speaking || 0);
      const cefr = window.UnipdEvaluator.mapEnglishCertToCefr(en);
      pills.push(`<span class="summary-pill highlight">${escapeHtml(en.type.replace('_', ' '))}: ${en.overall} (min ${minSkill}) &rarr; ${cefr}</span>`);
    } else {
      const cefr = window.UnipdEvaluator.mapEnglishCertToCefr(en);
      pills.push(`<span class="summary-pill highlight">${escapeHtml(en.type)}: ${en.overall} (min ${en.minSection}) &rarr; ${cefr}</span>`);
    }

    const secs = Object.entries(state.profile.secondLangs || {}).filter(([, v]) => v && v !== 'Nessuno');
    if (secs.length > 0) {
      pills.push(`<span class="summary-pill">${secs.map(([k, v]) => `${k} ${escapeHtml(v)}`).join(' · ')}</span>`);
    }
    if (state.profile.isOnlineTest) {
      pills.push('<span class="summary-pill">Modalità Online</span>');
    }
    if (!state.profile.validUnder2Years) {
      pills.push('<span class="summary-pill">&gt; 2 anni</span>');
    }

    document.getElementById('profile-summary-pills').innerHTML = pills.join('');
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

  function accessBadgeHtml(acc) {
    if (acc === 'Alta') return '<span class="badge badge-alta">Alta</span>';
    if (acc === 'Media') return '<span class="badge badge-media">Media</span>';
    if (acc === 'Contesa') return '<span class="badge badge-contesa">Contesa</span>';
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

    const statoOrder = { SI: 1, COND: 2, NO: 3 };
    const accOrder = { Alta: 1, Media: 2, Contesa: 3, 'Non idonea': 4 };

    filtered.sort((a, b) => {
      const evA = state.evalMap.get(a.portale_idx);
      const evB = state.evalMap.get(b.portale_idx);
      const tA = window.UnipdPlanner.getTierRank(state.tiers[a.portale_idx] || 'Non valutata');
      const tB = window.UnipdPlanner.getTierRank(state.tiers[b.portale_idx] || 'Non valutata');
      let cmp = 0;

      switch (state.sort.key) {
        case 'nome': cmp = a.nome.localeCompare(b.nome); break;
        case 'bando': cmp = a.programma_db.localeCompare(b.programma_db); break;
        case 'stato': cmp = statoOrder[evA.stato] - statoOrder[evB.stato]; break;
        case 'gap': cmp = evA.gap_linguistico - evB.gap_linguistico; break;
        case 'posti': cmp = (b.posti_lm_2728 || 0) - (a.posti_lm_2728 || 0); break;
        case 'r27': cmp = (a.r_2728_proiettato ?? 99) - (b.r_2728_proiettato ?? 99); break;
        case 'access': cmp = accOrder[evA.accessibilita] - accOrder[evB.accessibilita]; break;
        case 'tier':
        default:
          cmp = tA - tB;
          if (cmp === 0) cmp = (a.rank_preferenza || 999) - (b.rank_preferenza || 999);
          break;
      }
      return state.sort.dir === 'asc' ? cmp : -cmp;
    });

    document.getElementById('explorer-count').textContent = `Mostrate ${filtered.length} di ${state.dests.length} sedi`;

    const tbody = document.getElementById('explorer-tbody');
    tbody.innerHTML = filtered.map(d => {
      const ev = state.evalMap.get(d.portale_idx);
      const userTier = state.tiers[d.portale_idx] || 'Non valutata';
      const r26 = d.r_domanda_1a != null ? `${d.r_domanda_1a}x` : 'Nuovo';
      const r27 = d.r_2728_proiettato != null ? `${d.r_2728_proiettato}x` : 'N/D';
      const subInfo = d.subentrati_vinc > 0 ? ` · ${d.subentrati_vinc} sub.` : '';
      const p2aInfo = d.posti_2a > 0 ? ` · ${d.posti_2a} in 2ª` : '';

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
            <strong>${ev.pt_lingua}/${ev.max_lingua_sede}</strong>
            <div class="dest-meta">Gap: ${ev.gap_linguistico} pt</div>
          </td>
          <td class="mono">
            <strong>${d.posti_lm_2728 ?? '-'}</strong> posti
            <div class="dest-meta">${d.mesi_per_posto_2728 ?? '-'} mesi</div>
          </td>
          <td class="mono">
            ${r26} &rarr; <strong>${r27}</strong>
            <div class="dest-meta">${escapeHtml(subInfo + p2aInfo) || 'Nessun subentro'}</div>
          </td>
          <td>${accessBadgeHtml(ev.accessibilita)}</td>
          <td>
            <select class="tier-select" data-tier-id="${d.portale_idx}" aria-label="Tier per ${escapeHtml(d.nome)}">
              ${TIER_OPTIONS.map(t => `<option value="${t}" ${t === userTier ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </td>
        </tr>
      `;
    }).join('');

    renderWhatIf();
  }

  function renderWhatIf() {
    const results = window.UnipdEvaluator.runWhatIfAnalysis(state.dests, state.reqs, state.profile, state.bandiRegole);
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

  function renderTierList() {
    document.getElementById('opt-allow-unrated').checked = state.opts.allowUnratedAsParachute;

    const board = document.getElementById('tier-board');
    board.innerHTML = TIER_OPTIONS.map(tierName => {
      const items = state.dests
        .filter(d => (state.tiers[d.portale_idx] || 'Non valutata') === tierName)
        .sort((a, b) => (a.rank_preferenza || 999) - (b.rank_preferenza || 999));

      return `
        <div class="tier-column">
          <div class="tier-col-header">
            <span>${escapeHtml(tierName)}</span>
            <span class="tab-count">${items.length}</span>
          </div>
          <div class="tier-col-body">
            ${items.length === 0 ? '<div style="font-size:12px;color:var(--muted);padding:8px;">Nessuna destinazione</div>' : items.map(d => {
              const ev = state.evalMap.get(d.portale_idx);
              const r27 = d.r_2728_proiettato != null ? `${d.r_2728_proiettato}x` : 'N/D';
              return `
                <div class="tier-item">
                  <div class="tier-item-top">
                    <div>
                      <div class="dest-name" data-detail="${d.portale_idx}" style="font-size:13px;">${escapeHtml(d.nome)}</div>
                      <div class="dest-meta">${escapeHtml(BANDO_LABELS[d.programma_db] || d.programma_db)} · R27: <span class="mono">${r27}</span></div>
                    </div>
                    ${statoBadgeHtml(ev.stato)}
                  </div>
                  <div class="tier-item-bottom">
                    ${accessBadgeHtml(ev.accessibilita)}
                    <select class="tier-select" data-tier-id="${d.portale_idx}">
                      ${TIER_OPTIONS.map(t => `<option value="${t}" ${t === tierName ? 'selected' : ''}>${t}</option>`).join('')}
                    </select>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }).join('');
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
                    ${accessBadgeHtml(p.eval.accessibilita)}
                  </div>
                </div>
                <div class="dest-meta mono" style="margin-top:6px;">
                  Lingua: ${p.eval.pt_lingua}/${p.eval.max_lingua_sede} pt (gap ${p.eval.gap_linguistico}) · Pressione R27: ${r27}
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

    document.getElementById('modal-body').innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        ${statoBadgeHtml(ev.stato)}
        ${accessBadgeHtml(ev.accessibilita)}
        <span class="badge badge-bando">Tier: ${escapeHtml(state.tiers[d.portale_idx] || 'Non valutata')}</span>
        <span class="badge badge-bando mono">Lingua: ${ev.pt_lingua}/${ev.max_lingua_sede} pt (Gap ${ev.gap_linguistico})</span>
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

    // Toggle profile body
    document.getElementById('profile-toggle').addEventListener('click', () => {
      const body = document.getElementById('profile-body');
      body.classList.toggle('collapsed');
      document.getElementById('btn-toggle-profile').textContent =
        body.classList.contains('collapsed') ? 'Modifica certificati' : 'Nascondi pannello';
    });

    // English cert type change
    document.getElementById('en-type').addEventListener('change', e => {
      const t = e.target.value;
      state.profile.english = { type: t, ...(CERT_DEFAULTS[t] || {}) };
      saveProfile();
      syncProfileUI();
      renderAll();
    });

    document.getElementById('en-cefr').addEventListener('change', e => {
      state.profile.english.cefr = e.target.value;
      saveProfile();
      renderAll();
    });

    ['en-overall', 'en-reading', 'en-listening', 'en-writing', 'en-speaking'].forEach(id => {
      document.getElementById(id).addEventListener('input', e => {
        const key = id.replace('en-', '');
        state.profile.english[key] = parseFloat(e.target.value) || 0;
        saveProfile();
        renderAll();
      });
    });

    document.getElementById('en-overall-min').addEventListener('input', e => {
      state.profile.english.overall = parseFloat(e.target.value) || 0;
      saveProfile();
      renderAll();
    });
    document.getElementById('en-min-section').addEventListener('input', e => {
      state.profile.english.minSection = parseFloat(e.target.value) || 0;
      saveProfile();
      renderAll();
    });

    document.getElementById('opt-valid-2y').addEventListener('change', e => {
      state.profile.validUnder2Years = e.target.checked;
      saveProfile();
      renderAll();
    });
    document.getElementById('opt-online-test').addEventListener('change', e => {
      state.profile.isOnlineTest = e.target.checked;
      saveProfile();
      renderAll();
    });

    ['FR', 'DE', 'ES', 'PT', 'JP', 'KR', 'ZH'].forEach(lang => {
      document.getElementById(`lang-${lang}`).addEventListener('change', e => {
        state.profile.secondLangs[lang] = e.target.value;
        saveProfile();
        renderAll();
      });
    });

    // Filters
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

    // Delegated tier change & detail modal open
    document.addEventListener('change', e => {
      if (e.target.matches('select[data-tier-id]')) {
        const id = Number(e.target.dataset.tierId);
        state.tiers[id] = e.target.value;
        saveTiers();
        renderAll();
      }
    });

    document.addEventListener('click', e => {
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
      const clean = {};
      state.dests.forEach(d => { clean[d.portale_idx] = 'Non valutata'; });
      state.tiers = clean;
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
            state.tiers = imported;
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
    const [destRes, langRes, bandiRes] = await Promise.all([
      fetch('data/destinations_2728.json'),
      fetch('data/requisiti_linguistici_dettaglio.json'),
      fetch('data/bandi_e_regole_unipd.json')
    ]);

    const destJson = await destRes.json();
    const langJson = await langRes.json();
    state.bandiRegole = await bandiRes.json();
    state.dests = destJson.destinazioni || [];
    state.reqs = langJson.requisiti || [];
    state.tiers = loadTiers(state.dests);

    bindEvents();
    syncProfileUI();
    renderAll();
  }

  init().catch(err => {
    document.getElementById('explorer-count').textContent =
      'Errore nel caricamento dei dataset JSON (avvia un server HTTP locale o GitHub Pages): ' + err.message;
  });
})();
