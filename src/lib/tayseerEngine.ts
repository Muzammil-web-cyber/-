export const SEEGHA_14_LABELS: string[] = [
  'واحد مذکر غائب',
  'تثنیہ مذکر غائب',
  'جمع مذکر غائب',
  'واحد مؤنث غائب',
  'تثنیہ مؤنث غائب',
  'جمع مؤنث غائب',
  'واحد مذکر حاضر',
  'تثنیہ مذکر حاضر',
  'جمع مذکر حاضر',
  'واحد مؤنث حاضر',
  'تثنیہ مؤنث حاضر',
  'جمع مؤنث حاضر',
  'واحد متکلم',
  'جمع متکلم',
];

export const SEEGHA_14_MEANING_UR: string[] = [
  'ایک مرد (غائب)',
  'دو مرد (غائب)',
  'سب مرد (غائب)',
  'ایک عورت (غائب)',
  'دو عورتیں (غائب)',
  'سب عورتیں (غائب)',
  'تو ایک مرد (حاضر)',
  'تم دو مرد (حاضر)',
  'تم سب مرد (حاضر)',
  'تو ایک عورت (حاضر)',
  'تم دو عورتیں (حاضر)',
  'تم سب عورتیں (حاضر)',
  'میں (مذکر/مؤنث)',
  'ہم سب (مذکر/مؤنث)',
];

export const AMR_HADIR_6_LABELS: string[] = [
  'واحد مذکر حاضر',
  'تثنیہ مذکر حاضر',
  'جمع مذکر حاضر',
  'واحد مؤنث حاضر',
  'تثنیہ مؤنث حاضر',
  'جمع مؤنث حاضر',
];

export const GHAIB_MUTAKALLIM_8_LABELS: string[] = [
  'واحد مذکر غائب',
  'تثنیہ مذکر غائب',
  'جمع مذکر غائب',
  'واحد مؤنث غائب',
  'تثنیہ مؤنث غائب',
  'جمع مؤنث غائب',
  'واحد متکلم',
  'جمع متکلم',
];

export const KHAFIYAH_8_INDICES = [0, 2, 3, 6, 8, 9, 12, 13] as const;

export const ISM_6_LABELS: string[] = [
  'واحد مذکر',
  'تثنیہ مذکر',
  'جمع مذکر',
  'واحد مؤنث',
  'تثنیہ مؤنث',
  'جمع مؤنث',
];

const KAANA_14 = [
  'كَانَ',
  'كَانَا',
  'كَانُوا',
  'كَانَتْ',
  'كَانَتَا',
  'كُنَّ',
  'كُنْتَ',
  'كُنْتُمَا',
  'كُنْتُمْ',
  'كُنْتِ',
  'كُنْتُمَا',
  'كُنْتُنَّ',
  'كُنْتُ',
  'كُنَّا',
];

export type TayseerCategoryId =
  | 'thulathi_mujarrad'
  | 'thulathi_mazeed'
  | 'rubai_mujarrad'
  | 'rubai_mazeed'
  | 'mulhaq'
  | 'ghair_sahih';

export interface TayseerForm {
  arabic: string;
  label: string;
  meaningHint?: string;
}

export interface TayseerTable {
  id: string;
  number: string;
  group: 'maadi' | 'mudari' | 'amr_nahi' | 'mushtaq';
  title: string;
  note?: string;
  forms: TayseerForm[];
}

export interface TayseerVerbSpec {
  id: string;
  order: number;
  category: TayseerCategoryId;
  categoryTitle: string;
  babName: string;
  wazn: string;
  verbTitle: string;
  root: string;
  masdar: string;
  meaning: string;
  khasiyatUr: string;
  isLazim?: boolean;
  /** Note displayed if majhool is normally only used with a preposition */
  lazimNote?: string;
  /** For strictly sound verbs, pass stems directly; for irregular verbs, pass verified arrays */
  maadiActive14: string[];
  maadiPassive14?: string[];
  mudariActive14: string[];
  mudariPassive14?: string[];
  mudariJazmActive14: string[];
  mudariJazmPassive14?: string[];
  mudariNasbActive14: string[];
  mudariNasbPassive14?: string[];
  mudariThaqeelActive14: string[];
  mudariThaqeelPassive14?: string[];
  mudariKhafeefActive8: string[];
  mudariKhafeefPassive8?: string[];
  amrHadirActive6: string[];
  amrHadirPassive6?: string[];
  amrThaqeelHadir6: string[];
  amrKhafeefHadir3: string[];
  ismFail6?: string[];
  ismFailNote?: string;
  sifatMushabbaha6?: string[];
  sifatMushabbahaNote?: string;
  ismMafool6?: string[];
  ismMafoolNote?: string;
}

