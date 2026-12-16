import type { MatchGoalType, PlayerProfile } from '../types';

export interface CompatibilityResult {
  percent: number;
  matchedHobbies: string[];
  goalMatched: boolean;
  sameFaculty: boolean;
}

export function calculateCompatibility(
  profile: PlayerProfile,
  npc: Pick<Candidate, 'goal' | 'hobbies' | 'faculty'>,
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

export interface Candidate {
  id: string;
  goal: MatchGoalType;
  hobbies: string[];
  faculty: string;
  online: boolean;
  preferences: PlayerProfile['discovery'];
  blockedIds: readonly string[];
}

export function searchPeople<T extends Candidate>(
  profile: PlayerProfile, people: readonly T[], viewerId: string,
  blocked: readonly string[], faculty?: string
) {
  return people.filter(p => p.id !== viewerId && p.online && p.preferences.discoverable
    && !blocked.includes(p.id) && !p.blockedIds.includes(viewerId)
    && (!faculty || p.faculty === faculty) && p.goal === profile.todayGoal)
    .map(npc => {
      const compat = calculateCompatibility(profile, npc);
      const shared = npc.preferences.habits.filter(h => profile.discovery.habits.includes(h));
      const style = profile.discovery.socialStyle !== 'any'
        && npc.preferences.socialStyle === profile.discovery.socialStyle;
      return { npc, compat, shared, style };
    })
    .filter(entry => !profile.hobbies.length || entry.compat.matchedHobbies.length > 0)
    .sort((a, b) => b.compat.matchedHobbies.length - a.compat.matchedHobbies.length
      || b.shared.length - a.shared.length || Number(b.style) - Number(a.style)
      || a.npc.id.localeCompare(b.npc.id));
}
