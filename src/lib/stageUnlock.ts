import {
  ALL_CHAPTERS,
  CURRICULUM_STAGES,
  RULES_LEVEL_COMPLETE_ID,
  getChapterById,
} from '../data/curriculum';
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
  completedChapters: string[] = [],
  isTeacher = false
): StageLockInfo {
  const stageIndex = CURRICULUM_STAGES.findIndex((s) => s.id === stageId);
  const completedSet = new Set(completedChapters);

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
  const prevIsRulesLevel = Boolean(prevStage.isRulesLevel);

  if (prevIsRulesLevel) {
    const done = completedSet.has(RULES_LEVEL_COMPLETE_ID);
    return {
      unlocked: isTeacher || done,
      stageIndex,
      prevStageId: prevStage.id,
      prevStageNumber: prevStage.levelNumber,
      prevStageShortTitle: prevStage.title.split(':')[0]?.trim() || prevStage.title,
      requiredCount: 8,
      passedCount: done ? 8 : 0,
      remainingCount: done ? 0 : 8,
      prevIsRulesLevel: true,
    };
  }

  const prevChapters = ALL_CHAPTERS.filter((c) => c.stage === prevStage.id);
  const passedCount = prevChapters.filter((c) => completedSet.has(c.id)).length;
  const requiredCount = prevChapters.length;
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
    prevIsRulesLevel: false,
  };
}

export function isStageUnlocked(
  stageId: StageId,
  completedChapters: string[] = [],
  isTeacher = false
): boolean {
  return getStageLockInfo(stageId, completedChapters, isTeacher).unlocked;
}

export function isChapterUnlocked(
  chapterId: string,
  completedChapters: string[] = [],
  isTeacher = false
): boolean {
  const ch = getChapterById(chapterId);
  if (!ch) return false;
  return isStageUnlocked(ch.stage, completedChapters, isTeacher);
}
