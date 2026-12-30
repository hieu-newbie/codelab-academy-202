import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/sqlite";
import { askAiCodingTutor } from "@/lib/ai-tutor";
import {
  MAX_AI_CODE_CHARS,
  MAX_AI_IMAGES_PER_MESSAGE,
  MAX_AI_MESSAGE_CHARS,
} from "@/lib/ai-tutor-shared";
import { checkRateLimit } from "@/lib/rate-limit";
import { generateId } from "@/lib/utils";

const imageAttachmentSchema = z.object({
  dataUrl: z
    .string()
    .max(2_200_000, "Ảnh đính kèm quá lớn (tối đa ~1.5MB sau khi nén).")
    .regex(
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/,
      "Định dạng ảnh không hợp lệ (hỗ trợ PNG, JPG, WebP, GIF)."
    ),
  mimeType: z.string().min(5).max(40),
  name: z.string().max(120).optional(),
});

const historyItemSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(60000),
});

const chatSchema = z.object({
  conversationId: z.string().nullable().optional(),
  message: z
    .string()
    .trim()
    .max(
      MAX_AI_MESSAGE_CHARS,
      `Câu hỏi tối đa ${MAX_AI_MESSAGE_CHARS.toLocaleString("vi-VN")} ký tự.`
    )
    .default(""),
  history: z.array(historyItemSchema).max(40).optional().default([]),
  codeContext: z.string().max(MAX_AI_CODE_CHARS).nullable().optional(),
  images: z
    .array(imageAttachmentSchema)
    .max(MAX_AI_IMAGES_PER_MESSAGE, `Tối đa ${MAX_AI_IMAGES_PER_MESSAGE} ảnh mỗi lượt gửi.`)
    .optional()
    .default([]),
  stdin: z.string().max(20000).nullable().optional(),
  stdout: z.string().max(30000).nullable().optional(),
  expectedOutput: z.string().max(20000).nullable().optional(),
  executionStatus: z.string().max(80).nullable().optional(),
  compileOutput: z.string().max(30000).nullable().optional(),
  stderr: z.string().max(20000).nullable().optional(),
  failedTestSummary: z.string().max(6000).nullable().optional(),
  problemStatement: z.string().max(16000).nullable().optional(),
  problemConstraints: z.string().max(2000).nullable().optional(),
  courseId: z.string().nullable().optional(),
  lessonId: z.string().nullable().optional(),
  exerciseId: z.string().nullable().optional(),
  mode: z.enum(["explain", "debug", "hint", "generate_practice", "general"]).optional().default("general"),
  preferredMode: z.enum(["auto", "gemini", "offline", "webllm"]).optional().default("auto"),
});

/**
 * Stateless public AI Coding Tutor endpoint (no login/session required).
 * Conversation history is persisted client-side in localStorage and passed via `history`.
 */
