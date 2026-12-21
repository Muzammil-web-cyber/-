import type { GardanBab } from '../data/abwabCurriculum';
import { SEEGHA_LABELS } from '../data/conjugatorData';

export type MaadiTypeId =
  | 'mutlaq'
  | 'qareeb'
  | 'baeed'
  | 'istimrari'
  | 'ihtimali'
  | 'tamannai';

export interface MaadiTypeMeta {
  id: MaadiTypeId;
  order: number;
  title: string;
  shortTitle: string;
  formulaTitle: string;
  formulaText: string;
  meaningNote: string;
  exampleBase: string;
}

export const MAADI_TYPES: MaadiTypeMeta[] = [
  {
    id: 'mutlaq',
    order: 1,
    title: 'ماضی مطلق مثبت معروف',
    shortTitle: 'ماضی مطلق',
    formulaTitle: 'بنانے کا طریقہ',
    formulaText:
      'فعل ماضی کے اصل صیغے کو بغیر کسی اضافے کے ویسا ہی رکھا جاتا ہے اور آخر میں ضمائر (ا، و، ت، تا، ن، تَ، تما، تم، تِ، تنّ، تُ، نا) لگائے جاتے ہیں۔',
    meaningNote: 'صرف گذرے ہوئے زمانے میں کام کا ہونا (مثلاً: اس نے مارا)۔',
    exampleBase: 'ضَرَبَ',
  },
  {
    id: 'qareeb',
    order: 2,
    title: 'ماضی قریب معروف',
    shortTitle: 'ماضی قریب',
    formulaTitle: 'بنانے کا طریقہ',
    formulaText:
      'ماضی مطلق کے ہر صیغے کے شروع میں لفظ «قَدْ» بڑھا دینے سے ماضی قریب بن جاتا ہے۔',
    meaningNote: 'قریبی گذرے زمانے میں کام کا مکمل ہونا (مثلاً: اس نے ابھی مارا ہے)۔',
    exampleBase: 'قَدْ ضَرَبَ',
  },
  {
    id: 'baeed',
    order: 3,
    title: 'ماضی بعید معروف',
    shortTitle: 'ماضی بعید',
    formulaTitle: 'بنانے کا طریقہ',
    formulaText:
      'ماضی مطلق کے ہر صیغے سے پہلے فعل ناقص «كَانَ» کا اسی صیغے کے موافق روپ لگایا جاتا ہے۔ دونوں کی گردان ساتھ ساتھ چلتی ہے۔',
    meaningNote: 'دور گذرے ہوئے زمانے میں کام کا ہونا (مثلاً: اس نے مارا تھا)۔',
    exampleBase: 'كَانَ ضَرَبَ',
  },
  {
    id: 'istimrari',
    order: 4,
    title: 'ماضی استمراری معروف',
    shortTitle: 'ماضی استمراری',
    formulaTitle: 'بنانے کا طریقہ',
    formulaText:
      'فعل مضارع معروف کے ہر صیغے سے پہلے «كَانَ» کی موافق گردان لگائی جاتی ہے۔ اس میں تسلسل کا معنیٰ پایا جاتا ہے۔',
    meaningNote: 'گذرے زمانے میں کام کا جاری رہنا (مثلاً: وہ مارتا تھا / مار رہا تھا)۔',
    exampleBase: 'كَانَ يَضْرِبُ',
  },
  {
    id: 'ihtimali',
    order: 5,
    title: 'ماضی احتمالی معروف',
    shortTitle: 'ماضی احتمالی',
    formulaTitle: 'بنانے کا طریقہ',
    formulaText:
      'ماضی مطلق کے ہر صیغے کے شروع میں لفظ «لَعَلَّمَا» بڑھایا جاتا ہے (یا بعض کتب میں «قَدْ» کے بعد ماضی/مضارع بھی آتا ہے)۔',
    meaningNote: 'گذرے کام میں شک یا احتمال ہونا (مثلاً: شاید اس نے مارا ہو)۔',
    exampleBase: 'لَعَلَّمَا ضَرَبَ',
  },
  {
    id: 'tamannai',
    order: 6,
    title: 'ماضی تمنائی معروف',
    shortTitle: 'ماضی تمنائی',
    formulaTitle: 'بنانے کا طریقہ',
    formulaText:
      'ماضی مطلق کے ہر صیغے کے شروع میں لفظ «لَيْتَمَا» بڑھا دینے سے ماضی تمنائی بن جاتا ہے جو آرزو اور تمنا کو ظاہر کرتا ہے۔',
    meaningNote: 'گذرے زمانے کے کام کی تمنا (مثلاً: کاش اس نے مارا ہوتا)۔',
    exampleBase: 'لَيْتَمَا ضَرَبَ',
  },
];

export const MUDARI_FORMATION_RULE =
  'فعل ماضی کے شروع میں حروفِ أَتَيْنَ (أ، ت، ي، ن) میں سے مناسب علامتِ مضارع لگا کر آخر میں اعراب (ضَمَّہ / نونِ اعرابی) دیا جاتا ہے۔';

const KAANA_14 = [
  'كَانَ',
  'كَانَا',
  'كَانُوْا',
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

export function buildMaadiType14(
  bab: GardanBab,
  typeId: MaadiTypeId
): { seegha: string; label: string }[] {
  return SEEGHA_LABELS.map((label, i) => {
    const m = bab.maadi14[i]?.seegha ?? bab.maadi;
    const mud = bab.mudari14[i]?.seegha ?? bab.mudari;
    const k = KAANA_14[i];

    switch (typeId) {
      case 'mutlaq':
        return { seegha: m, label };
      case 'qareeb':
        return { seegha: `قَدْ ${m}`, label };
      case 'baeed':
        return { seegha: `${k} ${m}`, label };
      case 'istimrari':
        return { seegha: `${k} ${mud}`, label };
      case 'ihtimali':
        return { seegha: `لَعَلَّمَا ${m}`, label };
      case 'tamannai':
        return { seegha: `لَيْتَمَا ${m}`, label };
    }
  });
}

export function getMaadiTypeMeta(id: MaadiTypeId): MaadiTypeMeta {
  return MAADI_TYPES.find((m) => m.id === id) ?? MAADI_TYPES[0];
}
