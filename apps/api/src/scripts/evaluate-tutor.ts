import { writeFile } from "node:fs/promises";
import { evaluateTutorDataset } from "../knowledge-evaluation.js";
import { tutorEvaluationCases } from "../knowledge-evaluation.fixtures.js";

const report = evaluateTutorDataset(tutorEvaluationCases);
const json = JSON.stringify(report, null, 2);
const outputPath = process.argv[2];
if (outputPath) {
  await writeFile(outputPath, json + "\n", "utf8");
  process.stdout.write("Relatório do Laboratório TutorIA salvo em " + outputPath + "\n");
} else {
  process.stdout.write(json + "\n");
}
