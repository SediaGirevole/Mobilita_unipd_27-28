(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.UnipdPlanner = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TIER_RANK = {
    'Tier 1': 1,
    'Tier 2': 2,
    'Tier 3': 3,
    'Non valutata': 4
  };

  function getTierRank(tier) {
    return TIER_RANK[tier] || 4;
  }

  function compareCandidates(a, b) {
    if (a.tierRank !== b.tierRank) return a.tierRank - b.tierRank;
    if (a.eval.gap_linguistico !== b.eval.gap_linguistico) {
      return a.eval.gap_linguistico - b.eval.gap_linguistico;
    }
    if ((b.eval.pt_10 || 0) !== (a.eval.pt_10 || 0)) {
      return (b.eval.pt_10 || 0) - (a.eval.pt_10 || 0);
    }
    const rA = a.dest.r_2728_proiettato != null ? Number(a.dest.r_2728_proiettato) : 99;
    const rB = b.dest.r_2728_proiettato != null ? Number(b.dest.r_2728_proiettato) : 99;
    if (rA !== rB) return rA - rB;
    return (b.dest.posti_lm_2728 || 0) - (a.dest.posti_lm_2728 || 0);
  }

  function supportsSemester(dest, sem) {
    const s = dest.semestri_compatibili || '';
    if (!s) return true;
    if (sem === '1S') return s.includes('1S');
    if (sem === '2S') return s.includes('2S');
    return true;
  }

  function planDistribution(dests, evalMap, tierMap, options) {
    const opts = {
      mode: options.mode || 'prudente', // 'prudente' | 'ambiziosa'
      includeCond: Boolean(options.includeCond),
      allowUnratedAsParachute: Boolean(options.allowUnratedAsParachute),
      doubleMobility: Boolean(options.doubleMobility)
    };

    const candidates = [];
    for (const d of dests) {
      const ev = evalMap.get(d.portale_idx);
      if (!ev) continue;
      if (d.posti_lm_2728 === 0) continue;
      if (ev.stato === 'NO') continue;
      if (ev.stato === 'COND' && !opts.includeCond) continue;

      const userTier = tierMap[d.portale_idx] || 'Non valutata';
      if (userTier === 'Esclusa') continue;
      if (userTier === 'Non valutata' && !opts.allowUnratedAsParachute) continue;

      candidates.push({
        dest: d,
        eval: ev,
        userTier,
        tierRank: getTierRank(userTier)
      });
    }

    candidates.sort(compareCandidates);

    const byBando = {
      Ulisse: candidates.filter(c => c.dest.programma_db === 'Ulisse'),
      Erasmus_Ingegneria: candidates.filter(c => c.dest.programma_db === 'Erasmus_Ingegneria'),
      Erasmus_Ateneo: candidates.filter(c => c.dest.programma_db === 'Erasmus_Ateneo'),
      Erasmus_KA171: candidates.filter(c => c.dest.programma_db === 'Erasmus_KA171')
    };

    // Selezione base per bando
    function pickForBando(list, maxCount, uniqueCodiceSede) {
      const picked = [];
      const seenCodes = new Set();
      for (const c of list) {
        if (picked.length >= maxCount) break;
        if (uniqueCodiceSede && seenCodes.has(c.dest.codice_sede)) continue;
        // Se non è allowUnratedAsParachute, già filtrato; ma se è allowUnratedAsParachute,
        // preferiamo non mettere "Non valutata" se ci sono già scelte classificate, a meno che non servano
        picked.push(c);
        seenCodes.add(c.dest.codice_sede);
      }
      return picked;
    }

    const plan = {
      Ulisse: pickForBando(byBando.Ulisse, 2, true),
      Erasmus_Ingegneria: pickForBando(byBando.Erasmus_Ingegneria, 2, false),
      Erasmus_Ateneo: pickForBando(byBando.Erasmus_Ateneo, 2, false),
      Erasmus_KA171: pickForBando(byBando.Erasmus_KA171, 1, false)
    };

    // Prevalenza Ateneo -> Scuola:
    // Riempiamo sempre tutte le candidature disponibili per massimizzare la probabilità di partenza,
    // avvisando esplicitamente se Ateneo ha scelte di Tier inferiore rispetto a Ingegneria.
    const isEn = options.lang === 'en';

    const bestIngRank = plan.Erasmus_Ingegneria.length > 0
      ? Math.min(...plan.Erasmus_Ingegneria.map(c => c.tierRank))
      : 99;

    let ateneoSkippedWarning = null;
    if (bestIngRank < 99 && plan.Erasmus_Ateneo.some(c => c.tierRank > bestIngRank)) {
      ateneoSkippedWarning = isEn
        ? `University-wide → Engineering Precedence: some University-wide choices have a lower Tier than Engineering's 1st choice (${plan.Erasmus_Ingegneria[0].userTier}). They are kept to use all available slots: if you win both, remember NOT to accept University-wide (otherwise it overrides Engineering).`
        : `Prevalenza Ateneo → Scuola: alcune scelte in Ateneo hanno Tier inferiore rispetto alla 1ª scelta di Ingegneria (${plan.Erasmus_Ingegneria[0].userTier}). Le includiamo per sfruttare tutte le candidature disponibili: in caso di doppia vincita, ricorda di NON accettare Ateneo (altrimenti prevale d'ufficio su Ingegneria).`;
    }

    // Controllo Vincolo Paracadute (almeno 1 scelta con accessibilità Alta)
    const allPicked = () => [
      ...plan.Ulisse,
      ...plan.Erasmus_Ingegneria,
      ...plan.Erasmus_Ateneo,
      ...plan.Erasmus_KA171
    ];

    let hasAlta = allPicked().some(c => c.eval.accessibilita === 'Alta');

    const alerts = [];

    if (opts.mode === 'prudente' && !hasAlta) {
      const altaPool = candidates.filter(c => c.eval.accessibilita === 'Alta');
      if (altaPool.length > 0) {
        let injected = false;
        const tryInject = (bandoKey, maxSlots, uniqueCode) => {
          if (injected) return;
          const pool = altaPool.filter(c => {
            if (c.dest.programma_db !== bandoKey) return false;
            if (uniqueCode && plan[bandoKey].some(p => p.dest.codice_sede === c.dest.codice_sede && p.dest.portale_idx !== c.dest.portale_idx)) {
              if (plan[bandoKey][0] && plan[bandoKey][0].dest.codice_sede === c.dest.codice_sede) return false;
            }
            return true;
          });
          if (pool.length === 0) return;
          const bestAlta = pool[0];
          if (plan[bandoKey].length < maxSlots) {
            plan[bandoKey].push(bestAlta);
          } else {
            plan[bandoKey][maxSlots - 1] = bestAlta;
          }
          injected = true;
        };

        tryInject('Erasmus_Ingegneria', 2, false);
        tryInject('Ulisse', 2, true);
        tryInject('Erasmus_Ateneo', 2, false);

        hasAlta = allPicked().some(c => c.eval.accessibilita === 'Alta');
        if (injected) {
          alerts.push({
            type: 'ok',
            text: isEn
              ? 'Parachute Constraint active (Prudent Mode): inserted a High-accessibility destination as a safety net.'
              : 'Vincolo Paracadute attivo (Modalità Prudente): inserita una sede ad Alta Accessibilità per garantire una rete di sicurezza.'
          });
        }
      }
    }

    if (hasAlta) {
      if (alerts.length === 0) {
        alerts.push({
          type: 'ok',
          text: isEn
            ? 'Parachute Coverage satisfied: at least one selected destination has High Accessibility.'
            : 'Copertura Paracadute soddisfatta: almeno una destinazione selezionata rientra nella fascia di Alta Accessibilità.'
        });
      }
    } else {
      alerts.push({
        type: 'warn',
        text: opts.mode === 'prudente'
          ? (isEn
            ? 'No eligible destination reaches High Accessibility with your current profile (try enabling "Not rated as safety parachute" or check language requirements).'
            : 'Nessuna destinazione idonea raggiunge la fascia Alta Accessibilità con il profilo attuale (prova ad attivare "Non valutata come paracadute" o verifica i requisiti linguistici).')
          : (isEn
            ? 'Ambitious Mode: none of the selected destinations has High Accessibility. High risk of remaining unassigned.'
            : 'Modalità Ambiziosa: nessuna delle sedi selezionate ha Alta Accessibilità. Rischio elevato di rimanere senza assegnazione.')
      });
    }

    if (ateneoSkippedWarning) {
      alerts.push({ type: 'warn', text: ateneoSkippedWarning });
    }

    // Verifica Ulisse Art. 6.1 Doppia Mobilità
    if (opts.doubleMobility) {
      const picked = allPicked();
      const has1S = picked.some(c => supportsSemester(c.dest, '1S'));
      const has2S = picked.some(c => supportsSemester(c.dest, '2S'));
      const only2SUlisse = plan.Ulisse.filter(c => (c.dest.semestri_compatibili || '') === '2S');

      if (!has1S || !has2S) {
        alerts.push({
          type: 'err',
          text: isEn
            ? 'Double Mobility (Art. 6.1): selected choices do not cover both semesters (1S and 2S). Moving 2nd -> 1st semester is prohibited.'
            : 'Doppia Mobilità (Art. 6.1): le scelte proposte non coprono entrambi i semestri (1S e 2S). Ricorda che l\'anticipo 2° -> 1° semestre è vietato.'
        });
      } else if (only2SUlisse.length > 0) {
        alerts.push({
          type: 'warn',
          text: isEn
            ? `Double Mobility (Art. 6.1): ${only2SUlisse.map(c => c.dest.nome).join(', ')} is 2nd-semester only (cannot move to 1S); pair it with a 1S Erasmus+ choice.`
            : `Doppia Mobilità (Art. 6.1): ${only2SUlisse.map(c => c.dest.nome).join(', ')} è vincolata al solo 2° semestre (anticipo al 1° vietato); abbinala a una meta Erasmus+ nel 1° semestre.`
        });
      } else {
        alerts.push({
          type: 'ok',
          text: isEn
            ? 'Double Mobility (Art. 6.1): 1st + 2nd semester combination is compatible.'
            : 'Doppia Mobilità (Art. 6.1): incastro semestrale 1° + 2° semestre compatibile.'
        });
      }
    }

    return {
      plan,
      alerts,
      totalEligible: candidates.length
    };
  }

  return {
    TIER_RANK,
    getTierRank,
    planDistribution
  };
}));
