(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.UnipdEvaluator = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CEFR_ORDER = { '': 0, 'Nessuno': 0, 'A2': 1, 'B1': 2, 'B2': 3, 'C1': 4, 'C2': 5 };
  const JLPT_ORDER = { '': 0, 'Nessuno': 0, 'N2': 1, 'N1': 2 };

  function cefrAtLeast(actual, required) {
    return (CEFR_ORDER[actual] || 0) >= (CEFR_ORDER[required] || 0);
  }

  function mapEnglishCertToCefr(cert) {
    if (!cert || cert.lang !== 'EN' || !cert.type || cert.type === 'NONE') return 'Nessuno';
    const score = Number(cert.overall) || 0;
    switch (cert.type) {
      case 'CLA_TAL':
        return cert.cefr || 'Nessuno';
      case 'IELTS_ACADEMIC':
        if (score >= 8.5) return 'C2';
        if (score >= 7.0) return 'C1';
        if (score >= 5.5) return 'B2';
        if (score >= 4.0) return 'B1';
        return 'Nessuno';
      case 'TOEFL_IBT':
        if (score >= 95) return 'C1';
        if (score >= 72) return 'B2';
        if (score >= 42) return 'B1';
        return 'Nessuno';
      case 'TOEFL_2026':
        if (score >= 5.0) return 'C1';
        if (score >= 4.0) return 'B2';
        if (score >= 3.0) return 'B1';
        return 'Nessuno';
      case 'CAMBRIDGE':
        if (score >= 200) return 'C2';
        if (score >= 180) return 'C1';
        if (score >= 160) return 'B2';
        if (score >= 140) return 'B1';
        return 'Nessuno';
      case 'PTE_ACADEMIC':
        if (score >= 76) return 'C1';
        if (score >= 59) return 'B2';
        if (score >= 43) return 'B1';
        return 'Nessuno';
      case 'DET':
        if (score >= 110) return 'B2';
        return 'Nessuno';
      default:
        return 'Nessuno';
    }
  }

  function checkFourSkills(cert, rule) {
    const gaps = [];
    const overall = Number(cert.overall) || 0;
    if (rule.score_overall_min != null && overall < rule.score_overall_min) {
      const diff = +(rule.score_overall_min - overall).toFixed(2);
      gaps.push(`Overall ${overall} < ${rule.score_overall_min} (-${diff})`);
    }
    if (rule.score_overall_max != null && overall > rule.score_overall_max && rule.tipo_certificato !== 'DET') {
      gaps.push(`Overall ${overall} > max ${rule.score_overall_max}`);
    }

    const skillPairs = [
      ['reading', 'min_reading', 'Reading'],
      ['listening', 'min_listening', 'Listening'],
      ['writing', 'min_writing', 'Writing'],
      ['speaking', 'min_speaking', 'Speaking']
    ];

    const useSingleMinSection = cert.type === 'DET' || cert.type === 'CAMBRIDGE' || cert.type === 'PTE_ACADEMIC';

    if (useSingleMinSection) {
      const minSecUser = Number(cert.minSection) || 0;
      const reqMin = Math.max(
        rule.min_tutte_sezioni || 0,
        rule.min_reading || 0,
        rule.min_listening || 0,
        rule.min_writing || 0,
        rule.min_speaking || 0
      );
      if (reqMin > 0 && minSecUser < reqMin) {
        const diff = +(reqMin - minSecUser).toFixed(2);
        gaps.push(`Min sezione ${minSecUser} < ${reqMin} (-${diff})`);
      }
    } else {
      for (const [userKey, ruleKey, label] of skillPairs) {
        const reqVal = Math.max(rule[ruleKey] || 0, rule.min_tutte_sezioni || 0);
        if (reqVal > 0) {
          const userVal = Number(cert[userKey]) || 0;
          if (userVal < reqVal) {
            const diff = +(reqVal - userVal).toFixed(2);
            gaps.push(`${label} ${userVal} < ${reqVal} (-${diff})`);
          }
        }
      }
    }

    return {
      ok: gaps.length === 0,
      reason: gaps.length === 0 ? 'Soddisfatto' : gaps.join('; ')
    };
  }

  function checkCertAgainstRule(cert, rule) {
    if (!cert || cert.lang !== rule.lingua) {
      return { ok: false, applicable: false, reason: '' };
    }

    if (rule.validita_max_anni === 2 && cert.validUnder2Years === false) {
      return { ok: false, applicable: true, reason: 'Certificato > 2 anni (richiesti <= 2 anni)' };
    }
    if (rule.online_ammesso === 'NO' && cert.isOnlineTest === true) {
      return { ok: false, applicable: true, reason: 'Modalità online/Home Edition non ammessa' };
    }

    if (rule.lingua !== 'EN') {
      const lvl = cert.cefr || '';
      if (rule.tipo_certificato === 'CEFR_UNIPD') {
        const ok = cefrAtLeast(lvl, rule.livello_cefr);
        return {
          ok,
          applicable: true,
          reason: ok ? `${rule.lingua} ${lvl} >= ${rule.livello_cefr}` : `Richiede ${rule.lingua} ${rule.livello_cefr} (hai ${lvl || 'Nessuno'})`
        };
      }
      if (rule.tipo_certificato === 'JLPT') {
        if (cert.type !== 'JLPT') return { ok: false, applicable: false, reason: '' };
        const ok = (JLPT_ORDER[lvl] || 0) >= (JLPT_ORDER[rule.livello_cefr] || 0);
        return {
          ok,
          applicable: true,
          reason: ok ? `JLPT ${lvl} >= ${rule.livello_cefr}` : `Richiede JLPT ${rule.livello_cefr} (hai ${lvl})`
        };
      }
      if (rule.tipo_certificato === 'KLAT' || rule.tipo_certificato === 'TOPIK') {
        if (cert.type !== 'KLAT' && cert.type !== 'TOPIK') return { ok: false, applicable: false, reason: '' };
        const num = Number(cert.overall) || 0;
        const req = Number(rule.score_overall_min) || 4;
        const ok = num >= req;
        return { ok, applicable: true, reason: ok ? `KR Livello ${num} >= ${req}` : `Richiede ${rule.tipo_certificato} ${req}` };
      }
      if (rule.tipo_certificato === 'HSK') {
        if (cert.type !== 'HSK') return { ok: false, applicable: false, reason: '' };
        const num = Number(cert.overall) || 0;
        const req = Number(rule.score_overall_min) || 6;
        const ok = num >= req;
        return { ok, applicable: true, reason: ok ? `HSK ${num} >= ${req}` : `Richiede HSK ${req}` };
      }
      if (rule.tipo_certificato === 'PROF_REPORT') {
        const ok = cert.type === 'PROF_REPORT' || (Number(cert.overall) || 0) >= 4;
        return { ok, applicable: true, reason: ok ? 'Assessment report disponibile' : 'Richiede Assessment report docente' };
      }
      return { ok: false, applicable: false, reason: '' };
    }

    // Lingua EN
    if (rule.tipo_certificato === 'CEFR_UNIPD') {
      if (cert.type === 'DET') {
        return { ok: false, applicable: true, reason: `DET non equiparato automaticamente a CEFR ${rule.livello_cefr}` };
      }
      const userCefr = mapEnglishCertToCefr(cert);
      const ok = cefrAtLeast(userCefr, rule.livello_cefr);
      return {
        ok,
        applicable: true,
        reason: ok ? `Equivalente ${userCefr} >= ${rule.livello_cefr}` : `Livello ${userCefr} < ${rule.livello_cefr} richiesto`
      };
    }

    if (rule.tipo_certificato === 'IELTS_ACADEMIC') {
      if (cert.type !== 'IELTS_ACADEMIC') return { ok: false, applicable: false, reason: '' };
      return { ...checkFourSkills(cert, rule), applicable: true };
    }
    if (rule.tipo_certificato === 'TOEFL_IBT') {
      if (cert.type !== 'TOEFL_IBT') return { ok: false, applicable: false, reason: '' };
      return { ...checkFourSkills(cert, rule), applicable: true };
    }
    if (rule.tipo_certificato === 'TOEFL_2026') {
      if (cert.type !== 'TOEFL_2026') return { ok: false, applicable: false, reason: '' };
      return { ...checkFourSkills(cert, rule), applicable: true };
    }
    if (rule.tipo_certificato === 'DET') {
      if (cert.type !== 'DET') return { ok: false, applicable: false, reason: '' };
      return { ...checkFourSkills(cert, rule), applicable: true };
    }
    if (rule.tipo_certificato === 'PTE_ACADEMIC') {
      if (cert.type !== 'PTE_ACADEMIC') return { ok: false, applicable: false, reason: '' };
      return { ...checkFourSkills(cert, rule), applicable: true };
    }
    if (
      rule.tipo_certificato === 'CAMBRIDGE_FCE' ||
      rule.tipo_certificato === 'CAMBRIDGE_CAE' ||
      rule.tipo_certificato === 'CAMBRIDGE_CPE'
    ) {
      if (cert.type !== 'CAMBRIDGE') return { ok: false, applicable: false, reason: '' };
      if (rule.score_overall_min != null) {
        return { ...checkFourSkills(cert, rule), applicable: true };
      }
      const userCefr = mapEnglishCertToCefr(cert);
      const ok = cefrAtLeast(userCefr, rule.livello_cefr);
      return {
        ok,
        applicable: true,
        reason: ok ? `Cambridge ${userCefr} >= ${rule.livello_cefr}` : `Cambridge ${userCefr} < ${rule.livello_cefr}`
      };
    }

    return { ok: false, applicable: false, reason: '' };
  }

  function getCertificationsList(profile) {
    if (Array.isArray(profile.certifications)) {
      return profile.certifications;
    }
    // Retrocompatibilità eventuale
    const list = [];
    if (profile.english && profile.english.type && profile.english.type !== 'NONE') {
      list.push({
        lang: 'EN',
        ...profile.english,
        timing: 'owned',
        validUnder2Years: profile.validUnder2Years !== false,
        isOnlineTest: Boolean(profile.isOnlineTest)
      });
    }
    return list;
  }

  function checkSingleRule(rule, profile, allowBeforeDeparture) {
    const certs = getCertificationsList(profile);
    const eligibleCerts = certs.filter(c =>
      allowBeforeDeparture ? true : c.timing !== 'before_departure'
    );

    const results = eligibleCerts.map(c => ({ cert: c, res: checkCertAgainstRule(c, rule) }));
    const passed = results.find(x => x.res.ok);
    if (passed) {
      const timingNote = passed.cert.timing === 'by_deadline'
        ? ' (entro domanda)'
        : (passed.cert.timing === 'before_departure' ? ' (prima della partenza)' : '');
      return { ok: true, reason: passed.res.reason + timingNote, timing: passed.cert.timing };
    }

    // Verifica se fallisce solo perché l'utente ha inserito il certificato come "before_departure"
    if (!allowBeforeDeparture) {
      const depOnly = certs.filter(c => c.timing === 'before_departure');
      if (depOnly.some(c => checkCertAgainstRule(c, rule).ok)) {
        return {
          ok: false,
          reason: 'Certificato previsto prima della partenza (richiesto già in domanda)'
        };
      }
    }

    const applicableFails = results.filter(x => x.res.applicable && !x.res.ok);
    if (applicableFails.length > 0) {
      return { ok: false, reason: applicableFails.map(x => x.res.reason).join('; ') };
    }

    if (rule.lingua !== 'EN') {
      const reqStr = rule.livello_cefr || (rule.score_overall_min ? `>= ${rule.score_overall_min}` : rule.tipo_certificato);
      return { ok: false, reason: `Richiede ${rule.lingua} ${reqStr}` };
    }
    const reqStr = rule.livello_cefr || (rule.score_overall_min ? `>= ${rule.score_overall_min}` : '');
    return { ok: false, reason: `Richiede ${rule.tipo_certificato} ${reqStr}`.trim() };
  }

  function computeLanguageScore(dest, rules, profile, bandiRegole) {
    const bandoKey = dest.programma_db;
    const bandoInfo = (bandiRegole && bandiRegole.bandi && bandiRegole.bandi[bandoKey]) || {};
    const scala = bandoInfo.scala_punteggio_lingua || {};
    const maxLingua = scala.max_lingua_principale || 20;
    const puntiPerCefr = scala.punti_per_cefr || { Nessuno: 0, B1: 8, B2: 16, C1: 20, C2: 20 };

    // Solo certificati posseduti o entro la domanda danno punteggio in graduatoria UNIPD
    const appCerts = getCertificationsList(profile).filter(c => c.timing !== 'before_departure');

    const enCerts = appCerts.filter(c => c.lang === 'EN');
    let bestEnCefr = 'Nessuno';
    let bestEnRank = 0;
    for (const c of enCerts) {
      const cefr = mapEnglishCertToCefr(c);
      if ((CEFR_ORDER[cefr] || 0) > bestEnRank) {
        bestEnRank = CEFR_ORDER[cefr] || 0;
        bestEnCefr = cefr;
      }
    }

    const g1 = rules.filter(r => r.gruppo_req === 1);
    const primaryLang = g1.length > 0 ? g1[0].lingua : 'EN';

    let ptLingua = 0;

    if (primaryLang !== 'EN' && bandoKey === 'Erasmus_Ateneo') {
      const reqLocalCefr = g1[0].livello_cefr || 'B1';
      const localCerts = appCerts.filter(c => c.lang === primaryLang);
      let bestLocalCefr = 'Nessuno';
      let bestLocalRank = 0;
      for (const c of localCerts) {
        const r = CEFR_ORDER[c.cefr] || 0;
        if (r > bestLocalRank) {
          bestLocalRank = r;
          bestLocalCefr = c.cefr;
        }
      }
      if (cefrAtLeast(bestLocalCefr, reqLocalCefr)) {
        ptLingua = puntiPerCefr[bestLocalCefr] || 0;
      } else {
        const bonusEn = scala.punti_lingua_bonus_inglese_su_sedi_non_en || { B1: 6, B2: 8, C1: 10, C2: 10 };
        ptLingua = bonusEn[bestEnCefr] || 0;
      }
    } else if (primaryLang !== 'EN') {
      const localCerts = appCerts.filter(c => c.lang === primaryLang);
      let localPt = 0;
      for (const c of localCerts) {
        if (primaryLang === 'JP' && (c.cefr === 'N2' || c.cefr === 'N1')) localPt = Math.max(localPt, 20);
        else if (['FR', 'DE', 'ES', 'PT'].includes(primaryLang)) localPt = Math.max(localPt, puntiPerCefr[c.cefr] || 0);
      }
      const enPt = puntiPerCefr[bestEnCefr] || 0;
      ptLingua = Math.max(localPt, enPt);
    } else {
      ptLingua = puntiPerCefr[bestEnCefr] || 0;
    }

    const gapLinguistico = Math.max(0, maxLingua - ptLingua);
    return {
      pt_lingua: ptLingua,
      max_lingua_sede: maxLingua,
      gap_linguistico: gapLinguistico,
      en_cefr: bestEnCefr
    };
  }

  function computeAccessibility(dest, stato, gapLinguistico) {
    if (stato === 'NO') return 'Non idonea';
    if (stato === 'COND') return 'Contesa';

    const r27 = dest.r_2728_proiettato != null ? Number(dest.r_2728_proiettato) : 99;
    const posti2a = Number(dest.posti_2a) || 0;
    const subentrati = Number(dest.subentrati_vinc) || 0;

    const isAlta =
      (r27 <= 1.5 || posti2a > 0 || (subentrati >= 2 && r27 <= 2.5)) &&
      gapLinguistico === 0;

    if (isAlta) return 'Alta';

    const isMedia =
      (r27 > 1.5 && r27 <= 3.5 && gapLinguistico <= 4) ||
      (r27 <= 1.5 && gapLinguistico > 0 && gapLinguistico <= 4);

    if (isMedia) return 'Media';

    return 'Contesa';
  }

  function evaluateDestination(dest, allReqs, profile, bandiRegole) {
    const rules = allReqs.filter(r => r.agreement_idx === dest.portale_idx);

    // Su Erasmus Ingegneria il certificato è opzionale in domanda e richiesto eventualmente post-selezione prima della partenza
    const isIngPostSelection = dest.programma_db === 'Erasmus_Ingegneria';

    const ruleResults = rules.map(r => ({
      rule: r,
      check: checkSingleRule(
        r,
        profile,
        isIngPostSelection || r.tipo_vincolo === 'CONDIZIONATO_CORSI'
      )
    }));

    const langScore = computeLanguageScore(dest, rules, profile, bandiRegole);

    if (dest.posti_lm_2728 === 0) {
      return {
        stato: 'NO',
        motivo: '0 posti LM (solo First cycle/Bachelor)',
        ruleResults,
        ...langScore,
        accessibilita: 'Non idonea'
      };
    }

    const groups = new Map();
    for (const rr of ruleResults) {
      const g = rr.rule.gruppo_req || 1;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(rr);
    }

    const g1 = groups.get(1) || [];
    const g2 = groups.get(2) || [];

    let stato = 'NO';
    let motivo = '';

    const g1Passed = g1.some(x => x.check.ok);
    const g1AllOptional = g1.length > 0 && g1.every(x => x.rule.tipo_vincolo === 'OPZIONALE_PUNTEGGIO');

    if (g1AllOptional) {
      if (dest.codice_sede === 'F PARIS270' && !g1Passed) {
        stato = 'COND';
        motivo = 'Facoltativo in domanda UNIPD; ESILV richiede B2 EN post-selezione';
      } else {
        stato = 'SI';
        motivo = g1Passed
          ? `Idoneo (${langScore.pt_lingua}/${langScore.max_lingua_sede} pt in domanda)`
          : 'Certificato opzionale in domanda (0 pt lingua)';
      }
    } else if (g2.length === 0) {
      if (g1Passed) {
        stato = 'SI';
        const matched = g1.find(x => x.check.ok);
        motivo = `${matched.rule.tipo_certificato}: ${matched.check.reason}`;
      } else {
        stato = 'NO';
        motivo = g1.map(x => x.check.reason).slice(0, 2).join(' | ');
      }
    } else {
      const g1AllMandatory = g1.length > 0 && g1.every(x => x.rule.tipo_vincolo === 'OBBLIGATORIO');
      const g2AllMandatory = g2.every(x => x.rule.tipo_vincolo === 'OBBLIGATORIO');
      const g2AllCondCourses = g2.every(x => x.rule.tipo_vincolo === 'CONDIZIONATO_CORSI');
      const g2Passed = g2.some(x => x.check.ok);
      const g1Lang = g1[0]?.rule.lingua;
      const g2Lang = g2[0]?.rule.lingua;

      if (g1AllMandatory && g2AllMandatory) {
        if (g1Passed && g2Passed) {
          stato = 'SI';
          motivo = 'Tutti i requisiti obbligatori soddisfatti';
        } else {
          stato = 'NO';
          const fails = [...g1, ...g2].filter(x => !x.check.ok).map(x => x.check.reason);
          motivo = fails.join(' | ');
        }
      } else if (g2AllCondCourses) {
        if (g1Passed) {
          stato = 'SI';
          motivo = g2Passed
            ? 'Idoneo (inclusi corsi in lingua locale)'
            : `Idoneo per corsi in EN (${g2[0].rule.lingua} richiesto solo per corsi locali)`;
        } else {
          stato = 'NO';
          motivo = g1.map(x => x.check.reason).slice(0, 2).join(' | ');
        }
      } else if (g1Lang !== 'EN' && g2Lang === 'EN') {
        if (g1Passed) {
          stato = 'SI';
          motivo = `Lingua locale ${g1Lang} soddisfatta`;
        } else if (g2Passed) {
          stato = 'COND';
          motivo = `Ammesso con soli corsi EN (0 pt ${g1Lang})`;
        } else {
          stato = 'NO';
          motivo = g2.map(x => x.check.reason).join(' | ');
        }
      } else {
        if (g1Passed || g2Passed) {
          stato = 'SI';
          const matched = [...g1, ...g2].find(x => x.check.ok);
          motivo = `${matched.rule.tipo_certificato}: ${matched.check.reason}`;
        } else {
          stato = 'NO';
          motivo = g1.map(x => x.check.reason).slice(0, 2).join(' | ');
        }
      }
    }

    const accessibilita = computeAccessibility(dest, stato, langScore.gap_linguistico);

    return {
      stato,
      motivo,
      ruleResults,
      ...langScore,
      accessibilita
    };
  }

  const WHATIF_SCENARIOS = [
    { id: 'CLA_B2', label: 'CLA / TAL B2', cert: { lang: 'EN', type: 'CLA_TAL', cefr: 'B2', timing: 'by_deadline', validUnder2Years: true, isOnlineTest: false } },
    { id: 'CLA_C1', label: 'CLA / TAL C1', cert: { lang: 'EN', type: 'CLA_TAL', cefr: 'C1', timing: 'by_deadline', validUnder2Years: true, isOnlineTest: false } },
    { id: 'IELTS_65', label: 'IELTS 6.5 (min 6.0)', cert: { lang: 'EN', type: 'IELTS_ACADEMIC', overall: 6.5, reading: 6.0, listening: 6.0, writing: 6.0, speaking: 6.0, timing: 'by_deadline', validUnder2Years: true, isOnlineTest: false } },
    { id: 'IELTS_70', label: 'IELTS 7.0 (min 6.5)', cert: { lang: 'EN', type: 'IELTS_ACADEMIC', overall: 7.0, reading: 6.5, listening: 6.5, writing: 6.5, speaking: 6.5, timing: 'by_deadline', validUnder2Years: true, isOnlineTest: false } },
    { id: 'IELTS_75', label: 'IELTS 7.5 (min 7.0)', cert: { lang: 'EN', type: 'IELTS_ACADEMIC', overall: 7.5, reading: 7.0, listening: 7.0, writing: 7.0, speaking: 7.0, timing: 'by_deadline', validUnder2Years: true, isOnlineTest: false } },
    { id: 'TOEFL_95', label: 'TOEFL iBT 95 (min 22)', cert: { lang: 'EN', type: 'TOEFL_IBT', overall: 95, reading: 22, listening: 22, writing: 22, speaking: 22, timing: 'by_deadline', validUnder2Years: true, isOnlineTest: false } },
    { id: 'TOEFL_106', label: 'TOEFL iBT 106 (R/L 25, W 27, S 26)', cert: { lang: 'EN', type: 'TOEFL_IBT', overall: 106, reading: 25, listening: 25, writing: 27, speaking: 26, timing: 'by_deadline', validUnder2Years: true, isOnlineTest: false } },
    { id: 'DET_130', label: 'Duolingo DET 130 (min 120)', cert: { lang: 'EN', type: 'DET', overall: 130, minSection: 120, timing: 'by_deadline', validUnder2Years: true, isOnlineTest: false } }
  ];

  function runWhatIfAnalysis(dests, allReqs, currentProfile, bandiRegole) {
    const baseEval = new Map();
    dests.forEach(d => {
      baseEval.set(d.portale_idx, evaluateDestination(d, allReqs, currentProfile, bandiRegole));
    });

    const baseCerts = getCertificationsList(currentProfile);

    return WHATIF_SCENARIOS.map(sc => {
      const simProfile = {
        certifications: [...baseCerts, sc.cert]
      };
      const unlocked = [];
      const improvedGap = [];
      let totalSi = 0;

      dests.forEach(d => {
        const res = evaluateDestination(d, allReqs, simProfile, bandiRegole);
        if (res.stato === 'SI') totalSi++;
        const base = baseEval.get(d.portale_idx);
        if (base.stato !== 'SI' && res.stato === 'SI') {
          unlocked.push(d.nome);
        } else if (base.stato === 'SI' && res.stato === 'SI' && res.gap_linguistico < base.gap_linguistico) {
          improvedGap.push(d.nome);
        }
      });

      return {
        id: sc.id,
        label: sc.label,
        totalSi,
        unlocked,
        improvedGap
      };
    });
  }

  return {
    CEFR_ORDER,
    mapEnglishCertToCefr,
    checkSingleRule,
    evaluateDestination,
    computeAccessibility,
    runWhatIfAnalysis,
    WHATIF_SCENARIOS
  };
}));
