import { STAGE_1_CHAPTERS } from './chaptersStage1';
import { STAGE_2_CHAPTERS } from './chaptersStage2';
import { STAGE_3_CHAPTERS } from './chaptersStage3';
import { STAGE_4_CHAPTERS } from './chaptersStage4';
import type { SarfChapter, StageId } from '../types/sarf';

export interface StageMeta {
  id: StageId;
  title: string;
  subtitle: string;
  difficulty: string;
  chapterRange: string;
}

export const CURRICULUM_STAGES: StageMeta[] = [
  {
    id: 'foundation',
    title: 'مرحلہ اول: بنیاد',
    subtitle: 'کلمہ، میزانِ صرفی، ہفت اقسام اور فعل ماضی کی گردان',
    difficulty: 'آسان',
    chapterRange: 'ابواب ۱ تا ۳',
  },
  {
    id: 'core',
    title: 'مرحلہ دوم: بنیادی افعال و مشتقات',
    subtitle: 'فعل مضارع، امر و نہی، اور تمام اسماء مشتقہ',
    difficulty: 'درمیانی',
    chapterRange: 'ابواب ۴ تا ۶',
  },
  {
    id: 'abwab',
    title: 'مرحلہ سوم: ابوابِ ثلاثی و رباعی',
    subtitle: 'چھ مجرد ابواب، آٹھ مزید فیہ ابواب اور رباعی',
    difficulty: 'مشکل',
    chapterRange: 'ابواب ۷ تا ۹',
  },
  {
    id: 'advanced',
    title: 'مرحلہ چہارم: تعلیلات و غیر صحیح',
    subtitle: 'مہموز، مضاعف، مثال، اجوف، ناقص، لفيف اور تحلیل',
    difficulty: 'ماہرانہ',
    chapterRange: 'ابواب ۱۰ تا ۱۲',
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

export const TOTAL_OBJECTIVE_QUESTIONS = ALL_CHAPTERS.reduce(
  (sum, c) => sum + c.objectiveQuestions.length,
  0
);

export const TOTAL_WRITTEN_QUESTIONS = ALL_CHAPTERS.reduce(
  (sum, c) => sum + c.writtenQuestions.length,
  0
);
