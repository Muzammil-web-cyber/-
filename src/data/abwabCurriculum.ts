import { SEEGHA_LABELS } from './conjugatorData';

export type BabCategory =
  | 'thulathi_mujarrad'
  | 'thulathi_mazeed'
  | 'rubai_mujarrad'
  | 'rubai_mazeed';

export interface SeeghaQuestion {
  id: string;
  word: string;
  wazn: string;
  seegha: string;
  bahs: string;
  shashAqsam: string;
  haftAqsam: string;
  bab: string;
  acceptedBab?: string[];
  acceptedWazn?: string[];
}

export interface GardanBab {
  id: string;
  order: number;
  category: BabCategory;
  categoryLabel: string;
  babName: string;
  babCode: string;
  root: string;
  maadi: string;
  mudari: string;
  masdar: string;
  meaning: string;
  ismFail: string;
  ismMafool: string;
  amr: string;
  nahi: string;
  shashAqsam: string;
  haftAqsam: string;
  maadi14: { seegha: string; label: string }[];
  mudari14: { seegha: string; label: string }[];
  seeghaQuestions: SeeghaQuestion[]; // Always 5
}

export const BAB_CATEGORIES: { id: BabCategory; title: string; countLabel: string }[] = [
  { id: 'thulathi_mujarrad', title: 'ثلاثی مجرد', countLabel: '6 ابواب' },
  { id: 'thulathi_mazeed', title: 'ثلاثی مزید فیہ', countLabel: '12 ابواب' },
  { id: 'rubai_mujarrad', title: 'رباعی مجرد', countLabel: '1 باب' },
  { id: 'rubai_mazeed', title: 'رباعی مزید فیہ', countLabel: '3 ابواب' },
];