export async function POST(request: Request) {
  const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`ai:${clientIp}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Bạn đang gửi yêu cầu tới Gia sư AI quá nhanh. Vui lòng thử lại sau ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Yêu cầu gửi AI Tutor không hợp lệ." },
      { status: 400 }
    );
  }

  const attachedImages = parsed.data.images ?? [];
  const effectiveMessage =
    parsed.data.message.trim() ||
    (attachedImages.length > 0
      ? "Hãy đọc kỹ hình ảnh tôi vừa gửi (đề bài, mã nguồn hoặc thông báo lỗi), phân tích rõ ràng và hướng dẫn chi tiết từng bước."
      : "");

  if (!effectiveMessage) {
    return NextResponse.json(
      { error: "Vui lòng nhập câu hỏi hoặc đính kèm ít nhất 1 hình ảnh." },
      { status: 400 }
    );
  }

  const db = getDb();
  const now = new Date().toISOString();
  const conversationId = parsed.data.conversationId || generateId("conv");

  // Optional curriculum context lookup (never leaks solution_code)
  let courseTitle: string | null = null;
  let courseLanguage: string | null = null;
  let lessonTitle: string | null = null;
  let lessonOrder: number | null = null;
  let exerciseTitle: string | null = null;
  let exerciseDifficulty: string | null = null;
  let problemStatement: string | null = parsed.data.problemStatement ?? null;
  let problemConstraints: string | null = parsed.data.problemConstraints ?? null;
  let sampleInput: string | null = null;
  let sampleOutput: string | null = null;
  let problemHints: string[] | null = null;

  if (parsed.data.lessonId) {
    const l = db
      .prepare(`
        SELECT l.title, l.language, l.content_json, c.title as course_title, cs.sort_order as section_order
        FROM lessons l
        JOIN courses c ON c.id = l.course_id
        JOIN course_sections cs ON cs.id = l.section_id
        WHERE l.id = ? OR l.slug = ?
      `)
      .get(parsed.data.lessonId, parsed.data.lessonId) as
      | { title: string; language: string; content_json: string; course_title: string; section_order: number }
      | undefined;
    if (l) {
      lessonTitle = l.title;
      courseTitle = l.course_title;
      courseLanguage = l.language;
      lessonOrder = l.section_order;
      try {
        const parsedContent = JSON.parse(l.content_json) as {
          practice?: {
            prompt?: string;
            sampleInput?: string;
            expectedOutput?: string;
            hints?: string[];
          };
        };
        if (parsedContent.practice) {
          problemStatement = problemStatement ?? parsedContent.practice.prompt ?? null;
          sampleInput = parsedContent.practice.sampleInput ?? null;
          sampleOutput = parsedContent.practice.expectedOutput ?? null;
          problemHints = parsedContent.practice.hints ?? null;
        }
      } catch {
        // ignore malformed json
      }
    }
  } else if (parsed.data.courseId) {
    const c = db
      .prepare("SELECT title, language FROM courses WHERE id = ? OR slug = ?")
      .get(parsed.data.courseId, parsed.data.courseId) as
      | { title: string; language: string }
      | undefined;
    if (c) {
      courseTitle = c.title;
      courseLanguage = c.language;
    }
  }

  if (parsed.data.exerciseId) {
    const ex = db
      .prepare(
        "SELECT title, difficulty, language, description, input_format, output_format, constraints, sample_input, sample_output, hints_json FROM exercises WHERE id = ? OR slug = ?"
      )
      .get(parsed.data.exerciseId, parsed.data.exerciseId) as
      | {
          title: string;
          difficulty: string;
          language: string;
          description: string;
          input_format: string;
          output_format: string;
          constraints: string;
          sample_input: string;
          sample_output: string;
          hints_json: string;
        }
      | undefined;
    if (ex) {
      exerciseTitle = ex.title;
      exerciseDifficulty = ex.difficulty;
      courseLanguage = courseLanguage ?? ex.language;
      problemStatement =
        problemStatement ??
        `${ex.description}\nInput: ${ex.input_format}\nOutput: ${ex.output_format}`;
      problemConstraints = problemConstraints ?? ex.constraints;
      sampleInput = ex.sample_input;
      sampleOutput = ex.sample_output;
      try {
        problemHints = JSON.parse(ex.hints_json || "[]");
      } catch {
        problemHints = null;
      }
    }
  }

  const customApiKey = request.headers.get("x-codelab-ai-key")?.trim() || null;
  const rawCustomProvider = request.headers.get("x-codelab-ai-provider")?.trim().toLowerCase();
  const customProvider: "gemini" | "groq" | null =
    rawCustomProvider === "groq" ? "groq" : rawCustomProvider === "gemini" ? "gemini" : null;

  const aiResult = await askAiCodingTutor({
    message: effectiveMessage,
    history: parsed.data.history,
    preferredMode: parsed.data.preferredMode,
    customApiKey,
    customProvider,
    context: {
      courseTitle,
      courseLanguage,
      lessonTitle,
      lessonOrder,
      exerciseTitle,
      exerciseDifficulty,
      problemStatement,
      problemConstraints,
      sampleInput,
      sampleOutput,
      problemHints,
      codeContext: parsed.data.codeContext ?? null,
      images: attachedImages.length > 0 ? attachedImages : null,
      stdin: parsed.data.stdin ?? null,
      stdout: parsed.data.stdout ?? null,
      expectedOutput: parsed.data.expectedOutput ?? sampleOutput ?? null,
      executionStatus: parsed.data.executionStatus ?? null,
      compileOutput: parsed.data.compileOutput ?? null,
      stderr: parsed.data.stderr ?? null,
      failedTestSummary: parsed.data.failedTestSummary ?? null,
      mode: parsed.data.mode,
    },
  });

  const replyNow = new Date().toISOString();

  return NextResponse.json({
    configured: aiResult.configured,
    conversationId,
    providerMode: aiResult.providerMode,
    provider: aiResult.provider,
    fallbackUsed: Boolean(aiResult.fallbackUsed),
    fallbackReason: aiResult.fallbackReason ?? null,
    fallbackErrorCode: aiResult.fallbackErrorCode ?? null,
    setupGuide: aiResult.setupGuide,
    userMessage: {
      id: generateId("msg"),
      conversation_id: conversationId,
      role: "user" as const,
      content: effectiveMessage,
      code_context: parsed.data.codeContext ?? null,
      images: attachedImages,
      created_at: now,
    },
    assistantMessage: {
      id: generateId("msg"),
      conversation_id: conversationId,
      role: "assistant" as const,
      content: aiResult.reply,
      code_context: null,
      images: [],
      created_at: replyNow,
    },
  });
}