/** Build standard sound 14 maadi forms from un-suffixed stem (e.g. "نَصَر") */
export function maadiFromStem(stem: string): string[] {
  return [
    `${stem}َ`,
    `${stem}َا`,
    `${stem}ُوا`,
    `${stem}َتْ`,
    `${stem}َتَا`,
    `${stem}ْنَ`,
    `${stem}ْتَ`,
    `${stem}ْتُمَا`,
    `${stem}ْتُمْ`,
    `${stem}ْتِ`,
    `${stem}ْتُمَا`,
    `${stem}ْتُنَّ`,
    `${stem}ْتُ`,
    `${stem}ْنَا`,
  ];
}

/** Build standard sound 14 mudari marfoo forms from stem (e.g. "نْصُر" with prefixes) */
export function mudariFromStem(
  stem: string,
  y = 'يَ',
  t = 'تَ',
  a = 'أَ',
  n = 'نَ'
): string[] {
  return [
    `${y}${stem}ُ`,
    `${y}${stem}َانِ`,
    `${y}${stem}ُونَ`,
    `${t}${stem}ُ`,
    `${t}${stem}َانِ`,
    `${y}${stem}ْنَ`,
    `${t}${stem}ُ`,
    `${t}${stem}َانِ`,
    `${t}${stem}ُونَ`,
    `${t}${stem}ِينَ`,
    `${t}${stem}َانِ`,
    `${t}${stem}ْنَ`,
    `${a}${stem}ُ`,
    `${n}${stem}ُ`,
  ];
}

/** Build standard sound 14 mudari majzoom forms */
export function jazmFromStem(
  stem: string,
  y = 'يَ',
  t = 'تَ',
  a = 'أَ',
  n = 'نَ'
): string[] {
  return [
    `${y}${stem}ْ`,
    `${y}${stem}َا`,
    `${y}${stem}ُوا`,
    `${t}${stem}ْ`,
    `${t}${stem}َا`,
    `${y}${stem}ْنَ`,
    `${t}${stem}ْ`,
    `${t}${stem}َا`,
    `${t}${stem}ُوا`,
    `${t}${stem}ِي`,
    `${t}${stem}َا`,
    `${t}${stem}ْنَ`,
    `${a}${stem}ْ`,
    `${n}${stem}ْ`,
  ];
}

/** Build standard sound 14 mudari mansoob forms */
export function nasbFromStem(
  stem: string,
  y = 'يَ',
  t = 'تَ',
  a = 'أَ',
  n = 'نَ'
): string[] {
  return [
    `${y}${stem}َ`,
    `${y}${stem}َا`,
    `${y}${stem}ُوا`,
    `${t}${stem}َ`,
    `${t}${stem}َا`,
    `${y}${stem}ْنَ`,
    `${t}${stem}َ`,
    `${t}${stem}َا`,
    `${t}${stem}ُوا`,
    `${t}${stem}ِي`,
    `${t}${stem}َا`,
    `${t}${stem}ْنَ`,
    `${a}${stem}َ`,
    `${n}${stem}َ`,
  ];
}

/** Build standard sound 14 lam-ta'keed + noon thaqeelah forms */
export function thaqeelFromStem(
  stem: string,
  y = 'يَ',
  t = 'تَ',
  a = 'أَ',
  n = 'نَ'
): string[] {
  return [
    `لَ${y}${stem}َنَّ`,
    `لَ${y}${stem}َانِّ`,
    `لَ${y}${stem}ُنَّ`,
    `لَ${t}${stem}َنَّ`,
    `لَ${t}${stem}َانِّ`,
    `لَ${y}${stem}ْنَانِّ`,
    `لَ${t}${stem}َنَّ`,
    `لَ${t}${stem}َانِّ`,
    `لَ${t}${stem}ُنَّ`,
    `لَ${t}${stem}ِنَّ`,
    `لَ${t}${stem}َانِّ`,
    `لَ${t}${stem}ْنَانِّ`,
    `لَ${a}${stem}َنَّ`,
    `لَ${n}${stem}َنَّ`,
  ];
}

