const normalize = (skill: string) => skill.trim().toLowerCase();

/** Splits the required skills into the ones a candidate has and the ones that are missing. */
export function compareSkills(required: string[], offered: string[]) {
  const have = new Set(offered.map(normalize));
  return {
    matched: required.filter((skill) => have.has(normalize(skill))),
    missing: required.filter((skill) => !have.has(normalize(skill))),
  };
}

/**
 * Share of required skills the candidate has, from 0 to 100, or null when the job lists none.
 * The database calculates the same value in public.match_score(). tests/database.test.ts compares them.
 */
export function matchScore(required: string[], offered: string[]): number | null {
  if (required.length === 0) return null;
  return Math.round((compareSkills(required, offered).matched.length / required.length) * 100);
}

/** Reads a comma-separated list, dropping blanks and repeats. */
export function parseSkills(text: string): string[] {
  const seen = new Set<string>();
  return text
    .split(/[,\n]/)
    .map((skill) => skill.trim())
    .filter((skill) => {
      const key = normalize(skill);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
