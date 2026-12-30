import type { DatabaseSync } from "node:sqlite";
import { outputsMatch } from "@/lib/judge0";
import { generateId } from "@/lib/utils";
import type { SubmissionStatus, TestCaseResult } from "@/types/codelab";

export interface WasmTestCaseRunInput {
  testCaseId: string;
  status: SubmissionStatus;
  stdout: string;
  stderr: string;
  timeMs?: number | null;
  memoryKb?: number | null;
}

export interface StatelessGradedSubmission {
  id: string;
  status: SubmissionStatus;
  passed_tests: number;
  total_tests: number;
  execution_time_ms: number;
  memory_used_kb: number;
  compiler_output: string | null;
  stderr: string | null;
  stdout: string | null;
  test_results: TestCaseResult[];
  created_at: string;
}

/**
 * Evaluates client-executed WASM outputs strictly against server-stored expected_outputs,
 * hiding hidden test inputs/outputs completely (stateless, no login required).
 */
export function gradeWasmSubmissionStateless(params: {
  db: DatabaseSync;
  exerciseId: string;
  compileFailed: boolean;
  compileOutput: string;
  runs: WasmTestCaseRunInput[];
}): StatelessGradedSubmission {
  const testCases = params.db
    .prepare(
      "SELECT id, input_data, expected_output, is_sample, sort_order FROM test_cases WHERE exercise_id = ? ORDER BY sort_order ASC"
    )
    .all(params.exerciseId) as Array<{
    id: string;
    input_data: string;
    expected_output: string;
    is_sample: number;
    sort_order: number;
  }>;

  const testResults: TestCaseResult[] = [];
  let passedCount = 0;
  let overallStatus: SubmissionStatus = "Accepted";
  let maxTimeMs = 0;
  let maxMemKb = 0;
  let firstStderr = "";
  let firstStdout = "";

  if (params.compileFailed) {
    overallStatus = "Compilation Error";
    testResults.push({
      testCaseIndex: 1,
      isSample: Boolean(testCases[0]?.is_sample),
      status: "Compilation Error",
    });
  } else {
    const runMap = new Map(params.runs.map((r) => [r.testCaseId, r]));

    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];
      const run = runMap.get(tc.id);

      if (!run) {
        overallStatus = overallStatus === "Accepted" ? "Runtime Error" : overallStatus;
        testResults.push({
          testCaseIndex: i + 1,
          isSample: Boolean(tc.is_sample),
          status: "Runtime Error",
          stderr: "Thiếu kết quả thực thi cho test case này.",
        });
        continue;
      }

      if (typeof run.timeMs === "number") maxTimeMs = Math.max(maxTimeMs, run.timeMs);
      if (typeof run.memoryKb === "number") maxMemKb = Math.max(maxMemKb, run.memoryKb);
      if (run.stderr && !firstStderr) firstStderr = run.stderr;
      if (i === 0) firstStdout = run.stdout;

      let tcStatus: SubmissionStatus = run.status;
      if (tcStatus === "Accepted") {
        if (outputsMatch(run.stdout, tc.expected_output)) {
          passedCount++;
        } else {
          tcStatus = "Wrong Answer";
        }
      }

      // Public sample test exposes input, expectedOutput & actualOutput; hidden test exposes ONLY status + metrics
      testResults.push({
        testCaseIndex: i + 1,
        isSample: Boolean(tc.is_sample),
        status: tcStatus,
        ...(tc.is_sample
          ? {
              input: tc.input_data,
              expectedOutput: tc.expected_output,
              actualOutput: run.stdout,
              stderr: run.stderr || undefined,
            }
          : {}),
        timeMs: run.timeMs ?? undefined,
        memoryKb: run.memoryKb ?? undefined,
      });

      if (tcStatus !== "Accepted" && overallStatus === "Accepted") {
        overallStatus = tcStatus;
      }
    }
  }

  return {
    id: generateId("sub"),
    status: overallStatus,
    passed_tests: passedCount,
    total_tests: testCases.length,
    execution_time_ms: maxTimeMs,
    memory_used_kb: maxMemKb,
    compiler_output: params.compileOutput || null,
    stderr: firstStderr || null,
    stdout: firstStdout || null,
    test_results: testResults,
    created_at: new Date().toISOString(),
  };
}
