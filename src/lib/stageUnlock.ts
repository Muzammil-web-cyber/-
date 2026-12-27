import {
  ALL_CHAPTERS,
  CURRICULUM_STAGES,
  RULES_LEVEL_COMPLETE_ID,
  getChapterById,
} from '../data/curriculum';
import { getLevelLessons } from '../data/levels';
import { loadCompletedLessonIds } from './levelProgress';
import type { StageId } from '../types/sarf';

export const PASS_PERCENT = 90;

export const STAGE_IDS_ORDERED: StageId[] = [
  'foundation',
  'core',
  'abwab',
  'rules',
  'advanced',
];

export interface StageLockInfo {
  unlocked: boolean;
  completionUnlocked: boolean;
  teacherOverride?: boolean;
  teacherLocked: boolean;
  stageIndex: number;
  prevStageId: StageId | null;
  prevStageNumber: number;
  prevStageShortTitle: string;
  requiredCount: number;
  passedCount: number;
  remainingCount: number;
  prevIsRulesLevel: boolean;
}

function isLegacyChaptersStageCompleted(
  stageId: StageId,
  completedChapters: string[] = []
): boolean {
  if (!completedChapters || completedChapters.length === 0) return false;
  const stage = CURRICULUM_STAGES.find((s) => s.id === stageId);
  if (!stage) return false;
  if (stage.isRulesLevel) {
    return completedChapters.includes(RULES_LEVEL_COMPLETE_ID);
  }
  const chapters = ALL_CHAPTERS.filter((c) => c.stage === stageId);
  return chapters.length > 0 && chapters.every((c) => completedChapters.includes(c.id));
}

export function getStageLockInfo(
  stageId: StageId,
  completedChapters: string[] = [],
  isTeacher = false,
  userId?: string | null,
  completedLessonIdsOverride?: string[],
  teacherUnlockedLevels?: Partial<Record<StageId, boolean>>
): StageLockInfo {
  const stageIndex = CURRICULUM_STAGES.findIndex((s) => s.id === stageId);
  const override = teacherUnlockedLevels?.[stageId];

  if (stageIndex <= 0) {
    const completionUnlocked = true;
    const unlocked = isTeacher
      ? true
      : typeof override === 'boolean'
        ? override
        : completionUnlocked;

    return {
      unlocked,
      completionUnlocked,
      teacherOverride: override,
      teacherLocked: !isTeacher && override === false,
      stageIndex: 0,
      prevStageId: null,
      prevStageNumber: 0,
      prevStageShortTitle: '',
      requiredCount: 0,
      passedCount: 0,
      remainingCount: 0,
      prevIsRulesLevel: false,
    };
  }

  const prevStage = CURRICULUM_STAGES[stageIndex - 1];
  const prevLessons = getLevelLessons(prevStage.id);
  const doneIds = new Set(completedLessonIdsOverride ?? loadCompletedLessonIds(userId));
  const legacyCompleted = isLegacyChaptersStageCompleted(prevStage.id, completedChapters);
  const passedCount = legacyCompleted
    ? prevLessons.length
    : prevLessons.filter((l) => doneIds.has(l.id)).length;
  const requiredCount = prevLessons.length;
  const remainingCount = Math.max(0, requiredCount - passedCount);
  const completionUnlocked = remainingCount === 0;

  const unlocked = isTeacher
    ? true
    : typeof override === 'boolean'
      ? override
      : completionUnlocked;

  return {
    unlocked,
    completionUnlocked,
    teacherOverride: override,
    teacherLocked: !isTeacher && override === false,
    stageIndex,
    prevStageId: prevStage.id,
    prevStageNumber: prevStage.levelNumber,
    prevStageShortTitle: prevStage.title.split(':')[0]?.trim() || prevStage.title,
    requiredCount,
    passedCount,
    remainingCount,
    prevIsRulesLevel: Boolean(prevStage.isRulesLevel),
  };
}

export function isStageUnlocked(
  stageId: StageId,
  completedChapters: string[] = [],
  isTeacher = false,
  userId?: string | null,
  teacherUnlockedLevels?: Partial<Record<StageId, boolean>>
): boolean {
  return getStageLockInfo(
    stageId,
    completedChapters,
    isTeacher,
    userId,
    undefined,
    teacherUnlockedLevels
  ).unlocked;
}

export function isChapterUnlocked(
  chapterId: string,
  completedChapters: string[] = [],
  isTeacher = false,
  userId?: string | null,
  teacherUnlockedLevels?: Partial<Record<StageId, boolean>>
): boolean {
  const ch = getChapterById(chapterId);
  if (!ch) return false;
  return isStageUnlocked(
    ch.stage,
    completedChapters,
    isTeacher,
    userId,
    teacherUnlockedLevels
  );
}

export function isStudentLevelUnlockedForControlPanel(
  stageId: StageId,
  completedChapters: string[] = [],
  teacherUnlockedLevels?: Partial<Record<StageId, boolean>>
): boolean {
  const override = teacherUnlockedLevels?.[stageId];
  if (typeof override === 'boolean') return override;

  const stageIndex = CURRICULUM_STAGES.findIndex((s) => s.id === stageId);
  if (stageIndex <= 0) return true;
  const prevStage = CURRICULUM_STAGES[stageIndex - 1];
  return isLegacyChaptersStageCompleted(prevStage.id, completedChapters);
}
