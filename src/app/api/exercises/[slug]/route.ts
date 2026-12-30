import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/sqlite";
import { executeWithJudge0, outputsMatch } from "@/lib/judge0";
import { gradeWasmSubmissionStateless } from "@/lib/grading-service";
import { checkRateLimit } from "@/lib/rate-limit";
import { generateId } from "@/lib/utils";
import type { SubmissionStatus, TestCaseResult } from "@/types/codelab";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = getDb();

  const ex = db
    .prepare("SELECT * FROM exercises WHERE slug = ? OR id = ? LIMIT 1")
    .get(slug, slug) as (Record<string, unknown> & { id: string; hints_json: string }) | undefined;

  if (!ex) {
    return NextResponse.json({ error: "Không tìm thấy bài tập." }, { status: 404 });
  }

  const sampleTests = db
    .prepare(
      "SELECT id, input_data, expected_output, is_sample, sort_order FROM test_cases WHERE exercise_id = ? AND is_sample = 1 ORDER BY sort_order ASC"
    )
    .all(ex.id);
  const totalTestCount = (
    db.prepare("SELECT COUNT(*) as c FROM test_cases WHERE exercise_id = ?").get(ex.id) as { c: number }
  ).c;

  return NextResponse.json({
    exercise: {
      id: ex.id,
      code: ex.code,
      slug: ex.slug,
      title: ex.title,
      description: ex.description,
      category: ex.category,
      difficulty: ex.difficulty,
      language: ex.language,
      input_format: ex.input_format,
      output_format: ex.output_format,
      constraints: ex.constraints,
      sample_input: ex.sample_input,
      sample_output: ex.sample_output,
      sample_explanation: ex.sample_explanation,
      starter_code: ex.starter_code,
      hints: JSON.parse(ex.hints_json || "[]"),
      solution_code: ex.solution_code,
      solution_explanation: ex.solution_explanation,
      time_limit_ms: Number(ex.time_limit_ms),
      memory_limit_kb: Number(ex.memory_limit_kb),
      xp_reward: Number(ex.xp_reward),
      total_test_cases: totalTestCount,
      sample_tests: sampleTests,
    },
  });
}

const wasmRunItemSchema = z.object({
  testCaseId: z.string().min(1),
  status: z.enum([
    "Accepted",
    "Wrong Answer",
    "Compilation Error",
    "Runtime Error",
    "Time Limit Exceeded",
    "Memory Limit Exceeded",
  ]),
  stdout: z.string().max(1048576).default(""),
  stderr: z.string().max(65536).default(""),
  timeMs: z.number().nullable().optional(),
  memoryKb: z.number().nullable().optional(),
});

const submitSchema = z.object({
  action: z.enum(["submit", "prepare_wasm_grade", "submit_wasm_results"]).default("submit"),
  sourceCode: z.string().min(1).max(65536).optional(),
  language: z.enum(["cpp"]).optional().default("cpp"),
  compileFailed: z.boolean().optional().default(false),
  compileOutput: z.string().max(65536).optional().default(""),
  runs: z.array(wasmRunItemSchema).max(50).optional(),
});

