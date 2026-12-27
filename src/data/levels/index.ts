import type { LevelLesson } from '../../types/levels';
import type { StageId } from '../../types/sarf';
import { LEVEL_1_LESSONS } from './level1Foundation';
import { LEVEL_2_LESSONS } from './level2Core';
import { LEVEL_3_LESSONS } from './level3Abwab';
import { LEVEL_4_LESSONS } from './level4Rules';
import { LEVEL_5_LESSONS } from './level5Advanced';

export const LEVELS_LESSONS_BY_STAGE: Record<StageId, LevelLesson[]> = {
  foundation: LEVEL_1_LESSONS,
  core: LEVEL_2_LESSONS,
  abwab: LEVEL_3_LESSONS,
  rules: LEVEL_4_LESSONS,
  advanced: LEVEL_5_LESSONS,
};

export const ALL_LEVEL_LESSONS: LevelLesson[] = [
  ...LEVEL_1_LESSONS,
  ...LEVEL_2_LESSONS,
  ...LEVEL_3_LESSONS,
  ...LEVEL_4_LESSONS,
  ...LEVEL_5_LESSONS,
];

export function getLevelLessons(stageId: StageId): LevelLesson[] {
  return LEVELS_LESSONS_BY_STAGE[stageId] ?? [];
}

export function getLevelLessonById(lessonId: string): LevelLesson | undefined {
  return ALL_LEVEL_LESSONS.find((l) => l.id === lessonId);
}