/** Build standard sound 8 lam-ta'keed + noon khafeefah forms */
export function khafeefFromStem(
  stem: string,
  y = 'يَ',
  t = 'تَ',
  a = 'أَ',
  n = 'نَ'
): string[] {
  return [
    `لَ${y}${stem}َنْ`,
    `لَ${y}${stem}ُنْ`,
    `لَ${t}${stem}َنْ`,
    `لَ${t}${stem}َنْ`,
    `لَ${t}${stem}ُنْ`,
    `لَ${t}${stem}ِنْ`,
    `لَ${a}${stem}َنْ`,
    `لَ${n}${stem}َنْ`,
  ];
}

/** Build standard sound 6 amr hadir active forms from imperative prefix+stem (e.g. "اُنْصُر") */
export function amr6FromStem(amrStem: string): string[] {
  return [
    `${amrStem}ْ`,
    `${amrStem}َا`,
    `${amrStem}ُوا`,
    `${amrStem}ِي`,
    `${amrStem}َا`,
    `${amrStem}ْنَ`,
  ];
}

/** Build standard sound 6 amr hadir thaqeelah forms */
export function amrThaqeel6FromStem(amrStem: string): string[] {
  return [
    `${amrStem}َنَّ`,
    `${amrStem}َانِّ`,
    `${amrStem}ُنَّ`,
    `${amrStem}ِنَّ`,
    `${amrStem}َانِّ`,
    `${amrStem}ْنَانِّ`,
  ];
}

/** Build standard sound 3 amr hadir khafeefah forms */
export function amrKhafeef3FromStem(amrStem: string): string[] {
  return [`${amrStem}َنْ`, `${amrStem}ُنْ`, `${amrStem}ِنْ`];
}

/** Build standard sound 6 participle forms from singular stem (e.g. "نَاصِر" -> نَاصِرٌ etc.) */
export function ism6FromStem(sg: string, femPlural?: string): string[] {
  return [
    `${sg}ٌ`,
    `${sg}َانِ`,
    `${sg}ُونَ`,
    `${sg}َةٌ`,
    `${sg}َتَانِ`,
    femPlural ?? `${sg}َاتٌ`,
  ];
}

/** Map 14 forms cleanly with Urdu grammatical labels and meanings */
function map14(forms: string[], prefix = '', verbMeaning?: string): TayseerForm[] {
  return forms.map((f, i) => ({
    arabic: prefix ? `${prefix} ${f}` : f,
    label: SEEGHA_14_LABELS[i],
    meaningHint: verbMeaning ? `${SEEGHA_14_MEANING_UR[i]} — ${verbMeaning}` : SEEGHA_14_MEANING_UR[i],
  }));
}

function mapPair14(lead: string[], verbs: string[], prefix = ''): TayseerForm[] {
  return verbs.map((v, i) => ({
    arabic: prefix ? `${prefix} ${lead[i]} ${v}` : `${lead[i]} ${v}`,
    label: SEEGHA_14_LABELS[i],
    meaningHint: SEEGHA_14_MEANING_UR[i],
  }));
}

function map8(forms: string[], labels: string[]): TayseerForm[] {
  return forms.map((arabic, i) => ({
    arabic,
    label: labels[i],
    meaningHint: labels[i],
  }));
}

