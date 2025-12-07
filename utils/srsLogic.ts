import { VocabularyItem } from "../types";

// Ratings: 
// 0: Again (Forgot completely / Wrong)
// 1: Hard (Remembered with difficulty)
// 2: Good (Remembered with hesitation)
// 3: Easy (Remembered perfectly)

export const GRADE = {
  AGAIN: 0,
  HARD: 1,
  GOOD: 2,
  EASY: 3
};

/**
 * Adds a small amount of random variance to the interval 
 * to prevent cards from bunching up on the exact same day/time.
 */
const applyFuzz = (interval: number): number => {
  if (interval < 3) return interval;
  // Variance of +/- 5%
  const fuzz = interval * 0.05; 
  const variance = (Math.random() * fuzz * 2) - fuzz; 
  return Math.round(interval + variance);
};

/**
 * Calculates the next review data based on the user's rating.
 * Optimized logic: Less punishing for mature words, smoother early curve.
 */
export const calculateNextReview = (item: VocabularyItem, grade: number): VocabularyItem => {
  if (!item) return item;

  let { interval, repetition, easeFactor } = item;
  
  // Default values if missing/undefined/null
  interval = typeof interval === 'number' ? interval : 0;
  repetition = typeof repetition === 'number' ? repetition : 0;
  easeFactor = typeof easeFactor === 'number' ? easeFactor : 2.5;

  const now = Date.now();
  const oneDay = 24 * 60 * 60 * 1000;

  if (grade === GRADE.AGAIN) {
    // FAILURE SCENARIO
    if (interval > 21) {
       // Leniency: If the word was mature (known for > 3 weeks), 
       // don't reset to day 1. Cut interval to ~40%.
       interval = Math.max(1, Math.round(interval * 0.4));
       // Don't reset repetition to 0, just step back significantly
       repetition = Math.max(0, repetition - 2); 
    } else {
       // New or young word: Reset to start
       interval = 1;
       repetition = 0;
    }
    // Punish Ease Factor slightly on failure
    easeFactor = Math.max(1.3, easeFactor - 0.2);

  } else {
    // SUCCESS SCENARIO
    if (repetition === 0) {
      interval = 1;
    } else if (repetition === 1) {
      interval = 3; // Smoother step: 1 -> 3
    } else if (repetition === 2) {
      interval = 7; // Smoother step: 3 -> 7
    } else {
      // Standard SM-2 Exponential Growth
      let bonus = 1.0;
      if (grade === GRADE.EASY) bonus = 1.3; // Extra boost for easy words
      if (grade === GRADE.HARD) bonus = 0.8; // Penalize hard words
      
      interval = Math.round(interval * easeFactor * bonus);
    }
    repetition += 1;
  }

  // Adjust Ease Factor (Standard SM-2 formula)
  // We map our 0-3 scale to the standard 0-5 scale roughly:
  // 3 (Easy) -> 5, 2 (Good) -> 4, 1 (Hard) -> 3, 0 (Again) -> 0
  let smGrade = 0;
  if (grade === GRADE.EASY) smGrade = 5;
  else if (grade === GRADE.GOOD) smGrade = 4;
  else if (grade === GRADE.HARD) smGrade = 3;
  else smGrade = 0;

  easeFactor = easeFactor + (0.1 - (5 - smGrade) * (0.08 + (5 - smGrade) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;
  if (easeFactor > 2.8) easeFactor = 2.8; // Cap ease factor

  // Apply Fuzzing to prevent "Review clumps"
  const fuzzedInterval = applyFuzz(interval);

  return {
    ...item,
    interval: fuzzedInterval,
    repetition,
    easeFactor,
    nextReview: now + (fuzzedInterval * oneDay)
  };
};

export const isDue = (item: VocabularyItem | null | undefined): boolean => {
  if (!item || typeof item !== 'object') return false;
  // Ensure nextReview exists
  const nextReview = typeof item.nextReview === 'number' ? item.nextReview : 0;
  return Date.now() >= nextReview;
};

export const getReviewStatusText = (item: VocabularyItem): string => {
  if (!item) return "未知";
  const rep = typeof item.repetition === 'number' ? item.repetition : 0;
  const int = typeof item.interval === 'number' ? item.interval : 0;

  if (rep === 0) return "新词 (Baru)";
  if (int > 60) return "大师 (Ahli)";
  if (int > 21) return "熟悉 (Hapal)";
  return "学习中 (Belajar)";
};
