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
    subtitle: 'علمِ صرف، کلمہ کی اقسام، میزانِ صرفی، شش اقسام، ہفت اقسام، صرفِ صغیر، ماضی معلوم، ماضی مجہول و نفی',
    goal: 'بنیادی اصطلاحات، اقسام اور ماضی کی گردانیں پختہ کرنا۔',
    difficulty: 'آسان',
    chapterRange: '8 اسباق',
  },
  {
    id: 'core',
    levelNumber: 2,
    title: 'درجہ 2: بنیادی افعال و مشتقات',
    subtitle: 'مضارع معروف و مجہول، نونِ تاکید، امر و نہی، اسمِ فاعل، اسمِ مفعول، اسمِ ظرف، اسمِ آلہ، اسمِ تفضیل، فعلِ تعجب',
    goal: 'افعال اور اسماء مشتقہ کے قواعد اور صیغے سیکھنا۔',
    difficulty: 'درمیانی',
    chapterRange: '9 اسباق',
  },
  {
    id: 'abwab',
    levelNumber: 3,
    title: 'درجہ 3: ابواب',
    subtitle: 'ثلاثی مجرد کے 6 ابواب، ثلاثی مزید فیہ ابواب، رباعی مجرد و مزید اور خاصیاتِ ابواب کی مکمل گردانیں',
    goal: 'ابواب کی شناخت، خاصیات اور مکمل گردانوں پر عبور۔',
    difficulty: 'مشکل',
    chapterRange: '5 اسباق',
  },
  {
    id: 'rules',
    levelNumber: 4,
    title: 'درجہ 4: صرفی قوانین',
    subtitle: 'اجتماعِ ساکنین، مہموز، مضاعف و ادغام، مثال، اجوف، ناقص، لفیف اور اسماءِ مشتقہ کے قواعد و تعلیلات',
    goal: 'مجرد و مزید گردانوں کے ساتھ واجب و جائز صرفی قوانین سمجھنا۔',
    difficulty: 'درمیانی تا ماہرانہ',
    chapterRange: '8 اسباق',
    isRulesLevel: true,
  },
  {
    id: 'advanced',
    levelNumber: 5,
    title: 'درجہ 5: تعلیلات و غیر صحیح',
    subtitle: 'اعلال، ابدال، حذف، تخفیف، مثال، اجوف، ناقص، لفیف، مہموز، مضاعف اور جامع مشق',
    goal: 'غیر صحیح الفاظ کی تعلیلات اور جامع تجزیے میں مہارت۔',
    difficulty: 'ماہرانہ',
    chapterRange: '8 اسباق',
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