/** Build the complete ordered tables for any verified verb per تيسير أبواب الصرف */
export function buildTayseerTables(spec: TayseerVerbSpec): TayseerTable[] {
  const tables: TayseerTable[] = [];
  const hasPassive = Boolean(spec.maadiPassive14 && spec.mudariPassive14);

  // ——— 1..14: ماضی کی گردانیں ———
  tables.push({
    id: 'maadi_mutlaq_pos_act',
    number: '۱',
    group: 'maadi',
    title: 'ماضی مطلق مثبت معروف',
    forms: map14(spec.maadiActive14, '', spec.meaning),
  });

  if (spec.maadiPassive14) {
    tables.push({
      id: 'maadi_mutlaq_pos_pass',
      number: '۲',
      group: 'maadi',
      title: 'ماضی مطلق مثبت مجہول',
      forms: map14(spec.maadiPassive14),
    });
  } else if (spec.lazimNote) {
    tables.push({
      id: 'maadi_mutlaq_pos_pass',
      number: '۲',
      group: 'maadi',
      title: 'ماضی مطلق مثبت مجہول',
      note: spec.lazimNote,
      forms: [],
    });
  }

  tables.push({
    id: 'maadi_mutlaq_neg_act',
    number: '۳',
    group: 'maadi',
    title: 'ماضی مطلق منفی معروف',
    forms: map14(spec.maadiActive14, 'مَا'),
  });

  if (spec.maadiPassive14) {
    tables.push({
      id: 'maadi_mutlaq_neg_pass',
      number: '۴',
      group: 'maadi',
      title: 'ماضی مطلق منفی مجہول',
      forms: map14(spec.maadiPassive14, 'مَا'),
    });
  }

  tables.push({
    id: 'maadi_qareeb_pos_act',
    number: '۵ (أ)',
    group: 'maadi',
    title: 'ماضی قریب مثبت معروف',
    forms: map14(spec.maadiActive14, 'قَدْ'),
  });

  if (spec.maadiPassive14) {
    tables.push({
      id: 'maadi_qareeb_pos_pass',
      number: '۵ (ب)',
      group: 'maadi',
      title: 'ماضی قریب مثبت مجہول',
      forms: map14(spec.maadiPassive14, 'قَدْ'),
    });
  }

  tables.push({
    id: 'maadi_qareeb_neg_act',
    number: '۶ (أ)',
    group: 'maadi',
    title: 'ماضی قریب منفی معروف',
    note: 'درسی اصطلاح کے مطابق «قَدْ مَا» کے ساتھ ماضی قریب منفی۔',
    forms: map14(spec.maadiActive14, 'قَدْ مَا'),
  });

  if (spec.maadiPassive14) {
    tables.push({
      id: 'maadi_qareeb_neg_pass',
      number: '۶ (ب)',
      group: 'maadi',
      title: 'ماضی قریب منفی مجہول',
      forms: map14(spec.maadiPassive14, 'قَدْ مَا'),
    });
  }

  tables.push({
    id: 'maadi_baeed_pos_act',
    number: '۷ (أ)',
    group: 'maadi',
    title: 'ماضی بعید مثبت معروف',
    forms: mapPair14(KAANA_14, spec.maadiActive14),
  });

  if (spec.maadiPassive14) {
    tables.push({
      id: 'maadi_baeed_pos_pass',
      number: '۷ (ب)',
      group: 'maadi',
      title: 'ماضی بعید مثبت مجہول',
      forms: mapPair14(KAANA_14, spec.maadiPassive14),
    });
  }

  tables.push({
    id: 'maadi_baeed_neg_act',
    number: '۸ (أ)',
    group: 'maadi',
    title: 'ماضی بعید منفی معروف',
    forms: mapPair14(KAANA_14, spec.maadiActive14, 'مَا'),
  });

  if (spec.maadiPassive14) {
    tables.push({
      id: 'maadi_baeed_neg_pass',
      number: '۸ (ب)',
      group: 'maadi',
      title: 'ماضی بعید منفی مجہول',
      forms: mapPair14(KAANA_14, spec.maadiPassive14, 'مَا'),
    });
  }

  tables.push({
    id: 'maadi_istimrari_pos_act',
    number: '۹ (أ)',
    group: 'maadi',
    title: 'ماضی استمراری مثبت معروف',
    forms: mapPair14(KAANA_14, spec.mudariActive14),
  });

  if (spec.mudariPassive14) {
    tables.push({
      id: 'maadi_istimrari_pos_pass',
      number: '۹ (ب)',
      group: 'maadi',
      title: 'ماضی استمراری مثبت مجہول',
      forms: mapPair14(KAANA_14, spec.mudariPassive14),
    });
  }

  tables.push({
    id: 'maadi_istimrari_neg_act',
    number: '۱۰ (أ)',
    group: 'maadi',
    title: 'ماضی استمراری منفی معروف',
    forms: mapPair14(KAANA_14, spec.mudariActive14, 'مَا'),
  });

  if (spec.mudariPassive14) {
    tables.push({
      id: 'maadi_istimrari_neg_pass',
      number: '۱۰ (ب)',
      group: 'maadi',
      title: 'ماضی استمراری منفی مجہول',
      forms: mapPair14(KAANA_14, spec.mudariPassive14, 'مَا'),
    });
  }

  tables.push({
    id: 'maadi_ihtimali_pos_act',
    number: '۱۱ (أ)',
    group: 'maadi',
    title: 'ماضی احتمالی مثبت معروف',
    forms: map14(spec.maadiActive14, 'لَعَلَّمَا'),
  });

  if (spec.maadiPassive14) {
    tables.push({
      id: 'maadi_ihtimali_pos_pass',
      number: '۱۱ (ب)',
      group: 'maadi',
      title: 'ماضی احتمالی مثبت مجہول',
      forms: map14(spec.maadiPassive14, 'لَعَلَّمَا'),
    });
  }

  tables.push({
    id: 'maadi_ihtimali_neg_act',
    number: '۱۲ (أ)',
    group: 'maadi',
    title: 'ماضی احتمالی منفی معروف',
    forms: map14(spec.maadiActive14, 'لَعَلَّمَا مَا'),
  });

  if (spec.maadiPassive14) {
    tables.push({
      id: 'maadi_ihtimali_neg_pass',
      number: '۱۲ (ب)',
      group: 'maadi',
      title: 'ماضی احتمالی منفی مجہول',
      forms: map14(spec.maadiPassive14, 'لَعَلَّمَا مَا'),
    });
  }

  tables.push({
    id: 'maadi_tamannai_pos_act',
    number: '۱۳ (أ)',
    group: 'maadi',
    title: 'ماضی تمنائی مثبت معروف',
    forms: map14(spec.maadiActive14, 'لَيْتَمَا'),
  });

  if (spec.maadiPassive14) {
    tables.push({
      id: 'maadi_tamannai_pos_pass',
      number: '۱۳ (ب)',
      group: 'maadi',
      title: 'ماضی تمنائی مثبت مجہول',
      forms: map14(spec.maadiPassive14, 'لَيْتَمَا'),
    });
  }

  tables.push({
    id: 'maadi_tamannai_neg_act',
    number: '۱۴ (أ)',
    group: 'maadi',
    title: 'ماضی تمنائی منفی معروف',
    forms: map14(spec.maadiActive14, 'لَيْتَمَا مَا'),
  });

  if (spec.maadiPassive14) {
    tables.push({
      id: 'maadi_tamannai_neg_pass',
      number: '۱۴ (ب)',
      group: 'maadi',
      title: 'ماضی تمنائی منفی مجہول',
      forms: map14(spec.maadiPassive14, 'لَيْتَمَا مَا'),
    });
  }

  // ——— 15..25: مضارع کی گردانیں ———
  tables.push({
    id: 'mudari_pos_act',
    number: '۱۵',
    group: 'mudari',
    title: 'مضارع مثبت معروف',
    forms: map14(spec.mudariActive14, '', spec.meaning),
  });

  if (spec.mudariPassive14) {
    tables.push({
      id: 'mudari_pos_pass',
      number: '۱۶',
      group: 'mudari',
      title: 'مضارع مثبت مجہول',
      forms: map14(spec.mudariPassive14),
    });
  }

  tables.push({
    id: 'mudari_neg_act',
    number: '۱۷',
    group: 'mudari',
    title: 'مضارع منفی معروف',
    forms: map14(spec.mudariActive14, 'لَا'),
  });

  if (spec.mudariPassive14) {
    tables.push({
      id: 'mudari_neg_pass',
      number: '۱۸',
      group: 'mudari',
      title: 'مضارع منفی مجہول',
      forms: map14(spec.mudariPassive14, 'لَا'),
    });
  }

  tables.push({
    id: 'nafi_jahd_act',
    number: '۱۹',
    group: 'mudari',
    title: 'نفی جحد بلم جازمہ معروف',
    forms: map14(spec.mudariJazmActive14, 'لَمْ'),
  });

  if (spec.mudariJazmPassive14) {
    tables.push({
      id: 'nafi_jahd_pass',
      number: '۲۰',
      group: 'mudari',
      title: 'نفی جحد بلم جازمہ مجہول',
      forms: map14(spec.mudariJazmPassive14, 'لَمْ'),
    });
  }

  tables.push({
    id: 'nafi_takeed_act',
    number: '۲۱',
    group: 'mudari',
    title: 'نفی تاکید بلن ناصبہ معروف',
    forms: map14(spec.mudariNasbActive14, 'لَنْ'),
  });

  if (spec.mudariNasbPassive14) {
    tables.push({
      id: 'nafi_takeed_pass',
      number: '۲۲',
      group: 'mudari',
      title: 'نفی تاکید بلن ناصبہ مجہول',
      forms: map14(spec.mudariNasbPassive14, 'لَنْ'),
    });
  }

  tables.push({
    id: 'lam_thaqeel_act',
    number: '۲۳',
    group: 'mudari',
    title: 'لام تاکید با نون تاکید ثقیلہ معروف',
    forms: map14(spec.mudariThaqeelActive14),
  });

  if (spec.mudariThaqeelPassive14) {
    tables.push({
      id: 'lam_thaqeel_pass',
      number: '۲۴',
      group: 'mudari',
      title: 'لام تاکید با نون تاکید ثقیلہ مجہول',
      forms: map14(spec.mudariThaqeelPassive14),
    });
  }

  const khafeefLabels = KHAFIYAH_8_INDICES.map((i) => SEEGHA_14_LABELS[i]);
  tables.push({
    id: 'lam_khafeef_act',
    number: '۲۵ (أ)',
    group: 'mudari',
    title: 'لام تاکید با نون تاکید خفیفہ معروف',
    note: 'نونِ خفیفہ تثنیہ اور جمع مؤنث کے ساتھ نہیں آتا، اس لیے درست ۸ صیغے دیے گئے ہیں۔',
    forms: map8(spec.mudariKhafeefActive8, khafeefLabels),
  });

  if (spec.mudariKhafeefPassive8) {
    tables.push({
      id: 'lam_khafeef_pass',
      number: '۲۵ (ب)',
      group: 'mudari',
      title: 'لام تاکید با نون تاکید خفیفہ مجہول',
      note: 'نونِ خفیفہ کے درست ۸ صیغے۔',
      forms: map8(spec.mudariKhafeefPassive8, khafeefLabels),
    });
  }

  // ——— 26..33: امر و نہی کی گردانیں ———
  tables.push({
    id: 'amr_hadir_act',
    number: '۲۶',
    group: 'amr_nahi',
    title: 'امر حاضر معروف (۶ صیغے)',
    forms: spec.amrHadirActive6.map((arabic, i) => ({
      arabic,
      label: AMR_HADIR_6_LABELS[i],
      meaningHint: AMR_HADIR_6_LABELS[i],
    })),
  });

  if (spec.amrHadirPassive6) {
    tables.push({
      id: 'amr_hadir_pass',
      number: '۲۷',
      group: 'amr_nahi',
      title: 'امر حاضر مجہول (۶ صیغے)',
      forms: spec.amrHadirPassive6.map((arabic, i) => ({
        arabic,
        label: AMR_HADIR_6_LABELS[i],
        meaningHint: AMR_HADIR_6_LABELS[i],
      })),
    });
  }

  const ghaibMutIndices = [0, 1, 2, 3, 4, 5, 12, 13];
  tables.push({
    id: 'amr_ghaib_act',
    number: '۲۸',
    group: 'amr_nahi',
    title: 'امر غائب و متکلم معروف (۸ صیغے)',
    forms: ghaibMutIndices.map((idx, i) => ({
      arabic: `لِ${spec.mudariJazmActive14[idx]}`,
      label: GHAIB_MUTAKALLIM_8_LABELS[i],
      meaningHint: GHAIB_MUTAKALLIM_8_LABELS[i],
    })),
  });

  if (spec.mudariJazmPassive14) {
    tables.push({
      id: 'amr_ghaib_pass',
      number: '۲۹',
      group: 'amr_nahi',
      title: 'امر غائب و متکلم مجہول (۸ صیغے)',
      forms: ghaibMutIndices.map((idx, i) => ({
        arabic: `لِ${spec.mudariJazmPassive14![idx]}`,
        label: GHAIB_MUTAKALLIM_8_LABELS[i],
        meaningHint: GHAIB_MUTAKALLIM_8_LABELS[i],
      })),
    });
  }

  tables.push({
    id: 'amr_thaqeel_6',
    number: '۳۰',
    group: 'amr_nahi',
    title: 'امر حاضر با نون تاکید ثقیلہ (۶ صیغے)',
    forms: spec.amrThaqeelHadir6.map((arabic, i) => ({
      arabic,
      label: AMR_HADIR_6_LABELS[i],
      meaningHint: AMR_HADIR_6_LABELS[i],
    })),
  });

  tables.push({
    id: 'amr_khafeef_3',
    number: '۳۱',
    group: 'amr_nahi',
    title: 'امر حاضر با نون تاکید خفیفہ (۳ صیغے)',
    note: 'تثنیہ اور جمع مؤنث پر نونِ خفیفہ داخل نہیں ہوتا، اس لیے امر حاضر کے ۳ صیغے دیے گئے ہیں۔',
    forms: spec.amrKhafeefHadir3.map((arabic, i) => ({
      arabic,
      label: ['واحد مذکر حاضر', 'جمع مذکر حاضر', 'واحد مؤنث حاضر'][i],
      meaningHint: ['واحد مذکر حاضر', 'جمع مذکر حاضر', 'واحد مؤنث حاضر'][i],
    })),
  });

  tables.push({
    id: 'nahi_act',
    number: '۳۲',
    group: 'amr_nahi',
    title: 'فعل مضارع نہی معروف',
    forms: map14(spec.mudariJazmActive14, 'لَا'),
  });

  if (spec.mudariJazmPassive14) {
    tables.push({
      id: 'nahi_pass',
      number: '۳۳',
      group: 'amr_nahi',
      title: 'فعل مضارع نہی مجہول',
      forms: map14(spec.mudariJazmPassive14, 'لَا'),
    });
  }

  // ——— 34..37: اسماء مشتقہ ———
  if (spec.sifatMushabbaha6) {
    tables.push({
      id: 'sifat_mushabbaha',
      number: '۳۶',
      group: 'mushtaq',
      title: 'صفت مشبہہ (اسم فاعل نہیں)',
      note:
        spec.sifatMushabbahaNote ||
        'اس لازم باب سے اسم فاعل کی جگہ صفت مشبہہ آتی ہے۔',
      forms: spec.sifatMushabbaha6.map((arabic, i) => ({
        arabic,
        label: ISM_6_LABELS[i],
        meaningHint: ISM_6_LABELS[i],
      })),
    });
  } else if (spec.ismFail6) {
    tables.push({
      id: 'ism_fail',
      number: '۳۴',
      group: 'mushtaq',
      title: 'اسم فاعل — مکمل گردان',
      note: spec.ismFailNote,
      forms: spec.ismFail6.map((arabic, i) => ({
        arabic,
        label: ISM_6_LABELS[i],
        meaningHint: ISM_6_LABELS[i],
      })),
    });
  }

  if (spec.ismMafool6) {
    tables.push({
      id: 'ism_mafool',
      number: '۳۵',
      group: 'mushtaq',
      title: 'اسم مفعول — مکمل گردان',
      note: spec.ismMafoolNote,
      forms: spec.ismMafool6.map((arabic, i) => ({
        arabic,
        label: ISM_6_LABELS[i],
        meaningHint: ISM_6_LABELS[i],
      })),
    });
  } else if (!hasPassive && spec.ismMafoolNote) {
    tables.push({
      id: 'ism_mafool',
      number: '۳۵',
      group: 'mushtaq',
      title: 'اسم مفعول',
      note: spec.ismMafoolNote,
      forms: [],
    });
  }

  tables.push({
    id: 'masdar',
    number: '۳۷',
    group: 'mushtaq',
    title: 'مصدر',
    forms: [{ arabic: spec.masdar, label: 'مصدر', meaningHint: spec.meaning }],
  });

  return tables;
}
