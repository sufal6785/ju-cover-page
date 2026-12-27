export interface FitTier {
  id: 'T0' | 'T1' | 'T2' | 'T3' | 'T4';
  baseFontPt: number;
  titleFontPt: number;
  universityFontPt: number;
  headingFontPt: number;
  gapPt: number;
  marginVerticalPt: number;
  marginLeftPt: number;
  marginRightPt: number;
  logoSizePt: number;
  groupFontPt: number;
  tableFontPt: number;
  tableCellPadPt: number;
}

/**
 * Deterministic 5-tier auto-fit ladder (T0 default -> T4 compact).
 * Guarantees single-page A4 PDF output (FR-06, TC-BUG-01) without silent
 * page-2 overflow or hard-fail export errors.
 */
export const FIT_TIERS: readonly FitTier[] = [
  {
    id: 'T0',
    baseFontPt: 12.5,
    titleFontPt: 16,
    universityFontPt: 18,
    headingFontPt: 13.5,
    gapPt: 14,
    marginVerticalPt: 60,
    marginLeftPt: 76,
    marginRightPt: 60,
    logoSizePt: 78,
    groupFontPt: 11,
    tableFontPt: 9.5,
    tableCellPadPt: 4.5,
  },
  {
    id: 'T1',
    baseFontPt: 12,
    titleFontPt: 15,
    universityFontPt: 17,
    headingFontPt: 13,
    gapPt: 10,
    marginVerticalPt: 50,
    marginLeftPt: 68,
    marginRightPt: 50,
    logoSizePt: 68,
    groupFontPt: 10.5,
    tableFontPt: 9,
    tableCellPadPt: 3.5,
  },
  {
    id: 'T2',
    baseFontPt: 11,
    titleFontPt: 14,
    universityFontPt: 16,
    headingFontPt: 12,
    gapPt: 8,
    marginVerticalPt: 42,
    marginLeftPt: 60,
    marginRightPt: 42,
    logoSizePt: 60,
    groupFontPt: 9.5,
    tableFontPt: 8.5,
    tableCellPadPt: 3,
  },
  {
    id: 'T3',
    baseFontPt: 10,
    titleFontPt: 13,
    universityFontPt: 15,
    headingFontPt: 11,
    gapPt: 6,
    marginVerticalPt: 34,
    marginLeftPt: 50,
    marginRightPt: 34,
    logoSizePt: 52,
    groupFontPt: 9,
    tableFontPt: 8,
    tableCellPadPt: 2.5,
  },
  {
    id: 'T4',
    baseFontPt: 9,
    titleFontPt: 11.5,
    universityFontPt: 13.5,
    headingFontPt: 10,
    gapPt: 4,
    marginVerticalPt: 26,
    marginLeftPt: 42,
    marginRightPt: 28,
    logoSizePt: 44,
    groupFontPt: 8,
    tableFontPt: 7.5,
    tableCellPadPt: 2,
  },
] as const;

export function getFitTierById(id: FitTier['id']): FitTier {
  return FIT_TIERS.find((t) => t.id === id) ?? (FIT_TIERS[0] as FitTier);
}

/**
 * Pure heuristic tier selector for fast HTML preview updates (< 50 ms).
 * Final PDF export ALWAYS runs the exact pdf-lib pageCount === 1 loop.
 */
export function estimateFitTier(input: {
  titleLength: number;
  courseTitleLength: number;
  groupLines: number;
  teacherCount: number;
  showAssessmentTable: boolean;
  hasLogo: boolean;
}): FitTier {
  let score = 0;
  if (input.titleLength > 100) score += 1;
  if (input.titleLength > 200) score += 1;
  if (input.courseTitleLength > 80) score += 1;
  if (input.groupLines > 6) score += 1;
  if (input.groupLines > 12) score += 2;
  if (input.teacherCount > 1) score += 1;
  if (input.showAssessmentTable) score += 1;
  if (input.hasLogo) score += 0.5;

  if (score >= 6) return FIT_TIERS[4] as FitTier;
  if (score >= 4.5) return FIT_TIERS[3] as FitTier;
  if (score >= 3) return FIT_TIERS[2] as FitTier;
  if (score >= 1.5) return FIT_TIERS[1] as FitTier;
  return FIT_TIERS[0] as FitTier;
}
