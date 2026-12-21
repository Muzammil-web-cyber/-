import { STAGE_1_CHAPTERS } from './chaptersStage1';
import { STAGE_2_CHAPTERS } from './chaptersStage2';
import { STAGE_3_CHAPTERS } from './chaptersStage3';
import { STAGE_4_CHAPTERS } from './chaptersStage4';
import type { SarfChapter, StageId } from '../types/sarf';

export interface StageMeta {
  id: StageId;
  levelNumber: number;
  title: string;
  subtitle: string;
  goal: string;
  revisionHint?: string;
  difficulty: string;
  chapterRange: string;
  isRulesLevel?: boolean;
}

export const RULES_LEVEL_COMPLETE_ID = 'rules-complete';

export const CURRICULUM_STAGES: StageMeta[] = [
  {
    id: 'foundation',
    levelNumber: 1,
    title: 'درجہ 1: بنیاد',
    subtitle: 'کلمہ اور اقسامِ کلمہ، میزانِ صرفی، ہفت اقسام و شش اقسام، فعل ماضی کی 14 صیغوں کی گردان',
    goal: 'ابتدائی طالب علم لفظ کو پہچاننا اور ماضی کی گردان یاد کرنا سیکھ لے۔',
    difficulty: 'آسان',
    chapterRange: 'اسباق 1 تا 3',
  },
  {
    id: 'core',
    levelNumber: 2,
    title: 'درجہ 2: بنیادی افعال و مشتقات',
    subtitle: 'فعل مضارع، افعال خمسہ، مضارع منصوب و مجزوم، نون تاکید، امر و نہی، اسماء مشتقہ اور اقسامِ مصدر',
    goal: 'طالب علم ہر فعل سے بننے والے اسم خود بنا سکے۔',
    revisionHint: 'اعادہ درجہ 1: کلمہ کی تین اقسام (اسم، فعل، حرف)، میزانِ صرفی (ف ع ل)، ہفت اقسام اور ماضی کے 14 صیغے ذہن میں تازہ کر لیں۔',
    difficulty: 'درمیانی',
    chapterRange: 'اسباق 4 تا 6',
  },
  {
    id: 'abwab',
    levelNumber: 3,
    title: 'درجہ 3: ابوابِ ثلاثی و رباعی',
    subtitle: '6 ابواب ثلاثی مجرد، 8 ابواب ثلاثی مزید فیہ، رباعی مجرد و مزید فیہ، اور خاصیاتِ ابواب کا رسالہ',
    goal: 'طالب علم باب پہچانے اور ہر باب کی خاصیت جانے۔',
    revisionHint: 'اعادہ درجہ 2: فعل مضارع کی علامات (أَتَيْنَ)، امر و نہی، اور اسم فاعل و مفعول بنانے کے طریقے دہرا لیں۔',
    difficulty: 'مشکل',
    chapterRange: 'اسباق 7 تا 9',
  },
  {
    id: 'rules',
    levelNumber: 4,
    title: 'درجہ 4: صرفی قوانین',
    subtitle: '81 صرفی قوانین 8 ابواب میں (منسلک PDF sarfi-qawanin.pdf سے) — ہر قانون کے ساتھ مشق، واجب/جائز حکم اور امتحان',
    goal: 'طالب علم قانون سمجھ کر خود تعلیل کر سکے، رٹا نہ لگائے۔',
    revisionHint: 'اعادہ درجہ 3: ثلاثی مجرد کے 6 ابواب، مزید فیہ کے 8 مشہور ابواب اور رباعی کی پہچان ذہن میں رکھیں۔',
    difficulty: 'درمیانی تا ماہرانہ',
    chapterRange: '81 قوانین (8 ابواب)',
    isRulesLevel: true,
  },
  {
    id: 'advanced',
    levelNumber: 5,
    title: 'درجہ 5: تعلیلات و غیرِ صحیح',
    subtitle: 'انہی 81 قوانین کا عملی اجراء: مہموز، مضاعف، مثال، اجوف، ناقص، لفیف کی مکمل گردانیں اور 22 ابواب صیغہ پہچان',
    goal: 'طالب علم کسی بھی صیغے کو حل کر سکے۔',
    revisionHint: 'اعادہ درجہ 4: صحیح، مہموز، مضاعف (ادغام واجب/جائز/ممتنع)، مثال، اجوف، ناقص اور لفیف کے 81 قوانین کا خلاصہ دہرا لیں۔',
    difficulty: 'ماہرانہ',
    chapterRange: 'اسباق 10 تا 12',
  },
];

export const ALL_CHAPTERS: SarfChapter[] = [
  ...STAGE_1_CHAPTERS,
  ...STAGE_2_CHAPTERS,
  ...STAGE_3_CHAPTERS,
  ...STAGE_4_CHAPTERS,
];

export function getChapterById(id: string): SarfChapter | undefined {
  return ALL_CHAPTERS.find((c) => c.id === id);
}

export const TOTAL_REQUIRED_MODULES = ALL_CHAPTERS.length + 1; // 12 chapters + Level 4 (81 rules)

export const TOTAL_OBJECTIVE_QUESTIONS = ALL_CHAPTERS.reduce(
  (sum, c) => sum + c.objectiveQuestions.length,
  0
);

export const TOTAL_WRITTEN_QUESTIONS = ALL_CHAPTERS.reduce(
  (sum, c) => sum + c.writtenQuestions.length,
  0
);
