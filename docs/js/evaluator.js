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

  function mapEnglishCertToCefr(en) {
    if (!en || !en.type || en.type === 'NONE') return 'Nessuno';
    const score = Number(en.overall) || 0;
    switch (en.type) {
      case 'CLA_TAL':
        return en.cefr || 'Nessuno';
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
        // DET non è equiparato automaticamente a CEFR UNIPD senza conferma scritta
        if (score >= 130) return 'B2';
        if (score >= 110) return 'B2';
        return 'Nessuno';
      default:
        return 'Nessuno';
    }
  }

  function checkFourSkills(en, rule) {
    const gaps = [];
    const overall = Number(en.overall) || 0;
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

    const useSingleMinSection = en.type === 'DET' || en.type === 'CAMBRIDGE' || en.type === 'PTE_ACADEMIC';

    if (useSingleMinSection) {
      const minSecUser = Number(en.minSection) || 0;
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
          const userVal = Number(en[userKey]) || 0;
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

  function checkSingleRule(rule, profile) {
    const en = profile.english || { type: 'NONE' };

    if (rule.validita_max_anni === 2 && profile.validUnder2Years === false) {
      return { ok: false, reason: 'Certificato > 2 anni (richiesti <= 2 anni)' };
    }
    if (rule.online_ammesso === 'NO' && profile.isOnlineTest === true) {
      return { ok: false, reason: 'Modalità online/Home Edition non ammessa' };
    }

    // Lingue diverse dall'inglese
    if (rule.lingua !== 'EN') {
      const sec = (profile.secondLangs && profile.secondLangs[rule.lingua]) || 'Nessuno';
      if (rule.tipo_certificato === 'CEFR_UNIPD') {
        const ok = cefrAtLeast(sec, rule.livello_cefr);
        return {
          ok,
          reason: ok ? `${rule.lingua} ${sec} >= ${rule.livello_cefr}` : `Richiede ${rule.lingua} ${rule.livello_cefr} (hai ${sec})`
        };
      }
      if (rule.tipo_certificato === 'JLPT') {
        const ok = (JLPT_ORDER[sec] || 0) >= (JLPT_ORDER[rule.livello_cefr] || 0);
        return {
          ok,
          reason: ok ? `JLPT ${sec} >= ${rule.livello_cefr}` : `Richiede JLPT ${rule.livello_cefr} (hai ${sec})`
        };
      }
      if (rule.tipo_certificato === 'KLAT' || rule.tipo_certificato === 'TOPIK') {
        const lvl = Number(sec) || 0;
        const req = Number(rule.score_overall_min) || 4;
        const ok = lvl >= req;
        return {
          ok,
          reason: ok ? `KR Livello ${lvl} >= ${req}` : `Richiede ${rule.tipo_certificato} ${req}`
        };
      }
      if (rule.tipo_certificato === 'HSK') {
        const lvl = Number(sec) || 0;
        const req = Number(rule.score_overall_min) || 6;
        const ok = lvl >= req;
        return {
          ok,
          reason: ok ? `HSK ${lvl} >= ${req}` : `Richiede HSK ${req}`
        };
      }
      if (rule.tipo_certificato === 'PROF_REPORT') {
        const ok = sec === 'PROF_REPORT' || Number(sec) >= 4;
        return {
          ok,
          reason: ok ? 'Assessment report disponibile' : 'Richiede Assessment report docente'
        };
      }
      return { ok: false, reason: `Richiede ${rule.lingua} (${rule.tipo_certificato})` };
    }

    // Lingua inglese
    if (rule.tipo_certificato === 'CEFR_UNIPD') {
      if (en.type === 'NONE') {
        return { ok: false, reason: `Richiede Inglese ${rule.livello_cefr} (nessun certificato)` };
      }
      if (en.type === 'DET') {
        return { ok: false, reason: `DET non equiparato automaticamente a CEFR ${rule.livello_cefr}` };
      }
      const userCefr = mapEnglishCertToCefr(en);
      const ok = cefrAtLeast(userCefr, rule.livello_cefr);
      return {
        ok,
        reason: ok
          ? `Equivalente ${userCefr} >= ${rule.livello_cefr}`
          : `Livello ${userCefr} < ${rule.livello_cefr} richiesto`
      };
    }

    if (rule.tipo_certificato === 'IELTS_ACADEMIC') {
      if (en.type !== 'IELTS_ACADEMIC') return { ok: false, reason: `Richiede IELTS >= ${rule.score_overall_min}` };
      return checkFourSkills(en, rule);
    }

    if (rule.tipo_certificato === 'TOEFL_IBT') {
      if (en.type !== 'TOEFL_IBT') return { ok: false, reason: `Richiede TOEFL iBT >= ${rule.score_overall_min}` };
      return checkFourSkills(en, rule);
    }

    if (rule.tipo_certificato === 'TOEFL_2026') {
      if (en.type !== 'TOEFL_2026') return { ok: false, reason: `Richiede TOEFL 2026 >= ${rule.score_overall_min}` };
      return checkFourSkills(en, rule);
    }

    if (rule.tipo_certificato === 'DET') {
      if (en.type !== 'DET') return { ok: false, reason: `Richiede DET >= ${rule.score_overall_min}` };
      return checkFourSkills(en, rule);
    }

    if (rule.tipo_certificato === 'PTE_ACADEMIC') {
      if (en.type !== 'PTE_ACADEMIC') return { ok: false, reason: `Richiede PTE >= ${rule.score_overall_min}` };
      return checkFourSkills(en, rule);
    }

    if (
      rule.tipo_certificato === 'CAMBRIDGE_FCE' ||
      rule.tipo_certificato === 'CAMBRIDGE_CAE' ||
      rule.tipo_certificato === 'CAMBRIDGE_CPE'
    ) {
      if (en.type !== 'CAMBRIDGE') {
        return { ok: false, reason: `Richiede ${rule.tipo_certificato.replace('_', ' ')}` };
      }
      if (rule.score_overall_min != null) {
        return checkFourSkills(en, rule);
      }
      const userCefr = mapEnglishCertToCefr(en);
      const ok = cefrAtLeast(userCefr, rule.livello_cefr);
      return {
        ok,
        reason: ok ? `Cambridge ${userCefr} >= ${rule.livello_cefr}` : `Cambridge ${userCefr} < ${rule.livello_cefr}`
      };
    }

    return { ok: false, reason: `Richiede ${rule.tipo_certificato}` };
  }

  function computeLanguageScore(dest, rules, profile, bandiRegole) {
    const bandoKey = dest.programma_db;
    const bandoInfo = (bandiRegole && bandiRegole.bandi && bandiRegole.bandi[bandoKey]) || {};
    const scala = bandoInfo.scala_punteggio_lingua || {};
    const maxLingua = scala.max_lingua_principale || 20;
    const puntiPerCefr = scala.punti_per_cefr || { B1: 8, B2: 16, C1: 20, C2: 20 };

    const en = profile.english || { type: 'NONE' };
    let enCefr = mapEnglishCertToCefr(en);
    // Su sedi Ulisse dove DET è esplicitamente accettato, DET >= 130 può valere 16 (B2) o 20 (C1 potenziale)
    if (en.type === 'DET' && Number(en.overall) >= 110) {
      enCefr = 'B2';
    }

    // Verifica se la sede ha una lingua primaria non-EN nel gruppo 1 (es. DE su Ateneo, PT su Sao Paulo)
    const g1 = rules.filter(r => r.gruppo_req === 1);
    const primaryLang = g1.length > 0 ? g1[0].lingua : 'EN';

    let ptLingua = 0;

    if (primaryLang !== 'EN' && bandoKey === 'Erasmus_Ateneo') {
      const localCefr = (profile.secondLangs && profile.secondLangs[primaryLang]) || 'Nessuno';
      const reqLocalCefr = g1[0].livello_cefr || 'B1';
      if (cefrAtLeast(localCefr, reqLocalCefr)) {
        ptLingua = puntiPerCefr[localCefr] || 0;
      } else {
        const bonusEn = scala.punti_lingua_bonus_inglese_su_sedi_non_en || { B1: 6, B2: 8, C1: 10, C2: 10 };
        ptLingua = bonusEn[enCefr] || 0;
      }
    } else if (primaryLang !== 'EN') {
      // Sedi Ulisse / altre con lingua primaria non-EN alternativa o obbligatoria
      const localLevel = (profile.secondLangs && profile.secondLangs[primaryLang]) || 'Nessuno';
      let localPt = 0;
      if (primaryLang === 'JP' && (localLevel === 'N2' || localLevel === 'N1')) localPt = 20;
      else if (['FR', 'DE', 'ES', 'PT'].includes(primaryLang)) localPt = puntiPerCefr[localLevel] || 0;
      const enPt = puntiPerCefr[enCefr] || 0;
      ptLingua = Math.max(localPt, enPt);
    } else {
      ptLingua = puntiPerCefr[enCefr] || 0;
    }

    const gapLinguistico = Math.max(0, maxLingua - ptLingua);
    return {
      pt_lingua: ptLingua,
      max_lingua_sede: maxLingua,
      gap_linguistico: gapLinguistico,
      en_cefr: enCefr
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
    const ruleResults = rules.map(r => ({
      rule: r,
      check: checkSingleRule(r, profile)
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

    // Raggruppa per gruppo_req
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
    const g1AllMandatory = g1.length > 0 && g1.every(x => x.rule.tipo_vincolo === 'OBBLIGATORIO');

    if (g1AllOptional) {
      // Erasmus Ingegneria: facoltativo in domanda; ESILV richiede B2 post-selezione
      if (dest.codice_sede === 'F PARIS270' && !g1Passed) {
        stato = 'COND';
        motivo = 'Facoltativo in domanda UNIPD; ESILV richiede B2 EN post-selezione';
      } else {
        stato = 'SI';
        motivo = g1Passed
          ? `Idoneo (${langScore.pt_lingua}/${langScore.max_lingua_sede} pt lingua)`
          : 'Certificato opzionale in domanda (0 pt lingua)';
      }
    } else if (g2.length === 0) {
      // Un solo gruppo
      if (g1Passed) {
        stato = 'SI';
        const matched = g1.find(x => x.check.ok);
        motivo = `${matched.rule.tipo_certificato}: ${matched.check.reason}`;
      } else {
        stato = 'NO';
        motivo = g1.map(x => x.check.reason).slice(0, 2).join(' | ');
      }
    } else {
      // Due gruppi (1 e 2)
      const g2AllMandatory = g2.every(x => x.rule.tipo_vincolo === 'OBBLIGATORIO');
      const g2AllCondCourses = g2.every(x => x.rule.tipo_vincolo === 'CONDIZIONATO_CORSI');
      const g2Passed = g2.some(x => x.check.ok);
      const g1Lang = g1[0]?.rule.lingua;
      const g2Lang = g2[0]?.rule.lingua;

      if (g1AllMandatory && g2AllMandatory) {
        // Es. Sao Paulo: PT B1 AND EN B2
        if (g1Passed && g2Passed) {
          stato = 'SI';
          motivo = 'Tutti i requisiti obbligatori soddisfatti';
        } else {
          stato = 'NO';
          const fails = [...g1, ...g2].filter(x => !x.check.ok).map(x => x.check.reason);
          motivo = fails.join(' | ');
        }
      } else if (g2AllCondCourses) {
        // Gruppo 1 sufficiente per corsi in EN; Gruppo 2 solo per corsi in lingua locale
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
        // Es. Germania Ateneo (DE o solo corsi EN)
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
        // Gruppi alternativi OR (es. Hitotsubashi EN or JP, Yonsei EN or KR)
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
    {
      id: 'CLA_B2',
      label: 'CLA / TAL B2',
      english: { type: 'CLA_TAL', cefr: 'B2' }
    },
    {
      id: 'CLA_C1',
      label: 'CLA / TAL C1',
      english: { type: 'CLA_TAL', cefr: 'C1' }
    },
    {
      id: 'IELTS_65',
      label: 'IELTS 6.5 (min 6.0)',
      english: { type: 'IELTS_ACADEMIC', overall: 6.5, reading: 6.0, listening: 6.0, writing: 6.0, speaking: 6.0 }
    },
    {
      id: 'IELTS_70',
      label: 'IELTS 7.0 (min 6.5)',
      english: { type: 'IELTS_ACADEMIC', overall: 7.0, reading: 6.5, listening: 6.5, writing: 6.5, speaking: 6.5 }
    },
    {
      id: 'IELTS_75',
      label: 'IELTS 7.5 (min 7.0)',
      english: { type: 'IELTS_ACADEMIC', overall: 7.5, reading: 7.0, listening: 7.0, writing: 7.0, speaking: 7.0 }
    },
    {
      id: 'TOEFL_95',
      label: 'TOEFL iBT 95 (min 22)',
      english: { type: 'TOEFL_IBT', overall: 95, reading: 22, listening: 22, writing: 22, speaking: 22 }
    },
    {
      id: 'TOEFL_106',
      label: 'TOEFL iBT 106 (R/L 25, W 27, S 26)',
      english: { type: 'TOEFL_IBT', overall: 106, reading: 25, listening: 25, writing: 27, speaking: 26 }
    },
    {
      id: 'DET_130',
      label: 'Duolingo DET 130 (min 120)',
      english: { type: 'DET', overall: 130, minSection: 120 }
    }
  ];

  function runWhatIfAnalysis(dests, allReqs, currentProfile, bandiRegole) {
    const baseEval = new Map();
    dests.forEach(d => {
      baseEval.set(d.portale_idx, evaluateDestination(d, allReqs, currentProfile, bandiRegole));
    });

    return WHATIF_SCENARIOS.map(sc => {
      const simProfile = {
        ...currentProfile,
        english: sc.english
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
