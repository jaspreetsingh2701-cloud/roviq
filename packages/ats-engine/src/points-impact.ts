import type { Resume } from '@roviq/resume-schema';
import { analyzeResume, type AtsFinding } from './index.js';

export interface AtsPointsImpact {
  readonly beforeScore: number;
  readonly afterScore: number;
  readonly delta: number;
  readonly improved: readonly AtsFinding[];
  readonly regressed: readonly AtsFinding[];
}

/** Compare two user-provided resume states using the same deterministic rubric. */
export function previewAtsPointsImpact(before: Resume, after: Resume): AtsPointsImpact {
  const beforeReport = analyzeResume(before);
  const afterReport = analyzeResume(after);
  const beforeFindings = new Set(beforeReport.findings.map((finding) => finding.code));
  const afterFindings = new Set(afterReport.findings.map((finding) => finding.code));

  return {
    beforeScore: beforeReport.score,
    afterScore: afterReport.score,
    delta: afterReport.score - beforeReport.score,
    improved: beforeReport.findings.filter((finding) => !afterFindings.has(finding.code)),
    regressed: afterReport.findings.filter((finding) => !beforeFindings.has(finding.code)),
  };
}