/**
 * Stateless public grading endpoint (Clang WASM verification or Judge0 execution).
 * Hidden test cases remain strictly server-side; personal history & XP are saved client-side in localStorage.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu nộp bài không hợp lệ." }, { status: 400 });
  }

  const db = getDb();
  const ex = db
    .prepare("SELECT * FROM exercises WHERE slug = ? OR id = ? LIMIT 1")
    .get(slug, slug) as
    | {
        id: string;
        time_limit_ms: number;
        memory_limit_kb: number;
        xp_reward: number;
      }
    | undefined;

  if (!ex) {
    return NextResponse.json({ error: "Không tìm thấy bài tập." }, { status: 404 });
  }

  const testCases = db
    .prepare(
      "SELECT id, input_data, expected_output, is_sample, sort_order FROM test_cases WHERE exercise_id = ? ORDER BY sort_order ASC"
    )
    .all(ex.id) as Array<{
    id: string;
    input_data: string;
    expected_output: string;
    is_sample: number;
    sort_order: number;
  }>;

  if (testCases.length === 0) {
    return NextResponse.json({ error: "Bài tập chưa có test case nào để chấm." }, { status: 400 });
  }

  if (parsed.data.action === "prepare_wasm_grade") {
    return NextResponse.json({
      time_limit_ms: ex.time_limit_ms,
      test_cases: testCases.map((tc) => ({
        id: tc.id,
        sort_order: tc.sort_order,
        is_sample: Boolean(tc.is_sample),
        input_data: tc.input_data,
      })),
    });
  }

  const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`submit:${clientIp}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Bạn nộp bài quá nhanh. Vui lòng thử lại sau ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const sourceCode = parsed.data.sourceCode?.trim();
  if (!sourceCode) {
    return NextResponse.json({ error: "Vui lòng viết mã nguồn trước khi nộp bài." }, { status: 400 });
  }

  if (parsed.data.action === "submit_wasm_results") {
    const submission = gradeWasmSubmissionStateless({
      db,
      exerciseId: ex.id,
      compileFailed: parsed.data.compileFailed,
      compileOutput: parsed.data.compileOutput,
      runs: parsed.data.runs ?? [],
    });

    return NextResponse.json({
      configured: true,
      engine: "wasm",
      submission,
    });
  }

  // Priority Judge0 Mode when JUDGE0_API_URL is configured
  const testResults: TestCaseResult[] = [];
  let passedCount = 0;
  let overallStatus: SubmissionStatus = "Accepted";
  let maxTimeMs = 0;
  let maxMemKb = 0;
  let compilerOutput = "";
  let firstStderr = "";
  let firstStdout = "";

  for (let i = 0; i < testCases.length; i++) {
    const tc = testCases[i];
    const res = await executeWithJudge0({
      sourceCode,
      stdin: tc.input_data,
      cpuTimeLimitSec: Math.max(1, ex.time_limit_ms / 1000),
      memoryLimitKb: ex.memory_limit_kb,
    });

    if (!res.configured) {
      return NextResponse.json(
        {
          configured: false,
          status: "Not Configured",
          message: res.message,
          setupGuide: res.setupGuide,
        },
        { status: 503 }
      );
    }

    if (res.timeMs !== null) maxTimeMs = Math.max(maxTimeMs, res.timeMs);
    if (res.memoryKb !== null) maxMemKb = Math.max(maxMemKb, res.memoryKb);
    if (res.compileOutput && !compilerOutput) compilerOutput = res.compileOutput;
    if (res.stderr && !firstStderr) firstStderr = res.stderr;
    if (i === 0) firstStdout = res.stdout;

    let tcStatus: SubmissionStatus = res.status;
    if (tcStatus === "Accepted") {
      if (outputsMatch(res.stdout, tc.expected_output)) {
        passedCount++;
      } else {
        tcStatus = "Wrong Answer";
      }
    }

    testResults.push({
      testCaseIndex: i + 1,
      isSample: Boolean(tc.is_sample),
      status: tcStatus,
      ...(tc.is_sample
        ? {
            input: tc.input_data,
            expectedOutput: tc.expected_output,
            actualOutput: res.stdout,
            stderr: res.stderr || undefined,
          }
        : {}),
      timeMs: res.timeMs ?? undefined,
      memoryKb: res.memoryKb ?? undefined,
    });

    if (tcStatus === "Compilation Error") {
      overallStatus = "Compilation Error";
      break;
    }
    if (tcStatus !== "Accepted" && overallStatus === "Accepted") {
      overallStatus = tcStatus;
    }
  }

  return NextResponse.json({
    configured: true,
    engine: "judge0",
    submission: {
      id: generateId("sub"),
      status: overallStatus,
      passed_tests: passedCount,
      total_tests: testCases.length,
      execution_time_ms: maxTimeMs,
      memory_used_kb: maxMemKb,
      compiler_output: compilerOutput || null,
      stderr: firstStderr || null,
      stdout: firstStdout || null,
      test_results: testResults,
      created_at: new Date().toISOString(),
    },
  });
}
