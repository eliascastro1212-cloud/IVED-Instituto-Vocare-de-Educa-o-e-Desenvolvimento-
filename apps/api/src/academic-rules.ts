export type WeightedGrade = { grade: number; weight: number };
export type AcademicStatus = "APPROVED" | "RECOVERY" | "FAILED" | "AWAITING_GRADES" | "IN_PROGRESS";

export function calculateWeightedAverage(grades: WeightedGrade[]): number | null {
  const valid = grades.filter((item) => Number.isFinite(item.grade) && item.grade >= 0 && item.grade <= 10 && Number.isFinite(item.weight) && item.weight > 0);
  const totalWeight = valid.reduce((sum, item) => sum + item.weight, 0);
  if (!totalWeight) return null;
  return Math.round(valid.reduce((sum, item) => sum + item.grade * item.weight, 0) / totalWeight * 100) / 100;
}

export function resolveAcademicStatus(input: {
  average: number | null;
  assessmentCount: number;
  hasPending: boolean;
  passingAverage: number;
  recoveryMinimum: number;
}): AcademicStatus {
  if (input.assessmentCount === 0) return "APPROVED";
  if (input.average === null) return "AWAITING_GRADES";
  if (input.hasPending) return "IN_PROGRESS";
  if (input.average >= input.passingAverage) return "APPROVED";
  if (input.average >= input.recoveryMinimum) return "RECOVERY";
  return "FAILED";
}

export function isEligibleForCertificate(input: {
  completionPercent: number;
  requiredPercent: number;
  assessmentCount: number;
  average: number | null;
  passingAverage: number;
  allAssessmentsGraded: boolean;
}): boolean {
  if (input.completionPercent < input.requiredPercent) return false;
  if (input.assessmentCount === 0) return true;
  return input.allAssessmentsGraded && input.average !== null && input.average >= input.passingAverage;
}


export function isAllowedEnrollmentTransition(current: string, next: string): boolean {
  const terminal = current === "COMPLETED";
  return !terminal && ["PENDING", "ACTIVE", "CANCELLED"].includes(next);
}