function buildMaadi14(stem: string): { seegha: string; label: string }[] {
  const forms = [
    `${stem}َ`,
    `${stem}َا`,
    `${stem}ُوْا`,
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
  return forms.map((seegha, i) => ({ seegha, label: SEEGHA_LABELS[i] }));
}

function buildMudari14(
  yPrefix: string,
  tPrefix: string,
  aPrefix: string,
  nPrefix: string,
  stem: string
): { seegha: string; label: string }[] {
  const forms = [
    `${yPrefix}${stem}ُ`,
    `${yPrefix}${stem}َانِ`,
    `${yPrefix}${stem}ُوْنَ`,
    `${tPrefix}${stem}ُ`,
    `${tPrefix}${stem}َانِ`,
    `${yPrefix}${stem}ْنَ`,
    `${tPrefix}${stem}ُ`,
    `${tPrefix}${stem}َانِ`,
    `${tPrefix}${stem}ُوْنَ`,
    `${tPrefix}${stem}ِيْنَ`,
    `${tPrefix}${stem}َانِ`,
    `${tPrefix}${stem}ْنَ`,
    `${aPrefix}${stem}ُ`,
    `${nPrefix}${stem}ُ`,
  ];
  return forms.map((seegha, i) => ({ seegha, label: SEEGHA_LABELS[i] }));
}

function build5Questions(params: {
  id: string;
  maadi: string;
  mudari: string;
  waznMaadi: string;
  waznMudari: string;
  shashAqsam: string;
  haftAqsam: string;
  bab: string;
  acceptedBab: string[];
  maadiStem: string;
  mudariStem: string;
  yPrefix: string;
  tPrefix: string;
  aPrefix: string;
  nPrefix: string;
}): SeeghaQuestion[] {
  const {
    id,
    waznMaadi,
    waznMudari,
    shashAqsam,
    haftAqsam,
    bab,
    acceptedBab,
    maadiStem,
    mudariStem,
    yPrefix,
    tPrefix,
    aPrefix,
    nPrefix,
  } = params;

  const wm = waznMaadi;
  const wp = waznMudari;

  return [
    {
      id: `${id}_q1`,
      word: `${maadiStem}َ`,
      wazn: wm,
      seegha: 'واحد مذکر غائب',
      bahs: 'فعل ماضی مثبت معروف',
      shashAqsam,
      haftAqsam,
      bab,
      acceptedBab,
    },
    {
      id: `${id}_q2`,
      word: `${maadiStem}ُوْا`,
      wazn: `${wm.slice(0, -1)}ُوْا`.replace(/َُوْا/, 'ُوْا'),
      seegha: 'جمع مذکر غائب',
      bahs: 'فعل ماضی مثبت معروف',
      shashAqsam,
      haftAqsam,
      bab,
      acceptedBab,
    },
    {
      id: `${id}_q3`,
      word: `${maadiStem}َتْ`,
      wazn: `${wm}تْ`,
      seegha: 'واحد مؤنث غائب',
      bahs: 'فعل ماضی مثبت معروف',
      shashAqsam,
      haftAqsam,
      bab,
      acceptedBab,
    },
    {
      id: `${id}_q4`,
      word: `${yPrefix}${mudariStem}ُ`,
      wazn: wp,
      seegha: 'واحد مذکر غائب',
      bahs: 'فعل مضارع مثبت معروف',
      shashAqsam,
      haftAqsam,
      bab,
      acceptedBab,
    },
    {
      id: `${id}_q5`,
      word: `${tPrefix}${mudariStem}ُوْنَ`,
      wazn: `${wp.slice(0, -1).replace(/^ي/, 'ت')}ُوْنَ`,
      seegha: 'جمع مذکر حاضر',
      bahs: 'فعل مضارع مثبت معروف',
      shashAqsam,
      haftAqsam,
      bab,
      acceptedBab,
    },
  ].map((q) => ({
    ...q,
    // Keep clean display without breaking unusual stems
    word: q.word || `${aPrefix}${nPrefix}`,
  }));
}

export const ALL_ABWAB_GARDAN: GardanBab[] = [
  // ── 1. ثلاثی مجرد کے 6 ابواب ──
  {
    id: 'tm_nasara',
    order: 1,
    category: 'thulathi_mujarrad',
    categoryLabel: 'ثلاثی مجرد',
    babName: 'نَصَرَ يَنْصُرُ',
    babCode: 'ن',
    root: 'ن - ص - ر',
    maadi: 'نَصَرَ',
    mudari: 'يَنْصُرُ',
    masdar: 'نَصْرًا',
    meaning: 'مدد کرنا',
    ismFail: 'نَاصِرٌ',
    ismMafool: 'مَنْصُوْرٌ',
    amr: 'اُنْصُرْ',
    nahi: 'لَا تَنْصُرْ',
    shashAqsam: 'ثلاثی مجرد',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('نَصَر'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'نْصُر'),
    seeghaQuestions: build5Questions({
      id: 'tm_nasara',
      maadi: 'نَصَرَ',
      mudari: 'يَنْصُرُ',
      waznMaadi: 'فَعَلَ',
      waznMudari: 'يَفْعُلُ',
      shashAqsam: 'ثلاثی مجرد',
      haftAqsam: 'صحیح',
      bab: 'نصر ینصر',
      acceptedBab: ['نصرینصر', 'نصر', 'بابنصر', 'ن'],
      maadiStem: 'نَصَر',
      mudariStem: 'نْصُر',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },
  {
    id: 'tm_daraba',
    order: 2,
    category: 'thulathi_mujarrad',
    categoryLabel: 'ثلاثی مجرد',
    babName: 'ضَرَبَ يَضْرِبُ',
    babCode: 'ض',
    root: 'ض - ر - ب',
    maadi: 'ضَرَبَ',
    mudari: 'يَضْرِبُ',
    masdar: 'ضَرْبًا',
    meaning: 'مارنا / بیان کرنا',
    ismFail: 'ضَارِبٌ',
    ismMafool: 'مَضْرُوْبٌ',
    amr: 'اِضْرِبْ',
    nahi: 'لَا تَضْرِبْ',
    shashAqsam: 'ثلاثی مجرد',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('ضَرَب'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'ضْرِب'),
    seeghaQuestions: build5Questions({
      id: 'tm_daraba',
      maadi: 'ضَرَبَ',
      mudari: 'يَضْرِبُ',
      waznMaadi: 'فَعَلَ',
      waznMudari: 'يَفْعِلُ',
      shashAqsam: 'ثلاثی مجرد',
      haftAqsam: 'صحیح',
      bab: 'ضرب یضرب',
      acceptedBab: ['ضربیضرب', 'ضرب', 'بابضرب', 'ض'],
      maadiStem: 'ضَرَب',
      mudariStem: 'ضْرِب',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },
  {
    id: 'tm_samia',
    order: 3,
    category: 'thulathi_mujarrad',
    categoryLabel: 'ثلاثی مجرد',
    babName: 'سَمِعَ يَسْمَعُ',
    babCode: 'س',
    root: 'س - م - ع',
    maadi: 'سَمِعَ',
    mudari: 'يَسْمَعُ',
    masdar: 'سَمْعًا',
    meaning: 'سننا',
    ismFail: 'سَامِعٌ',
    ismMafool: 'مَسْمُوْعٌ',
    amr: 'اِسْمَعْ',
    nahi: 'لَا تَسْمَعْ',
    shashAqsam: 'ثلاثی مجرد',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('سَمِع'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'سْمَع'),
    seeghaQuestions: build5Questions({
      id: 'tm_samia',
      maadi: 'سَمِعَ',
      mudari: 'يَسْمَعُ',
      waznMaadi: 'فَعِلَ',
      waznMudari: 'يَفْعَلُ',
      shashAqsam: 'ثلاثی مجرد',
      haftAqsam: 'صحیح',
      bab: 'سمع یسمع',
      acceptedBab: ['سمعیسمع', 'سمع', 'بابسمع', 'س'],
      maadiStem: 'سَمِع',
      mudariStem: 'سْمَع',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },
  {
    id: 'tm_fataha',
    order: 4,
    category: 'thulathi_mujarrad',
    categoryLabel: 'ثلاثی مجرد',
    babName: 'فَتَحَ يَفْتَحُ',
    babCode: 'ف',
    root: 'ف - ت - ح',
    maadi: 'فَتَحَ',
    mudari: 'يَفْتَحُ',
    masdar: 'فَتْحًا',
    meaning: 'کھولنا / فیصلہ کرنا',
    ismFail: 'فَاتِحٌ',
    ismMafool: 'مَفْتُوْحٌ',
    amr: 'اِفْتَحْ',
    nahi: 'لَا تَفْتَحْ',
    shashAqsam: 'ثلاثی مجرد',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('فَتَح'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'فْتَح'),
    seeghaQuestions: build5Questions({
      id: 'tm_fataha',
      maadi: 'فَتَحَ',
      mudari: 'يَفْتَحُ',
      waznMaadi: 'فَعَلَ',
      waznMudari: 'يَفْعَلُ',
      shashAqsam: 'ثلاثی مجرد',
      haftAqsam: 'صحیح',
      bab: 'فتح یفتح',
      acceptedBab: ['فتحیفتح', 'فتح', 'بابفتح', 'ف'],
      maadiStem: 'فَتَح',
      mudariStem: 'فْتَح',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },
  {
    id: 'tm_karuma',
    order: 5,
    category: 'thulathi_mujarrad',
    categoryLabel: 'ثلاثی مجرد',
    babName: 'كَرُمَ يَكْرُمُ',
    babCode: 'ك',
    root: 'ك - ر - م',
    maadi: 'كَرُمَ',
    mudari: 'يَكْرُمُ',
    masdar: 'كَرَمًا',
    meaning: 'معزز و کریم ہونا',
    ismFail: 'كَرِيْمٌ',
    ismMafool: '— (لازم)',
    amr: 'اُكْرُمْ',
    nahi: 'لَا تَكْرُمْ',
    shashAqsam: 'ثلاثی مجرد',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('كَرُم'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'كْرُم'),
    seeghaQuestions: build5Questions({
      id: 'tm_karuma',
      maadi: 'كَرُمَ',
      mudari: 'يَكْرُمُ',
      waznMaadi: 'فَعُلَ',
      waznMudari: 'يَفْعُلُ',
      shashAqsam: 'ثلاثی مجرد',
      haftAqsam: 'صحیح',
      bab: 'کرم یکرم',
      acceptedBab: ['کرمییکرم', 'کرمیکرم', 'کرم', 'بابکرم', 'كرميكرم', 'ك'],
      maadiStem: 'كَرُم',
      mudariStem: 'كْرُم',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },
  {
    id: 'tm_hasiba',
    order: 6,
    category: 'thulathi_mujarrad',
    categoryLabel: 'ثلاثی مجرد',
    babName: 'حَسِبَ يَحْسِبُ',
    babCode: 'ح',
    root: 'ح - س - ب',
    maadi: 'حَسِبَ',
    mudari: 'يَحْسِبُ',
    masdar: 'حُسْبَانًا',
    meaning: 'گمان کرنا / خیال کرنا',
    ismFail: 'حَاسِبٌ',
    ismMafool: 'مَحْسُوْبٌ',
    amr: 'اِحْسِبْ',
    nahi: 'لَا تَحْسِبْ',
    shashAqsam: 'ثلاثی مجرد',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('حَسِب'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'حْسِب'),
    seeghaQuestions: build5Questions({
      id: 'tm_hasiba',
      maadi: 'حَسِبَ',
      mudari: 'يَحْسِبُ',
      waznMaadi: 'فَعِلَ',
      waznMudari: 'يَفْعِلُ',
      shashAqsam: 'ثلاثی مجرد',
      haftAqsam: 'صحیح',
      bab: 'حسب یحسب',
      acceptedBab: ['حسبیحسب', 'حسب', 'بابحسب', 'ح'],
      maadiStem: 'حَسِب',
      mudariStem: 'حْسِب',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },

  // ── 2. ثلاثی مزید فیہ کے 12 ابواب (تیسیر ابواب الصرف ترتیب) ──
  {
    id: 'tz_ifal',
    order: 7,
    category: 'thulathi_mazeed',
    categoryLabel: 'ثلاثی مزید فیہ',
    babName: 'إِفْعَال',
    babCode: '1',
    root: 'ك - ر - م',
    maadi: 'أَكْرَمَ',
    mudari: 'يُكْرِمُ',
    masdar: 'إِكْرَامًا',
    meaning: 'عزت کرنا',
    ismFail: 'مُكْرِمٌ',
    ismMafool: 'مُكْرَمٌ',
    amr: 'أَكْرِمْ',
    nahi: 'لَا تُكْرِمْ',
    shashAqsam: 'ثلاثی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('أَكْرَم'),
    mudari14: buildMudari14('يُ', 'تُ', 'أُ', 'نُ', 'كْرِم'),
    seeghaQuestions: build5Questions({
      id: 'tz_ifal',
      maadi: 'أَكْرَمَ',
      mudari: 'يُكْرِمُ',
      waznMaadi: 'أَفْعَلَ',
      waznMudari: 'يُفْعِلُ',
      shashAqsam: 'ثلاثی مزید فیہ',
      haftAqsam: 'صحیح',
      bab: 'افعال',
      acceptedBab: ['افعال', 'إفعال', 'بابافعال', 'اکرمیکرم'],
      maadiStem: 'أَكْرَم',
      mudariStem: 'كْرِم',
      yPrefix: 'يُ',
      tPrefix: 'تُ',
      aPrefix: 'أُ',
      nPrefix: 'نُ',
    }),
  },
  {
    id: 'tz_tafeel',
    order: 8,
    category: 'thulathi_mazeed',
    categoryLabel: 'ثلاثی مزید فیہ',
    babName: 'تَفْعِيل',
    babCode: '2',
    root: 'ص - ر - ف',
    maadi: 'صَرَّفَ',
    mudari: 'يُصَرِّفُ',
    masdar: 'تَصْرِيْفًا',
    meaning: 'پھیرنا / گردان کرنا',
    ismFail: 'مُصَرِّفٌ',
    ismMafool: 'مُصَرَّفٌ',
    amr: 'صَرِّفْ',
    nahi: 'لَا تُصَرِّفْ',
    shashAqsam: 'ثلاثی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('صَرَّف'),
    mudari14: buildMudari14('يُ', 'تُ', 'أُ', 'نُ', 'صَرِّف'),
    seeghaQuestions: build5Questions({
      id: 'tz_tafeel',
      maadi: 'صَرَّفَ',
      mudari: 'يُصَرِّفُ',
      waznMaadi: 'فَعَّلَ',
      waznMudari: 'يُفَعِّلُ',
      shashAqsam: 'ثلاثی مزید فیہ',
      haftAqsam: 'صحیح',
      bab: 'تفعیل',
      acceptedBab: ['تفعیل', 'تفعيل', 'بابتفعیل', 'صرفیصرف'],
      maadiStem: 'صَرَّف',
      mudariStem: 'صَرِّف',
      yPrefix: 'يُ',
      tPrefix: 'تُ',
      aPrefix: 'أُ',
      nPrefix: 'نُ',
    }),
  },
  {
    id: 'tz_mufala',
    order: 9,
    category: 'thulathi_mazeed',
    categoryLabel: 'ثلاثی مزید فیہ',
    babName: 'مُفَاعَلَة',
    babCode: '3',
    root: 'ق - ت - ل',
    maadi: 'قَاتَلَ',
    mudari: 'يُقَاتِلُ',
    masdar: 'مُقَاتَلَةً',
    meaning: 'باہم لڑنا',
    ismFail: 'مُقَاتِلٌ',
    ismMafool: 'مُقَاتَلٌ',
    amr: 'قَاتِلْ',
    nahi: 'لَا تُقَاتِلْ',
    shashAqsam: 'ثلاثی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('قَاتَل'),
    mudari14: buildMudari14('يُ', 'تُ', 'أُ', 'نُ', 'قَاتِل'),
    seeghaQuestions: build5Questions({
      id: 'tz_mufala',
      maadi: 'قَاتَلَ',
      mudari: 'يُقَاتِلُ',
      waznMaadi: 'فَاعَلَ',
      waznMudari: 'يُفَاعِلُ',
      shashAqsam: 'ثلاثی مزید فیہ',
      haftAqsam: 'صحیح',
      bab: 'مفاعلہ',
      acceptedBab: ['مفاعلہ', 'مفاعلة', 'بابمفاعلہ', 'قاتلیقاتل'],
      maadiStem: 'قَاتَل',
      mudariStem: 'قَاتِل',
      yPrefix: 'يُ',
      tPrefix: 'تُ',
      aPrefix: 'أُ',
      nPrefix: 'نُ',
    }),
  },
  {
    id: 'tz_iftial',
    order: 10,
    category: 'thulathi_mazeed',
    categoryLabel: 'ثلاثی مزید فیہ',
    babName: 'اِفْتِعَال',
    babCode: '4',
    root: 'ج - ن - ب',
    maadi: 'اِجْتَنَبَ',
    mudari: 'يَجْتَنِبُ',
    masdar: 'اِجْتِنَابًا',
    meaning: 'بچنا / پرہیز کرنا',
    ismFail: 'مُجْتَنِبٌ',
    ismMafool: 'مُجْتَنَبٌ',
    amr: 'اِجْتَنِبْ',
    nahi: 'لَا تَجْتَنِبْ',
    shashAqsam: 'ثلاثی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('اِجْتَنَب'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'جْتَنِب'),
    seeghaQuestions: build5Questions({
      id: 'tz_iftial',
      maadi: 'اِجْتَنَبَ',
      mudari: 'يَجْتَنِبُ',
      waznMaadi: 'اِفْتَعَلَ',
      waznMudari: 'يَفْتَعِلُ',
      shashAqsam: 'ثلاثی مزید فیہ',
      haftAqsam: 'صحیح',
      bab: 'افتعال',
      acceptedBab: ['افتعال', 'بابافتعال', 'اجتنبیجتنب'],
      maadiStem: 'اِجْتَنَب',
      mudariStem: 'جْتَنِب',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },
  {
    id: 'tz_infial',
    order: 11,
    category: 'thulathi_mazeed',
    categoryLabel: 'ثلاثی مزید فیہ',
    babName: 'اِنْفِعَال',
    babCode: '5',
    root: 'ف - ط - ر',
    maadi: 'اِنْفَطَرَ',
    mudari: 'يَنْفَطِرُ',
    masdar: 'اِنْفِطَارًا',
    meaning: 'پھٹنا / شق ہونا',
    ismFail: 'مُنْفَطِرٌ',
    ismMafool: '— (لازم)',
    amr: 'اِنْفَطِرْ',
    nahi: 'لَا تَنْفَطِرْ',
    shashAqsam: 'ثلاثی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('اِنْفَطَر'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'نْفَطِر'),
    seeghaQuestions: build5Questions({
      id: 'tz_infial',
      maadi: 'اِنْفَطَرَ',
      mudari: 'يَنْفَطِرُ',
      waznMaadi: 'اِنْفَعَلَ',
      waznMudari: 'يَنْفَعِلُ',
      shashAqsam: 'ثلاثی مزید فیہ',
      haftAqsam: 'صحیح',
      bab: 'انفعال',
      acceptedBab: ['انفعال', 'بابانفعال', 'انفطرینفطر'],
      maadiStem: 'اِنْفَطَر',
      mudariStem: 'نْفَطِر',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },
  {
    id: 'tz_ifilal',
    order: 12,
    category: 'thulathi_mazeed',
    categoryLabel: 'ثلاثی مزید فیہ',
    babName: 'اِفْعِلَال',
    babCode: '6',
    root: 'ح - م - ر',
    maadi: 'اِحْمَرَّ',
    mudari: 'يَحْمَرُّ',
    masdar: 'اِحْمِرَارًا',
    meaning: 'سرخ ہونا',
    ismFail: 'مُحْمَرٌّ',
    ismMafool: '— (لازم)',
    amr: 'اِحْمَرِّ',
    nahi: 'لَا تَحْمَرِّ',
    shashAqsam: 'ثلاثی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('اِحْمَرَر'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'حْمَرِر'),
    seeghaQuestions: [
      { id: 'tz_ifilal_q1', word: 'اِحْمَرَّ', wazn: 'اِفْعَلَّ', seegha: 'واحد مذکر غائب', bahs: 'فعل ماضی مثبت معروف', shashAqsam: 'ثلاثی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعلال', acceptedBab: ['افعلال', 'بابافعلال'] },
      { id: 'tz_ifilal_q2', word: 'اِحْمَرُّوْا', wazn: 'اِفْعَلُّوْا', seegha: 'جمع مذکر غائب', bahs: 'فعل ماضی مثبت معروف', shashAqsam: 'ثلاثی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعلال', acceptedBab: ['افعلال', 'بابافعلال'] },
      { id: 'tz_ifilal_q3', word: 'اِحْمَرَّتْ', wazn: 'اِفْعَلَّتْ', seegha: 'واحد مؤنث غائب', bahs: 'فعل ماضی مثبت معروف', shashAqsam: 'ثلاثی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعلال', acceptedBab: ['افعلال', 'بابافعلال'] },
      { id: 'tz_ifilal_q4', word: 'يَحْمَرُّ', wazn: 'يَفْعَلُّ', seegha: 'واحد مذکر غائب', bahs: 'فعل مضارع مثبت معروف', shashAqsam: 'ثلاثی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعلال', acceptedBab: ['افعلال', 'بابافعلال'] },
      { id: 'tz_ifilal_q5', word: 'تَحْمَرُّوْنَ', wazn: 'تَفْعَلُّوْنَ', seegha: 'جمع مذکر حاضر', bahs: 'فعل مضارع مثبت معروف', shashAqsam: 'ثلاثی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعلال', acceptedBab: ['افعلال', 'بابافعلال'] },
    ],
  },
  {
    id: 'tz_tafaul',
    order: 13,
    category: 'thulathi_mazeed',
    categoryLabel: 'ثلاثی مزید فیہ',
    babName: 'تَفَعُّل',
    babCode: '7',
    root: 'ق - ب - ل',
    maadi: 'تَقَبَّلَ',
    mudari: 'يَتَقَبَّلُ',
    masdar: 'تَقَبُّلًا',
    meaning: 'قبول کرنا',
    ismFail: 'مُتَقَبِّلٌ',
    ismMafool: 'مُتَقَبَّلٌ',
    amr: 'تَقَبَّلْ',
    nahi: 'لَا تَتَقَبَّلْ',
    shashAqsam: 'ثلاثی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('تَقَبَّل'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'تَقَبَّل'),
    seeghaQuestions: build5Questions({
      id: 'tz_tafaul',
      maadi: 'تَقَبَّلَ',
      mudari: 'يَتَقَبَّلُ',
      waznMaadi: 'تَفَعَّلَ',
      waznMudari: 'يَتَفَعَّلُ',
      shashAqsam: 'ثلاثی مزید فیہ',
      haftAqsam: 'صحیح',
      bab: 'تفعل',
      acceptedBab: ['تفعل', 'بابتفعل', 'تقبلیتقبل'],
      maadiStem: 'تَقَبَّل',
      mudariStem: 'تَقَبَّل',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },
  {
    id: 'tz_tafaal',
    order: 14,
    category: 'thulathi_mazeed',
    categoryLabel: 'ثلاثی مزید فیہ',
    babName: 'تَفَاعُل',
    babCode: '8',
    root: 'ق - ب - ل',
    maadi: 'تَقَابَلَ',
    mudari: 'يَتَقَابَلُ',
    masdar: 'تَقَابُلًا',
    meaning: 'آمنے سامنے ہونا',
    ismFail: 'مُتَقَابِلٌ',
    ismMafool: 'مُتَقَابَلٌ',
    amr: 'تَقَابَلْ',
    nahi: 'لَا تَتَقَابَلْ',
    shashAqsam: 'ثلاثی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('تَقَابَل'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'تَقَابَل'),
    seeghaQuestions: build5Questions({
      id: 'tz_tafaal',
      maadi: 'تَقَابَلَ',
      mudari: 'يَتَقَابَلُ',
      waznMaadi: 'تَفَاعَلَ',
      waznMudari: 'يَتَفَاعَلُ',
      shashAqsam: 'ثلاثی مزید فیہ',
      haftAqsam: 'صحیح',
      bab: 'تفاعل',
      acceptedBab: ['تفاعل', 'بابتفاعل', 'تقابلیتقابل'],
      maadiStem: 'تَقَابَل',
      mudariStem: 'تَقَابَل',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },
  {
    id: 'tz_istifal',
    order: 15,
    category: 'thulathi_mazeed',
    categoryLabel: 'ثلاثی مزید فیہ',
    babName: 'اِسْتِفْعَال',
    babCode: '9',
    root: 'ن - ص - ر',
    maadi: 'اِسْتَنْصَرَ',
    mudari: 'يَسْتَنْصِرُ',
    masdar: 'اِسْتِنْصَارًا',
    meaning: 'مدد مانگنا',
    ismFail: 'مُسْتَنْصِرٌ',
    ismMafool: 'مُسْتَنْصَرٌ',
    amr: 'اِسْتَنْصِرْ',
    nahi: 'لَا تَسْتَنْصِرْ',
    shashAqsam: 'ثلاثی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('اِسْتَنْصَر'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'سْتَنْصِر'),
    seeghaQuestions: build5Questions({
      id: 'tz_istifal',
      maadi: 'اِسْتَنْصَرَ',
      mudari: 'يَسْتَنْصِرُ',
      waznMaadi: 'اِسْتَفْعَلَ',
      waznMudari: 'يَسْتَفْعِلُ',
      shashAqsam: 'ثلاثی مزید فیہ',
      haftAqsam: 'صحیح',
      bab: 'استفعال',
      acceptedBab: ['استفعال', 'باباستفعال', 'استنصریستنصر'],
      maadiStem: 'اِسْتَنْصَر',
      mudariStem: 'سْتَنْصِر',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },
  {
    id: 'tz_ifieeal',
    order: 16,
    category: 'thulathi_mazeed',
    categoryLabel: 'ثلاثی مزید فیہ',
    babName: 'اِفْعِيْعَال',
    babCode: '10',
    root: 'خ - ش - ن',
    maadi: 'اِخْشَوْشَنَ',
    mudari: 'يَخْشَوْشِنُ',
    masdar: 'اِخْشِيْشَانًا',
    meaning: 'بہت سخت و کھردرا ہونا',
    ismFail: 'مُخْشَوْشِنٌ',
    ismMafool: '— (لازم)',
    amr: 'اِخْشَوْشِنْ',
    nahi: 'لَا تَخْشَوْشِنْ',
    shashAqsam: 'ثلاثی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('اِخْشَوْشَن'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'خْشَوْشِن'),
    seeghaQuestions: build5Questions({
      id: 'tz_ifieeal',
      maadi: 'اِخْشَوْشَنَ',
      mudari: 'يَخْشَوْشِنُ',
      waznMaadi: 'اِفْعَوْعَلَ',
      waznMudari: 'يَفْعَوْعِلُ',
      shashAqsam: 'ثلاثی مزید فیہ',
      haftAqsam: 'صحیح',
      bab: 'افعیعال',
      acceptedBab: ['افعیعال', 'افعيعال', 'بابافعیعال'],
      maadiStem: 'اِخْشَوْشَن',
      mudariStem: 'خْشَوْشِن',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },
  {
    id: 'tz_ifeelal',
    order: 17,
    category: 'thulathi_mazeed',
    categoryLabel: 'ثلاثی مزید فیہ',
    babName: 'اِفْعِيْلَال',
    babCode: '11',
    root: 'ح - م - ر',
    maadi: 'اِحْمَارَّ',
    mudari: 'يَحْمَارُّ',
    masdar: 'اِحْمِيْرَارًا',
    meaning: 'بہت زیادہ سرخ ہونا',
    ismFail: 'مُحْمَارٌّ',
    ismMafool: '— (لازم)',
    amr: 'اِحْمَارِّ',
    nahi: 'لَا تَحْمَارِّ',
    shashAqsam: 'ثلاثی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('اِحْمَارَر'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'حْمَارِر'),
    seeghaQuestions: [
      { id: 'tz_ifeelal_q1', word: 'اِحْمَارَّ', wazn: 'اِفْعَالَّ', seegha: 'واحد مذکر غائب', bahs: 'فعل ماضی مثبت معروف', shashAqsam: 'ثلاثی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعیلال', acceptedBab: ['افعیلال', 'افعيلال', 'بابافعیلال'] },
      { id: 'tz_ifeelal_q2', word: 'اِحْمَارُّوْا', wazn: 'اِفْعَالُّوْا', seegha: 'جمع مذکر غائب', bahs: 'فعل ماضی مثبت معروف', shashAqsam: 'ثلاثی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعیلال', acceptedBab: ['افعیلال', 'افعيلال', 'بابافعیلال'] },
      { id: 'tz_ifeelal_q3', word: 'اِحْمَارَّتْ', wazn: 'اِفْعَالَّتْ', seegha: 'واحد مؤنث غائب', bahs: 'فعل ماضی مثبت معروف', shashAqsam: 'ثلاثی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعیلال', acceptedBab: ['افعیلال', 'افعيلال', 'بابافعیلال'] },
      { id: 'tz_ifeelal_q4', word: 'يَحْمَارُّ', wazn: 'يَفْعَالُّ', seegha: 'واحد مذکر غائب', bahs: 'فعل مضارع مثبت معروف', shashAqsam: 'ثلاثی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعیلال', acceptedBab: ['افعیلال', 'افعيلال', 'بابافعیلال'] },
      { id: 'tz_ifeelal_q5', word: 'تَحْمَارُّوْنَ', wazn: 'تَفْعَالُّوْنَ', seegha: 'جمع مذکر حاضر', bahs: 'فعل مضارع مثبت معروف', shashAqsam: 'ثلاثی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعیلال', acceptedBab: ['افعیلال', 'افعيلال', 'بابافعیلال'] },
    ],
  },
  {
    id: 'tz_ifiwal',
    order: 18,
    category: 'thulathi_mazeed',
    categoryLabel: 'ثلاثی مزید فیہ',
    babName: 'اِفْعِوَّال',
    babCode: '12',
    root: 'ج - ل - ذ',
    maadi: 'اِجْلَوَّذَ',
    mudari: 'يَجْلَوِّذُ',
    masdar: 'اِجْلِوَّاذًا',
    meaning: 'تیز دوڑنا / جلدی چلنا',
    ismFail: 'مُجْلَوِّذٌ',
    ismMafool: '— (لازم)',
    amr: 'اِجْلَوِّذْ',
    nahi: 'لَا تَجْلَوِّذْ',
    shashAqsam: 'ثلاثی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('اِجْلَوَّذ'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'جْلَوِّذ'),
    seeghaQuestions: build5Questions({
      id: 'tz_ifiwal',
      maadi: 'اِجْلَوَّذَ',
      mudari: 'يَجْلَوِّذُ',
      waznMaadi: 'اِفْعَوَّلَ',
      waznMudari: 'يَفْعَوِّلُ',
      shashAqsam: 'ثلاثی مزید فیہ',
      haftAqsam: 'صحیح',
      bab: 'افعوال',
      acceptedBab: ['افعوال', 'بابافعوال'],
      maadiStem: 'اِجْلَوَّذ',
      mudariStem: 'جْلَوِّذ',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },

  // ── 3. رباعی مجرد کا 1 باب ──
  {
    id: 'rm_falala',
    order: 19,
    category: 'rubai_mujarrad',
    categoryLabel: 'رباعی مجرد',
    babName: 'فَعْلَلَة',
    babCode: '1',
    root: 'ب - ع - ث - ر',
    maadi: 'بَعْثَرَ',
    mudari: 'يُبَعْثِرُ',
    masdar: 'بَعْثَرَةً',
    meaning: 'الٹ پلٹ کرنا / بکھیرنا',
    ismFail: 'مُبَعْثِرٌ',
    ismMafool: 'مُبَعْثَرٌ',
    amr: 'بَعْثِرْ',
    nahi: 'لَا تُبَعْثِرْ',
    shashAqsam: 'رباعی مجرد',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('بَعْثَر'),
    mudari14: buildMudari14('يُ', 'تُ', 'أُ', 'نُ', 'بَعْثِر'),
    seeghaQuestions: build5Questions({
      id: 'rm_falala',
      maadi: 'بَعْثَرَ',
      mudari: 'يُبَعْثِرُ',
      waznMaadi: 'فَعْلَلَ',
      waznMudari: 'يُفَعْلِلُ',
      shashAqsam: 'رباعی مجرد',
      haftAqsam: 'صحیح',
      bab: 'فعللہ',
      acceptedBab: ['فعللہ', 'فعللة', 'بابفعللہ', 'بعثرة', 'بعثرہ'],
      maadiStem: 'بَعْثَر',
      mudariStem: 'بَعْثِر',
      yPrefix: 'يُ',
      tPrefix: 'تُ',
      aPrefix: 'أُ',
      nPrefix: 'نُ',
    }),
  },

  // ── 4. رباعی مزید فیہ کے 3 مشہور ابواب ──
  {
    id: 'rz_tafalul',
    order: 20,
    category: 'rubai_mazeed',
    categoryLabel: 'رباعی مزید فیہ',
    babName: 'تَفَعْلُل',
    babCode: '1',
    root: 'ب - ع - ث - ر',
    maadi: 'تَبَعْثَرَ',
    mudari: 'يَتَبَعْثَرُ',
    masdar: 'تَبَعْثُرًا',
    meaning: 'بکھر جانا / الٹ جانا',
    ismFail: 'مُتَبَعْثِرٌ',
    ismMafool: '— (لازم)',
    amr: 'تَبَعْثَرْ',
    nahi: 'لَا تَتَبَعْثَرْ',
    shashAqsam: 'رباعی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('تَبَعْثَر'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'تَبَعْثَر'),
    seeghaQuestions: build5Questions({
      id: 'rz_tafalul',
      maadi: 'تَبَعْثَرَ',
      mudari: 'يَتَبَعْثَرُ',
      waznMaadi: 'تَفَعْلَلَ',
      waznMudari: 'يَتَفَعْلَلُ',
      shashAqsam: 'رباعی مزید فیہ',
      haftAqsam: 'صحیح',
      bab: 'تفعلل',
      acceptedBab: ['تفعلل', 'بابتفعلل'],
      maadiStem: 'تَبَعْثَر',
      mudariStem: 'تَبَعْثَر',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },
  {
    id: 'rz_ifilal',
    order: 21,
    category: 'rubai_mazeed',
    categoryLabel: 'رباعی مزید فیہ',
    babName: 'اِفْعِلَّال',
    babCode: '2',
    root: 'ق - ش - ع - ر',
    maadi: 'اِقْشَعَرَّ',
    mudari: 'يَقْشَعِرُّ',
    masdar: 'اِقْشِعْرَارًا',
    meaning: 'رونگٹے کھڑے ہونا',
    ismFail: 'مُقْشَعِرٌّ',
    ismMafool: '— (لازم)',
    amr: 'اِقْشَعِرَّ',
    nahi: 'لَا تَقْشَعِرَّ',
    shashAqsam: 'رباعی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('اِقْشَعْرَر'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'قْشَعِرِر'),
    seeghaQuestions: [
      { id: 'rz_ifilal_q1', word: 'اِقْشَعَرَّ', wazn: 'اِفْعَلَلَّ', seegha: 'واحد مذکر غائب', bahs: 'فعل ماضی مثبت معروف', shashAqsam: 'رباعی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعلال', acceptedBab: ['افعلال', 'بابافعلال', 'اقشعرار'] },
      { id: 'rz_ifilal_q2', word: 'اِقْشَعَرُّوْا', wazn: 'اِفْعَلَلُّوْا', seegha: 'جمع مذکر غائب', bahs: 'فعل ماضی مثبت معروف', shashAqsam: 'رباعی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعلال', acceptedBab: ['افعلال', 'بابافعلال', 'اقشعرار'] },
      { id: 'rz_ifilal_q3', word: 'اِقْشَعَرَّتْ', wazn: 'اِفْعَلَلَّتْ', seegha: 'واحد مؤنث غائب', bahs: 'فعل ماضی مثبت معروف', shashAqsam: 'رباعی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعلال', acceptedBab: ['افعلال', 'بابافعلال', 'اقشعرار'] },
      { id: 'rz_ifilal_q4', word: 'يَقْشَعِرُّ', wazn: 'يَفْعَلِلُّ', seegha: 'واحد مذکر غائب', bahs: 'فعل مضارع مثبت معروف', shashAqsam: 'رباعی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعلال', acceptedBab: ['افعلال', 'بابافعلال', 'اقشعرار'] },
      { id: 'rz_ifilal_q5', word: 'تَقْشَعِرُّوْنَ', wazn: 'تَفْعَلِلُّوْنَ', seegha: 'جمع مذکر حاضر', bahs: 'فعل مضارع مثبت معروف', shashAqsam: 'رباعی مزید فیہ', haftAqsam: 'صحیح', bab: 'افعلال', acceptedBab: ['افعلال', 'بابافعلال', 'اقشعرار'] },
    ],
  },
  {
    id: 'rz_ifinlal',
    order: 22,
    category: 'rubai_mazeed',
    categoryLabel: 'رباعی مزید فیہ',
    babName: 'اِفْعِنْلَال',
    babCode: '3',
    root: 'ح - ر - ج - م',
    maadi: 'اِحْرَنْجَمَ',
    mudari: 'يَحْرَنْجِمُ',
    masdar: 'اِحْرِنْجَامًا',
    meaning: 'جمع ہونا / اکھٹا ہونا',
    ismFail: 'مُحْرَنْجِمٌ',
    ismMafool: '— (لازم)',
    amr: 'اِحْرَنْجِمْ',
    nahi: 'لَا تَحْرَنْجِمْ',
    shashAqsam: 'رباعی مزید فیہ',
    haftAqsam: 'صحیح',
    maadi14: buildMaadi14('اِحْرَنْجَم'),
    mudari14: buildMudari14('يَ', 'تَ', 'أَ', 'نَ', 'حْرَنْجِم'),
    seeghaQuestions: build5Questions({
      id: 'rz_ifinlal',
      maadi: 'اِحْرَنْجَمَ',
      mudari: 'يَحْرَنْجِمُ',
      waznMaadi: 'اِفْعَنْلَلَ',
      waznMudari: 'يَفْعَنْلِلُ',
      shashAqsam: 'رباعی مزید فیہ',
      haftAqsam: 'صحیح',
      bab: 'افعنلال',
      acceptedBab: ['افعنلال', 'بابافعنلال'],
      maadiStem: 'اِحْرَنْجَم',
      mudariStem: 'حْرَنْجِم',
      yPrefix: 'يَ',
      tPrefix: 'تَ',
      aPrefix: 'أَ',
      nPrefix: 'نَ',
    }),
  },
];

export const SEEGHA_OPTIONS: string[] = [...SEEGHA_LABELS];

export const BAHS_OPTIONS: string[] = [
  'فعل ماضی مطلق مثبت معروف',
  'فعل ماضی مثبت معروف',
  'فعل ماضی مثبت مجہول',
  'فعل ماضی منفی معروف',
  'فعل ماضی منفی مجہول',
  'فعل ماضی قریب مثبت معروف',
  'فعل ماضی بعید مثبت معروف',
  'فعل ماضی استمراری مثبت معروف',
  'فعل ماضی احتمالی مثبت معروف',
  'فعل ماضی تمنائی مثبت معروف',
  'فعل مضارع مثبت معروف',
  'فعل مضارع مثبت مجہول',
  'فعل مضارع منفی معروف',
  'فعل مضارع منفی مجہول',
  'فعل امر حاضر معروف',
  'فعل امر حاضر مجہول',
  'فعل نہی حاضر معروف',
  'فعل نہی حاضر مجہول',
];

export const SHASH_AQSAM_OPTIONS: string[] = [
  'ثلاثی مجرد',
  'ثلاثی مزید فیہ',
  'رباعی مجرد',
  'رباعی مزید فیہ',
  'خماسی مجرد',
  'خماسی مزید فیہ',
];

export const HAFT_AQSAM_OPTIONS: string[] = [
  'صحیح',
  'مہموز',
  'مضاعف',
  'مثال',
  'اجوف',
  'ناقص',
  'لفیف',
];

export const BAB_OPTIONS: string[] = Array.from(
  new Set(ALL_ABWAB_GARDAN.flatMap((b) => b.seeghaQuestions.map((q) => q.bab)))
);

export interface SarfMatchResult {
  matched: boolean;
  exact: boolean;
  similarity: number;
  expected: string;
}

const URDU_ARABIC_DIGITS: Record<string, string> = {
  '\u06F0': '0', '\u06F1': '1', '\u06F2': '2', '\u06F3': '3', '\u06F4': '4',
  '\u06F5': '5', '\u06F6': '6', '\u06F7': '7', '\u06F8': '8', '\u06F9': '9',
  '\u0660': '0', '\u0661': '1', '\u0662': '2', '\u0663': '3', '\u0664': '4',
  '\u0665': '5', '\u0666': '6', '\u0667': '7', '\u0668': '8', '\u0669': '9',
};

/**
 * Normalizes Urdu/Arabic strings so grading ignores extra spaces, harakaat (اعراب),
 * zero-width characters, punctuation, numeral styles, and common glyph variants
 * (ی/ي/ى/ے/ئ, ک/ك, ہ/ه/ة/ۃ/ھ, أ/إ/آ/ٱ, ؤ).
 */
export function normalizeSarfAnswer(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, ' ') // collapse extra spaces first
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '') // strip invisible bidi/ZWJ chars
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '') // strip Arabic diacritics & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىيےئ]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[هةۃھ]/g, 'ہ')
    .replace(/ؤ/g, 'و')
    .replace(/[0-90-9]/g, (d) => URDU_ARABIC_DIGITS[d] ?? d)
    .replace(/[\s،,۔.\-—:/()«»'"؛;؟?!]/g, '')
    .toLowerCase();
}

/** Standard Levenshtein edit distance between two normalized strings. */
function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const chA = a[i - 1];
    for (let j = 1; j <= n; j++) {
      const cost = chA === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,      // deletion
        curr[j - 1] + 1,  // insertion
        prev[j - 1] + cost // substitution
      );
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

/** Similarity ratio between 0 and 1 using Levenshtein distance. */
export function sarfSimilarity(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  const maxLen = Math.max(a.length, b.length);
  return 1 - levenshteinDistance(a, b) / maxLen;
}

export const FUZZY_ACCEPT_THRESHOLD = 0.8;

/**
 * Evaluates a student's answer against one or more accepted Urdu/Arabic answers.
 * - Exact match after normalization => matched: true, exact: true
 * - Similarity >= 80% => matched: true, exact: false (no marks deducted; show spelling hint)
 * - Otherwise => matched: false, exact: false
 */
export function evaluateSarfAnswer(
  userVal: string,
  acceptedTargets: string[],
  options?: { allowBabSubstring?: boolean }
): SarfMatchResult {
  const primary = acceptedTargets[0] ?? '';
  const normUser = normalizeSarfAnswer(userVal);
  if (!normUser) {
    return { matched: false, exact: false, similarity: 0, expected: primary };
  }

  let bestSim = 0;
  for (const rawTarget of acceptedTargets) {
    const normTarget = normalizeSarfAnswer(rawTarget);
    if (!normTarget) continue;

    if (normUser === normTarget) {
      return { matched: true, exact: true, similarity: 1, expected: primary };
    }
    if (
      options?.allowBabSubstring &&
      normUser.length >= 4 &&
      normTarget.includes(normUser) &&
      normUser.length / normTarget.length >= 0.75
    ) {
      return { matched: true, exact: true, similarity: 1, expected: primary };
    }

    const sim = sarfSimilarity(normUser, normTarget);
    if (sim > bestSim) bestSim = sim;
  }

  if (bestSim >= FUZZY_ACCEPT_THRESHOLD) {
    return { matched: true, exact: false, similarity: bestSim, expected: primary };
  }
  return { matched: false, exact: false, similarity: bestSim, expected: primary };
}
