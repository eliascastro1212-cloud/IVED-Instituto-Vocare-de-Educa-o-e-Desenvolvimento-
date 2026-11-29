import test from "node:test";
import assert from "node:assert/strict";
import { calculateWeightedAverage, resolveAcademicStatus, isEligibleForCertificate, isAllowedEnrollmentTransition } from "./academic-rules.js";

test("calculates weighted average and rounds to two decimals", () => {
  assert.equal(calculateWeightedAverage([{ grade: 8, weight: 2 }, { grade: 6, weight: 1 }]), 7.33);
});
test("returns null when no valid grade has positive weight", () => {
  assert.equal(calculateWeightedAverage([]), null);
  assert.equal(calculateWeightedAverage([{ grade: 9, weight: 0 }]), null);
});
test("classifies approval, recovery and failure using configured thresholds", () => {
  const base = { assessmentCount: 2, hasPending: false, passingAverage: 7, recoveryMinimum: 4 };
  assert.equal(resolveAcademicStatus({ ...base, average: 7 }), "APPROVED");
  assert.equal(resolveAcademicStatus({ ...base, average: 5.5 }), "RECOVERY");
  assert.equal(resolveAcademicStatus({ ...base, average: 3.9 }), "FAILED");
});
test("does not finalize while grades are pending", () => {
  assert.equal(resolveAcademicStatus({ average: 9, assessmentCount: 2, hasPending: true, passingAverage: 7, recoveryMinimum: 4 }), "IN_PROGRESS");
  assert.equal(resolveAcademicStatus({ average: null, assessmentCount: 1, hasPending: true, passingAverage: 7, recoveryMinimum: 4 }), "AWAITING_GRADES");
});
test("certificate requires both track completion and academic approval", () => {
  const base = { completionPercent: 100, requiredPercent: 100, assessmentCount: 1, average: 8, passingAverage: 7, allAssessmentsGraded: true };
  assert.equal(isEligibleForCertificate(base), true);
  assert.equal(isEligibleForCertificate({ ...base, completionPercent: 90 }), false);
  assert.equal(isEligibleForCertificate({ ...base, allAssessmentsGraded: false }), false);
  assert.equal(isEligibleForCertificate({ ...base, average: 6 }), false);
});
test("courses without assessments require only track completion", () => {
  assert.equal(isEligibleForCertificate({ completionPercent: 100, requiredPercent: 100, assessmentCount: 0, average: null, passingAverage: 7, allAssessmentsGraded: true }), true);
});


test("prevents bypassing academic completion through enrollment status changes", () => {
  assert.equal(isAllowedEnrollmentTransition("ACTIVE", "CANCELLED"), true);
  assert.equal(isAllowedEnrollmentTransition("PENDING", "ACTIVE"), true);
  assert.equal(isAllowedEnrollmentTransition("ACTIVE", "COMPLETED"), false);
  assert.equal(isAllowedEnrollmentTransition("COMPLETED", "ACTIVE"), false);
  assert.equal(isAllowedEnrollmentTransition("COMPLETED", "CANCELLED"), false);
});
