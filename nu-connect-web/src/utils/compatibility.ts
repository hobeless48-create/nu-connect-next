import type { MatchGoalType, NpcStudent, PlayerProfile } from '../types';

export interface CompatibilityResult {
  percent: number;
  matchedHobbies: string[];
  goalMatched: boolean;
  sameFaculty: boolean;
}

export function calculateCompatibility(
  profile: PlayerProfile,
  npc: NpcStudent,
  overrideGoal?: MatchGoalType
): CompatibilityResult {
  const targetGoal = overrideGoal ?? profile.todayGoal;
  const matchedHobbies = npc.hobbies.filter((h) => profile.hobbies.includes(h));
  const goalMatched = npc.goal === targetGoal;
  const sameFaculty = npc.faculty === profile.faculty;

  // Deterministic, engaging compatibility percentage (58%..99%)
  let score = 58;
  score += Math.min(24, matchedHobbies.length * 12);
  if (goalMatched) score += 12;
  if (sameFaculty) score += 5;

  return {
    percent: Math.min(99, score),
    matchedHobbies,
    goalMatched,
    sameFaculty,
  };
}
