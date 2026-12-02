(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.UnipdEvaluator = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CEFR_ORDER = { '': 0, 'Nessuno': 0, 'A1': 1, 'A2': 2, 'B1': 3, 'B2': 4, 'C1': 5, 'C2': 6 };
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

  function getCertValidity(cert) {
    if (cert && cert.validity) return cert.validity;
    if (cert && cert.validUnder2Years === false) return '2_to_5y';
    return 'under_2y';
  }

  function checkCertAgainstRule(cert, rule) {
    if (!cert || cert.lang !== rule.lingua) {
      return { ok: false, applicable: false, reason: '' };
    }

    const val = getCertValidity(cert);
    if (val === 'over_5y') {
      return { ok: false, applicable: true, reason: 'Certificato > 5 anni (scaduto al 30/06/2027)' };
    }
    if (rule.validita_max_anni === 2 && val !== 'under_2y') {
      return { ok: false, applicable: true, reason: 'Certificato > 2 anni (la sede partner richiede <= 2 anni)' };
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
      const timingNote = passed.cert.timing === 'before_departure' ? ' (dopo candidatura)' : '';
      return { ok: true, reason: passed.res.reason + timingNote, timing: passed.cert.timing };
    }

    // Verifica se fallisce solo perché l'utente ha inserito il certificato come "before_departure"
    if (!allowBeforeDeparture) {
      const depOnly = certs.filter(c => c.timing === 'before_departure');
      if (depOnly.some(c => checkCertAgainstRule(c, rule).ok)) {
        return {
          ok: false,
          reason: 'Certificato previsto dopo la candidatura (richiesto già in domanda)'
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

  const LANG_NAME_TO_CODE = {
    'Inglese': 'EN',
    'Francese': 'FR',
    'Tedesco': 'DE',
    'Spagnolo': 'ES',
    'Portoghese': 'PT',
    'Olandese': 'NL',
    'Giapponese': 'JP',
    'Coreano': 'KR',
    'Cinese': 'ZH'
  };

  const SCALE_20 = { Nessuno: 0, A1: 4, A2: 8, B1: 12, B2: 16, C1: 20, C2: 20 };
  const SCALE_10 = { Nessuno: 0, A1: 2, A2: 4, B1: 6, B2: 8, C1: 10, C2: 10 };

  const ING_COUNTRY_BONUS_LANG = {
    'Francia': 'FR',
    'France': 'FR',
    'Germania': 'DE',
    'Germany': 'DE',
    'Spagna': 'ES',
    'Paesi Bassi': 'NL'
  };

  function parseLangCodes(str) {
    if (!str) return [];
    const codes = [];
    for (const [name, code] of Object.entries(LANG_NAME_TO_CODE)) {
      if (str.includes(name)) codes.push(code);
    }
    return codes;
  }

  function getBestLangPoints(langCode, appCerts, scaleMap) {
    let best = 0;
    for (const c of appCerts) {
      if (c.lang !== langCode) continue;
      let pt = 0;
      if (langCode === 'EN') {
        const cefr = mapEnglishCertToCefr(c);
        pt = scaleMap[cefr] || 0;
      } else if (['FR', 'DE', 'ES', 'PT', 'NL'].includes(langCode)) {
        pt = scaleMap[c.cefr] || 0;
      } else if (langCode === 'JP') {
        if (c.cefr === 'N1' || c.cefr === 'N2') pt = scaleMap.C1 || 0;
      } else if (langCode === 'KR') {
        if (c.type === 'PROF_REPORT' || (Number(c.overall) || 0) >= 4) pt = scaleMap.C1 || 0;
      } else if (langCode === 'ZH') {
        if ((Number(c.overall) || 0) >= 5) pt = scaleMap.C1 || 0;
      }
      if (pt > best) best = pt;
    }
    return best;
  }

  const CODE_TO_LANG_NAME = {
    EN: 'Inglese',
    FR: 'Francese',
    DE: 'Tedesco',
    ES: 'Spagnolo',
    PT: 'Portoghese',
    NL: 'Olandese',
    JP: 'Giapponese',
    KR: 'Coreano',
    ZH: 'Cinese'
  };

  function computeLanguageScore(dest, rules, profile, bandiRegole, bolliniEntry) {
    const bandoKey = dest.programma_db;
    const destAcceptsDet = rules.some(r => r.tipo_certificato === 'DET');

    // Solo certificati posseduti/entro domanda, non scaduti (>5 anni) e accettati dalla sede (es. DET solo dove previsto)
    const appCerts = getCertificationsList(profile).filter(c => {
      if (c.timing === 'before_departure') return false;
      if (getCertValidity(c) === 'over_5y') return false;
      if (c.type === 'DET' && !destAcceptsDet) return false;
      return true;
    });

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

    let pt20 = 0;
    let pt10 = 0;
    const maxLingua = 20;
    let bonusLangLabel = '';

    if (bandoKey === 'Erasmus_Ingegneria') {
      // Regola Scuola di Ingegneria: 20 pt sempre Inglese; 10 pt bonus sulla lingua del Paese
      pt20 = getBestLangPoints('EN', appCerts, SCALE_20);
      const bonusLang = ING_COUNTRY_BONUS_LANG[dest.paese];
      if (bonusLang) {
        bonusLangLabel = CODE_TO_LANG_NAME[bonusLang] || bonusLang;
        pt10 = getBestLangPoints(bonusLang, appCerts, SCALE_10);
      }
    } else if (bolliniEntry) {
      const codes20 = parseLangCodes(bolliniEntry.lingua_20pt);
      if (codes20.length > 0) {
        pt20 = Math.max(...codes20.map(code => getBestLangPoints(code, appCerts, SCALE_20)));
      } else {
        pt20 = getBestLangPoints('EN', appCerts, SCALE_20);
      }

      const l10 = bolliniEntry.lingua_10pt || '';
      const isOptionalOther = l10.includes('se previsto') || l10.includes('eventuale') || l10.startsWith('Nessuna') || l10.startsWith('N/A');
      if (!isOptionalOther) {
        const codes10 = parseLangCodes(l10);
        if (codes10.length > 0) {
          bonusLangLabel = codes10.map(c => CODE_TO_LANG_NAME[c] || c).join('/');
          pt10 = Math.max(...codes10.map(code => getBestLangPoints(code, appCerts, SCALE_10)));
        }
      }
    } else {
      const g1 = rules.filter(r => r.gruppo_req === 1);
      const primaryLang = g1.length > 0 ? g1[0].lingua : 'EN';
      pt20 = getBestLangPoints(primaryLang, appCerts, SCALE_20);
    }

    const ptLingua = pt20 + pt10;
    // Il Gap è calcolato rispetto ai 20 pt principali: non avere la lingua bonus non penalizza
    const gapLinguistico = Math.max(0, maxLingua - pt20);
    return {
      pt_lingua: ptLingua,
      pt_20: pt20,
      pt_10: pt10,
      max_lingua_sede: maxLingua,
      bonus_lang_label: bonusLangLabel,
      gap_linguistico: gapLinguistico,
      en_cefr: bestEnCefr
    };
  }

  function computeAccessibility(dest, stato, gapLinguistico, pt10) {
    if (stato === 'NO') return { accessibilita: 'Non idonea', boostedByBonus: false };
    if (stato === 'COND') return { accessibilita: 'Contesa', boostedByBonus: false };

    const r27 = dest.r_2728_proiettato != null ? Number(dest.r_2728_proiettato) : 99;
    const posti2a = Number(dest.posti_2a) || 0;
    const subentrati = Number(dest.subentrati_vinc) || 0;

    let base = 'Contesa';
    const isAlta =
      (r27 <= 1.5 || posti2a > 0 || (subentrati >= 2 && r27 <= 2.5)) &&
      gapLinguistico === 0;

    if (isAlta) {
      base = 'Alta';
    } else {
      const isMedia =
        (r27 > 1.5 && r27 <= 3.5 && gapLinguistico <= 4) ||
        (r27 <= 1.5 && gapLinguistico > 0 && gapLinguistico <= 4);
      if (isMedia) base = 'Media';
    }

    // Vantaggio asimmetrico della lingua bonus (pt10 >= 6, cioè B1+):
    // quasi nessuno possiede la seconda lingua, quindi chi ce l'ha ottiene un boost di accessibilità
    const bonus = Number(pt10) || 0;
    if (gapLinguistico === 0 && bonus >= 6) {
      if (base === 'Media') {
        return { accessibilita: 'Alta', boostedByBonus: true };
      }
      if (base === 'Contesa') {
        if (bonus >= 8 && r27 <= 6.0) {
          return { accessibilita: 'Alta', boostedByBonus: true };
        }
        return { accessibilita: 'Media', boostedByBonus: true };
      }
    }

    return { accessibilita: base, boostedByBonus: false };
  }

  function evaluateDestination(dest, allReqs, profile, bandiRegole, bolliniEntry) {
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

    const langScore = computeLanguageScore(dest, rules, profile, bandiRegole, bolliniEntry);

    if (dest.posti_lm_2728 === 0) {
      return {
        stato: 'NO',
        motivo: '0 posti LM (solo First cycle/Bachelor)',
        ruleResults,
        ...langScore,
        accessibilita: 'Non idonea',
        boostedByBonus: false
      };
    }

    if (dest.codice_sede === 'F PARIS270' && profile && profile.curriculum === 'MMES') {
      return {
        stato: 'NO',
        motivo: 'Riservato a Financial Engineering (non ammesso per Mathematical Modelling for Engineering and Science)',
        ruleResults,
        ...langScore,
        accessibilita: 'Non idonea',
        boostedByBonus: false
      };
    }

    if (
      profile &&
      profile.activityMode === 'EXAMS' &&
      (dest.n_accordo === '2260' || (dest.note_esami || '').toLowerCase().includes('only thesis'))
    ) {
      return {
        stato: 'NO',
        motivo: 'Accordo solo tesi (hai selezionato solo esami/corsi)',
        ruleResults,
        ...langScore,
        accessibilita: 'Non idonea',
        boostedByBonus: false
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

    const { accessibilita, boostedByBonus } = computeAccessibility(dest, stato, langScore.gap_linguistico, langScore.pt_10);

    const isEn = profile && profile.uiLang === 'en';
    const tr = text => {
      if (!isEn || !text) return text;
      return text
        .replace(/Soddisfatto/g, 'Met')
        .replace(/\(dopo candidatura\)/g, '(after applying)')
        .replace(/Certificato previsto dopo la candidatura \(richiesto già in domanda\)/g, 'Certificate planned after applying (required at application time)')
        .replace(/Certificato > 5 anni \(scaduto al 30\/06\/2027\)/g, 'Certificate > 5 years (expired as of 30/06/2027)')
        .replace(/Certificato > 2 anni \(la sede partner richiede <= 2 anni\)/g, 'Certificate > 2 years (partner requires <= 2 years)')
        .replace(/Modalità online\/Home Edition non ammessa/g, 'Online/Home Edition not accepted')
        .replace(/DET non equiparato automaticamente a CEFR/g, 'DET not automatically mapped to CEFR')
        .replace(/Equivalente /g, 'Equivalent ')
        .replace(/Livello ([^ ]+) < ([^ ]+) richiesto/g, 'Level $1 < $2 required')
        .replace(/Min sezione /g, 'Min section ')
        .replace(/Richiede /g, 'Requires ')
        .replace(/ \(hai /g, ' (you have ')
        .replace(/Assessment report disponibile/g, 'Assessment report available')
        .replace(/Richiede Assessment report docente/g, 'Requires professor assessment report')
        .replace(/Idoneo \((\d+\/\d+) pt in domanda\)/g, 'Eligible ($1 pts at application)')
        .replace(/Certificato opzionale in domanda \(0 pt lingua\)/g, 'Optional at application (0 lang pts)')
        .replace(/Facoltativo in domanda UNIPD; ESILV richiede B2 EN post-selezione/g, 'Optional at UNIPD application; ESILV requires B2 EN post-selection')
        .replace(/Tutti i requisiti obbligatori soddisfatti/g, 'All mandatory requirements met')
        .replace(/Idoneo \(inclusi corsi in lingua locale\)/g, 'Eligible (including local-language courses)')
        .replace(/Idoneo per corsi in EN \(([^ ]+) richiesto solo per corsi locali\)/g, 'Eligible for EN courses ($1 required for local courses only)')
        .replace(/Lingua locale ([^ ]+) soddisfatta/g, 'Local language $1 met')
        .replace(/Ammesso con soli corsi EN \(0 pt ([^)]+)\)/g, 'Admitted for EN courses only (0 pts $1)');
    };

    if (isEn) {
      ruleResults.forEach(rr => { rr.check.reason = tr(rr.check.reason); });
    }

    return {
      stato,
      motivo: tr(motivo),
      ruleResults,
      ...langScore,
      accessibilita,
      boostedByBonus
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

  function runWhatIfAnalysis(dests, allReqs, currentProfile, bandiRegole, bolliniMap) {
    const baseEval = new Map();
    dests.forEach(d => {
      const bEntry = bolliniMap ? bolliniMap.get(d.portale_idx) : null;
      baseEval.set(d.portale_idx, evaluateDestination(d, allReqs, currentProfile, bandiRegole, bEntry));
    });

    const baseCerts = getCertificationsList(currentProfile);

    return WHATIF_SCENARIOS.map(sc => {
      const simProfile = {
        curriculum: currentProfile.curriculum,
        activityMode: currentProfile.activityMode,
        certifications: [...baseCerts, sc.cert]
      };
      const unlocked = [];
      const improvedGap = [];
      let totalSi = 0;

      dests.forEach(d => {
        const bEntry = bolliniMap ? bolliniMap.get(d.portale_idx) : null;
        const res = evaluateDestination(d, allReqs, simProfile, bandiRegole, bEntry);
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
