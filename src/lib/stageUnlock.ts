import { CURRICULUM_STAGES, getChapterById } from '../data/curriculum';
import { getLevelLessons } from '../data/levels';
import { loadCompletedLessonIds } from './levelProgress';
import type { StageId } from '../types/sarf';

export const PASS_PERCENT = 90;

export interface StageLockInfo {
  unlocked: boolean;
  stageIndex: number;
  prevStageId: StageId | null;
  prevStageNumber: number;
  prevStageShortTitle: string;
  requiredCount: number;
  passedCount: number;
  remainingCount: number;
  prevIsRulesLevel: boolean;
}

export function getStageLockInfo(
  stageId: StageId,
  _completedChapters: string[] = [],
  isTeacher = false,
  userId?: string | null,
  completedLessonIdsOverride?: string[]
): StageLockInfo {
  const stageIndex = CURRICULUM_STAGES.findIndex((s) => s.id === stageId);

  if (stageIndex <= 0) {
    return {
      unlocked: true,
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
  const passedCount = prevLessons.filter((l) => doneIds.has(l.id)).length;
  const requiredCount = prevLessons.length;
  const remainingCount = Math.max(0, requiredCount - passedCount);
  const unlocked = isTeacher || remainingCount === 0;

  return {
    unlocked,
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
  userId?: string | null
): boolean {
  return getStageLockInfo(stageId, completedChapters, isTeacher, userId).unlocked;
}

export function isChapterUnlocked(
  chapterId: string,
  completedChapters: string[] = [],
  isTeacher = false,
  userId?: string | null
): boolean {
  const ch = getChapterById(chapterId);
  if (!ch) return false;
  return isStageUnlocked(ch.stage, completedChapters, isTeacher, userId);
}
